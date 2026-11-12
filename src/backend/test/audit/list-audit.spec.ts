import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { AuditAction, AuditEntity, auditService } from '../../src/services/audit.service';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const actorEmail = `audit-actor-${suffix}@example.com`;
const managerToken = signAccessToken({ sub: 999999, role: Role.MANAGER });
const frontDeskToken = signAccessToken({ sub: 999998, role: Role.FRONT_DESK });

let actorId: number;

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'Aud',
      lastName: 'Itor',
      email: actorEmail,
      password: 'secret-hash',
      role: Role.MANAGER,
    },
  });
  actorId = actor.id;

  await auditService.record({
    userId: actorId,
    action: AuditAction.CREATE,
    entity: AuditEntity.RESERVATION,
    entityId: 1,
    summary: 'Reservation 1 created',
    after: { status: 'PENDING' },
  });
  await auditService.record({
    userId: actorId,
    action: AuditAction.STATUS_CHANGE,
    entity: AuditEntity.RESERVATION,
    entityId: 1,
    summary: 'Reservation 1 confirmed',
    before: { status: 'PENDING' },
    after: { status: 'CONFIRMED' },
  });
  await auditService.record({
    userId: actorId,
    action: AuditAction.UPDATE,
    entity: AuditEntity.ROOM,
    entityId: 5,
    summary: 'Room 5 set to maintenance',
    before: { status: 'AVAILABLE' },
    after: { status: 'MAINTENANCE' },
  });
});

afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { userId: actorId } });
  await prisma.user.deleteMany({ where: { email: actorEmail } });
  await prisma.$disconnect();
});

describe('GET /api/v1/audit', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/audit');
    expect(res.status).toBe(401);
  });

  it('forbids a non-management role (403)', async () => {
    const res = await request(app)
      .get('/api/v1/audit')
      .set('Authorization', `Bearer ${frontDeskToken}`);
    expect(res.status).toBe(403);
  });

  it('lists entries for the actor with pagination meta (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/audit?userId=${actorId}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 10, total: 3 });
  });

  it('filters by entity', async () => {
    const res = await request(app)
      .get(`/api/v1/audit?userId=${actorId}&entity=Room`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].entity).toBe('Room');
    expect(res.body.data[0].before).toEqual({ status: 'AVAILABLE' });
    expect(res.body.data[0].after).toEqual({ status: 'MAINTENANCE' });
  });

  it('filters by action', async () => {
    const res = await request(app)
      .get(`/api/v1/audit?userId=${actorId}&action=STATUS_CHANGE`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].summary).toBe('Reservation 1 confirmed');
  });

  it('paginates', async () => {
    const res = await request(app)
      .get(`/api/v1/audit?userId=${actorId}&limit=2`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.total).toBe(3);
  });

  it('embeds the actor summary without leaking secrets', async () => {
    const res = await request(app)
      .get(`/api/v1/audit?userId=${actorId}`)
      .set('Authorization', `Bearer ${managerToken}`);
    const entry = res.body.data[0];
    expect(entry.user).toEqual({
      id: actorId,
      role: 'MANAGER',
      firstName: 'Aud',
      lastName: 'Itor',
    });
    expect(entry.user.password).toBeUndefined();
    expect(entry.user.email).toBeUndefined();
  });
});
