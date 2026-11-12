import { z } from 'zod';

export const listSystemLogsQuerySchema = z.object({
  statusCode: z.coerce.number().int().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const systemLogSummaryQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type ListSystemLogsQuery = z.infer<typeof listSystemLogsQuerySchema>;
export type SystemLogSummaryQuery = z.infer<typeof systemLogSummaryQuerySchema>;
