import { ApiError } from '../utils/api-error';
import { verifyAccessToken } from '../utils/jwt';
import { invalidTokenError } from '../utils/errors';
import { Request, Response, NextFunction } from 'express';

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer '))
    return next(new ApiError(401, 'Unauthorized', 'UNAUTHORIZED'));

  const token = header.slice('Bearer '.length).trim();
  if (!token) return next(new ApiError(401, 'Unauthorized', 'UNAUTHORIZED'));

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    return next(invalidTokenError());
  }
}
