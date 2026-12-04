import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { getComparison, listComparisons, retryComparison, startComparison } from '../services/comparisonService';
import { sendData } from '../utils/respond';

export async function compareController(req: Request, res: Response) {
  const result = await startComparison(getAuth(req), req.params.projectId, req.body.oldVersionId, req.body.newVersionId);
  sendData(res, result.comparison, result.created ? 201 : 200);
}

export async function listComparisonsController(req: Request, res: Response) {
  sendData(res, await listComparisons(getAuth(req), req.params.projectId));
}

export async function getComparisonController(req: Request, res: Response) {
  sendData(res, await getComparison(getAuth(req), req.params.comparisonId));
}

export async function retryComparisonController(req: Request, res: Response) {
  sendData(res, await retryComparison(getAuth(req), req.params.comparisonId));
}
