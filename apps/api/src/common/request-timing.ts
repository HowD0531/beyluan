import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

const context = new AsyncLocalStorage<string>();
const logger = new Logger('HttpTiming');
export const currentRequestId = () => context.getStore() ?? randomUUID();

export function requestTiming(_req: Request, res: Response, next: NextFunction) {
  const requestId = randomUUID();
  const start = performance.now();
  res.once('finish', () => {
    logger.log(
      `request=${requestId} status=${res.statusCode} httpDurationMs=${(performance.now() - start).toFixed(2)}`,
    );
  });
  context.run(requestId, next);
}
