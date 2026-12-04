import { Router } from 'express';
import {
  approveController,
  approvedController,
  getChangeController,
  historyController,
  pendingController,
  rejectController,
} from '../controllers/changeController';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { changeParamSchema, changeQuerySchema, decisionSchema } from '../validators/schemas';

export const changeRouter = Router();

changeRouter.use(requireAuth);
changeRouter.get('/pending', requireRole('REVIEWER', 'DESIGNER'), validate(changeQuerySchema, 'query'), asyncHandler(pendingController));
changeRouter.get('/approved', validate(changeQuerySchema, 'query'), asyncHandler(approvedController));
changeRouter.get('/:changeId', validate(changeParamSchema, 'params'), asyncHandler(getChangeController));
changeRouter.post(
  '/:changeId/approve',
  requireRole('REVIEWER'),
  validate(changeParamSchema, 'params'),
  validate(decisionSchema),
  asyncHandler(approveController),
);
changeRouter.post(
  '/:changeId/reject',
  requireRole('REVIEWER'),
  validate(changeParamSchema, 'params'),
  validate(decisionSchema),
  asyncHandler(rejectController),
);
changeRouter.get('/:changeId/history', validate(changeParamSchema, 'params'), asyncHandler(historyController));
