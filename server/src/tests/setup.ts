import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { afterEach, beforeAll } from 'vitest';

beforeAll(async () => {
  if (mongoose.connection.readyState === 1) return;
  const uri = fs.readFileSync(path.resolve(process.cwd(), '.tmp', 'mongo-uri.txt'), 'utf8').trim();
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});
