import { AuditLog, User } from '@prisma/client';
import { serializeUserSummary } from './user.serializer';

type AuditLogWithUser = AuditLog & { user: User | null };

export function serializeAuditLog(log: AuditLogWithUser) {
  const { user, ...rest } = log;
  return {
    ...rest,
    user: user ? serializeUserSummary(user) : null,
  };
}
