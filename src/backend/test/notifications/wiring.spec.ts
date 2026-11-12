import { HouseKeepingType, NotificationType, Role } from '@prisma/client';
import { prisma } from '../../src/prisma/client';
import { roomTypeId } from '../helpers/room-type';
import { housekeepingService } from '../../src/services/housekeeping.service';

const suffix = Date.now();
const roomNumber = `NW-${suffix}`;
const keeperEmail = `nw-keeper-${suffix}@example.com`;
const creatorEmail = `nw-creator-${suffix}@example.com`;

let keeperId: number;
let creatorId: number;
let roomId: number;

beforeAll(async () => {
  const keeper = await prisma.user.create({
    data: {
      firstName: 'Wire',
      lastName: 'Keeper',
      email: keeperEmail,
      password: 'secret-hash',
      role: Role.HOUSE_KEEPING,
    },
  });
  keeperId = keeper.id;

  const creator = await prisma.user.create({
    data: {
      firstName: 'Wire',
      lastName: 'Creator',
      email: creatorEmail,
      password: 'secret-hash',
      role: Role.FRONT_DESK,
    },
  });
  creatorId = creator.id;

  const room = await prisma.room.create({
    data: {
      number: roomNumber,
      floor: 2,
      roomTypeId: await roomTypeId('Double'),
      status: 'AVAILABLE',
      active: true,
    },
  });
  roomId = room.id;
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: [keeperId, creatorId] } } });
  await prisma.auditLog.deleteMany({ where: { userId: { in: [keeperId, creatorId] } } });
  await prisma.houseKeepingTask.deleteMany({ where: { roomId } });
  await prisma.room.deleteMany({ where: { id: roomId } });
  await prisma.user.deleteMany({ where: { id: { in: [keeperId, creatorId] } } });
  await prisma.$disconnect();
});

describe('notification wiring', () => {
  it('notifies housekeeping when a cleaning task is created', async () => {
    const task = await housekeepingService.create(
      { roomId, taskType: HouseKeepingType.CLEANING, note: 'Wiring check' },
      creatorId,
    );

    const rows = await prisma.notification.findMany({
      where: { entityId: task.id, type: NotificationType.HOUSEKEEPING_TASK_CREATED },
    });

    expect(rows.map((r) => r.userId)).toContain(keeperId);
    expect(rows[0].link).toBe(`/housekeeping?taskId=${task.id}`);
    expect(rows[0].body).toBe('Wiring check');
  });

  it('notifies the front desk when the task is completed', async () => {
    const task = await housekeepingService.create({ roomId, note: 'Complete me' }, creatorId);

    await housekeepingService.updateStatus(task.id, { status: 'DONE' }, keeperId);

    const rows = await prisma.notification.findMany({
      where: { entityId: task.id, type: NotificationType.HOUSEKEEPING_TASK_DONE },
    });

    expect(rows.map((r) => r.userId)).toContain(creatorId);
    expect(rows.map((r) => r.userId)).not.toContain(keeperId);
    expect(rows[0].title).toBe(`Room ${roomNumber} is ready`);
  });

  it('raises a maintenance notification alongside the task', async () => {
    const task = await housekeepingService.create(
      { roomId, taskType: HouseKeepingType.MAINTENANCE, note: 'AC broken' },
      creatorId,
    );

    const rows = await prisma.notification.findMany({
      where: { entityId: roomId, type: NotificationType.ROOM_MAINTENANCE },
    });

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.map((r) => r.userId)).toContain(keeperId);
    expect(task.taskType).toBe(HouseKeepingType.MAINTENANCE);
  });
});
