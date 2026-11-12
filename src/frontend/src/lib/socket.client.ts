// frontend/src/lib/socket.client.ts
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/auth.store';
import { useHousekeepingStore } from '@/store/housekeeping.store';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function initSocket(): Socket | null {
  const { isAuthenticated, accessToken } = useAuthStore.getState();
  if (!isAuthenticated || !accessToken) return null;

  if (socket?.connected) return socket;

  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  socket = io(baseUrl, {
    auth: { token: accessToken },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected');
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  socket.on('room:status:updated', (data) => {
    useHousekeepingStore.getState().updateRoomStatus(data);
  });

  socket.on('housekeeping:task:created', (data) => {
    useHousekeepingStore.getState().addTask(data);
  });

  socket.on('housekeeping:task:updated', (data) => {
    useHousekeepingStore.getState().updateTask(data);
  });

  return socket;
}

export function destroySocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
