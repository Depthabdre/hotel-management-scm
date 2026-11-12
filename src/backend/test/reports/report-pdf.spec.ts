import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const owner = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDesk = signAccessToken({ sub: 2, role: Role.FRONT_DESK });
const RANGE = 'from=2040-01-01&to=2040-01-08';

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/v1/reports/pdf', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get(`/api/v1/reports/pdf?${RANGE}`);
    expect(res.status).toBe(401);
  });

  it('forbids a non-analytics role (403)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/pdf?${RANGE}`)
      .set('Authorization', `Bearer ${frontDesk}`);
    expect(res.status).toBe(403);
  });

  it('rejects an invalid range (400)', async () => {
    const res = await request(app)
      .get('/api/v1/reports/pdf?from=2040-01-08&to=2040-01-01')
      .set('Authorization', `Bearer ${owner}`);
    expect(res.status).toBe(400);
  });

  it('returns a PDF attachment (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/pdf?${RANGE}`)
      .set('Authorization', `Bearer ${owner}`)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toContain('.pdf');
    expect(res.body).toBeInstanceOf(Buffer);
    expect(res.body.subarray(0, 4).toString()).toBe('%PDF');
  });

  it('returns a PDF for a chosen section subset with a trend (200)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/pdf?${RANGE}&sections=kpis,trend&by=month`)
      .set('Authorization', `Bearer ${owner}`)
      .responseType('blob');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.body.subarray(0, 4).toString()).toBe('%PDF');
  });

  it('rejects an unknown section (400)', async () => {
    const res = await request(app)
      .get(`/api/v1/reports/pdf?${RANGE}&sections=kpis,bogus`)
      .set('Authorization', `Bearer ${owner}`);
    expect(res.status).toBe(400);
  });
});
