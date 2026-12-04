import { Router } from 'express';
import { getOrganisationController, updateOrganisationController } from '../controllers/organisationController';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { settingsSchema } from '../validators/schemas';

export const organisationRouter = Router();

organisationRouter.use(requireAuth);
organisationRouter.get('/', asyncHandler(getOrganisationController));
organisationRouter.patch('/settings', requireRole('REVIEWER'), validate(settingsSchema), asyncHandler(updateOrganisationController));
