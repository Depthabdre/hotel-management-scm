import { Notification, NotificationType, Prisma, Role } from '@prisma/client';
import { prisma } from '../prisma/client';
import { logger } from '../utils/logger';
import { notFoundError } from '../utils/errors';
import { emitNotification, emitUnreadCount } from '../sockets/emit';
import { sendTelegramNotification, TelegramTopicKey } from '../providers/telegram.provider';
import { ListNotificationsQuery } from '../validators/notification.validators';

const AUDIENCE: Record<NotificationType, Role[]> = {
  RESERVATION_CREATED: [Role.FRONT_DESK, Role.MANAGER],
  RESERVATION_CANCELLED: [Role.FRONT_DESK, Role.MANAGER],
  RESERVATION_NO_SHOW: [Role.FRONT_DESK, Role.MANAGER],
  GUEST_CHECKED_IN: [Role.FRONT_DESK, Role.MANAGER],
  GUEST_CHECKED_OUT: [Role.FRONT_DESK, Role.HOUSE_KEEPING],
  HOUSEKEEPING_TASK_CREATED: [Role.HOUSE_KEEPING],
  HOUSEKEEPING_TASK_DONE: [Role.FRONT_DESK, Role.MANAGER],
  ROOM_MAINTENANCE: [Role.MANAGER, Role.HOUSE_KEEPING],
  INVOICE_ISSUED: [Role.ACCOUNTANT],
  INVOICE_VOIDED: [Role.ACCOUNTANT, Role.MANAGER, Role.OWNER],
  PAYMENT_RECORDED: [Role.ACCOUNTANT],
  USER_CREATED: [Role.ADMIN, Role.OWNER],
};

// Read notifications are pruned after 90 days. Anything older than 180 days goes regardless,
// which catches notifications for staff who left or never sign in.
const READ_RETENTION_DAYS = 90;
const HARD_RETENTION_DAYS = 180;
const DAY_MS = 24 * 60 * 60 * 1000;

// Content fields track the model, so a schema change surfaces at every call site.
type NotificationContent = Pick<Notification, 'type' | 'title' | 'body'> &
  Partial<Pick<Notification, 'link' | 'entity' | 'entityId'>>;

interface NotifyInput extends NotificationContent {
  actorId?: number | null;
  userIds?: number[];
}

const TOPIC: Record<NotificationType, TelegramTopicKey> = {
  RESERVATION_CREATED: 'FRONT_DESK',
  RESERVATION_CANCELLED: 'FRONT_DESK',
  RESERVATION_NO_SHOW: 'FRONT_DESK',
  GUEST_CHECKED_IN: 'FRONT_DESK',
  GUEST_CHECKED_OUT: 'HOUSEKEEPING',
  HOUSEKEEPING_TASK_CREATED: 'HOUSEKEEPING',
  HOUSEKEEPING_TASK_DONE: 'HOUSEKEEPING',
  ROOM_MAINTENANCE: 'HOUSEKEEPING',
  INVOICE_ISSUED: 'BILLING',
  INVOICE_VOIDED: 'BILLING',
  PAYMENT_RECORDED: 'BILLING',
  USER_CREATED: 'ADMIN',
};

// Past this many people a mention list is noise, so the message stands on its own.
const MAX_MENTIONS = 5;

async function resolveAudience(type: NotificationType, actorId?: number | null) {
  const roles = AUDIENCE[type] ?? [];
  if (!roles.length) return [];

  return prisma.user.findMany({
    where: {
      active: true,
      role: { in: roles },
      ...(actorId ? { id: { not: actorId } } : {}),
    },
    select: { id: true, telegramUsername: true },
  });
}

export const notificationService = {
  // Errors are swallowed so a notification failure never rolls back the business action.
  async notify(input: NotifyInput) {
    try {
      const recipients = input.userIds
        ? await prisma.user.findMany({
            where: { id: { in: input.userIds } },
            select: { id: true, telegramUsername: true },
          })
        : await resolveAudience(input.type, input.actorId);

      const mentions = recipients
        .map((r) => r.telegramUsername)
        .filter((name): name is string => Boolean(name));

      // The staff group gets one message per event, not one per recipient, and it fires even
      // when the only in-app audience was the actor.
      void sendTelegramNotification({
        title: input.title,
        body: input.body,
        link: input.link,
        mentions: mentions.length <= MAX_MENTIONS ? mentions : [],
        topic: TOPIC[input.type],
      }).catch((e) => logger.error('Telegram notification failed', e));

      const recipientIds = recipients.map((r) => r.id);
      if (!recipientIds.length) return;

      const rows = await prisma.notification.createManyAndReturn({
        data: recipientIds.map((userId) => ({
          userId,
          type: input.type,
          title: input.title,
          body: input.body,
          link: input.link ?? null,
          entity: input.entity ?? null,
          entityId: input.entityId ?? null,
        })),
      });

      // Clients increment their own badge from notification:new. The authoritative count is
      // only pushed when a read action changes it, which is what cross-device sync needs.
      for (const row of rows) emitNotification(row.userId, row);
    } catch (error) {
      logger.error('notify failed', error);
    }
  },

  async findAll(userId: number, query: ListNotificationsQuery) {
    const { page, limit, unreadOnly } = query;

    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(unreadOnly ? { readAt: null } : {}),
    };

    const skip = (page - 1) * limit;
    const [data, total, unread] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return { data, meta: { page, limit, total, unread } };
  },

  async unreadCount(userId: number) {
    return prisma.notification.count({ where: { userId, readAt: null } });
  },

  async markRead(id: number, userId: number) {
    const existing = await prisma.notification.findFirst({ where: { id, userId } });
    if (!existing) throw notFoundError('Notification');

    if (!existing.readAt) {
      await prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
    }

    const unread = await this.unreadCount(userId);
    emitUnreadCount(userId, unread);
    return { id, unread };
  },

  async markAllRead(userId: number) {
    await prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });

    emitUnreadCount(userId, 0);
    return { unread: 0 };
  },

  // Notifications are a delivery channel, not a record. AuditLog keeps the permanent trail.
  async pruneOld(now = new Date()) {
    const readCutoff = new Date(now.getTime() - READ_RETENTION_DAYS * DAY_MS);
    const hardCutoff = new Date(now.getTime() - HARD_RETENTION_DAYS * DAY_MS);

    const { count } = await prisma.notification.deleteMany({
      where: {
        OR: [
          { readAt: { not: null }, createdAt: { lt: readCutoff } },
          { createdAt: { lt: hardCutoff } },
        ],
      },
    });

    return { removed: count };
  },
};
