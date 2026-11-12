import { Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { roomService } from '../../src/services/room.service';

const suffix = Date.now();
const roomNumber = `AUW-${suffix}`;
const actorEmail = `auw-${suffix}@example.com`;

let actorId: number;
let roomId: number;

beforeAll(async () => {
  const actor = await prisma.user.create({
    data: { firstName: 'A', lastName: 'W', email: actorEmail, password: 'x', role: Role.MANAGER },
  });
  actorId = actor.id;

  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 1,
      roomTypeId: await roomTypeId('Deluxe'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;
});

afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { userId: actorId } });
  await prisma.room.deleteMany({ where: { number: roomNumber } });
  await prisma.user.deleteMany({ where: { email: actorEmail } });
  await prisma.$disconnect();
});

describe('audit wiring', () => {
  it('records a STATUS_CHANGE when a room status changes', async () => {
    await roomService.update(roomId, { status: 'MAINTENANCE' }, actorId);

    const entries = await prisma.auditLog.findMany({ where: { entity: 'Room', entityId: roomId } });
    expect(entries).toHaveLength(1);
    expect(entries[0].action).toBe('STATUS_CHANGE');
    expect(entries[0].userId).toBe(actorId);
    expect(entries[0].before).toEqual({ status: 'AVAILABLE' });
    expect(entries[0].after).toEqual({ status: 'MAINTENANCE' });
  });
});
