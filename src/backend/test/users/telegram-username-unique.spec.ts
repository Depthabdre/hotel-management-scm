import { Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { userService } from '../../src/services/user.service';

const suffix = Date.now();
const handle = `tgu_${suffix}`.slice(0, 32);
const ownerEmail = `tgu-owner-${suffix}@example.com`;
const otherEmail = `tgu-other-${suffix}@example.com`;
const creator = { id: 0, role: Role.OWNER };

let ownerId: number;
let otherId: number;

beforeAll(async () => {
  const owner = await prisma.user.create({
    data: {
      firstName: 'Handle',
      lastName: 'Owner',
      email: ownerEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
      telegramUsername: handle,
    },
  });
  ownerId = owner.id;

  const other = await prisma.user.create({
    data: {
      firstName: 'Handle',
      lastName: 'Other',
      email: otherEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  otherId = other.id;
  creator.id = other.id;
});

afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { userId: { in: [ownerId, otherId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [ownerId, otherId] } } });
  await prisma.$disconnect();
});

describe('telegram username uniqueness', () => {
  it('rejects assigning a handle already linked to another account', async () => {
    await expect(
      userService.updateUser(otherId, { telegramUsername: handle }, creator),
    ).rejects.toMatchObject({ status: 409, code: 'TELEGRAM_USERNAME_TAKEN' });
  });

  it('rejects creating a user with a taken handle', async () => {
    await expect(
      userService.createUser(
        {
          firstName: 'New',
          lastName: 'Hire',
          email: `tgu-new-${suffix}@example.com`,
          role: Role.HOUSE_KEEPING,
          telegramUsername: handle,
        },
        { id: ownerId, role: Role.OWNER },
      ),
    ).rejects.toMatchObject({ status: 409, code: 'TELEGRAM_USERNAME_TAKEN' });
  });

  it('allows the owner to keep their own handle on an unrelated update', async () => {
    const updated = await userService.updateUser(
      ownerId,
      { telegramUsername: handle, firstName: 'Renamed' },
      { id: ownerId, role: Role.FRONT_DESK },
    );

    expect(updated.telegramUsername).toBe(handle);
    expect(updated.firstName).toBe('Renamed');
  });

  it('allows many accounts to have no handle at all', async () => {
    const updated = await userService.updateUser(
      otherId,
      { telegramUsername: null },
      { id: otherId, role: Role.FRONT_DESK },
    );

    expect(updated.telegramUsername).toBeNull();
  });
});
