import { HouseKeepingStatus, HouseKeepingType, Prisma, RoomStatus } from '@prisma/client';
import { prisma } from '../prisma/client';
import {
  CreateHousekeepingTaskInput,
  ListHousekeepingTasksQuery,
  UpdateTaskStatusInput,
} from '../validators/housekeeping.validators';
import { notFoundError } from '../utils/errors';
import { roomService } from './room.service';
import { ApiError } from '../utils/api-error';
import { emitRoomStatus, emitTaskCreated, emitTaskUpdated } from '../sockets/emit';
import { auditService, AuditAction, AuditEntity } from './audit.service';
import { notificationService } from './notification.service';
import { NotificationType } from '@prisma/client';

const taskInclude = {
  room: { include: { type: true } },
  createdBy: true,
} satisfies Prisma.HouseKeepingTaskInclude;

const ALLOWED_TASK_TRANSITIONS: Record<HouseKeepingStatus, HouseKeepingStatus[]> = {
  [HouseKeepingStatus.PENDING]: [HouseKeepingStatus.DONE],
  [HouseKeepingStatus.DONE]: [],
};

export const housekeepingService = {
  async create(input: CreateHousekeepingTaskInput, createdById: number) {
    await roomService.findById(input.roomId);

    const task = await prisma.$transaction(async (tx) => {
      if (input.taskType === HouseKeepingType.MAINTENANCE) {
        await tx.room.update({
          where: { id: input.roomId },
          data: { status: RoomStatus.MAINTENANCE },
        });
      }

      return tx.houseKeepingTask.create({
        data: { ...input, createdById },
        include: taskInclude,
      });
    });

    emitTaskCreated(task);
    if (task.taskType === HouseKeepingType.MAINTENANCE) emitRoomStatus(task.room);

    await auditService.record({
      userId: createdById,
      action: AuditAction.CREATE,
      entity: AuditEntity.HOUSEKEEPING_TASK,
      entityId: task.id,
      summary: `${task.taskType} task ${task.id} created for room ${task.roomId}`,
      after: { roomId: task.roomId, taskType: task.taskType, status: task.status },
    });

    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: `${task.taskType === HouseKeepingType.MAINTENANCE ? 'Maintenance' : 'Cleaning'} task for room ${task.room.number}`,
      body: task.note ?? `Task ${task.id} is pending`,
      link: `/housekeeping?taskId=${task.id}`,
      entity: AuditEntity.HOUSEKEEPING_TASK,
      entityId: task.id,
      actorId: createdById,
    });

    if (task.taskType === HouseKeepingType.MAINTENANCE) {
      await notificationService.notify({
        type: NotificationType.ROOM_MAINTENANCE,
        title: `Room ${task.room.number} is under maintenance`,
        body: task.note ?? `Room ${task.room.number} was placed under maintenance`,
        link: `/rooms/${task.roomId}`,
        entity: AuditEntity.ROOM,
        entityId: task.roomId,
        actorId: createdById,
      });
    }

    return task;
  },

  async findById(id: number) {
    const task = await prisma.houseKeepingTask.findUnique({
      where: { id },
      include: taskInclude,
    });

    if (!task) throw notFoundError('Task');
    return task;
  },

  async findAll(query: ListHousekeepingTasksQuery) {
    const { page, limit, status, taskType, roomId, search } = query;

    const where: Prisma.HouseKeepingTaskWhereInput = {};
    if (status) where.status = status;
    if (taskType) where.taskType = taskType;
    if (roomId) where.roomId = roomId;
    if (search)
      where.OR = [
        { room: { number: { contains: search, mode: 'insensitive' } } },
        { note: { contains: search, mode: 'insensitive' } },
      ];

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      prisma.houseKeepingTask.findMany({
        where,
        skip,
        take: limit,
        include: taskInclude,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.houseKeepingTask.count({ where }),
    ]);

    return { data, meta: { page, limit, total } };
  },

  async updateStatus(id: number, input: UpdateTaskStatusInput, userId: number) {
    const task = await this.findById(id);

    const allowed = ALLOWED_TASK_TRANSITIONS[task.status] ?? [];
    if (!allowed.includes(input.status))
      throw new ApiError(
        409,
        `Cannot change task status from ${task.status} to ${input.status}`,
        'INVALID_STATUS_TRANSITION',
      );

    const done = input.status === HouseKeepingStatus.DONE;

    const updated = await prisma.$transaction(async (tx) => {
      if (done)
        await tx.room.update({
          where: { id: task.roomId },
          data: { status: RoomStatus.AVAILABLE },
        });

      return tx.houseKeepingTask.update({
        where: { id },
        data: {
          status: input.status,
          completedAt: done ? new Date() : null,
        },
        include: taskInclude,
      });
    });

    emitTaskUpdated(updated);
    if (done) emitRoomStatus(updated.room);

    await auditService.record({
      userId,
      action: AuditAction.STATUS_CHANGE,
      entity: AuditEntity.HOUSEKEEPING_TASK,
      entityId: id,
      summary: `Housekeeping task ${id} ${input.status.toLowerCase()}`,
      before: { status: task.status },
      after: { status: input.status },
    });

    if (done) {
      await notificationService.notify({
        type: NotificationType.HOUSEKEEPING_TASK_DONE,
        title: `Room ${updated.room.number} is ready`,
        body: `Housekeeping task ${id} is done and the room is available`,
        link: `/housekeeping?taskId=${id}`,
        entity: AuditEntity.HOUSEKEEPING_TASK,
        entityId: id,
        actorId: userId,
      });
    }

    return updated;
  },

  async stats() {
    const [byStatus, byType, total] = await Promise.all([
      prisma.houseKeepingTask.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.houseKeepingTask.groupBy({ by: ['taskType'], _count: { _all: true } }),
      prisma.houseKeepingTask.count(),
    ]);

    const statusCount = (s: HouseKeepingStatus) =>
      byStatus.find((r) => r.status === s)?._count._all ?? 0;
    const typeCount = (t: HouseKeepingType) =>
      byType.find((r) => r.taskType === t)?._count._all ?? 0;

    return {
      pending: statusCount(HouseKeepingStatus.PENDING),
      done: statusCount(HouseKeepingStatus.DONE),
      cleaning: typeCount(HouseKeepingType.CLEANING),
      maintenance: typeCount(HouseKeepingType.MAINTENANCE),
      total,
    };
  },
};
