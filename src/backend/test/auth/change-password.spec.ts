import request from 'supertest';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import { signAccessToken, signRefreshToken } from '../../src/utils/jwt';
import { hashToken } from '../../src/utils/token-hash';

const suffix = Date.now();
const email = `cp-${suffix}@e.com`;
let userId: number;
let token: string;
let oldRefreshToken: string;

beforeAll(async () => {
    const user = await prisma.user.create({
        data: { firstName: 'C', lastName: 'P', email, password: await bcrypt.hash('oldPass123', 10), role: Role.FRONT_DESK },
    });
    userId = user.id;
    token = signAccessToken({ sub: user.id, role: user.role });

    // a real refresh token, as if the user had already logged in on this device
    oldRefreshToken = signRefreshToken({ sub: user.id, role: user.role });
    await prisma.user.update({ where: { id: userId }, data: { refreshToken: hashToken(oldRefreshToken) } });
});
afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
});

describe('POST /api/v1/auth/change-password', () => {
    it('401 when current password is wrong', async () => {
        const res = await request(app).post('/api/v1/auth/change-password')
            .set('Authorization', `Bearer ${token}`)
            .send({ currentPassword: 'WRONG', newPassword: 'newPass123' });
        expect(res.status).toBe(401);
        expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('400 when newPassword is too short', async () => {
        const res = await request(app).post('/api/v1/auth/change-password')
            .set('Authorization', `Bearer ${token}`)
            .send({ currentPassword: 'oldPass123', newPassword: 'short' });
        expect(res.status).toBe(400);
    });

    it('200 changes the password and returns fresh tokens', async () => {
        const res = await request(app).post('/api/v1/auth/change-password')
            .set('Authorization', `Bearer ${token}`)
            .send({ currentPassword: 'oldPass123', newPassword: 'newPass123' });
        expect(res.status).toBe(200);
        expect(res.body.data.accessToken).toBeTruthy();
        expect(res.body.data.refreshToken).toBeTruthy();
        expect(res.body.data.refreshToken).not.toBe(oldRefreshToken);

        const fresh = await prisma.user.findUnique({ where: { id: userId } });
        expect(await bcrypt.compare('newPass123', fresh!.password)).toBe(true);
    });

    it('the old refresh token no longer works (older sessions revoked)', async () => {
        const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: oldRefreshToken });
        expect(res.status).toBe(401);
        expect(res.body.code).toBe('INVALID_TOKEN');
    });

    it('the new refresh token from the response works (current device stays signed in)', async () => {
        const changeRes = await request(app).post('/api/v1/auth/login').send({ email, password: 'newPass123' });
        const newRefreshToken = changeRes.body.data.refreshToken;
        const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: newRefreshToken });
        expect(res.status).toBe(200);
        expect(res.body.data.accessToken).toBeTruthy();
    });
});

