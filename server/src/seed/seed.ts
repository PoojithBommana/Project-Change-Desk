import bcrypt from 'bcrypt';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDb } from '../config/db';
import { getEnv } from '../config/env';
import { DocumentVersion } from '../models/DocumentVersion';
import { Organisation } from '../models/Organisation';
import { Project } from '../models/Project';
import { User } from '../models/User';
import { logger } from '../utils/logger';

const DEMO_PASSWORD = 'Demo@123';

function readSample(name: string) {
  const candidates = [
    path.resolve(__dirname, '../../../sample-documents', name),
    path.resolve(__dirname, '../../sample-documents', name),
    path.resolve(process.cwd(), '../sample-documents', name),
    path.resolve(process.cwd(), 'sample-documents', name),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return fs.readFileSync(candidate, 'utf8').replace(/^\uFEFF/, '').trim();
  }
  throw new Error(`Missing sample document ${name}`);
}

async function upsertVersion(input: {
  organisationId: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  versionNumber: number;
  fileName: string;
  content: string;
}) {
  const existing = await DocumentVersion.findOne({
    organisationId: input.organisationId,
    projectId: input.projectId,
    versionNumber: input.versionNumber,
  });
  if (existing) return existing;
  return DocumentVersion.create({
    projectId: input.projectId,
    organisationId: input.organisationId,
    versionNumber: input.versionNumber,
    originalFileName: input.fileName,
    mimeType: 'text/plain',
    originalContent: input.content,
    uploadedBy: input.uploadedBy,
    uploadedAt: new Date(),
    processingStatus: 'EXTRACTED',
  });
}

async function main() {
  const env = getEnv();
  if (env.NODE_ENV === 'production' && process.env.SEED_CONFIRM !== 'yes') {
    throw new Error('Refusing to seed production without SEED_CONFIRM=yes');
  }
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  await connectDb();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const alpha = await Organisation.findOneAndUpdate(
    { slug: 'alpha' },
    {
      name: 'Organisation Alpha',
      slug: 'alpha',
      logo: '',
      primaryColor: '#0E2744',
      approvalSettings: { requireCommentOnReject: true, notifyDepartmentsOnApproval: true },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const beta = await Organisation.findOneAndUpdate(
    { slug: 'beta' },
    {
      name: 'Organisation Beta',
      slug: 'beta',
      logo: '',
      primaryColor: '#1F4D3A',
      approvalSettings: { requireCommentOnReject: true, notifyDepartmentsOnApproval: true },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const accounts = [
    { name: 'Alpha Designer', email: 'alpha.designer@example.com', role: 'DESIGNER' as const, organisationId: alpha._id },
    { name: 'Alpha Reviewer', email: 'alpha.reviewer@example.com', role: 'REVIEWER' as const, organisationId: alpha._id },
    { name: 'Alpha Marketing', email: 'alpha.marketing@example.com', role: 'MARKETING' as const, organisationId: alpha._id },
    { name: 'Beta Reviewer', email: 'beta.reviewer@example.com', role: 'REVIEWER' as const, organisationId: beta._id },
  ];

  const users = new Map<string, mongoose.Types.ObjectId>();
  for (const account of accounts) {
    const user = await User.findOneAndUpdate(
      { email: account.email },
      { ...account, passwordHash, isActive: true },
      { upsert: true, new: true },
    );
    users.set(account.email, user._id);
  }

  const designerId = users.get('alpha.designer@example.com');
  const betaReviewerId = users.get('beta.reviewer@example.com');
  if (!designerId || !betaReviewerId) throw new Error('Seed users were not created');

  const cedar = await Project.findOneAndUpdate(
    { organisationId: alpha._id, projectCode: 'CH-001' },
    {
      name: 'Cedar Heights',
      projectCode: 'CH-001',
      description: 'A fictional residential development used to demonstrate controlled brief changes.',
      organisationId: alpha._id,
      createdBy: designerId,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const maple = await Project.findOneAndUpdate(
    { organisationId: beta._id, projectCode: 'MC-001' },
    {
      name: 'Maple Court',
      projectCode: 'MC-001',
      description: 'A fictional courtyard residence used to demonstrate organisation isolation.',
      organisationId: beta._id,
      createdBy: betaReviewerId,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  await upsertVersion({
    organisationId: alpha._id,
    projectId: cedar._id,
    uploadedBy: designerId,
    versionNumber: 1,
    fileName: 'alpha-v1.txt',
    content: readSample('alpha-v1.txt'),
  });
  await upsertVersion({
    organisationId: alpha._id,
    projectId: cedar._id,
    uploadedBy: designerId,
    versionNumber: 2,
    fileName: 'alpha-v2.txt',
    content: readSample('alpha-v2.txt'),
  });
  await upsertVersion({
    organisationId: beta._id,
    projectId: maple._id,
    uploadedBy: betaReviewerId,
    versionNumber: 1,
    fileName: 'beta-v1.txt',
    content: readSample('beta-v1.txt'),
  });
  await upsertVersion({
    organisationId: beta._id,
    projectId: maple._id,
    uploadedBy: betaReviewerId,
    versionNumber: 2,
    fileName: 'beta-v2.txt',
    content: readSample('beta-v2.txt'),
  });
  await upsertVersion({
    organisationId: beta._id,
    projectId: maple._id,
    uploadedBy: betaReviewerId,
    versionNumber: 3,
    fileName: 'beta-v3.txt',
    content: readSample('beta-v3.txt'),
  });

  logger.info('seed complete', { organisations: [alpha.slug, beta.slug] });
  console.log(`Development-only credentials. These are not for production.
Passwords are stored only as bcrypt hashes.

alpha.designer@example.com / ${DEMO_PASSWORD}
alpha.reviewer@example.com / ${DEMO_PASSWORD}
alpha.marketing@example.com / ${DEMO_PASSWORD}
beta.reviewer@example.com / ${DEMO_PASSWORD}`);

  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  logger.error('seed failed', { message: error instanceof Error ? error.message : 'unknown' });
  process.exit(1);
});
