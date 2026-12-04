import type { Request, Response } from 'express';
import { currentProfile, listOrganisations, login, refreshAccess, revokeRefresh, signup, startRefreshSession } from '../services/authService';
import { getAuth } from '../middleware/auth';
import { sendData } from '../utils/respond';

export async function loginController(req: Request, res: Response) {
  const result = await login(req.body.email, req.body.password, req.body.role);
  sendData(res, result);
}

export async function signupController(req: Request, res: Response) {
  const result = await signup(req.body);
  sendData(res, result, 201);
}

export async function organisationsController(_req: Request, res: Response) {
  sendData(res, await listOrganisations());
}

export async function sessionController(req: Request, res: Response) {
  sendData(res, await startRefreshSession(getAuth(req).id));
}

export async function refreshController(req: Request, res: Response) {
  sendData(res, await refreshAccess(req.body.refreshToken));
}

export async function logoutController(req: Request, res: Response) {
  const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined;
  await revokeRefresh(refreshToken);
  sendData(res, { loggedOut: true });
}

export async function meController(req: Request, res: Response) {
  sendData(res, await currentProfile(getAuth(req)));
}
