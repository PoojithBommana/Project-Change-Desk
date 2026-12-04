import { Router } from 'express';
import { getComparisonController, retryComparisonController } from '../controllers/comparisonController';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { comparisonParamSchema } from '../validators/schemas';

export const comparisonRouter = Router();

comparisonRouter.use(requireAuth);
comparisonRouter.get('/:comparisonId', validate(comparisonParamSchema, 'params'), asyncHandler(getComparisonController));
comparisonRouter.post(
  '/:comparisonId/retry',
  requireRole('DESIGNER'),
  validate(comparisonParamSchema, 'params'),
  asyncHandler(retryComparisonController),
);
