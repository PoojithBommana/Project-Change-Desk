import mongoose from 'mongoose';
import { connectDb } from '../config/db';
import { getEnv } from '../config/env';
import { Approval } from '../models/Approval';
import { ChangeComparison } from '../models/ChangeComparison';
import { DetectedChange } from '../models/DetectedChange';
import { Notification } from '../models/Notification';
import { logger } from '../utils/logger';

async function main() {
  const env = getEnv();
  if (env.NODE_ENV === 'production' && process.env.SEED_CONFIRM !== 'yes') {
    throw new Error('Refusing to reset reviews in production without SEED_CONFIRM=yes');
  }
  await connectDb();
  const [comparisons, changes, approvals, notifications] = await Promise.all([
    ChangeComparison.deleteMany({}),
    DetectedChange.deleteMany({}),
    Approval.deleteMany({}),
    Notification.deleteMany({}),
  ]);
  logger.info('review data cleared', {
    comparisons: comparisons.deletedCount,
    changes: changes.deletedCount,
    approvals: approvals.deletedCount,
    notifications: notifications.deletedCount,
  });
  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  logger.error('reset failed', { message: error instanceof Error ? error.message : 'unknown' });
  process.exit(1);
});
