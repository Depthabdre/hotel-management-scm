import request from 'supertest';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import sendEmail from '../../src/providers/email.provider';

const sendEmailMock = sendEmail as jest.Mock;
const suffix = Date.now();
const email = `pr-${suffix}@e.com`;

beforeAll(async () => {
  await prisma.user.create({
    data: {
      firstName: 'P',
      lastName: 'R',
      email,
      password: await bcrypt.hash('oldPass123', 10),
      role: Role.FRONT_DESK,
    },
  });
});
afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});
beforeEach(() => sendEmailMock.mockClear());

describe('password reset', () => {
  it('forgot-password returns 404 EMAIL_NOT_FOUND for an unknown address', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: `nobody-${suffix}@e.com` });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('EMAIL_NOT_FOUND');
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it('reset with an invalid token returns 400 INVALID_TOKEN', async () => {
    const res = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ email, resetToken: 'not-a-real-token', newPassword: 'newPass123' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_TOKEN');
  });

  it('full flow: forgot → email token → reset → new password works', async () => {
    // request - 200 and an email was "sent"
    const forgot = await request(app).post('/api/v1/auth/forgot-password').send({ email });
    expect(forgot.status).toBe(200);
    expect(sendEmailMock).toHaveBeenCalledTimes(1);

    // pull the 6-digit OTP out of the email the mock received
    const emailBody = sendEmailMock.mock.calls[0].join(' ');
    const rawToken = emailBody.match(/code is (\d{6})/)?.[1];
    expect(rawToken).toBeTruthy();

    // redeem it
    const reset = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ email, resetToken: rawToken, newPassword: 'brandNew123' });
    expect(reset.status).toBe(200);

    // the new password now logs in; token was cleared
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'brandNew123' });
    expect(login.status).toBe(200);
    const fresh = await prisma.user.findUnique({ where: { email } });
    expect(fresh?.passwordResetToken).toBeNull();
  });
});
