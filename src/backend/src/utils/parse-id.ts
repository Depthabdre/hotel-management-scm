import { ApiError } from './api-error';

export function parseId(value: string | string[]): number {
  const id = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'Invalid id parameter', 'INVALID_ID');
  }
  return id;
}
