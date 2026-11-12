import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
let ownerToken: string;
let managerToken: string;
let frontDeskToken: string;

const emails = [
  `upd-fd-${suffix}@e.com`,
  `upd-adm-${suffix}@e.com`,
  `upd-off-${suffix}@e.com`,
  `upd-act-${suffix}@e.com`,
  `upd-owner-${suffix}@e.com`,
  `upd-mgr-${suffix}@e.com`,
  `upd-fdc-${suffix}@e.com`,
];
let frontDeskId: number;
let adminId: number;
let deactivatedId: number;
let activeId: number;

beforeAll(async () => {
  const fd = await prisma.user.create({
    data: {
      firstName: 'Front',
      lastName: 'Desk',
      email: emails[0],
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  frontDeskId = fd.id;
  const admin = await prisma.user.create({
    data: { firstName: 'Ad', lastName: 'Min', email: emails[1], password: 'x', role: Role.ADMIN },
  });
  adminId = admin.id;
  const off = await prisma.user.create({
    data: {
      firstName: 'Off',
      lastName: 'Boarded',
      email: emails[2],
      password: 'x',
      role: Role.FRONT_DESK,
      active: false,
    },
  });
  deactivatedId = off.id;
  const act = await prisma.user.create({
    data: {
      firstName: 'On',
      lastName: 'Board',
      email: emails[3],
      password: 'x',
      role: Role.FRONT_DESK,
      refreshToken: 'preset',
    },
  });
  activeId = act.id;

  const owner = await prisma.user.create({
    data: { firstName: 'Own', lastName: 'Er', email: emails[4], password: 'x', role: Role.OWNER },
  });
  ownerToken = signAccessToken({ sub: owner.id, role: Role.OWNER });
  const manager = await prisma.user.create({
    data: {
      firstName: 'Man',
      lastName: 'Ager',
      email: emails[5],
      password: 'x',
      role: Role.MANAGER,
    },
  });
  managerToken = signAccessToken({ sub: manager.id, role: Role.MANAGER });
  const fdCaller = await prisma.user.create({
    data: {
      firstName: 'Fd',
      lastName: 'Caller',
      email: emails[6],
      password: 'x',
      role: Role.FRONT_DESK,
    },
  });
  frontDeskToken = signAccessToken({ sub: fdCaller.id, role: Role.FRONT_DESK });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  await prisma.$disconnect();
});

describe('PATCH /api/v1/users/:id', () => {
  it('401 without a token', async () => {
    const res = await request(app).patch(`/api/v1/users/${frontDeskId}`).send({ firstName: 'X' });
    expect(res.status).toBe(401);
  });

  it('403 for a non-management role (FRONT_DESK)', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${frontDeskToken}`)
      .send({ firstName: 'X' });
    expect(res.status).toBe(403);
  });

  it('404 for a missing user', async () => {
    const res = await request(app)
      .patch('/api/v1/users/99999999')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ firstName: 'X' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('USER_NOT_FOUND');
  });

  it('403 when the target role is above the caller (MANAGER updating an ADMIN)', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${adminId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ firstName: 'X' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('403 when assigning a role above the caller (MANAGER promoting to OWNER)', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ role: Role.OWNER });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('200 updates fields and never returns a password', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ firstName: 'Updated' });
    expect(res.status).toBe(200);
    expect(res.body.data.firstName).toBe('Updated');
    expect(res.body.data.password).toBeUndefined();
  });

  it('200 changes role within the hierarchy', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ role: Role.ACCOUNTANT });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('ACCOUNTANT');
  });

  it('200 lets a user edit their own details', async () => {
    const selfToken = signAccessToken({ sub: frontDeskId, role: Role.ACCOUNTANT });
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${selfToken}`)
      .send({ firstName: 'Selfie' });
    expect(res.status).toBe(200);
    expect(res.body.data.firstName).toBe('Selfie');
  });

  it('403 a user cannot change their own role', async () => {
    const selfToken = signAccessToken({ sub: frontDeskId, role: Role.ACCOUNTANT });
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${selfToken}`)
      .send({ role: Role.MANAGER });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('403 a user cannot change their own account status', async () => {
    const selfToken = signAccessToken({ sub: frontDeskId, role: Role.ACCOUNTANT });
    const res = await request(app)
      .patch(`/api/v1/users/${frontDeskId}`)
      .set('Authorization', `Bearer ${selfToken}`)
      .send({ active: false });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('200 reactivates a deactivated user and forces a password change', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${deactivatedId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ active: true });
    expect(res.status).toBe(200);

    const user = await prisma.user.findUnique({ where: { id: deactivatedId } });
    expect(user?.active).toBe(true);
    expect(user?.mustChangePassword).toBe(true);
  });

  it('200 deactivates a user and revokes their session', async () => {
    const res = await request(app)
      .patch(`/api/v1/users/${activeId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ active: false });
    expect(res.status).toBe(200);

    const user = await prisma.user.findUnique({ where: { id: activeId } });
    expect(user?.active).toBe(false);
    expect(user?.refreshToken).toBeNull();
  });
});
