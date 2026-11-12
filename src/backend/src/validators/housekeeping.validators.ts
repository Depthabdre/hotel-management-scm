import { HouseKeepingStatus, HouseKeepingType } from '@prisma/client';
import z from 'zod';

export const createHousekeepingTaskSchema = z.object({
  roomId: z.number().int().positive(),
  taskType: z.enum(HouseKeepingType).default(HouseKeepingType.CLEANING),
  note: z.string().optional(),
});

export const listHousekeepingTasksQuerySchema = z.object({
  status: z.enum(HouseKeepingStatus).optional(),
  taskType: z.enum(HouseKeepingType).optional(),
  roomId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(HouseKeepingStatus),
});

export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
export type CreateHousekeepingTaskInput = z.infer<typeof createHousekeepingTaskSchema>;
export type ListHousekeepingTasksQuery = z.infer<typeof listHousekeepingTasksQuerySchema>;
