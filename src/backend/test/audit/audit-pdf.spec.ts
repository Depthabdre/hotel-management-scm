import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const owner = signAccessToken({ sub: 1, role: Role.OWNER });
const frontDesk = signAccessToken({ sub: 2, role: Role.FRONT_DESK });

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/v1/audit/pdf', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/audit/pdf');
    expect(res.status).toBe(401);
  });

  it('forbids a non-management role (403)', async () => {
    const res = await request(app)
      .get('/api/v1/audit/pdf')
      .set('Authorization', `Bearer ${frontDesk}`);
    expect(res.status).toBe(403);
  });

  it('returns a PDF attachment (200)', async () => {
    const res = await request(app)
      .get('/api/v1/audit/pdf?from=2040-01-01&to=2040-01-02')
      .set('Authorization', `Bearer ${owner}`)
      .responseType('blob');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toContain('audit-log.pdf');
    expect(res.body).toBeInstanceOf(Buffer);
    expect(res.body.subarray(0, 4).toString()).toBe('%PDF');
  });
});
