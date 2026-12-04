import type { NextFunction, Request, Response } from 'express';

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<void>;

function isTransientDatabaseError(error: unknown) {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /MongoNetworkError|MongoServerSelectionError|PoolCleared|SSL routines|tlsv1 alert|ECONNRESET|ETIMEDOUT|socket hang up|topology/i.test(message);
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function asyncHandler(fn: AsyncRoute) {
  return (req: Request, res: Response, next: NextFunction) => {
    const run = async () => {
      const attempts = req.method === 'GET' || req.originalUrl.startsWith('/api/auth/') ? 3 : 1;
      for (let attempt = 0; attempt < attempts; attempt += 1) {
        try {
          await fn(req, res, next);
          return;
        } catch (error) {
          const canRetry = !res.headersSent && isTransientDatabaseError(error) && attempt < attempts - 1;
          if (!canRetry) throw error;
          await wait(300 * (attempt + 1));
        }
      }
    };
    run().catch(next);
  };
}
