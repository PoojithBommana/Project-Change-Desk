import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { getOrganisation, updateOrganisation } from '../services/organisationService';
import { sendData } from '../utils/respond';

export async function getOrganisationController(req: Request, res: Response) {
  sendData(res, await getOrganisation(getAuth(req)));
}

export async function updateOrganisationController(req: Request, res: Response) {
  sendData(res, await updateOrganisation(getAuth(req), req.body));
}
