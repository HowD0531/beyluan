import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../common/config/configuration';
import { LiffAuthService } from '../common/liff-auth/liff-auth.service';
import { LIFF_JWT_AUDIENCE, LIFF_JWT_ISSUER } from '../common/liff-auth/liff-auth.types';
import { LiffSessionResponseDto } from './dto/liff-session.dto';

const LIFF_JWT_MAX_LIFETIME_SECONDS = 24 * 60 * 60;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly liffAuthService: LiffAuthService,
  ) {}

  /** 向 LINE 驗證 ID Token，建立／更新會員，並換發本系統的 LIFF JWT。 */
  async createLiffSession(idToken: string): Promise<LiffSessionResponseDto> {
    const lineProfile = await this.liffAuthService.verifyIdToken(idToken);
    const member = await this.prisma.member.upsert({
      where: { lineUid: lineProfile.sub },
      create: {
        lineUid: lineProfile.sub,
        displayName: lineProfile.displayName,
        pictureUrl: lineProfile.pictureUrl ?? null,
      },
      update: {
        displayName: lineProfile.displayName,
        pictureUrl: lineProfile.pictureUrl ?? null,
      },
      select: {
        id: true,
        lineUid: true,
        displayName: true,
        pictureUrl: true,
      },
    });

    // JWT 不晚於 LINE ID Token 到期
    const now = Math.floor(Date.now() / 1_000);
    const expiresAtSeconds = Math.min(
      now + LIFF_JWT_MAX_LIFETIME_SECONDS,
      lineProfile.expiresAtEpochSeconds,
    );
    if (expiresAtSeconds <= now) {
      throw new UnauthorizedException('LINE ID token has expired');
    }

    const accessToken = this.jwtService.sign(
      {
        sub: member.id,
        lineUid: member.lineUid,
        tokenType: 'liff',
        exp: expiresAtSeconds,
      },
      {
        secret: this.configService.get('liffJwt', { infer: true }).secret,
        audience: LIFF_JWT_AUDIENCE,
        issuer: LIFF_JWT_ISSUER,
      },
    );

    return {
      accessToken,
      expiresAt: new Date(expiresAtSeconds * 1_000).toISOString(),
      member,
    };
  }
}
