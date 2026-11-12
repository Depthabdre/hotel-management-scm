import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

const isTest = process.env.NODE_ENV === 'test' || !!process.env.JEST_WORKER_ID;

export function rateLimitHandler(_req: Request, res: Response) {
  res.status(429).json({
    status: 'error',
    message: 'Too many attempts, please try again later',
    code: 'RATE_LIMITED',
  });
}

function makeLimiter(limit: number) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: rateLimitHandler,
    skip: () => isTest,
  });
}

export const forgotPasswordLimiter = makeLimiter(5);
export const verifyOtpLimiter = makeLimiter(10);
// Public and unauthenticated, so it needs a ceiling of its own.
export const publicBookingLimiter = makeLimiter(30);
