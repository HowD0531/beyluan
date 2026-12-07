import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Request } from 'express';
import { map, Observable } from 'rxjs';

/** 所有回應統一包成 `{ data }`，前端 lib/api.ts 對應解包。 */
@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();

    if (request.method === 'OPTIONS' || request.url.startsWith('/docs')) {
      return next.handle();
    }

    return next
      .handle()
      .pipe(map((data) => (data instanceof StreamableFile ? data : { data: data ?? null })));
  }
}
