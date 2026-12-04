import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { getVersion, listVersions, uploadVersion } from '../services/documentService';
import { AppError } from '../utils/AppError';
import { sendData } from '../utils/respond';

export async function listDocumentsController(req: Request, res: Response) {
  sendData(res, await listVersions(getAuth(req), req.params.projectId));
}

export async function getDocumentController(req: Request, res: Response) {
  sendData(res, await getVersion(getAuth(req), req.params.projectId, req.params.documentId));
}

export async function uploadDocumentController(req: Request, res: Response) {
  if (!req.file) throw new AppError(400, 'A document file is required');
  sendData(res, await uploadVersion(getAuth(req), req.params.projectId, req.file), 201);
}
