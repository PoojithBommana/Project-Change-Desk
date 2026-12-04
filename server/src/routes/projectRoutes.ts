import { Router } from 'express';
import {
  createProjectController,
  deleteProjectController,
  getProjectController,
  listProjectsController,
  updateProjectController,
} from '../controllers/projectController';
import { getDocumentController, listDocumentsController, uploadDocumentController } from '../controllers/documentController';
import { compareController, listComparisonsController } from '../controllers/comparisonController';
import { requireAuth, requireRole } from '../middleware/auth';
import { uploadSingle } from '../middleware/upload';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  compareSchema,
  createProjectSchema,
  documentParamSchema,
  projectIdParamSchema,
  projectQuerySchema,
  updateProjectSchema,
} from '../validators/schemas';

export const projectRouter = Router();

projectRouter.use(requireAuth);
projectRouter.get('/', validate(projectQuerySchema, 'query'), asyncHandler(listProjectsController));
projectRouter.post('/', requireRole('DESIGNER', 'REVIEWER'), validate(createProjectSchema), asyncHandler(createProjectController));
projectRouter.get('/:projectId', validate(projectIdParamSchema, 'params'), asyncHandler(getProjectController));
projectRouter.put(
  '/:projectId',
  requireRole('DESIGNER', 'REVIEWER'),
  validate(projectIdParamSchema, 'params'),
  validate(updateProjectSchema),
  asyncHandler(updateProjectController),
);
projectRouter.delete(
  '/:projectId',
  requireRole('DESIGNER'),
  validate(projectIdParamSchema, 'params'),
  asyncHandler(deleteProjectController),
);
projectRouter.post(
  '/:projectId/documents',
  requireRole('DESIGNER', 'REVIEWER'),
  validate(projectIdParamSchema, 'params'),
  uploadSingle,
  asyncHandler(uploadDocumentController),
);
projectRouter.get('/:projectId/documents', validate(projectIdParamSchema, 'params'), asyncHandler(listDocumentsController));
projectRouter.get('/:projectId/documents/:documentId', validate(documentParamSchema, 'params'), asyncHandler(getDocumentController));
projectRouter.get('/:projectId/versions', validate(projectIdParamSchema, 'params'), asyncHandler(listDocumentsController));
projectRouter.post(
  '/:projectId/compare',
  requireRole('DESIGNER'),
  validate(projectIdParamSchema, 'params'),
  validate(compareSchema),
  asyncHandler(compareController),
);
projectRouter.get('/:projectId/comparisons', validate(projectIdParamSchema, 'params'), asyncHandler(listComparisonsController));
