import mongoose from 'mongoose';
import type { ComparisonEngine } from '../constants';
import { getEnv } from '../config/env';
import { ChangeComparison } from '../models/ChangeComparison';
import { DetectedChange } from '../models/DetectedChange';
import { DocumentVersion } from '../models/DocumentVersion';
import type { AuthUser } from '../types/auth';
import { AppError, isDuplicateKey } from '../utils/AppError';
import { logger } from '../utils/logger';
import { iso } from '../utils/text';
import { runInTransaction } from '../utils/transaction';
import { validateAiChanges, type ValidatedChange } from './aiValidation';
import { describeLikelyEffect } from './likelyEffect';
import { buildDevelopmentDiff } from './developmentDiff';
import { userNames } from './lookups';
import { requestComparisonFromModel } from './openaiService';
import { requireProject } from './projectService';

const STALE_MS = 2 * 60 * 1000;

async function loadVersions(organisationId: string, projectId: string, oldVersionId: string, newVersionId: string) {
  const [oldVersion, newVersion] = await Promise.all([
    DocumentVersion.findOne({ _id: oldVersionId, projectId, organisationId }),
    DocumentVersion.findOne({ _id: newVersionId, projectId, organisationId }),
  ]);
  if (!oldVersion || !newVersion) throw new AppError(404, 'Document version not found');
  if (oldVersion.versionNumber >= newVersion.versionNumber) {
    throw new AppError(400, 'Select an older version and a newer version');
  }
  return { oldVersion, newVersion };
}

function presentChange(change: {
  _id: { toString(): string };
  comparisonId: { toString(): string };
  projectId: { toString(): string };
  fieldName: string;
  oldValue: string;
  newValue: string;
  oldEvidence: string;
  newEvidence: string;
  affectedDepartments: string[];
  suggestedAction: string;
  likelyEffect?: string;
  impactType: string;
  confidence: number;
  status: string;
  createdAt: Date;
}) {
  return {
    id: change._id.toString(),
    comparisonId: change.comparisonId.toString(),
    projectId: change.projectId.toString(),
    fieldName: change.fieldName,
    oldValue: change.oldValue,
    newValue: change.newValue,
    oldEvidence: change.oldEvidence,
    newEvidence: change.newEvidence,
    affectedDepartments: change.affectedDepartments,
    suggestedAction: change.suggestedAction,
    likelyEffect: change.likelyEffect?.trim() || describeLikelyEffect(change.fieldName, change.oldValue, change.newValue),
    impactType: change.impactType,
    confidence: change.confidence,
    status: change.status,
    createdAt: iso(change.createdAt),
  };
}

async function presentComparison(organisationId: string, comparisonId: string) {
  const comparison = await ChangeComparison.findOne({ _id: comparisonId, organisationId }).lean();
  if (!comparison) throw new AppError(404, 'Comparison not found');
  const [project, oldVersion, newVersion, changes] = await Promise.all([
    requireProject(organisationId, comparison.projectId.toString()),
    DocumentVersion.findOne({ _id: comparison.oldVersionId, organisationId, projectId: comparison.projectId }).lean(),
    DocumentVersion.findOne({ _id: comparison.newVersionId, organisationId, projectId: comparison.projectId }).lean(),
    DetectedChange.find({ comparisonId, organisationId }).sort({ createdAt: 1 }).lean(),
  ]);
  if (!oldVersion || !newVersion) throw new AppError(404, 'Document version not found');
  const uploaders = await userNames(organisationId, [oldVersion.uploadedBy.toString(), newVersion.uploadedBy.toString()]);

  const versionView = (version: typeof oldVersion) => ({
    id: version._id.toString(),
    versionNumber: version.versionNumber,
    originalFileName: version.originalFileName,
    uploadedAt: iso(version.uploadedAt),
    uploadedBy: { id: version.uploadedBy.toString(), name: uploaders.get(version.uploadedBy.toString()) ?? 'Unknown' },
    originalContent: version.originalContent,
  });

  return {
    id: comparison._id.toString(),
    projectId: comparison.projectId.toString(),
    status: comparison.status,
    engine: comparison.engine,
    errorMessage: comparison.errorMessage,
    createdAt: iso(comparison.createdAt),
    updatedAt: iso(comparison.updatedAt),
    project: { id: project._id.toString(), name: project.name, projectCode: project.projectCode },
    oldVersion: versionView(oldVersion),
    newVersion: versionView(newVersion),
    changes: changes.map(presentChange),
  };
}

async function produceChanges(input: {
  oldText: string;
  newText: string;
  projectName: string;
  projectCode: string;
  description: string;
}): Promise<{ changes: ValidatedChange[]; engine: ComparisonEngine }> {
  const env = getEnv();
  if (!env.OPENAI_API_KEY) {
    if (env.NODE_ENV !== 'development') {
      throw new AppError(503, 'OPENAI_API_KEY is not configured on the server');
    }
    logger.warn('OPENAI_API_KEY is empty; recording a development line diff');
    const raw = buildDevelopmentDiff(input.oldText, input.newText);
    return { changes: validateAiChanges(raw, input.oldText, input.newText), engine: 'DEVELOPMENT_DIFF' };
  }
  const raw = await requestComparisonFromModel(input);
  return { changes: validateAiChanges(raw, input.oldText, input.newText), engine: 'MODEL' };
}

async function markFailed(comparisonId: string, organisationId: string, message: string) {
  await ChangeComparison.updateOne(
    { _id: comparisonId, organisationId },
    { $set: { status: 'FAILED', errorMessage: message } },
  );
}

async function executeComparison(comparisonId: string, organisationId: string) {
  const staleBefore = new Date(Date.now() - STALE_MS);
  const locked = await ChangeComparison.findOneAndUpdate(
    {
      _id: comparisonId,
      organisationId,
      $or: [{ status: { $in: ['PENDING', 'FAILED'] } }, { status: 'PROCESSING', updatedAt: { $lt: staleBefore } }],
    },
    { $set: { status: 'PROCESSING', errorMessage: null } },
    { new: true },
  );
  if (!locked) return;

  try {
    const project = await requireProject(organisationId, locked.projectId.toString());
    const { oldVersion, newVersion } = await loadVersions(
      organisationId,
      locked.projectId.toString(),
      locked.oldVersionId.toString(),
      locked.newVersionId.toString(),
    );
    const produced = await produceChanges({
      oldText: oldVersion.originalContent,
      newText: newVersion.originalContent,
      projectName: project.name,
      projectCode: project.projectCode,
      description: project.description,
    });

    await runInTransaction(async (session) => {
      await DetectedChange.deleteMany({ comparisonId, organisationId, status: 'PENDING' }).session(session);
      if (produced.changes.length) {
        await DetectedChange.insertMany(
          produced.changes.map((change) => ({
            ...change,
            comparisonId,
            projectId: locked.projectId,
            organisationId,
            status: 'PENDING',
          })),
          { session },
        );
      }
      await ChangeComparison.updateOne(
        { _id: comparisonId, organisationId },
        { $set: { status: 'COMPLETED', engine: produced.engine, errorMessage: null } },
      ).session(session);
    });
  } catch (error) {
    const message = error instanceof AppError ? error.message : 'The comparison could not be completed';
    logger.error('comparison failed', { comparisonId, organisationId, message });
    await markFailed(comparisonId, organisationId, message);
  }
}

export async function startComparison(user: AuthUser, projectId: string, oldVersionId: string, newVersionId: string) {
  const project = await requireProject(user.organisationId, projectId);
  await loadVersions(user.organisationId, projectId, oldVersionId, newVersionId);

  let created = false;
  let comparison = await ChangeComparison.findOne({
    organisationId: user.organisationId,
    projectId,
    oldVersionId,
    newVersionId,
  });

  if (!comparison) {
    try {
      comparison = await ChangeComparison.create({
        projectId,
        organisationId: user.organisationId,
        oldVersionId,
        newVersionId,
        status: 'PENDING',
        engine: 'MODEL',
        createdBy: user.id,
      });
      created = true;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      comparison = await ChangeComparison.findOne({
        organisationId: user.organisationId,
        projectId,
        oldVersionId,
        newVersionId,
      });
    }
  }

  if (!comparison) throw new AppError(500, 'The comparison could not be created');
  if (comparison.status !== 'COMPLETED') {
    await executeComparison(comparison._id.toString(), user.organisationId);
  }

  const view = await presentComparison(user.organisationId, comparison._id.toString());
  return { created, comparison: view, projectName: project.name };
}

export async function retryComparison(user: AuthUser, comparisonId: string) {
  const comparison = await ChangeComparison.findOne({ _id: comparisonId, organisationId: user.organisationId });
  if (!comparison) throw new AppError(404, 'Comparison not found');
  if (comparison.status === 'COMPLETED') throw new AppError(409, 'This comparison is already complete');
  await executeComparison(comparisonId, user.organisationId);
  const current = await ChangeComparison.findOne({ _id: comparisonId, organisationId: user.organisationId });
  if (current?.status === 'PROCESSING') {
    throw new AppError(409, 'This comparison is already running');
  }
  return presentComparison(user.organisationId, comparisonId);
}

export async function getComparison(user: AuthUser, comparisonId: string) {
  if (user.role === 'MARKETING' || user.role === 'SALES') {
    throw new AppError(403, 'Comparisons are restricted to design and review');
  }
  const exists = await ChangeComparison.findOne({ _id: comparisonId, organisationId: user.organisationId }).select('_id');
  if (!exists) throw new AppError(404, 'Comparison not found');
  return presentComparison(user.organisationId, comparisonId);
}

export async function listComparisons(user: AuthUser, projectId: string) {
  if (user.role === 'MARKETING' || user.role === 'SALES') {
    throw new AppError(403, 'Comparisons are restricted to design and review');
  }
  await requireProject(user.organisationId, projectId);
  const comparisons = await ChangeComparison.find({ organisationId: user.organisationId, projectId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  const versionIds = comparisons.flatMap((comparison) => [comparison.oldVersionId.toString(), comparison.newVersionId.toString()]);
  const versions = await DocumentVersion.find({
    organisationId: user.organisationId,
    projectId,
    _id: { $in: versionIds },
  })
    .select('versionNumber')
    .lean();
  const numbers = new Map(versions.map((version) => [version._id.toString(), version.versionNumber]));
  const counts = await DetectedChange.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
    {
      $match: {
        organisationId: new mongoose.Types.ObjectId(user.organisationId),
        projectId: new mongoose.Types.ObjectId(projectId),
        comparisonId: { $in: comparisons.map((comparison) => comparison._id) },
      },
    },
    { $group: { _id: '$comparisonId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((row) => [row._id.toString(), row.count]));

  return comparisons.map((comparison) => ({
    id: comparison._id.toString(),
    status: comparison.status,
    engine: comparison.engine,
    errorMessage: comparison.errorMessage,
    createdAt: iso(comparison.createdAt),
    oldVersionNumber: numbers.get(comparison.oldVersionId.toString()) ?? null,
    newVersionNumber: numbers.get(comparison.newVersionId.toString()) ?? null,
    changeCount: countMap.get(comparison._id.toString()) ?? 0,
  }));
}
