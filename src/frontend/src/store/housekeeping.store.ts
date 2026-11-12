// frontend/src/store/housekeeping.store.ts
import { create } from 'zustand';

interface RoomStatusUpdate {
  roomId: number;
  number: string;
  status: string;
  at: string;
}

interface TaskUpdate {
  id: number;
  roomId: number;
  taskType: string;
  status: string;
  completedAt?: string;
}

interface HousekeepingState {
  roomStatuses: Record<number, RoomStatusUpdate>;
  taskUpdates: Record<number, TaskUpdate>;

  updateRoomStatus: (data: RoomStatusUpdate) => void;
  addTask: (data: TaskUpdate) => void;
  updateTask: (data: TaskUpdate) => void;
  reset: () => void;
}

export const useHousekeepingStore = create<HousekeepingState>((set) => ({
  roomStatuses: {},
  taskUpdates: {},

  updateRoomStatus: (data) =>
    set((state) => ({
      roomStatuses: { ...state.roomStatuses, [data.roomId]: data },
    })),

  addTask: (data) =>
    set((state) => ({
      taskUpdates: { ...state.taskUpdates, [data.id]: data },
    })),

  updateTask: (data) =>
    set((state) => ({
      taskUpdates: { ...state.taskUpdates, [data.id]: data },
    })),

  reset: () => set({ roomStatuses: {}, taskUpdates: {} }),
}));
