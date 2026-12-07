import { Request } from 'express';

export const LIFF_JWT_AUDIENCE = 'bl-liff';
export const LIFF_JWT_ISSUER = 'bl-api';

export interface VerifiedLineIdToken {
  sub: string;
  displayName: string;
  pictureUrl?: string;
  expiresAtEpochSeconds: number;
}

export interface LiffIdentity {
  memberId: string;
  lineUid: string;
  tokenType: 'liff';
}

export interface RequestWithLiffUser extends Request {
  liffUser?: LiffIdentity;
}
