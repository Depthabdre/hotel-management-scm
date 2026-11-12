import { z } from 'zod';

export const listNotificationsQuerySchema = z.object({
  unreadOnly: z.stringbool().default(false),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
