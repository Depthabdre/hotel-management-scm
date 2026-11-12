import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken } from '../../src/utils/jwt';

const suffix = Date.now();
const ownerToken = signAccessToken({ sub: 1, role: Role.OWNER });
const managerToken = signAccessToken({ sub: 2, role: Role.MANAGER });
const frontDeskToken = signAccessToken({ sub: 3, role: Role.FRONT_DESK });
const emails: string[] = [];

afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
});

describe('POST /api/v1/users', () => {
    it('401 without a token', async () => {
        const res = await request(app).post('/api/v1/users').send({});
        expect(res.status).toBe(401);
    });

    it('403 for a role that cannot create (FRONT_DESK)', async () => {
        const res = await request(app).post('/api/v1/users')
            .set('Authorization', `Bearer ${frontDeskToken}`)
            .send({ firstName: 'A', lastName: 'B', email: `x-${suffix}@e.com`, role: Role.FRONT_DESK });
        expect(res.status).toBe(403);
    });

    it('403 when assigning a role above your rank (MANAGER creating OWNER)', async () => {
        const res = await request(app).post('/api/v1/users')
            .set('Authorization', `Bearer ${managerToken}`)
            .send({ firstName: 'A', lastName: 'B', email: `esc-${suffix}@e.com`, role: Role.OWNER });
        expect(res.status).toBe(403);
        expect(res.body.code).toBe('FORBIDDEN');
    });

    it('201 creating a lower role, and never returns a password/temp password', async () => {
        const email = `fd-${suffix}@e.com`;
        emails.push(email);
        const res = await request(app).post('/api/v1/users')
            .set('Authorization', `Bearer ${ownerToken}`)
            .send({ firstName: 'Front', lastName: 'Desk', email, role: Role.FRONT_DESK });
        expect(res.status).toBe(201);
        expect(res.body.data.email).toBe(email);
        expect(res.body.data.password).toBeUndefined();
        expect(res.body.data.tempPassword).toBeUndefined();
    });

    it('409 on duplicate email', async () => {
        const email = `dup-${suffix}@e.com`;
        emails.push(email);
        const body = { firstName: 'D', lastName: 'U', email, role: Role.FRONT_DESK };
        await request(app).post('/api/v1/users').set('Authorization', `Bearer ${ownerToken}`).send(body);
        const res = await request(app).post('/api/v1/users').set('Authorization', `Bearer ${ownerToken}`).send(body);
        expect(res.status).toBe(409);
        expect(res.body.code).toBe('USER_EXISTS');
    });
});