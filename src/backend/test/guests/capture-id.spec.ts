jest.mock('../../src/services/upload.service', () => ({
  uploadService: {
    uploadIdImage: jest
      .fn()
      .mockResolvedValue('https://res.cloudinary.com/demo/image/upload/v1/guest-ids/test.jpg'),
  },
}));

import { Role } from '@prisma/client';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import request from 'supertest';
import app from '../../src/app';

const suffix = Date.now();
const userEmail = `id-${suffix}@example.com`;
const guestName = `ID-GUEST-${suffix}`;
let token: string;
let guestId: number;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { firstName: 'I', lastName: 'D', email: userEmail, password: 'x', role: Role.FRONT_DESK },
  });
  token = signAccessToken({ sub: user.id, role: user.role });
  const guest = await prisma.guest.create({ data: { fullName: guestName, phone: '123' } });
  guestId = guest.id;
});

afterAll(async () => {
  await prisma.guest.deleteMany({ where: { fullName: guestName } });
  await prisma.user.deleteMany({ where: { email: userEmail } });
  await prisma.$disconnect();
});

describe('POST /api/v1/guests/:id/id-photo', () => {
  it('rejects when no file is attached (400)', async () => {
    const res = await request(app)
      .post(`/api/v1/guests/${guestId}/id-photo`)
      .set('Authorization', `Bearer ${token}`)
      .field('idType', 'PASSPORT')
      .field('idCode', `EP-${suffix}`);
    expect(res.status).toBe(400);
  });

  it('rejects when idType or idCode is missing (400)', async () => {
    const res = await request(app)
      .post(`/api/v1/guests/${guestId}/id-photo`)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('fake-image-bytes'), {
        filename: 'id.jpg',
        contentType: 'image/jpeg',
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('uploads an ID image and stores the URL (200)', async () => {
    const res = await request(app)
      .post(`/api/v1/guests/${guestId}/id-photo`)
      .set('Authorization', `Bearer ${token}`)
      .field('idType', 'PASSPORT')
      .field('idCode', `EP-${suffix}`)
      .attach('file', Buffer.from('fake-image-bytes'), {
        filename: 'id.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.idUrl).toContain('cloudinary');
    expect(res.body.data.idType).toBe('PASSPORT');

    const guest = await prisma.guest.findUnique({ where: { id: guestId } });
    expect(guest?.idUrl).toBeTruthy();
  });
});
