import { Router } from 'express';
import { listNotificationsController, markReadController } from '../controllers/notificationController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { notificationParamSchema, notificationQuerySchema } from '../validators/schemas';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);
notificationRouter.get('/', validate(notificationQuerySchema, 'query'), asyncHandler(listNotificationsController));
notificationRouter.patch(
  '/:notificationId/read',
  validate(notificationParamSchema, 'params'),
  asyncHandler(markReadController),
);
