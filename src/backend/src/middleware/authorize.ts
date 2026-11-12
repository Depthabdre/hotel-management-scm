import { Role } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';
import { forbiddenError } from '../utils/errors';

export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(forbiddenError());
    }
    next();
  };
