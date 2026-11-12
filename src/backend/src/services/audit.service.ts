import { Prisma } from '@prisma/client';
import { prisma } from '../prisma/client';
import { logger } from '../utils/logger';
import { ListAuditQuery } from '../validators/audit.validators';

export const AuditAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  STATUS_CHANGE: 'STATUS_CHANGE',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AuditEntity = {
  RESERVATION: 'Reservation',
  ROOM: 'Room',
  ROOM_TYPE: 'RoomType',
  AMENITY: 'Amenity',
  SEASONAL_PRICE: 'SeasonalPrice',
  GUEST: 'Guest',
  INVOICE: 'Invoice',
  PAYMENT: 'Payment',
  USER: 'User',
  HOUSEKEEPING_TASK: 'HouseKeepingTask',
} as const;
export type AuditEntity = (typeof AuditEntity)[keyof typeof AuditEntity];

function normalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Prisma.Decimal) return value.toString();
  if (typeof value === 'number') return String(value);
  return value;
}

export function diffFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<Record<keyof T, unknown>>,
  fields: (keyof T)[],
) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const field of fields) {
    if (after[field] === undefined) continue;
    const bv = normalize(before[field]);
    const av = normalize(after[field]);
    if (JSON.stringify(bv) !== JSON.stringify(av)) {
      b[field as string] = bv;
      a[field as string] = av;
    }
  }
  return { before: b, after: a };
}

type AuditEntry = {
  userId?: number | null;
  action: AuditAction;
  entity: AuditEntity;
  entityId?: number;
  summary: string;
  before?: unknown;
  after?: unknown;
};

export const auditService = {
  async record(entry: AuditEntry) {
    try {
      await prisma.auditLog.create({
        data: {
          userId: entry.userId ?? null,
          action: entry.action,
          entity: entry.entity,
          entityId: entry.entityId ?? null,
          summary: entry.summary,
          before: entry.before == null ? undefined : (entry.before as Prisma.InputJsonValue),
          after: entry.after == null ? undefined : (entry.after as Prisma.InputJsonValue),
        },
      });
    } catch (e) {
      logger.error('audit failed', e);
    }
  },

  async findAll(query: ListAuditQuery) {
    const { page, limit, userId, entity, entityId, action, from, to } = query;

    const where: Prisma.AuditLogWhereInput = {
      ...(userId ? { userId } : {}),
      ...(entity ? { entity } : {}),
      ...(entityId ? { entityId } : {}),
      ...(action ? { action } : {}),
      ...(from || to
        ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } }
        : {}),
    };

    const skip = (page - 1) * limit;
    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    const userIds = [
      ...new Set(rows.map((r) => r.userId).filter((id): id is number => id != null)),
    ];
    const users = userIds.length
      ? await prisma.user.findMany({ where: { id: { in: userIds } } })
      : [];
    const usersById = new Map(users.map((u) => [u.id, u]));

    const data = rows.map((row) => ({
      ...row,
      user: row.userId != null ? (usersById.get(row.userId) ?? null) : null,
    }));

    return { data, meta: { page, limit, total } };
  },

  // Rows for a PDF export: same filters as findAll but no pagination, capped for safety.
  async findForExport(query: ListAuditQuery) {
    const EXPORT_CAP = 500;
    const { userId, entity, entityId, action, from, to } = query;
    const where: Prisma.AuditLogWhereInput = {
      ...(userId ? { userId } : {}),
      ...(entity ? { entity } : {}),
      ...(entityId ? { entityId } : {}),
      ...(action ? { action } : {}),
      ...(from || to
        ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } }
        : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: EXPORT_CAP }),
      prisma.auditLog.count({ where }),
    ]);

    const userIds = [
      ...new Set(rows.map((r) => r.userId).filter((id): id is number => id != null)),
    ];
    const users = userIds.length
      ? await prisma.user.findMany({ where: { id: { in: userIds } } })
      : [];
    const usersById = new Map(users.map((u) => [u.id, u]));

    return {
      rows: rows.map((r) => {
        const u = r.userId != null ? usersById.get(r.userId) : null;
        return {
          createdAt: r.createdAt,
          user: u ? { firstName: u.firstName, lastName: u.lastName, role: u.role } : null,
          action: r.action,
          entity: r.entity,
          entityId: r.entityId,
          summary: r.summary,
        };
      }),
      total,
      cap: EXPORT_CAP,
      filters: { from, to, entity, action, userId },
    };
  },
};
