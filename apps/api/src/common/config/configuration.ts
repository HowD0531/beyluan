export interface AppConfig {
  nodeEnv: string;
  port: number;
  liffJwt: {
    secret: string;
  };
  lineLogin: {
    channelId: string;
    authBypass: boolean;
  };
}

function getLiffJwtSecret(): string {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const configured = process.env.LIFF_JWT_SECRET?.trim();

  if (nodeEnv === 'production' && !configured) {
    throw new Error('LIFF_JWT_SECRET is required in production');
  }

  return configured || 'development-only-liff-jwt-secret';
}

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3001', 10),
  liffJwt: {
    secret: getLiffJwtSecret(),
  },
  lineLogin: {
    channelId: process.env.LINE_LOGIN_CHANNEL_ID?.trim() ?? '',
    authBypass: process.env.LIFF_AUTH_BYPASS === 'true',
  },
});
