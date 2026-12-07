import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { z } from 'zod';
import { currentRequestId } from '../request-timing';
import { AppConfig } from '../config/configuration';
import { PrismaService } from '../../prisma/prisma.service';
import {
  LIFF_JWT_AUDIENCE,
  LIFF_JWT_ISSUER,
  LiffIdentity,
  RequestWithLiffUser,
} from './liff-auth.types';

const claimsSchema = z.object({
  sub: z.string().min(1),
  lineUid: z.string().min(1),
  tokenType: z.literal('liff'),
  exp: z.number().int(),
});

/**
 * 驗證 `POST /auth/liff/session` 換發的 JWT，把會員身分放到 request.liffUser。
 * 會員身分只能來自 JWT，path / query / body 帶 lineUid、memberId 等欄位一律拒絕。
 */
@Injectable()
export class LiffJwtGuard implements CanActivate {
  private readonly logger = new Logger(LiffJwtGuard.name);
  protected readonly allowAnonymous: boolean = false;
  private readonly developmentBypassEnabled: boolean;

  constructor(
    protected readonly jwt: JwtService,
    protected readonly config: ConfigService<AppConfig, true>,
    protected readonly prisma: PrismaService,
  ) {
    const bypass = !!config.get('lineLogin', { infer: true })?.authBypass;
    if (config.get('nodeEnv', { infer: true }) === 'production' && bypass) {
      throw new Error('LIFF_AUTH_BYPASS cannot be enabled in production');
    }
    this.developmentBypassEnabled =
      bypass && config.get('nodeEnv', { infer: true }) !== 'production';
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requestId = currentRequestId();
    const start = performance.now();
    const request = context.switchToHttp().getRequest<RequestWithLiffUser>();
    const authorization = request.headers.authorization;
    const mode =
      authorization !== undefined
        ? 'jwt'
        : this.developmentBypassEnabled
          ? 'development'
          : 'anonymous';
    try {
      this.rejectClientIdentity(request);
      if (authorization === undefined && this.allowAnonymous && !this.developmentBypassEnabled)
        return true;

      let identity: LiffIdentity;
      if (authorization !== undefined) {
        const match = /^Bearer\s+(\S+)$/i.exec(authorization);
        if (!match) throw new UnauthorizedException('Invalid Authorization header');
        try {
          const claims = claimsSchema.parse(
            this.jwt.verify(match[1], {
              secret: this.config.get('liffJwt', { infer: true }).secret,
              algorithms: ['HS256'],
              audience: LIFF_JWT_AUDIENCE,
              issuer: LIFF_JWT_ISSUER,
            }),
          );
          identity = { memberId: claims.sub, lineUid: claims.lineUid, tokenType: 'liff' };
        } catch {
          throw new UnauthorizedException('Invalid LIFF JWT');
        }
      } else if (this.developmentBypassEnabled) {
        // Fixed local fixture; never accept a client-supplied development identity.
        const lineUid = 'dev-user-001';
        const member = await this.prisma.member.upsert({
          where: { lineUid },
          create: { lineUid, displayName: '開發測試用戶' },
          update: {},
          select: { id: true },
        });
        identity = { memberId: member.id, lineUid, tokenType: 'liff' };
      } else {
        throw new UnauthorizedException('Missing LIFF JWT');
      }
      request.liffUser = identity;
      return true;
    } finally {
      this.logger.log(
        `request=${requestId} LIFF auth mode=${mode} durationMs=${(performance.now() - start).toFixed(2)}`,
      );
    }
  }

  private rejectClientIdentity(request: RequestWithLiffUser): void {
    for (const source of [request.params, request.query, request.body] as unknown[]) {
      if (!source || typeof source !== 'object') continue;
      for (const key of ['lineUid', 'memberId', 'displayName', 'pictureUrl']) {
        if (Object.prototype.hasOwnProperty.call(source, key)) {
          throw new ForbiddenException('Client-supplied member identity is not supported');
        }
      }
    }
  }
}
