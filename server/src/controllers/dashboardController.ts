import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { dashboard } from '../services/dashboardService';
import { sendData } from '../utils/respond';

export async function dashboardController(req: Request, res: Response) {
  sendData(res, await dashboard(getAuth(req)));
}
