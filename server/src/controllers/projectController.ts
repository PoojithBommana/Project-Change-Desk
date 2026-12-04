import type { Request, Response } from 'express';
import { getAuth } from '../middleware/auth';
import { createProject, deleteProject, getProject, listProjects, updateProject } from '../services/projectService';
import { sendData } from '../utils/respond';

export async function listProjectsController(req: Request, res: Response) {
  sendData(res, await listProjects(getAuth(req), req.query.q as string | undefined));
}

export async function createProjectController(req: Request, res: Response) {
  sendData(res, await createProject(getAuth(req), req.body), 201);
}

export async function getProjectController(req: Request, res: Response) {
  sendData(res, await getProject(getAuth(req), req.params.projectId));
}

export async function updateProjectController(req: Request, res: Response) {
  sendData(res, await updateProject(getAuth(req), req.params.projectId, req.body));
}

export async function deleteProjectController(req: Request, res: Response) {
  sendData(res, await deleteProject(getAuth(req), req.params.projectId));
}
