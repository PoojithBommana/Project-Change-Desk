import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { changeHistory, decideChange, getChange, listApproved, listPending } from '../services/changeService';
import { sendData } from '../utils/respond';

export async function pendingController(req: Request, res: Response) {
  sendData(res, await listPending(getAuth(req), req.query));
}

export async function approvedController(req: Request, res: Response) {
  sendData(res, await listApproved(getAuth(req), req.query));
}

export async function getChangeController(req: Request, res: Response) {
  sendData(res, await getChange(getAuth(req), req.params.changeId));
}

export async function approveController(req: Request, res: Response) {
  sendData(res, await decideChange(getAuth(req), req.params.changeId, 'APPROVED', req.body.comment ?? ''));
}

export async function rejectController(req: Request, res: Response) {
  sendData(res, await decideChange(getAuth(req), req.params.changeId, 'REJECTED', req.body.comment ?? ''));
}

export async function historyController(req: Request, res: Response) {
  sendData(res, await changeHistory(getAuth(req), req.params.changeId));
}
