import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const tag = `AF${suffix}`;

let ownerId: number;
let token: string;
const created: number[] = [];

const make = async (name: string, active: boolean) => {
  const user = await prisma.user.create({
    data: {
      firstName: tag,
      lastName: name,
      email: `af-${name}-${suffix}@example.com`,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
      active,
    },
  });
  created.push(user.id);
  return user;
};

beforeAll(async () => {
  const owner = await prisma.user.create({
    data: {
      firstName: 'Af',
      lastName: 'Owner',
      email: `af-owner-${suffix}@example.com`,
      password: 'secret-hash',
      role: Role.OWNER,
    },
  });
  ownerId = owner.id;
  created.push(owner.id);
  token = signAccessToken({ sub: ownerId, role: Role.OWNER });

  await make('activeone', true);
  await make('activetwo', true);
  await make('goneone', false);
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
});

const list = (query: string) =>
  request(app).get(`/api/v1/users?search=${tag}&${query}`).set('Authorization', `Bearer ${token}`);

describe('GET /users active filter', () => {
  it('returns the active flag on every user', async () => {
    const res = await list('');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const user of res.body.data) expect(typeof user.active).toBe('boolean');
  });

  it('returns only active accounts by default', async () => {
    const res = await list('');
    expect(res.body.data.every((u: { active: boolean }) => u.active)).toBe(true);
    expect(res.body.meta.total).toBe(2);
  });

  it('returns only deactivated accounts for active=false', async () => {
    const res = await list('active=false');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].active).toBe(false);
    // The count must come from the query, not from filtering a page client side.
    expect(res.body.meta.total).toBe(1);
  });

  it('returns only active accounts for active=true', async () => {
    const res = await list('active=true');
    expect(res.body.meta.total).toBe(2);
    expect(res.body.data.every((u: { active: boolean }) => u.active)).toBe(true);
  });

  it('lets active override includeInactive', async () => {
    const res = await list('active=false&includeInactive=true');
    expect(res.body.meta.total).toBe(1);
    expect(res.body.data[0].active).toBe(false);
  });

  it('still supports includeInactive on its own', async () => {
    const res = await list('includeInactive=true');
    expect(res.body.meta.total).toBe(3);
  });

  it('rejects a non boolean active value', async () => {
    const res = await list('active=maybe');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});

describe('PATCH /users/:id', () => {
  it('returns the active flag after deactivating', async () => {
    const target = created[1];
    const res = await request(app)
      .patch(`/api/v1/users/${target}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ active: false });

    expect(res.status).toBe(200);
    expect(res.body.data.active).toBe(false);
  });
});
