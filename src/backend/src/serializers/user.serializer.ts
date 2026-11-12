import { User } from '@prisma/client';

export function serializeUser(user: User) {
  return {
    id: user.id,
    role: user.role,
    email: user.email,
    phone: user.phone,
    firstName: user.firstName,
    middleName: user.middleName,
    lastName: user.lastName,
    telegramUsername: user.telegramUsername,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function serializeUserSummary(user: User) {
  return {
    id: user.id,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
  };
}
