import { HouseKeepingTask, Room, User, RoomType } from '@prisma/client';
import { serializeUserSummary } from './user.serializer';

type TaskWithRelations = HouseKeepingTask & {
  room: Room & { type: RoomType };
  createdBy: User | null;
};

export function serializeTaskSummary(task: HouseKeepingTask) {
  return {
    id: task.id,
    taskType: task.taskType,
    status: task.status,
    roomId: task.roomId,
    createdAt: task.createdAt,
  };
}

export function serializeTask(task: TaskWithRelations) {
  const { room, createdBy, ...rest } = task;
  return {
    ...rest,
    room: {
      id: room.id,
      number: room.number,
      floor: room.floor,
      type: room.type.name,
      status: room.status,
    },
    createdBy: createdBy ? serializeUserSummary(createdBy) : null,
  };
}
