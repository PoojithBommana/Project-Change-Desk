import mongoose from 'mongoose';
import { getEnv } from './env';
import { logger } from '../utils/logger';

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function connectDb() {
  const uri = getEnv().MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is required');
  }
  mongoose.set('strictQuery', true);
  mongoose.connection.on('error', (error: Error) => {
    logger.error('database connection error', { message: error.message });
  });

  const options = {
    family: 4 as const,
    maxPoolSize: 10,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 8_000,
    socketTimeoutMS: 45_000,
    retryReads: true,
    retryWrites: true,
  };

  let lastError: unknown;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await mongoose.connect(uri, options);
      logger.info('database connected');
      return;
    } catch (error) {
      lastError = error;
      logger.error('database connection failed', {
        attempt: attempt + 1,
        message: error instanceof Error ? error.message : 'unknown',
      });
      await mongoose.disconnect().catch(() => undefined);
      await wait(800 * (attempt + 1));
    }
  }
  throw lastError;
}
