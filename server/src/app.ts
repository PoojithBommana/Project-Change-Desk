import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getEnv } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { apiRouter } from './routes';
import { AppError } from './utils/AppError';

export function createApp() {
  const env = getEnv();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  const allowedOrigins = new Set(
    [env.CLIENT_URL, 'https://project-change-desk.vercel.app', 'http://localhost:5173', 'http://127.0.0.1:5173']
      .flatMap((value) => value.split(','))
      .map((value) => value.trim())
      .filter(Boolean),
  );
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);
  app.use('/api', apiRouter);
  app.use((_req, _res, next) => next(new AppError(404, 'Route not found')));
  app.use(errorHandler);
  return app;
}

export const app = createApp();
