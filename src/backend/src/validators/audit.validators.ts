import { z } from 'zod';

export const listAuditQuerySchema = z.object({
  userId: z.coerce.number().int().positive().optional(),
  entity: z.string().optional(),
  entityId: z.coerce.number().int().positive().optional(),
  action: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export type ListAuditQuery = z.infer<typeof listAuditQuerySchema>;
