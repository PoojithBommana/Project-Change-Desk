import { connectDb } from './config/db';
import { getEnv } from './config/env';
import { logger } from './utils/logger';
import { app } from './app';

async function main() {
  const env = getEnv();
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }
  await connectDb();
  const server = app.listen(env.PORT, '0.0.0.0', () => {
    logger.info('api listening', { port: env.PORT });
  });
  server.requestTimeout = 120_000;
}

main().catch((error: unknown) => {
  logger.error('server failed to start', { message: error instanceof Error ? error.message : 'unknown' });
  process.exit(1);
});
