import { z } from 'zod';
import { Role } from '@prisma/client';

// Accepts "@sara_t" or "sara_t" and always stores it bare.
const telegramUsername = z
  .string()
  .trim()
  .transform((value) => value.replace(/^@/, ''))
  .refine((value) => value === '' || /^[A-Za-z0-9_]{5,32}$/.test(value), {
    message: 'Invalid Telegram username',
  })
  .transform((value) => (value === '' ? null : value));

export const createUserSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  middleName: z.string().optional(),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.email('Invalid email address'),
  phone: z.string().optional(),
  role: z.enum(Role, { message: 'Invalid role' }),
  telegramUsername: telegramUsername.optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().optional(),
  middleName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.email('Invalid email address').optional(),
  phone: z.string().optional(),
  role: z.enum(Role, { message: 'Invalid role' }).optional(),
  active: z.boolean().optional(),
  telegramUsername: telegramUsername.nullable().optional(),
});

export const listUsersQuerySchema = z.object({
  search: z.string().optional(),
  role: z.enum(Role).optional(),
  includeInactive: z.stringbool().default(false),
  // Filters to exactly one state and overrides includeInactive, so paging and totals stay right.
  active: z.stringbool().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
