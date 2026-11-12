import { HouseKeepingTask, Notification, Room } from '@prisma/client';
import { getIo } from '../sockets/socket';

export function emitRoomStatus(room: Room) {
  getIo()?.emit('room:status:updated', {
    roomId: room.id,
    status: room.status,
    number: room.number,
    at: new Date().toISOString(),
  });
}

export function emitTaskCreated(task: HouseKeepingTask) {
  getIo()?.emit('housekeeping:task:created', {
    id: task.id,
    roomId: task.roomId,
    taskType: task.taskType,
    status: task.status,
    note: task.note,
  });
}

export function emitTaskUpdated(task: HouseKeepingTask) {
  getIo()?.emit('housekeeping:task:updated', {
    id: task.id,
    roomId: task.roomId,
    taskType: task.taskType,
    status: task.status,
    completedAt: task.completedAt?.toISOString() || null,
  });
}

export function emitNotification(userId: number, notification: Notification) {
  getIo()?.to(`user:${userId}`).emit('notification:new', notification);
}

export function emitUnreadCount(userId: number, count: number) {
  getIo()?.to(`user:${userId}`).emit('notification:unread', { count });
}
