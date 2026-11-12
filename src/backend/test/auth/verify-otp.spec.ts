import request from 'supertest';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import app from '../../src/app';
import { prisma } from '../../src/prisma/client';
import sendEmail from '../../src/providers/email.provider';

const sendEmailMock = sendEmail as jest.Mock;
const suffix = Date.now();
const email = `vo-${suffix}@e.com`;

async function requestOtp(): Promise<string> {
  sendEmailMock.mockClear();
  await request(app).post('/api/v1/auth/forgot-password').send({ email });
  const body = sendEmailMock.mock.calls[0].join(' ');
  return body.match(/code is (\d{6})/)![1];
}

beforeAll(async () => {
  await prisma.user.create({
    data: {
      firstName: 'V',
      lastName: 'O',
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

describe('POST /api/v1/auth/verify-reset-otp', () => {
  it('400 INVALID_TOKEN for a wrong code', async () => {
    await requestOtp();
    const res = await request(app)
      .post('/api/v1/auth/verify-reset-otp')
      .send({ email, otp: '000000' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_TOKEN');
  });

  it('400 VALIDATION_ERROR when otp is not 6 digits', async () => {
    const res = await request(app)
      .post('/api/v1/auth/verify-reset-otp')
      .send({ email, otp: '123' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('200 for the correct code, and does not consume it', async () => {
    const otp = await requestOtp();

    const verify = await request(app).post('/api/v1/auth/verify-reset-otp').send({ email, otp });
    expect(verify.status).toBe(200);
    expect(verify.body.data).toEqual({ valid: true });

    // still usable: the same OTP resets the password
    const reset = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ email, resetToken: otp, newPassword: 'brandNew123' });
    expect(reset.status).toBe(200);
  });
});
