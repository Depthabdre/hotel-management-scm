import { RoomStatus } from './rooms';

export type HouseKeepingType = 'CLEANING' | 'MAINTENANCE';

export type HouseKeepingStatus = 'PENDING' | 'DONE';

export interface CompactHouseKeepingRoom {
  id: number;
  number: string;
  floor: number;
  type: string;
  status: RoomStatus;
}

export interface CompactHouseKeepingStaff {
  id: number;
  role: string;
  firstName: string;
  lastName: string;
}

export interface HouseKeepingTask {
  id: number;
  taskType: HouseKeepingType;
  status: HouseKeepingStatus;
  note: string | null;
  roomId: number;
  createdById: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  room: CompactHouseKeepingRoom;
  createdBy: CompactHouseKeepingStaff;
}

export interface CreateHouseKeepingTaskPayload {
  roomId: number;
  taskType?: HouseKeepingType;
  note?: string;
}

export interface UpdateTaskStatusPayload {
  status: 'PENDING' | 'DONE';
}

export interface HouseKeepingTaskListResponse {
  status: 'success';
  message: string;
  data: HouseKeepingTask[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface SingleHouseKeepingTaskResponse {
  status: 'success';
  message: string;
  data: HouseKeepingTask;
}

export interface HousekeepingStatsData {
  pending: number;
  done: number;
  cleaning: number;
  maintenance: number;
  total: number;
}

export interface HousekeepingStatsResponse {
  status: 'success';
  message: string;
  data: HousekeepingStatsData;
}

export interface UserListResponse {
  status: 'success';
  message: string;
  data: CompactHouseKeepingStaff[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

