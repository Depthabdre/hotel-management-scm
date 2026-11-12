import {
  FolioCategory,
  HouseKeepingType,
  InvoiceStatus,
  PaymentMethod,
  PaymentStatus,
  ReservationSource,
  ReservationStatus,
  Role,
  Room,
  RoomStatus,
  RoomType,
  User,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from './client';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { computeTotals, CURRENCY } from '../config/billing';

const DEMO_PASSWORD = 'password123';

const day = (offset: number) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

// bootstrap: guarantee one OWNER exists
async function ensureOwner() {
  const existing = await prisma.user.findFirst({ where: { role: Role.OWNER } });
  if (existing) return;
  const password = await bcrypt.hash('owner12345', env.BCRYPT_SALT_ROUNDS);
  const owner = await prisma.user.create({
    data: {
      firstName: 'Initial',
      lastName: 'Owner',
      email: 'owner@hotel.local',
      role: Role.OWNER,
      mustChangePassword: true,
      password,
    },
  });
  logger.info(`Seed OWNER created: ${owner.email}`);
}

async function seedUsers(): Promise<Record<string, User>> {
  const password = await bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_SALT_ROUNDS);
  const defs: [string, string, string, Role][] = [
    ['owner', 'Initial', 'Owner', Role.OWNER],
    ['admin', 'Ada', 'Admin', Role.ADMIN],
    ['manager', 'Meron', 'Manager', Role.MANAGER],
    ['frontdesk', 'Sara', 'Desk', Role.FRONT_DESK],
    ['housekeeping', 'Bruk', 'Keeper', Role.HOUSE_KEEPING],
    ['accountant', 'Kebede', 'Accountant', Role.ACCOUNTANT],
  ];

  const users: Record<string, User> = {};
  for (const [key, firstName, lastName, role] of defs) {
    const email = `${key}@hotel.local`;
    users[key] = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { firstName, lastName, email, role, password, mustChangePassword: false },
    });
  }
  logger.info(`Users ready (all password: ${DEMO_PASSWORD})`);
  return users;
}

const AMENITIES = [
  { key: 'wifi', label: 'Wifi', icon: 'wifi' },
  { key: 'refrigerator', label: 'Refrigerator', icon: 'refrigerator' },
  { key: 'air_conditioner', label: 'Air Conditioner', icon: 'air-vent' },
  { key: 'city_view', label: 'City view', icon: 'building' },
  { key: 'washing_machine', label: 'Washing machine', icon: 'washing-machine' },
  { key: 'tv', label: 'TV', icon: 'tv' },
  { key: 'safe', label: 'Safe', icon: 'lock' },
  { key: 'desk', label: 'Desk', icon: 'lamp-desk' },
  { key: 'balcony', label: 'Balcony', icon: 'fence' },
  { key: 'bathtub', label: 'Bathtub', icon: 'bath' },
];

async function seedAmenities() {
  for (const a of AMENITIES) {
    await prisma.amenity.upsert({ where: { key: a.key }, update: {}, create: a });
  }
  logger.info(`${AMENITIES.length} amenities ready`);
}

async function seedRoomTypes(): Promise<Record<string, RoomType>> {
  const defs = [
    {
      name: 'Single',
      basePrice: '1500',
      capacity: 1,
      amenities: ['wifi'],
      description: 'A compact room with one bed, ideal for a solo traveller.',
    },
    {
      name: 'Double',
      basePrice: '2500',
      capacity: 2,
      amenities: ['wifi', 'tv'],
      description: 'A comfortable room with one large bed.',
    },
    {
      name: 'Twin',
      basePrice: '2800',
      capacity: 2,
      amenities: ['wifi', 'air_conditioner'],
      description: 'Two separate beds, good for colleagues or friends.',
    },
    {
      name: 'Deluxe',
      basePrice: '4000',
      capacity: 2,
      amenities: ['wifi', 'air_conditioner', 'refrigerator', 'city_view'],
      description: 'A spacious room with a mini fridge and a view of the city.',
    },
    {
      name: 'Suite',
      basePrice: '6000',
      capacity: 3,
      amenities: ['wifi', 'air_conditioner', 'refrigerator', 'balcony', 'bathtub'],
      description: 'A separate living area, a balcony and a full bathroom.',
    },
    {
      name: 'Family',
      basePrice: '5000',
      capacity: 4,
      amenities: ['wifi', 'air_conditioner', 'tv'],
      description: 'Room for four, with space for children.',
    },
  ];

  const types: Record<string, RoomType> = {};
  for (const def of defs) {
    // Written on update too: the migration creates a type with no rooms inactive at a zero
    // price, which on a fresh database is every one of them.
    const data = { ...def, code: def.name.toUpperCase() };
    types[def.name] = await prisma.roomType.upsert({
      where: { name: def.name },
      update: { ...data, active: true },
      create: data,
    });
  }
  logger.info(`${defs.length} room types ready`);
  return types;
}

async function seedRooms(types: Record<string, RoomType>): Promise<Record<string, Room>> {
  // The first six are referenced by name elsewhere in the seed, so their numbers are fixed.
  const defs = [
    { number: '101', floor: 1, type: 'Single', status: RoomStatus.AVAILABLE },
    { number: '102', floor: 1, type: 'Double', status: RoomStatus.AVAILABLE },
    { number: '201', floor: 2, type: 'Twin', status: RoomStatus.AVAILABLE },
    { number: '202', floor: 2, type: 'Deluxe', status: RoomStatus.OCCUPIED },
    { number: '301', floor: 3, type: 'Suite', status: RoomStatus.AVAILABLE },
    { number: '302', floor: 3, type: 'Family', status: RoomStatus.MAINTENANCE },
  ];

  // Enough inventory that a booking flow can be exercised repeatedly without running dry.
  const spread = ['Single', 'Double', 'Twin', 'Deluxe', 'Suite', 'Family'];
  for (let floor = 1; floor <= 4; floor += 1) {
    for (let n = 3; n <= 8; n += 1) {
      defs.push({
        number: `${floor}0${n}`,
        floor,
        type: spread[(floor + n) % spread.length],
        status: RoomStatus.AVAILABLE,
      });
    }
  }

  const rooms: Record<string, Room> = {};
  for (const def of defs) {
    const { type, ...rest } = def;
    rooms[def.number] = await prisma.room.upsert({
      where: { number: def.number },
      update: {},
      create: { ...rest, roomTypeId: types[type].id },
    });
  }
  logger.info(`${defs.length} rooms ready`);
  return rooms;
}

async function seedSeasonalPrices(types: Record<string, RoomType>) {
  if ((await prisma.seasonalPrice.count()) > 0) return;
  await prisma.seasonalPrice.createMany({
    data: [
      {
        roomTypeId: types.Deluxe.id,
        name: 'Festive DELUXE',
        startDate: day(20),
        endDate: day(45),
        rate: '5200',
      },
      {
        roomTypeId: types.Suite.id,
        name: 'Festive SUITE',
        startDate: day(20),
        endDate: day(45),
        rate: '7500',
      },
    ],
  });
  logger.info('Seasonal prices ready');
}

async function seedGuests() {
  const abebe = await prisma.guest.upsert({
    where: { idType_idCode: { idType: 'FAYDA', idCode: 'SCM-DEMO-ID-001' } },
    update: {},
    create: {
      fullName: 'Synthetic Guest One',
      phone: '0000000001',
      email: 'guest.one@example.invalid',
      idType: 'FAYDA',
      idCode: 'SCM-DEMO-ID-001',
      nationality: 'Ethiopian',
    },
  });
  const sara = await prisma.guest.upsert({
    where: { idType_idCode: { idType: 'PASSPORT', idCode: 'SCM-DEMO-ID-002' } },
    update: {},
    create: {
      fullName: 'Synthetic Guest Two',
      phone: '0000000002',
      email: 'guest.two@example.invalid',
      idType: 'PASSPORT',
      idCode: 'SCM-DEMO-ID-002',
      nationality: 'American',
    },
  });
  logger.info('Guests ready');
  return { abebe, sara };
}

async function seedReservationFlow(
  users: Record<string, User>,
  rooms: Record<string, Room>,
  guests: { abebe: { id: number; fullName: string }; sara: { id: number } },
) {
  if ((await prisma.reservation.count()) > 0) {
    logger.info('Reservations already present, skipping flow');
    return;
  }
  const deskId = users.frontdesk.id;

  // PENDING (future request)
  await prisma.reservation.create({
    data: {
      roomId: rooms['101'].id,
      guestId: guests.abebe.id,
      createdById: deskId,
      checkIn: day(10),
      checkOut: day(13),
      adults: 1,
      source: ReservationSource.WALK_IN,
      status: ReservationStatus.PENDING,
      totalAmount: '4500',
    },
  });

  // CONFIRMED (upcoming)
  await prisma.reservation.create({
    data: {
      roomId: rooms['102'].id,
      guestId: guests.sara.id,
      createdById: deskId,
      checkIn: day(5),
      checkOut: day(8),
      adults: 2,
      source: ReservationSource.ONLINE,
      status: ReservationStatus.CONFIRMED,
      totalAmount: '7500',
    },
  });

  // CHECKED_IN with an OPEN folio (room 202 is OCCUPIED)
  await prisma.reservation.create({
    data: {
      roomId: rooms['202'].id,
      guestId: guests.sara.id,
      createdById: deskId,
      checkIn: day(-1),
      checkOut: day(2),
      adults: 2,
      source: ReservationSource.WALK_IN,
      status: ReservationStatus.CHECKED_IN,
      checkedInAt: new Date(),
      totalAmount: '12000',
      folio: {
        create: {
          status: 'OPEN',
          items: {
            create: [
              {
                description: 'Room charge (3 nights)',
                amount: '12000',
                category: FolioCategory.ROOM,
              },
              { description: 'Mini bar', amount: '450', category: FolioCategory.MINIBAR },
              {
                description: 'Breakfast x2',
                category: FolioCategory.BREAKFAST,
                quantity: 2,
                unitPrice: '225',
                amount: '450',
              },
            ],
          },
        },
      },
    },
  });

  // CHECKED_OUT with a CLOSED folio, then a paid invoice over it
  const checkedOut = await prisma.reservation.create({
    data: {
      roomId: rooms['201'].id,
      guestId: guests.abebe.id,
      createdById: deskId,
      checkIn: day(-4),
      checkOut: day(-1),
      adults: 1,
      source: ReservationSource.PHONE,
      status: ReservationStatus.CHECKED_OUT,
      checkedInAt: day(-4),
      checkedOutAt: day(-1),
      totalAmount: '8400',
      folio: {
        create: {
          status: 'CLOSED',
          closedAt: day(-1),
          items: {
            create: [
              {
                description: 'Room charge (3 nights)',
                amount: '8400',
                category: FolioCategory.ROOM,
              },
              { description: 'Laundry', amount: '300', category: FolioCategory.LAUNDRY },
            ],
          },
        },
      },
    },
    include: { folio: { include: { items: true } } },
  });

  const folio = checkedOut.folio!;
  const totals = computeTotals(folio.items.map((i) => i.amount));
  const invoice = await prisma.invoice.create({
    data: {
      number: 'INV-2026-000001',
      folioId: folio.id,
      reservationId: checkedOut.id,
      billedTo: guests.abebe.fullName,
      currency: CURRENCY,
      subtotal: totals.subtotal,
      serviceCharge: totals.serviceCharge,
      vat: totals.vat,
      total: totals.total,
      issuedById: users.accountant.id,
      status: InvoiceStatus.PAID,
      paidAt: day(-1),
      items: { connect: folio.items.map((i) => ({ id: i.id })) },
    },
  });
  await prisma.payment.create({
    data: {
      folioId: folio.id,
      invoiceId: invoice.id,
      amount: totals.total,
      method: PaymentMethod.CASH,
      status: PaymentStatus.COMPLETED,
      recordedById: users.accountant.id,
    },
  });

  // CANCELLED
  await prisma.reservation.create({
    data: {
      roomId: rooms['101'].id,
      guestId: guests.sara.id,
      createdById: deskId,
      checkIn: day(3),
      checkOut: day(5),
      adults: 1,
      source: ReservationSource.ONLINE,
      status: ReservationStatus.CANCELLED,
      totalAmount: '3000',
    },
  });

  logger.info(
    'Reservation flow ready (pending, confirmed, checked-in+folio, checked-out+invoice, cancelled)',
  );
}

async function seedTasks(users: Record<string, User>, rooms: Record<string, Room>) {
  if ((await prisma.houseKeepingTask.count()) > 0) return;
  await prisma.houseKeepingTask.create({
    data: {
      roomId: rooms['302'].id,
      taskType: HouseKeepingType.MAINTENANCE,
      status: 'PENDING',
      note: 'AC not cooling',
      createdById: users.frontdesk.id,
    },
  });
  await prisma.houseKeepingTask.create({
    data: {
      roomId: rooms['202'].id,
      taskType: HouseKeepingType.CLEANING,
      status: 'PENDING',
      createdById: users.frontdesk.id,
    },
  });
  logger.info('Housekeeping tasks ready');
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    await ensureOwner();
    logger.info('Production seed: owner only');
    return;
  }

  const users = await seedUsers();
  await seedAmenities();
  const types = await seedRoomTypes();
  const rooms = await seedRooms(types);
  await seedSeasonalPrices(types);
  const guests = await seedGuests();
  await seedReservationFlow(users, rooms, guests);
  await seedTasks(users, rooms);
  logger.info('Demo seed complete');
}

main()
  .catch(logger.error)
  .finally(() => prisma.$disconnect());
