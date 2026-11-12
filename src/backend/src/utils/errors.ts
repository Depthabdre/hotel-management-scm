import { ApiError } from './api-error';

export const invalidCredentialsError = () =>
  new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');

export const invalidTokenError = (status: 400 | 401 = 401) =>
  new ApiError(status, 'Invalid or expired token', 'INVALID_TOKEN');

export const forbiddenError = (message = 'You do not have permission to do that') =>
  new ApiError(403, message, 'FORBIDDEN');

export const notFoundError = (entity: string) =>
  new ApiError(
    404,
    `${entity} not found`,
    `${entity.toUpperCase().replace(/\s+/g, '_')}_NOT_FOUND`,
  );
