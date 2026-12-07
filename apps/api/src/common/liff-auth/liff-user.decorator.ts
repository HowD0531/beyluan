import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { LiffIdentity, RequestWithLiffUser } from './liff-auth.types';

export const CurrentLiffUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): LiffIdentity => {
    const request = context.switchToHttp().getRequest<RequestWithLiffUser>();
    if (!request.liffUser) {
      throw new UnauthorizedException('LIFF user is not authenticated');
    }

    return request.liffUser;
  },
);

export const OptionalCurrentLiffUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): LiffIdentity | undefined => {
    const request = context.switchToHttp().getRequest<RequestWithLiffUser>();
    return request.liffUser;
  },
);
