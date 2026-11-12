import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const housekeepingToken = signAccessToken({ sub: 2, role: Role.HOUSE_KEEPING });
const suffix = Date.now();
const guestName = `UPD-GUEST-${suffix}`;
let guestId: number;

beforeAll(async () => {
    const guest = await prisma.guest.create({ data: { fullName: guestName, phone: '0911' } });
    guestId = guest.id;
});

afterAll(async () => {
    await prisma.guest.deleteMany({ where: { fullName: guestName } });
    await prisma.$disconnect();
});

describe('PATCH /api/v1/guests/:id', () => {
    it('requires authentication (401)', async () => {
        const res = await request(app).patch(`/api/v1/guests/${guestId}`).send({ phone: '0912' });
        expect(res.status).toBe(401);
    });

    it('forbids a non-booking role (403)', async () => {
        const res = await request(app)
            .patch(`/api/v1/guests/${guestId}`)
            .set('Authorization', `Bearer ${housekeepingToken}`)
            .send({ phone: '0912' });
        expect(res.status).toBe(403);
    });

    it('returns 404 for a missing guest', async () => {
        const res = await request(app)
            .patch('/api/v1/guests/99999999')
            .set('Authorization', `Bearer ${ownerToken}`)
            .send({ phone: '0912' });
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('GUEST_NOT_FOUND');
    });

    it('returns 400 when idType is set without idCode', async () => {
        const res = await request(app)
            .patch(`/api/v1/guests/${guestId}`)
            .set('Authorization', `Bearer ${ownerToken}`)
            .send({ idType: 'PASSPORT' });
        expect(res.status).toBe(400);
    });

    it('updates the guest (200)', async () => {
        const res = await request(app)
            .patch(`/api/v1/guests/${guestId}`)
            .set('Authorization', `Bearer ${ownerToken}`)
            .send({ phone: '0912345678', email: `upd-${suffix}@example.com` });
        expect(res.status).toBe(200);
        expect(res.body.data.phone).toBe('0912345678');
    });
});
