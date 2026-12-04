import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { AppError, isDuplicateKey } from '../utils/AppError';
import { logger } from '../utils/logger';

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({ success: false, message: 'Invalid id' });
    return;
  }

  if (isDuplicateKey(error)) {
    res.status(409).json({ success: false, message: 'That record already exists' });
    return;
  }

  const message = error instanceof Error ? error.message : 'Unexpected error';
  logger.error('unhandled error', { message, path: req.originalUrl, method: req.method });
  res.status(500).json({ success: false, message: 'Something went wrong' });
}
