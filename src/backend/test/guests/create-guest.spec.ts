import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const housekeepingToken = signAccessToken({ sub: 2, role: Role.HOUSE_KEEPING });
const suffix = Date.now();
const fullName = `GUEST-${suffix}`;
const idCode = `PP-${suffix}`;

afterAll(async () => {
    await prisma.guest.deleteMany({ where: { fullName: { startsWith: fullName } } });
    await prisma.$disconnect();
});

describe('POST /api/v1/guests', () => {
    it('requires authentication (401)', async () => {
        const res = await request(app).post('/api/v1/guests').send({ fullName, phone: '123' });
        expect(res.status).toBe(401);
    });

    it('forbids a non-booking role (403)', async () => {
        const res = await request(app).post('/api/v1/guests')
            .set('Authorization', `Bearer ${housekeepingToken}`).send({ fullName, phone: '123' });
        expect(res.status).toBe(403);
    });

    it('returns 400 when phone is missing', async () => {
        const res = await request(app).post('/api/v1/guests')
            .set('Authorization', `Bearer ${ownerToken}`).send({ fullName });
        expect(res.status).toBe(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 when idType is given without idCode', async () => {
        const res = await request(app).post('/api/v1/guests')
            .set('Authorization', `Bearer ${ownerToken}`).send({ fullName, phone: '123', idType: 'PASSPORT' });
        expect(res.status).toBe(400);
    });

    it('creates a guest (201)', async () => {
        const res = await request(app).post('/api/v1/guests')
            .set('Authorization', `Bearer ${ownerToken}`)
            .send({ fullName, phone: '0912345678', email: `g-${suffix}@example.com`, nationality: 'Ethiopian', idType: 'PASSPORT', idCode });
        expect(res.status).toBe(201);
        expect(res.body.data.id).toBeDefined();
        expect(res.body.data.fullName).toBe(fullName);
    });

    it('rejects a duplicate idType + idCode (409)', async () => {
        const res = await request(app).post('/api/v1/guests')
            .set('Authorization', `Bearer ${ownerToken}`)
            .send({ fullName: `${fullName}-2`, phone: '0912345678', idType: 'PASSPORT', idCode });
        expect(res.status).toBe(409);
        expect(res.body.code).toBe('ALREADY_EXISTS');
    });
});
