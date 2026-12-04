import type { FilterQuery } from 'mongoose';
import { Notification } from '../models/Notification';
import type { AuthUser } from '../types/auth';
import { AppError } from '../utils/AppError';
import { iso } from '../utils/text';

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
