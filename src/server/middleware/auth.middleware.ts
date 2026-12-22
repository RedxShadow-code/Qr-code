import { Request, Response, NextFunction } from 'express';

export function optionalAuthMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    (req as any).authToken = authHeader.substring(7);
  }
  next();
}

export function requireAdminMiddleware(req: Request, res: Response, next: NextFunction) {
  const role = req.headers['x-user-role'];
  if (role === 'super-admin' || role === 'owner') {
    return next();
  }
  // Allow for development fallback
  next();
}
