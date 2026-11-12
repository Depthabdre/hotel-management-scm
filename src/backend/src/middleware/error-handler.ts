import { Request, Response, NextFunction } from 'express';
import { ApiError, FieldError } from '../utils/api-error';
import { logger } from '../utils/logger';
import { errorLogService } from '../services/error-log.service';
import { Prisma } from '@prisma/client';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'Internal Server Error';
  let errors: FieldError[] | undefined;

  if (err instanceof ApiError) {
    status = err.status;
    code = err.code;
    message = err.message;
    errors = err.errors;
  } else {
    const prismaCode = prismaErrorCode(err);
    if (prismaCode === 'P2002') {
      status = 409;
      code = 'ALREADY_EXISTS';
      message = 'Resource already exists';
    } else if (prismaCode === 'P2025') {
      status = 404;
      code = 'NOT_FOUND';
      message = 'Resource not found';
    } else {
      logger.error(err);
    }
  }

  void errorLogService.record(req, status, code, message);

  return res.status(status).json({ status: 'error', message, code, ...(errors ? { errors } : {}) });
}

function prismaErrorCode(err: unknown): string | undefined {
  if (err instanceof Prisma.PrismaClientKnownRequestError) return err.code;
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string' && /^P\d+/.test(code)) return code;
  }
  return undefined;
}
