import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const token = signAccessToken({ sub: 1, role: Role.OWNER });
const suffix = Date.now();
const guestName = `GET-GUEST-${suffix}`;
let guestId: number;

beforeAll(async () => {
    const guest = await prisma.guest.create({
        data: { fullName: guestName, phone: '0911', idType: 'PASSPORT', idCode: `G-${suffix}` },
    });
    guestId = guest.id;
});

afterAll(async () => {
    await prisma.guest.deleteMany({ where: { fullName: guestName } });
    await prisma.$disconnect();
});

describe('GET /api/v1/guests/:id', () => {
    it('requires authentication (401)', async () => {
        const res = await request(app).get(`/api/v1/guests/${guestId}`);
        expect(res.status).toBe(401);
    });

    it('returns 400 INVALID_ID for a non-numeric id', async () => {
        const res = await request(app).get('/api/v1/guests/abc').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('INVALID_ID');
    });

    it('returns 404 for a missing guest', async () => {
        const res = await request(app).get('/api/v1/guests/99999999').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('GUEST_NOT_FOUND');
    });

    it('returns the guest (200)', async () => {
        const res = await request(app).get(`/api/v1/guests/${guestId}`).set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(res.body.data.fullName).toBe(guestName);
    });
});
