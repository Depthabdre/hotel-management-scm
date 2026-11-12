import { NotificationType, Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { notificationService } from '../../src/services/notification.service';

const suffix = Date.now();
const emails = {
  keeper: `nf-keeper-${suffix}@example.com`,
  keeperTwo: `nf-keeper2-${suffix}@example.com`,
  desk: `nf-desk-${suffix}@example.com`,
  accountant: `nf-acct-${suffix}@example.com`,
  inactive: `nf-inactive-${suffix}@example.com`,
};

const ids: Record<keyof typeof emails, number> = {} as never;

beforeAll(async () => {
  const make = async (key: keyof typeof emails, role: Role, active = true) => {
    const user = await prisma.user.create({
      data: {
        firstName: 'Fan',
        lastName: key,
        email: emails[key],
        password: 'secret-hash',
        role,
        active,
      },
    });
    ids[key] = user.id;
  };

  await make('keeper', Role.HOUSE_KEEPING);
  await make('keeperTwo', Role.HOUSE_KEEPING);
  await make('desk', Role.FRONT_DESK);
  await make('accountant', Role.ACCOUNTANT);
  await make('inactive', Role.HOUSE_KEEPING, false);
});

afterAll(async () => {
  const userIds = Object.values(ids);
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe('notification fan-out', () => {
  it('reaches only the roles in the audience for the type', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Cleaning task',
      body: 'Room needs cleaning',
      link: '/housekeeping?taskId=1',
      entityId: 4001,
    });

    const rows = await prisma.notification.findMany({ where: { entityId: 4001 } });
    const recipients = rows.map((r) => r.userId).sort();

    expect(recipients).toEqual([ids.keeper, ids.keeperTwo].sort());
    expect(recipients).not.toContain(ids.desk);
    expect(recipients).not.toContain(ids.accountant);
  });

  it('skips inactive users', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Cleaning task',
      body: 'Room needs cleaning',
      entityId: 4002,
    });

    const rows = await prisma.notification.findMany({ where: { entityId: 4002 } });
    expect(rows.map((r) => r.userId)).not.toContain(ids.inactive);
  });

  it('excludes the actor from their own action', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Cleaning task',
      body: 'Room needs cleaning',
      entityId: 4003,
      actorId: ids.keeper,
    });

    const rows = await prisma.notification.findMany({ where: { entityId: 4003 } });
    const recipients = rows.map((r) => r.userId);

    expect(recipients).not.toContain(ids.keeper);
    expect(recipients).toContain(ids.keeperTwo);
  });

  it('sends to explicit userIds without role fan-out', async () => {
    await notificationService.notify({
      type: NotificationType.HOUSEKEEPING_TASK_CREATED,
      title: 'Direct',
      body: 'Only for the accountant',
      entityId: 4004,
      userIds: [ids.accountant],
    });

    const rows = await prisma.notification.findMany({ where: { entityId: 4004 } });
    expect(rows).toHaveLength(1);
    expect(rows[0].userId).toBe(ids.accountant);
  });

  it('stores the link and entity pointer', async () => {
    const row = await prisma.notification.findFirst({
      where: { entityId: 4001, userId: ids.keeper },
    });

    expect(row?.link).toBe('/housekeeping?taskId=1');
    expect(row?.type).toBe(NotificationType.HOUSEKEEPING_TASK_CREATED);
    expect(row?.readAt).toBeNull();
  });
});
