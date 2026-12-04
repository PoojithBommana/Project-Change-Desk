import type { Response } from 'express';

export function sendData<T>(res: Response, data: T, status = 200, meta?: Record<string, unknown>) {
  res.status(status).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  });
}
