import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/AppError';

type Source = 'body' | 'query' | 'params';

export function validate(schema: ZodType, source: Source = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      next(new AppError(400, 'Validation failed', parsed.error.flatten()));
      return;
    }
    if (source === 'body') {
      req.body = parsed.data;
    } else {
      Object.defineProperty(req, source, {
        value: parsed.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    next();
  };
}
