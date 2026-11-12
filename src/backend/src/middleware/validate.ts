import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodType } from 'zod';
import { ApiError } from '../utils/api-error';

// Zod says what is wrong but not where, which is useless on a form with twenty inputs.
function validationError(error: ZodError, fallback: string) {
  const errors = error.issues.map((issue) => ({
    field: issue.path.map(String).join('.') || 'body',
    message: issue.message,
  }));

  const first = errors[0];
  return new ApiError(
    400,
    first ? `${first.field}: ${first.message}` : fallback,
    'VALIDATION_ERROR',
    errors,
  );
}

export const validate = (schema: ZodType) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return next(validationError(result.error, 'Invalid request data'));

  req.body = result.data;
  next();
};

export const validateQuery = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) return next(validationError(result.error, 'Invalid query params'));

    res.locals.query = result.data;
    next();
  };
};
