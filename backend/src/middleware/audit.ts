import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import prisma from '../lib/prisma';

export const auditLog = (action: string, entity: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    // Store original json method
    const originalJson = res.json.bind(res);

    res.json = function (body: any) {
      // Only log successful operations
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const entityId = req.params.id ? parseInt(req.params.id) : body?.id || null;

        prisma.auditLog.create({
          data: {
            userId: req.user?.id || null,
            action,
            entity,
            entityId: entityId ? Number(entityId) : null,
            details: {
              method: req.method,
              path: req.originalUrl,
              statusCode: res.statusCode,
            },
            ipAddress: req.ip || req.socket.remoteAddress || null,
          },
        }).catch((err) => {
          console.error('[Audit Log Error]', err);
        });
      }

      return originalJson(body);
    };

    next();
  };
};
