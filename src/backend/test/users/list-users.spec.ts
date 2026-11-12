import request from 'supertest';
import app from '../../src/app';
import { Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const managerToken = signAccessToken({ sub: 2, role: Role.MANAGER });
const emails = [`owner2-${suffix}@e.com`, `fd-${suffix}@e.com`, `hk-${suffix}@e.com`];

beforeAll(async () => {
    await prisma.user.create({ data: { firstName: 'Own', lastName: 'Er', email: emails[0], password: 'x', role: Role.OWNER, passwordResetToken: 'secret-hash' } });
    await prisma.user.create({ data: { firstName: 'Front', lastName: 'Desk', email: emails[1], password: 'x', role: Role.FRONT_DESK } });
    await prisma.user.create({ data: { firstName: 'House', lastName: 'Keep', email: emails[2], password: 'x', role: Role.HOUSE_KEEPING } });
});
afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
});

describe('GET /api/v1/users', () => {
    it('403 for a non-management role', async () => {
        const res = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${signAccessToken({ sub: 9, role: Role.FRONT_DESK })}`);
        expect(res.status).toBe(403);
    });

    it('returns paginated meta and never leaks sensitive fields', async () => {
        const res = await request(app).get('/api/v1/users?limit=100').set('Authorization', `Bearer ${ownerToken}`);
        expect(res.status).toBe(200);
        expect(res.body.meta).toMatchObject({ page: 1, limit: 100 });
        for (const u of res.body.data) {
            expect(u.password).toBeUndefined();
            expect(u.refreshToken).toBeUndefined();
            expect(u.passwordResetToken).toBeUndefined();        // the leak we closed
            expect(u.passwordResetTokenExpiry).toBeUndefined();
        }
    });

    it('scopes results to roles below the caller (a MANAGER never sees OWNERs)', async () => {
        const res = await request(app).get('/api/v1/users?limit=100').set('Authorization', `Bearer ${managerToken}`);
        const roles = res.body.data.map((u: { role: string }) => u.role);
        expect(roles).not.toContain('OWNER');
        expect(roles).not.toContain('ADMIN');
    });

    it('?search= filters by name/email', async () => {
        const res = await request(app).get(`/api/v1/users?search=fd-${suffix}`).set('Authorization', `Bearer ${ownerToken}`);
        expect(res.body.data.some((u: { email: string }) => u.email === emails[1])).toBe(true);
    });

    it('?role= filters to a single role', async () => {
        const res = await request(app).get('/api/v1/users?role=HOUSE_KEEPING&limit=100').set('Authorization', `Bearer ${ownerToken}`);
        expect(res.status).toBe(200);
        const roles = res.body.data.map((u: { role: string }) => u.role);
        expect(roles.length).toBeGreaterThan(0);
        expect(roles.every((r: string) => r === 'HOUSE_KEEPING')).toBe(true);
        expect(res.body.data.some((u: { email: string }) => u.email === emails[2])).toBe(true);
    });

    it('?role= cannot escape the caller scope (MANAGER asking for OWNER gets none)', async () => {
        const res = await request(app).get('/api/v1/users?role=OWNER&limit=100').set('Authorization', `Bearer ${managerToken}`);
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(0);
    });
});