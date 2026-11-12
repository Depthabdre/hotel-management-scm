import { NotificationType, Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { notificationService } from '../../src/services/notification.service';
import { sendTelegramNotification } from '../../src/providers/telegram.provider';

const mockTelegram = sendTelegramNotification as jest.MockedFunction<
  typeof sendTelegramNotification
>;

const suffix = Date.now();
const emails = {
  keeperOne: `tg-keeper1-${suffix}@example.com`,
  keeperTwo: `tg-keeper2-${suffix}@example.com`,
};

const ids: Record<keyof typeof emails, number> = {} as never;

beforeAll(async () => {
  for (const key of Object.keys(emails) as (keyof typeof emails)[]) {
    const user = await prisma.user.create({
      data: {
        firstName: 'Tele',
        lastName: key,
        email: emails[key],
        password: 'secret-hash',
        role: Role.HOUSE_KEEPING,
      },
    });
    ids[key] = user.id;
  }
});

afterAll(async () => {
  const userIds = Object.values(ids);
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

beforeEach(() => {
  mockTelegram.mockClear();
});

describe('telegram staff notifications', () => {
  it('sends one group message per event, not one per recipient', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Cleaning task for room 301',
      body: 'AC filter needs replacing',
      link: '/housekeeping?taskId=88',
      entityId: 7001,
    });

    const rows = await prisma.notification.findMany({
      // Scoped by type too: a reservation elsewhere can own the same entity id.
      where: { entityId: 7001, type: NotificationType.HOUSEKEEPING_TASK_CREATED },
    });
    expect(rows.length).toBe(2);

    expect(mockTelegram).toHaveBeenCalledTimes(1);
    expect(mockTelegram).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Cleaning task for room 301',
        body: 'AC filter needs replacing',
        link: '/housekeeping?taskId=88',
        mentions: [],
      }),
    );
  });

  it('still posts when the only in-app audience was the actor', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Task raised by the only housekeeper',
      body: 'No in-app recipients remain',
      entityId: 7002,
      userIds: [],
    });

    const rows = await prisma.notification.findMany({
      // Scoped by type too: a reservation elsewhere can own the same entity id.
      where: { entityId: 7002, type: NotificationType.HOUSEKEEPING_TASK_CREATED },
    });
    expect(rows).toHaveLength(0);
    expect(mockTelegram).toHaveBeenCalledTimes(1);
  });

  it('mentions recipients who have a telegram username', async () => {
    await prisma.user.update({
      where: { id: ids.keeperOne },
      data: { telegramUsername: 'keeper_one' },
    });

    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Mention test',
      body: 'Room 402 needs cleaning',
      entityId: 7004,
    });

    expect(mockTelegram).toHaveBeenCalledWith(
      expect.objectContaining({ mentions: ['keeper_one'] }),
    );

    await prisma.user.update({
      where: { id: ids.keeperOne },
      data: { telegramUsername: null },
    });
  });

  it('routes each notification type to its area topic', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Housekeeping topic',
      body: 'body',
      entityId: 7005,
    });
    expect(mockTelegram).toHaveBeenCalledWith(expect.objectContaining({ topic: 'HOUSEKEEPING' }));

    mockTelegram.mockClear();
    await notificationService.notify({
      type: NotificationType.INVOICE_VOIDED,
      title: 'Billing topic',
      body: 'body',
      entityId: 7006,
    });
    expect(mockTelegram).toHaveBeenCalledWith(expect.objectContaining({ topic: 'BILLING' }));
  });

  it('does not block the notification when telegram fails', async () => {
    mockTelegram.mockRejectedValueOnce(new Error('telegram down'));

    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Telegram is down',
      body: 'In-app should still work',
      entityId: 7003,
    });

    const rows = await prisma.notification.findMany({ where: { entityId: 7003 } });
    expect(rows.length).toBe(2);
  });
});
