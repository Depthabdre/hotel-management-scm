import { Response } from 'express';

interface SuccessOptions {
  status?: number;
  message?: string;
  data?: unknown;
  meta?: unknown;
}

export function sendSuccess(res: Response, options: SuccessOptions = {}): Response {
  const { status = 200, message = 'Success', data = null, meta } = options;
  const body: { status: string; message?: string; data: unknown; meta?: unknown } = {
    status: 'success',
    data,
  };

  if (message !== undefined) body.message = message;
  if (meta !== undefined) body.meta = meta;
  return res.status(status).json(body);
}
