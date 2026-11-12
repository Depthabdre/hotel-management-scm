-- The audit log stores the actor id as a plain value, not an enforced relation,
-- so audit writes never fail or get blocked by user-table state.
ALTER TABLE "AuditLog" DROP CONSTRAINT "AuditLog_userId_fkey";
