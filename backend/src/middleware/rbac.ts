import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

// Convenience role guards
export const ownerOnly = authorize('OWNER');
export const ownerOrManager = authorize('OWNER', 'MANAGER');
export const ownerManagerWorker = authorize('OWNER', 'MANAGER', 'WORKER');
export const allRoles = authorize('OWNER', 'MANAGER', 'WORKER', 'TENANT');
