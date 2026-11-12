import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const suffix = Date.now();
const names = [`Abel-${suffix}`, `Sara-${suffix}`];

beforeAll(async () => {
    await prisma.guest.createMany({
        data: [
            { fullName: names[0], phone: '0911000001', email: `abel-${suffix}@example.com` },
            { fullName: names[1], phone: '0911000002' },
        ],
    });
});

afterAll(async () => {
    await prisma.guest.deleteMany({ where: { fullName: { in: names } } });
    await prisma.$disconnect();
});

describe('GET /api/v1/guests', () => {
    it('requires authentication (401)', async () => {
        const res = await request(app).get('/api/v1/guests');
        expect(res.status).toBe(401);
    });

    it('lists guests with pagination meta', async () => {
        const res = await request(app).get('/api/v1/guests?limit=100').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
        expect(res.body.meta).toMatchObject({ page: 1, limit: 100 });
    });

    it('searches by name (case-insensitive)', async () => {
        const res = await request(app).get(`/api/v1/guests?search=abel-${suffix}`).set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].fullName).toBe(names[0]);
    });
});
