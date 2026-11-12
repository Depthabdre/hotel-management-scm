import { NotificationType, Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { notificationService } from '../../src/services/notification.service';

const suffix = Date.now();
const userEmail = `nr-user-${suffix}@example.com`;

let userId: number;

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const seed = (title: string, createdAt: Date, readAt: Date | null) =>
  prisma.notification.create({
    data: {
      userId,
      type: NotificationType.GUEST_CHECKED_IN,
      title,
      body: 'body',
      createdAt,
      readAt,
    },
  });

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      firstName: 'Ret',
      lastName: 'Ention',
      email: userEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  userId = user.id;

  await seed('old read', daysAgo(100), daysAgo(95));
  await seed('recent read', daysAgo(10), daysAgo(9));
  await seed('old unread', daysAgo(100), null);
  await seed('ancient unread', daysAgo(200), null);
  await seed('recent unread', daysAgo(2), null);
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

describe('notification retention sweep', () => {
  it('removes read notifications past 90 days and anything past 180 days', async () => {
    const { removed } = await notificationService.pruneOld();
    expect(removed).toBeGreaterThanOrEqual(2);

    const remaining = await prisma.notification.findMany({
      where: { userId },
      select: { title: true },
    });
    const titles = remaining.map((n) => n.title).sort();

    expect(titles).toEqual(['old unread', 'recent read', 'recent unread']);
  });

  it('is a no-op on a second run', async () => {
    const { removed } = await notificationService.pruneOld();
    expect(removed).toBe(0);
  });
});
