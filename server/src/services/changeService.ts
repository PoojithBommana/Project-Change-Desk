import type { ClientSession, FilterQuery } from 'mongoose';
import type { Decision, Department } from '../constants';
import { Approval } from '../models/Approval';
import { DetectedChange } from '../models/DetectedChange';
import { Notification } from '../models/Notification';
import { Organisation } from '../models/Organisation';
import { Project } from '../models/Project';
import { User } from '../models/User';
import type { AuthUser } from '../types/auth';
import { AppError } from '../utils/AppError';
import { escapeRegex, iso } from '../utils/text';
import { runInTransaction } from '../utils/transaction';
import { departmentsFor, departmentQuery, relevantTo } from './departmentRelevance';
import { describeLikelyEffect } from './likelyEffect';
import { projectSummaries, userNames } from './lookups';

interface ChangeQuery {
  projectId?: string;
  department?: Department;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';
  q?: string;
}

type ChangeLean = {
  _id: { toString(): string };
  comparisonId: { toString(): string };
  projectId: { toString(): string };
  organisationId: { toString(): string };
  fieldName: string;
  oldValue: string;
  newValue: string;
  oldEvidence: string;
  newEvidence: string;
  affectedDepartments: Department[];
  suggestedAction: string;
  likelyEffect?: string;
  impactType: 'EXPLICIT' | 'INFERRED' | 'UNCERTAIN';
  confidence: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: Date;
};

function canView(user: AuthUser, change: { status: string; fieldName: string; affectedDepartments: string[] }) {
  if (user.role === 'DESIGNER' || user.role === 'REVIEWER') return true;
  if (user.role === 'MARKETING' || user.role === 'SALES') {
    return change.status === 'APPROVED' && relevantTo(user.role, change);
  }
  return false;
}

async function latestApprovals(organisationId: string, changeIds: string[]) {
  if (!changeIds.length) return new Map<string, { id: string; decision: string; comment: string; decidedAt: string; reviewerName: string }>();
  const approvals = await Approval.find({ organisationId, detectedChangeId: { $in: changeIds } }).sort({ decidedAt: -1 }).lean();
  const names = await userNames(organisationId, approvals.map((approval) => approval.reviewerId.toString()));
  const map = new Map<string, { id: string; decision: string; comment: string; decidedAt: string; reviewerName: string }>();
  for (const approval of approvals) {
    const key = approval.detectedChangeId.toString();
    if (map.has(key)) continue;
    map.set(key, {
      id: approval._id.toString(),
      decision: approval.decision,
      comment: approval.comment,
      decidedAt: iso(approval.decidedAt),
      reviewerName: names.get(approval.reviewerId.toString()) ?? 'Reviewer',
    });
  }
  return map;
}

async function presentMany(user: AuthUser, changes: ChangeLean[]) {
  const [projects, approvals] = await Promise.all([
    projectSummaries(user.organisationId, changes.map((change) => change.projectId.toString())),
    latestApprovals(user.organisationId, changes.map((change) => change._id.toString())),
  ]);
  return changes.map((change) => ({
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
    project: projects.get(change.projectId.toString()) ?? null,
    approval: approvals.get(change._id.toString()) ?? null,
  }));
}

function visibilityFilter(user: AuthUser, query: ChangeQuery, approvedOnly: boolean): FilterQuery<ChangeLean> {
  const filter: FilterQuery<ChangeLean> = { organisationId: user.organisationId };
  if (approvedOnly) filter.status = 'APPROVED';
  else if (!query.status || query.status === 'PENDING') filter.status = 'PENDING';
  else if (query.status !== 'ALL') filter.status = query.status;

  const and: FilterQuery<ChangeLean>[] = [];
  if (user.role === 'MARKETING' || user.role === 'SALES') and.push(departmentQuery(user.role));
  else if (query.department) filter.affectedDepartments = query.department;
  if (query.projectId) filter.projectId = query.projectId;
  if (query.q) {
    const expression = new RegExp(escapeRegex(query.q), 'i');
    and.push({ $or: [{ fieldName: expression }, { newValue: expression }, { oldValue: expression }, { suggestedAction: expression }] });
  }
  if (and.length === 1) Object.assign(filter, and[0]);
  else if (and.length > 1) filter.$and = and;
  return filter;
}

export async function listPending(user: AuthUser, query: ChangeQuery) {
  const scoped = user.role === 'DESIGNER' ? { ...query, status: 'PENDING' as const } : query;
  const changes = await DetectedChange.find(visibilityFilter(user, scoped, false)).sort({ createdAt: -1 }).limit(100).lean();
  return presentMany(user, changes as ChangeLean[]);
}

export async function listApproved(user: AuthUser, query: ChangeQuery) {
  const changes = await DetectedChange.find(visibilityFilter(user, { ...query, status: 'APPROVED' }, true))
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  return presentMany(user, changes as ChangeLean[]);
}

export async function getChange(user: AuthUser, changeId: string) {
  const change = await DetectedChange.findOne({ _id: changeId, organisationId: user.organisationId }).lean();
  if (!change || !canView(user, change)) throw new AppError(404, 'Change not found');
  const [presented] = await presentMany(user, [change as ChangeLean]);
  return presented;
}

export async function changeHistory(user: AuthUser, changeId: string) {
  const change = await DetectedChange.findOne({ _id: changeId, organisationId: user.organisationId }).lean();
  if (!change || !canView(user, change)) throw new AppError(404, 'Change not found');
  const approvals = await Approval.find({ organisationId: user.organisationId, detectedChangeId: changeId }).sort({ decidedAt: -1 }).lean();
  const names = await userNames(user.organisationId, approvals.map((approval) => approval.reviewerId.toString()));
  return approvals.map((approval) => ({
    id: approval._id.toString(),
    decision: approval.decision,
    comment: approval.comment,
    decidedAt: iso(approval.decidedAt),
    reviewer: { id: approval.reviewerId.toString(), name: names.get(approval.reviewerId.toString()) ?? 'Reviewer' },
  }));
}

async function notifyDepartments(change: ChangeLean, session: ClientSession) {
  const project = await Project.findOne({ _id: change.projectId, organisationId: change.organisationId }).session(session);
  const departments = departmentsFor(change);
  const recipients = await User.find({
    organisationId: change.organisationId,
    isActive: true,
    role: { $in: departments },
  }).session(session);

  const title = `Approved change: ${change.fieldName}`;
  const message = `${project?.name ?? 'A project'}: ${change.fieldName} changed from "${change.oldValue}" to "${change.newValue}". ${change.suggestedAction}`;
  const documents: Array<Record<string, unknown>> = [];

  for (const department of departments) {
    const matches = recipients.filter((user) => user.role === department);
    if (!matches.length) {
      documents.push({
        organisationId: change.organisationId,
        userId: null,
        targetDepartment: department,
        projectId: change.projectId,
        detectedChangeId: change._id,
        title,
        message,
        isRead: false,
      });
      continue;
    }
    for (const recipient of matches) {
      documents.push({
        organisationId: change.organisationId,
        userId: recipient._id,
        targetDepartment: department,
        projectId: change.projectId,
        detectedChangeId: change._id,
        title,
        message,
        isRead: false,
      });
    }
  }

  const designers = await User.find({
    organisationId: change.organisationId,
    isActive: true,
    role: 'DESIGNER',
  }).session(session);
  const designerMessage = `${project?.name ?? 'A project'}: a reviewer approved ${change.fieldName}, from "${change.oldValue}" to "${change.newValue}".`;
  for (const designer of designers) {
    documents.push({
      organisationId: change.organisationId,
      userId: designer._id,
      projectId: change.projectId,
      detectedChangeId: change._id,
      title: `Reviewer approved: ${change.fieldName}`,
      message: designerMessage,
      isRead: false,
    });
  }

  if (documents.length) await Notification.insertMany(documents, { session });
}

export async function decideChange(user: AuthUser, changeId: string, decision: Decision, comment: string) {
  await runInTransaction(async (session) => {
    const change = await DetectedChange.findOne({ _id: changeId, organisationId: user.organisationId }).session(session);
    if (!change) throw new AppError(404, 'Change not found');
    if (change.status !== 'PENDING') throw new AppError(409, 'This change has already been reviewed');

    const organisation = await Organisation.findById(user.organisationId).session(session);
    if (!organisation) throw new AppError(404, 'Organisation not found');
    if (decision === 'REJECTED' && organisation.approvalSettings.requireCommentOnReject && !comment.trim()) {
      throw new AppError(400, 'A comment is required to reject a change');
    }

    await Approval.create(
      [
        {
          detectedChangeId: change._id,
          projectId: change.projectId,
          organisationId: change.organisationId,
          reviewerId: user.id,
          decision,
          comment: comment.trim(),
          decidedAt: new Date(),
        },
      ],
      { session },
    );

    change.status = decision;
    await change.save({ session });

    if (decision === 'APPROVED' && organisation.approvalSettings.notifyDepartmentsOnApproval) {
      await notifyDepartments(change as unknown as ChangeLean, session);
    }
  });

  return getChange(user, changeId);
}
