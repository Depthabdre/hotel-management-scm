import { logger } from '../utils/logger';
import { AuthUser } from '../types/auth';
import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { verifyAccessToken } from '../utils/jwt';

interface SocketData {
  user: AuthUser;
}

let io: Server | null = null;

export function initSockets(httpServer: HttpServer): Server {
  io = new Server(httpServer, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('UNAUTHORIZED'));

    try {
      const payload = verifyAccessToken(token);
      (socket.data as SocketData).user = { id: payload.sub, role: payload.role };
      next();
    } catch {
      next(new Error('TOKEN_INVALID'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const { user } = socket.data as SocketData;
    socket.join(`user:${user.id}`);
    logger.info(`Socket connected: user ${user.id} (${user.role})`);
  });

  return io;
}

export const getIo = (): Server | null => io;
