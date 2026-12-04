import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { listNotifications, markNotificationRead } from '../services/notificationService';
import { sendData } from '../utils/respond';

export async function listNotificationsController(req: Request, res: Response) {
  const result = await listNotifications(getAuth(req), req.query.unread === 'true');
  sendData(res, result.items, 200, { unreadCount: result.unreadCount });
}

export async function markReadController(req: Request, res: Response) {
  sendData(res, await markNotificationRead(getAuth(req), req.params.notificationId));
}
