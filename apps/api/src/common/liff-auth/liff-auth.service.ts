import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { AppConfig } from '../config/configuration';
import { VerifiedLineIdToken } from './liff-auth.types';

const LINE_API_TIMEOUT_MS = 5_000;
const LINE_ID_TOKEN_VERIFY_URL = 'https://api.line.me/oauth2/v2.1/verify';
const LINE_ID_TOKEN_ISSUER = 'https://access.line.me';

const lineIdTokenVerificationSchema = z
  .object({
    iss: z.string(),
    sub: z.string().trim().min(1),
    aud: z.string(),
    exp: z.number().int(),
    name: z.string().trim().min(1),
    picture: z.string().url().optional(),
  })
  .passthrough();

@Injectable()
export class LiffAuthService {
  private readonly logger = new Logger(LiffAuthService.name);
  private readonly idTokenVerifications = new Map<string, Promise<VerifiedLineIdToken>>();
  private readonly channelId: string;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {
    const nodeEnv = this.configService.get('nodeEnv', { infer: true });
    const lineLoginConfig = this.configService.get('lineLogin', { infer: true });

    if (nodeEnv === 'production' && lineLoginConfig.authBypass) {
      throw new Error('LIFF_AUTH_BYPASS cannot be enabled in production');
    }

    if (!lineLoginConfig.authBypass && !lineLoginConfig.channelId) {
      throw new Error('LINE_LOGIN_CHANNEL_ID is required when LIFF authentication is enabled');
    }

    this.channelId = lineLoginConfig.channelId;
  }

  verifyIdToken(idToken: string): Promise<VerifiedLineIdToken> {
    const key = createHash('sha256').update(idToken).digest('hex');
    const existing = this.idTokenVerifications.get(key);
    if (existing) {
      return existing;
    }

    // The Nest singleton shares pending verification only; settled results are not cached.
    const verification = this.verifyIdTokenWithLine(idToken).finally(() => {
      this.idTokenVerifications.delete(key);
    });
    this.idTokenVerifications.set(key, verification);
    return verification;
  }

  private async verifyIdTokenWithLine(idToken: string): Promise<VerifiedLineIdToken> {
    try {
      const response = await fetch(LINE_ID_TOKEN_VERIFY_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          id_token: idToken,
          client_id: this.channelId,
        }),
        signal: AbortSignal.timeout(LINE_API_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.handleLineError(response, 'ID token verification', 'Invalid LINE ID token');
      }

      const payload: unknown = await response.json();
      const parsed = lineIdTokenVerificationSchema.safeParse(payload);
      if (!parsed.success) {
        throw new UnauthorizedException('Invalid LINE ID token');
      }

      const verified = parsed.data;
      const now = Math.floor(Date.now() / 1_000);
      if (
        verified.iss !== LINE_ID_TOKEN_ISSUER ||
        verified.aud !== this.channelId ||
        verified.exp <= now
      ) {
        throw new UnauthorizedException('Invalid LINE ID token');
      }

      return {
        sub: verified.sub,
        displayName: verified.name,
        pictureUrl: verified.picture,
        expiresAtEpochSeconds: verified.exp,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ServiceUnavailableException) {
        throw error;
      }

      this.logger.error('LINE ID token verification service is unavailable');
      throw new ServiceUnavailableException('LINE authentication service is unavailable');
    }
  }

  private handleLineError(
    response: Response,
    operation: string,
    invalidTokenMessage = 'Invalid LINE ID token',
  ): never {
    if ([400, 401, 403].includes(response.status)) {
      throw new UnauthorizedException(invalidTokenMessage);
    }

    const requestId = response.headers.get('x-line-request-id');
    this.logger.warn(
      `LINE ${operation} failed with status ${response.status}${requestId ? ` (${requestId})` : ''}`,
    );
    throw new ServiceUnavailableException('LINE authentication service is unavailable');
  }
}
