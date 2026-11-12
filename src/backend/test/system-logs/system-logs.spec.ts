import { Role } from '@prisma/client';
import { Request } from 'express';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { errorLogService } from '../../src/services/error-log.service';

const suffix = Date.now();
const marker = `/systest-${suffix}`;
const actorEmail = `syslog-${suffix}@example.com`;

let actorId: number;
let managerToken: string;
const frontDeskToken = signAccessToken({ sub: 111111, role: Role.FRONT_DESK });

// Summary window (isolated so only these rows are counted for the range assertions).
const FROM = '2035-06-01';
const TO = '2035-07-01';
const inWindow = new Date('2035-06-15T00:00:00.000Z');
const outOfWindow = new Date('2036-06-15T00:00:00.000Z');

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: {
      firstName: 'Sys',
      lastName: 'Admin',
      email: actorEmail,
      password: 'x',
      role: Role.ADMIN,
    },
  });
  actorId = actor.id;
  managerToken = signAccessToken({ sub: actorId, role: Role.MANAGER });

  // Nine rows inside the summary window: 401x2, 403x3, 400x1, 404x1, 500x2.
  const statuses = [401, 401, 403, 403, 403, 400, 404, 500, 500];
  await prisma.errorLog.createMany({
    data: statuses.map((statusCode, i) => ({
      method: 'GET',
      path: `${marker}/s${i}`,
      statusCode,
      createdAt: inWindow,
    })),
  });

  // Two rows with a unique statusCode for the list test, outside the summary window.
  await prisma.errorLog.create({
    data: {
      method: 'GET',
      path: `${marker}/a1`,
      statusCode: 418,
      userId: actorId,
      ip: '1.1.1.1',
      userAgent: 'ua',
      createdAt: outOfWindow,
    },
  });
  await prisma.errorLog.create({
    data: { method: 'GET', path: `${marker}/a2`, statusCode: 418, createdAt: outOfWindow },
  });
});

afterAll(async () => {
  await prisma.errorLog.deleteMany({ where: { path: { startsWith: marker } } });
  await prisma.user.deleteMany({ where: { id: actorId } });
  await prisma.$disconnect();
});

describe('errorLogService', () => {
  it('record() captures an error row', async () => {
    const req = {
      method: 'POST',
      originalUrl: `${marker}/record`,
      ip: '10.0.0.1',
      user: { id: actorId, role: Role.ADMIN },
      get: (h: string) => (h.toLowerCase() === 'user-agent' ? 'jest-agent' : undefined),
    } as unknown as Request;

    await errorLogService.record(req, 599, 'TEST_CODE', 'boom');

    const row = await prisma.errorLog.findFirst({ where: { path: `${marker}/record` } });
    expect(row).toMatchObject({
      method: 'POST',
      statusCode: 599,
      code: 'TEST_CODE',
      userId: actorId,
      ip: '10.0.0.1',
      userAgent: 'jest-agent',
    });
  });

  it('summary() breaks the window down by status class', async () => {
    const s = await errorLogService.summary({ from: new Date(FROM), to: new Date(TO) });
    expect(s.total).toBe(9);
    expect(s.counts).toMatchObject({
      unauthorized: 2,
      forbidden: 3,
      badRequest: 1,
      notFound: 1,
      serverError: 2,
      other: 0,
    });
    expect(s.percentages.forbidden).toBe(33);
  });

  it('serverErrorCount() counts 5xx in the window', async () => {
    const n = await errorLogService.serverErrorCount({ from: new Date(FROM), to: new Date(TO) });
    expect(n).toBe(2);
  });
});

describe('GET /api/v1/system-logs', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/system-logs');
    expect(res.status).toBe(401);
  });

  it('forbids a non-management role (403)', async () => {
    const res = await request(app)
      .get('/api/v1/system-logs')
      .set('Authorization', `Bearer ${frontDeskToken}`);
    expect(res.status).toBe(403);
  });

  it('lists rows filtered by statusCode, with the actor resolved', async () => {
    const res = await request(app)
      .get('/api/v1/system-logs?statusCode=418')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    const withActor = res.body.data.find((r: { actor: unknown }) => r.actor);
    expect(withActor.actor).toMatchObject({ id: actorId, name: 'Sys Admin', role: 'ADMIN' });
    const withoutActor = res.body.data.find((r: { actor: unknown }) => !r.actor);
    expect(withoutActor.actor).toBeNull();
  });
});

describe('GET /api/v1/system-logs/summary', () => {
  it('returns the status-class breakdown for the window (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/system-logs/summary?from=${FROM}&to=${TO}`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(9);
    expect(res.body.data.counts).toMatchObject({ forbidden: 3, serverError: 2 });
  });
});
