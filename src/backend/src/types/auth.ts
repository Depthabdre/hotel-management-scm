import { Role } from '@prisma/client';

export interface AuthUser {
  id: number;
  role: Role;
}

export interface JwtPayload {
  sub: number;
  role: Role; // TODO: remove and fetch from db instead
}
