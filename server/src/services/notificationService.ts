import type { FilterQuery } from 'mongoose';
import { DetectedChange } from '../models/DetectedChange';
import { Notification } from '../models/Notification';
import { Project } from '../models/Project';
import type { AuthUser } from '../types/auth';
import { AppError } from '../utils/AppError';
import { iso } from '../utils/text';
import { departmentQuery } from './departmentRelevance';

async function ensureApprovalNotices(user: AuthUser) {
  if (user.role !== 'MARKETING' && user.role !== 'SALES') return;
  const changes = await DetectedChange.find({
    organisationId: user.organisationId,
    status: 'APPROVED',
    ...departmentQuery(user.role),
  })
    .select('projectId fieldName oldValue newValue suggestedAction')
    .limit(100)
    .lean();
  if (!changes.length) return;

  const ids = changes.map((change) => change._id);
  const existing = await Notification.find({
    organisationId: user.organisationId,
    detectedChangeId: { $in: ids },
    $or: [{ userId: user.id }, { userId: null, targetDepartment: user.role }],
  })
    .select('detectedChangeId')
    .lean();
  const seen = new Set(existing.map((notice) => notice.detectedChangeId.toString()));
  const missing = changes.filter((change) => !seen.has(change._id.toString()));
  if (!missing.length) return;

  const projects = await Project.find({
    organisationId: user.organisationId,
    _id: { $in: missing.map((change) => change.projectId) },
  })
    .select('name')
    .lean();
  const names = new Map(projects.map((project) => [project._id.toString(), project.name]));
  await Notification.insertMany(
    missing.map((change) => ({
      organisationId: user.organisationId,
      userId: user.id,
      targetDepartment: user.role,
      projectId: change.projectId,
      detectedChangeId: change._id,
      title: `Approved change: ${change.fieldName}`,
      message: `${names.get(change.projectId.toString()) ?? 'A project'}: ${change.fieldName} changed from "${change.oldValue}" to "${change.newValue}". ${change.suggestedAction}`,
      isRead: false,
    })),
  );
}

function audience(user: AuthUser): FilterQuery<{ organisationId: string; userId?: string | null; targetDepartment?: string | null; isRead?: boolean }> {
  const clauses: FilterQuery<unknown>[] = [{ userId: user.id }];
  if (user.role === 'MARKETING' || user.role === 'SALES') {
    clauses.push({ userId: null, targetDepartment: user.role });
  }
  return { organisationId: user.organisationId, $or: clauses };
}

function present(notification: {
  _id: { toString(): string };
  projectId: { toString(): string };
  detectedChangeId: { toString(): string };
  title: string;
  message: string;
  isRead: boolean;
  targetDepartment?: string | null;
  createdAt: Date;
}) {
  return {
    id: notification._id.toString(),
    projectId: notification.projectId.toString(),
    detectedChangeId: notification.detectedChangeId.toString(),
    targetDepartment: notification.targetDepartment ?? null,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    createdAt: iso(notification.createdAt),
  };
}

export async function listNotifications(user: AuthUser, unreadOnly: boolean) {
  await ensureApprovalNotices(user);
  const filter = audience(user);
  if (unreadOnly) filter.isRead = false;
  const [items, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    Notification.countDocuments({ ...audience(user), isRead: false }),
  ]);
  return { items: items.map(present), unreadCount };
}

export async function markNotificationRead(user: AuthUser, notificationId: string) {
  const notification = await Notification.findOne({ _id: notificationId, ...audience(user) });
  if (!notification) throw new AppError(404, 'Notification not found');
  notification.isRead = true;
  await notification.save();
  return present(notification);
}
