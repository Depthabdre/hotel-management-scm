import request from 'supertest';
import { NotificationType, Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const ownerEmail = `ln-owner-${suffix}@example.com`;
const otherEmail = `ln-other-${suffix}@example.com`;

let ownerId: number;
let otherId: number;
let ownerToken: string;

beforeAll(async () => {
  const owner = await prisma.user.create({
    data: {
      firstName: 'List',
      lastName: 'Owner',
      email: ownerEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  ownerId = owner.id;
  ownerToken = signAccessToken({ sub: ownerId, role: Role.FRONT_DESK });

  const other = await prisma.user.create({
    data: {
      firstName: 'List',
      lastName: 'Other',
      email: otherEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  otherId = other.id;

  await prisma.notification.createMany({
    data: [
      ...Array.from({ length: 3 }, (_, i) => ({
        userId: ownerId,
        type: NotificationType.RESERVATION_CREATED,
        title: `Owner notification ${i}`,
        body: 'body',
        link: `/reservations/${i}`,
      })),
      {
        userId: ownerId,
        type: NotificationType.RESERVATION_CREATED,
        title: 'Already read',
        body: 'body',
        readAt: new Date(),
      },
      {
        userId: otherId,
        type: NotificationType.RESERVATION_CREATED,
        title: 'Other user notification',
        body: 'body',
      },
    ],
  });
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: [ownerId, otherId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [ownerId, otherId] } } });
  await prisma.$disconnect();
});

describe('GET /api/v1/notifications', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/v1/notifications');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('returns only the callers notifications with an unread total', async () => {
    const res = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    expect(res.body.meta.total).toBe(4);
    expect(res.body.meta.unread).toBe(3);
    expect(res.body.data.every((n: { userId: number }) => n.userId === ownerId)).toBe(true);
  });

  it('filters to unread only', async () => {
    const res = await request(app)
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.every((n: { readAt: string | null }) => n.readAt === null)).toBe(true);
  });

  it('paginates', async () => {
    const res = await request(app)
      .get('/api/v1/notifications?page=1&limit=2')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.total).toBe(4);
  });
});

describe('GET /api/v1/notifications/unread-count', () => {
  it('returns the unread count for the caller', async () => {
    const res = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.unread).toBe(3);
  });
});
