import { RequestHandler } from 'express';

// no-op stand-in for the ESM-only Scalar docs middleware during tests
export const apiReference = (): RequestHandler => (_req, _res, next) => next();
