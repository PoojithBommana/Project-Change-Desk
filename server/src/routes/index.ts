import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { authRouter } from './authRoutes';
import { changeRouter } from './changeRoutes';
import { comparisonRouter } from './comparisonRoutes';
import { notificationRouter } from './notificationRoutes';
import { organisationRouter } from './organisationRoutes';
import { projectRouter } from './projectRoutes';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});
apiRouter.get('/dashboard', requireAuth, asyncHandler(dashboardController));
apiRouter.use('/auth', authRouter);
apiRouter.use('/projects', projectRouter);
apiRouter.use('/comparisons', comparisonRouter);
apiRouter.use('/changes', changeRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/organisation', organisationRouter);
