import request from 'supertest';
import { NotificationType, Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const ownerEmail = `mr-owner-${suffix}@example.com`;
const otherEmail = `mr-other-${suffix}@example.com`;

let ownerId: number;
let otherId: number;
let ownerToken: string;
let ownNotificationId: number;
let foreignNotificationId: number;

beforeAll(async () => {
  const owner = await prisma.user.create({
    data: {
      firstName: 'Mark',
      lastName: 'Owner',
      email: ownerEmail,
      password: 'secret-hash',
      role: Role.MANAGER,
    },
  });
  ownerId = owner.id;
  ownerToken = signAccessToken({ sub: ownerId, role: Role.MANAGER });

  const other = await prisma.user.create({
    data: {
      firstName: 'Mark',
      lastName: 'Other',
      email: otherEmail,
      password: 'secret-hash',
      role: Role.MANAGER,
    },
  });
  otherId = other.id;

  const own = await prisma.notification.create({
    data: {
      userId: ownerId,
      type: NotificationType.GUEST_CHECKED_IN,
      title: 'Own notification',
      body: 'body',
    },
  });
  ownNotificationId = own.id;

  const foreign = await prisma.notification.create({
    data: {
      userId: otherId,
      type: NotificationType.GUEST_CHECKED_IN,
      title: 'Foreign notification',
      body: 'body',
    },
  });
  foreignNotificationId = foreign.id;
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: [ownerId, otherId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [ownerId, otherId] } } });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/notifications/:id/read', () => {
  it('rejects an invalid id', async () => {
    const res = await request(app)
      .patch('/api/v1/notifications/abc/read')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ID');
  });

  it('will not mark another users notification read', async () => {
    const res = await request(app)
      .patch(`/api/v1/notifications/${foreignNotificationId}/read`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOTIFICATION_NOT_FOUND');

    const untouched = await prisma.notification.findUnique({
      where: { id: foreignNotificationId },
    });
    expect(untouched?.readAt).toBeNull();
  });

  it('marks the callers notification read and drops the unread count', async () => {
    const res = await request(app)
      .patch(`/api/v1/notifications/${ownNotificationId}/read`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.unread).toBe(0);

    const row = await prisma.notification.findUnique({ where: { id: ownNotificationId } });
    expect(row?.readAt).not.toBeNull();
  });
});

describe('PATCH /api/v1/notifications/read-all', () => {
  it('marks every unread notification read for the caller only', async () => {
    await prisma.notification.createMany({
      data: [
        { userId: ownerId, type: NotificationType.GUEST_CHECKED_OUT, title: 'a', body: 'b' },
        { userId: ownerId, type: NotificationType.GUEST_CHECKED_OUT, title: 'c', body: 'd' },
      ],
    });

    const res = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.unread).toBe(0);

    const stillUnread = await prisma.notification.count({
      where: { userId: ownerId, readAt: null },
    });
    expect(stillUnread).toBe(0);

    const foreignUnread = await prisma.notification.count({
      where: { userId: otherId, readAt: null },
    });
    expect(foreignUnread).toBe(1);
  });
});
