import mongoose, { type FilterQuery } from 'mongoose';
import type { Role } from '../constants';
import { Approval } from '../models/Approval';
import { ChangeComparison } from '../models/ChangeComparison';
import { DocumentVersion } from '../models/DocumentVersion';
import { DetectedChange } from '../models/DetectedChange';
import { Notification } from '../models/Notification';
import { Project } from '../models/Project';
import type { AuthUser } from '../types/auth';
import { AppError, isDuplicateKey } from '../utils/AppError';
import { escapeRegex, iso } from '../utils/text';
import { runInTransaction } from '../utils/transaction';
import { userNames } from './lookups';

interface ProjectInput {
  name: string;
  projectCode: string;
  description?: string;
}

function statusFor(role: Role, versionCount: number, pendingCount: number) {
  if (role === 'MARKETING' || role === 'SALES') return versionCount > 0 ? 'Active' : 'Draft';
  if (pendingCount > 0) return 'In review';
  if (versionCount > 0) return 'Active';
  return 'Draft';
}

async function metrics(organisationId: string, projectIds: string[]) {
  if (!projectIds.length) return new Map<string, { versions: number; latest: string | null; pending: number }>();
  const scope = {
    organisationId: new mongoose.Types.ObjectId(organisationId),
    projectId: { $in: projectIds.map((id) => new mongoose.Types.ObjectId(id)) },
  };
  const [versions, pending] = await Promise.all([
    DocumentVersion.aggregate<{ _id: { toString(): string }; count: number; latest: Date }>([
      { $match: scope },
      { $group: { _id: '$projectId', count: { $sum: 1 }, latest: { $max: '$uploadedAt' } } },
    ]),
    DetectedChange.aggregate<{ _id: { toString(): string }; count: number }>([
      { $match: { ...scope, status: 'PENDING' } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
  ]);
  const map = new Map<string, { versions: number; latest: string | null; pending: number }>();
  for (const id of projectIds) map.set(id.toString(), { versions: 0, latest: null, pending: 0 });
  for (const row of versions) {
    const current = map.get(row._id.toString());
    if (current) {
      current.versions = row.count;
      current.latest = row.latest ? iso(row.latest) : null;
    }
  }
  for (const row of pending) {
    const current = map.get(row._id.toString());
    if (current) current.pending = row.count;
  }
  return map;
}

function present(
  project: {
    _id: { toString(): string };
    name: string;
    projectCode: string;
    description: string;
    createdBy: { toString(): string };
    createdAt: Date;
    updatedAt: Date;
  },
  role: Role,
  names: Map<string, string>,
  stats: { versions: number; latest: string | null; pending: number },
) {
  return {
    id: project._id.toString(),
    name: project.name,
    projectCode: project.projectCode,
    description: project.description,
    createdBy: { id: project.createdBy.toString(), name: names.get(project.createdBy.toString()) ?? 'Unknown' },
    createdAt: iso(project.createdAt),
    updatedAt: iso(project.updatedAt),
    versionCount: stats.versions,
    latestUploadAt: stats.latest,
    pendingChangeCount: role === 'MARKETING' || role === 'SALES' ? 0 : stats.pending,
    status: statusFor(role, stats.versions, stats.pending),
  };
}

export async function listProjects(user: AuthUser, search?: string) {
  const filter: FilterQuery<typeof Project> = { organisationId: user.organisationId };
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: expression }, { projectCode: expression }];
  }
  const projects = await Project.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
  const ids = projects.map((project) => project._id.toString());
  const [names, stats] = await Promise.all([
    userNames(user.organisationId, projects.map((project) => project.createdBy.toString())),
    metrics(user.organisationId, ids),
  ]);
  return projects.map((project) => present(project, user.role, names, stats.get(project._id.toString()) ?? { versions: 0, latest: null, pending: 0 }));
}

export async function getProject(user: AuthUser, projectId: string) {
  const project = await Project.findOne({ _id: projectId, organisationId: user.organisationId }).lean();
  if (!project) throw new AppError(404, 'Project not found');
  const [names, stats] = await Promise.all([
    userNames(user.organisationId, [project.createdBy.toString()]),
    metrics(user.organisationId, [project._id.toString()]),
  ]);
  return present(project, user.role, names, stats.get(project._id.toString()) ?? { versions: 0, latest: null, pending: 0 });
}

export async function createProject(user: AuthUser, input: ProjectInput) {
  try {
    const project = await Project.create({
      name: input.name,
      projectCode: input.projectCode,
      description: input.description ?? '',
      organisationId: user.organisationId,
      createdBy: user.id,
    });
    return getProject(user, project._id.toString());
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, 'A project with that code already exists');
    throw error;
  }
}

export async function updateProject(user: AuthUser, projectId: string, input: Partial<ProjectInput>) {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: projectId, organisationId: user.organisationId },
      { $set: input },
      { new: true },
    );
    if (!project) throw new AppError(404, 'Project not found');
    return getProject(user, projectId);
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, 'A project with that code already exists');
    throw error;
  }
}

export async function deleteProject(user: AuthUser, projectId: string) {
  const project = await Project.findOne({ _id: projectId, organisationId: user.organisationId }).select('_id');
  if (!project) throw new AppError(404, 'Project not found');
  const scope = { organisationId: user.organisationId, projectId };
  await runInTransaction(async (session) => {
    await Notification.deleteMany(scope).session(session);
    await Approval.deleteMany(scope).session(session);
    await DetectedChange.deleteMany(scope).session(session);
    await ChangeComparison.deleteMany(scope).session(session);
    await DocumentVersion.deleteMany(scope).session(session);
    await Project.deleteOne({ _id: projectId, organisationId: user.organisationId }).session(session);
  });
  return { id: projectId };
}

export async function requireProject(organisationId: string, projectId: string) {
  const project = await Project.findOne({ _id: projectId, organisationId });
  if (!project) throw new AppError(404, 'Project not found');
  return project;
}
