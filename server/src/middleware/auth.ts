import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../constants';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { readAccessUserId } from '../utils/tokens';

export function getAuth(req: Request) {
  if (!req.user) throw new AppError(401, 'Authentication required');
  return req.user;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.header('authorization');
    if (!header?.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required');
    }
    const token = header.slice('Bearer '.length).trim();
    let userId = '';
    try {
      userId = readAccessUserId(token);
    } catch {
      throw new AppError(401, 'Your session has expired. Sign in again.');
    }

    const user = await User.findById(userId);
    if (!user || !user.isActive) throw new AppError(401, 'Authentication required');

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role as Role,
      organisationId: user.organisationId.toString(),
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}
