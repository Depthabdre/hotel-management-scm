import { Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { resolveStaff } from '../../src/services/telegram-identity.service';

const suffix = Date.now();
const handle = `ident_${suffix}`.slice(0, 32);
const chatId = `9${suffix}`.slice(0, 12);
const otherChatId = `8${suffix}`.slice(0, 12);

let staffId: number;
let inactiveId: number;

beforeAll(async () => {
  const staff = await prisma.user.create({
    data: {
      firstName: 'Ident',
      lastName: 'Staff',
      email: `ident-${suffix}@example.com`,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
      telegramUsername: handle,
    },
  });
  staffId = staff.id;

  const inactive = await prisma.user.create({
    data: {
      firstName: 'Gone',
      lastName: 'Staff',
      email: `gone-${suffix}@example.com`,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
      telegramUsername: `gone_${suffix}`.slice(0, 32),
      active: false,
    },
  });
  inactiveId = inactive.id;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [staffId, inactiveId] } } });
  await prisma.$disconnect();
});

describe('telegram identity resolution', () => {
  it('rejects an unknown telegram account', async () => {
    expect(await resolveStaff({ chatId: '1', username: 'nobody_here_at_all' })).toBeNull();
  });

  it('rejects a sender with no username and no pinned chat id', async () => {
    expect(await resolveStaff({ chatId: '2' })).toBeNull();
  });

  it('matches on username and pins the chat id on first contact', async () => {
    const caller = await resolveStaff({ chatId, username: handle });

    expect(caller).toMatchObject({ id: staffId, role: Role.FRONT_DESK, name: 'Ident' });
    const stored = await prisma.user.findUnique({ where: { id: staffId } });
    expect(stored?.telegramChatId).toBe(chatId);
  });

  it('resolves by pinned chat id even when the username changes', async () => {
    const caller = await resolveStaff({ chatId, username: 'renamed_on_telegram' });
    expect(caller).toMatchObject({ id: staffId });
  });

  it('does not move a pinned chat id to another account', async () => {
    await prisma.user.update({
      where: { id: inactiveId },
      data: { active: true, telegramUsername: `claim_${suffix}`.slice(0, 32) },
    });

    // The impostor sends from a chat id already pinned to someone else.
    const caller = await resolveStaff({ chatId, username: `claim_${suffix}`.slice(0, 32) });
    expect(caller?.id).toBe(staffId);

    await prisma.user.update({ where: { id: inactiveId }, data: { active: false } });
  });

  it('rejects a deactivated staff member', async () => {
    const caller = await resolveStaff({
      chatId: otherChatId,
      username: `claim_${suffix}`.slice(0, 32),
    });
    expect(caller).toBeNull();
  });
});
