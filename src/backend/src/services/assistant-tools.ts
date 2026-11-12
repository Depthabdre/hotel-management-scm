import { Prisma, ReservationStatus, Role, RoomStatus } from '@prisma/client';
import { prisma } from '../prisma/client';
import { roomService } from './room.service';
import { reportService } from './report.service';
import { housekeepingService } from './housekeeping.service';
import { reservationService } from './reservation.service';
import { checkoutService } from './checkout.service';
import { invoiceService } from './invoice.service';
import { guestService } from './guest.service';
import { dashboardService } from './dashboard.service';
import { auditService } from './audit.service';

export interface AssistantCaller {
  id: number;
  role: Role;
  name: string;
}

interface AssistantTool {
  name: string;
  description: string;
  roles: Role[];
  parameters: Record<string, unknown>;
  run: (args: Record<string, unknown>, caller: AssistantCaller) => Promise<unknown>;
}

const ALL_STAFF: Role[] = [
  Role.OWNER,
  Role.MANAGER,
  Role.ADMIN,
  Role.FRONT_DESK,
  Role.HOUSE_KEEPING,
  Role.ACCOUNTANT,
];
const DESK: Role[] = [Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK];
const MONEY: Role[] = [Role.OWNER, Role.MANAGER, Role.ACCOUNTANT];

const noArgs = { type: 'object', properties: {} };
const asString = (value: unknown) => (typeof value === 'string' ? value : undefined);

const dayRange = (day?: string) => {
  const from = day ? new Date(`${day}T00:00:00.000Z`) : new Date();
  if (Number.isNaN(from.getTime())) throw new Error('Invalid date, expected YYYY-MM-DD');
  from.setUTCHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setUTCDate(to.getUTCDate() + 1);
  return { from, to };
};

export const assistantTools: AssistantTool[] = [
  {
    name: 'get_room_stats',
    description: 'Counts of rooms by status and how many are occupied right now.',
    roles: ALL_STAFF,
    parameters: noArgs,
    run: () => roomService.stats(),
  },
  {
    name: 'get_available_rooms',
    description:
      'Rooms free for a stay. Dates are YYYY-MM-DD. Use this before quoting availability.',
    roles: DESK,
    parameters: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'Check-in date, YYYY-MM-DD' },
        to: { type: 'string', description: 'Check-out date, YYYY-MM-DD' },
        roomType: { type: 'string', description: 'Room type name, for example Deluxe' },
      },
      required: ['from', 'to'],
    },
    run: async (args) => {
      const from = new Date(String(args.from));
      const to = new Date(String(args.to));
      if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()))
        throw new Error('Invalid dates, expected YYYY-MM-DD');

      // Types are managed at runtime now, so match the name the caller used.
      const name = asString(args.roomType);
      const match = name
        ? await prisma.roomType.findFirst({
            where: { name: { equals: name, mode: 'insensitive' }, active: true },
          })
        : null;
      if (name && !match) throw new Error(`No room type called ${name}`);

      const result = await roomService.availableForStay({
        from,
        to,
        roomTypeId: match?.id,
        page: 1,
        limit: 10,
      });
      return {
        total: result.meta.total,
        rooms: result.data.map((r) => ({
          number: r.number,
          type: r.type.name,
          capacity: r.type.capacity,
          basePrice: r.type.basePrice.toString(),
        })),
      };
    },
  },
  {
    name: 'get_arrivals_and_departures',
    description: 'Guests arriving and departing on a date. Defaults to today.',
    roles: DESK,
    parameters: {
      type: 'object',
      properties: { date: { type: 'string', description: 'YYYY-MM-DD, defaults to today' } },
    },
    run: async (args) => {
      const { from, to } = dayRange(asString(args.date));
      const include = { guest: true, room: true };

      const [arrivals, departures] = await Promise.all([
        prisma.reservation.findMany({
          where: { checkIn: { gte: from, lt: to }, status: { notIn: ['CANCELLED', 'NO_SHOW'] } },
          include,
          take: 20,
        }),
        prisma.reservation.findMany({
          where: { checkOut: { gte: from, lt: to }, status: { notIn: ['CANCELLED', 'NO_SHOW'] } },
          include,
          take: 20,
        }),
      ]);

      const shape = (r: (typeof arrivals)[number]) => ({
        id: r.id,
        guest: r.guest.fullName,
        room: r.room.number,
        status: r.status,
      });
      return {
        date: from.toISOString().slice(0, 10),
        arrivals: arrivals.map(shape),
        departures: departures.map(shape),
      };
    },
  },
  {
    name: 'find_reservation',
    description: 'Look up reservations by guest name, phone, or room number.',
    roles: DESK,
    parameters: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Guest name, phone, or room number' } },
      required: ['query'],
    },
    run: async (args) => {
      const search = String(args.query);
      const rows = await prisma.reservation.findMany({
        where: {
          OR: [
            { guest: { fullName: { contains: search, mode: 'insensitive' } } },
            { guest: { phone: { contains: search } } },
            { room: { number: { contains: search, mode: 'insensitive' } } },
          ],
        },
        include: { guest: true, room: true },
        orderBy: { checkIn: 'desc' },
        take: 10,
      });

      return rows.map((r) => ({
        id: r.id,
        guest: r.guest.fullName,
        room: r.room.number,
        status: r.status,
        checkIn: r.checkIn.toISOString().slice(0, 10),
        checkOut: r.checkOut.toISOString().slice(0, 10),
        total: r.totalAmount.toString(),
      }));
    },
  },
  {
    name: 'get_housekeeping_tasks',
    description: 'Housekeeping and maintenance tasks, newest first.',
    roles: ALL_STAFF,
    parameters: {
      type: 'object',
      properties: { status: { type: 'string', enum: ['PENDING', 'DONE'] } },
    },
    run: async (args) => {
      const result = await housekeepingService.findAll({
        status: args.status as never,
        page: 1,
        limit: 10,
      } as never);
      return result.data.map((t) => ({
        id: t.id,
        room: t.room.number,
        type: t.taskType,
        status: t.status,
        note: t.note,
      }));
    },
  },
  {
    name: 'create_housekeeping_task',
    description:
      'Raise a cleaning or maintenance task for a room. Confirm the room number with the user before calling.',
    roles: [Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK, Role.HOUSE_KEEPING],
    parameters: {
      type: 'object',
      properties: {
        roomNumber: { type: 'string', description: 'The room number, for example 301' },
        taskType: { type: 'string', enum: ['CLEANING', 'MAINTENANCE'] },
        note: { type: 'string' },
      },
      required: ['roomNumber'],
    },
    run: async (args, caller) => {
      const room = await prisma.room.findUnique({ where: { number: String(args.roomNumber) } });
      if (!room) throw new Error(`No room numbered ${args.roomNumber}`);

      const task = await housekeepingService.create(
        {
          roomId: room.id,
          taskType: (args.taskType as never) ?? 'CLEANING',
          note: asString(args.note),
        } as never,
        caller.id,
      );
      return { id: task.id, room: room.number, type: task.taskType, status: task.status };
    },
  },
  {
    name: 'get_dashboard',
    description:
      'The caller role dashboard. Good first call for a broad how are we doing question.',
    roles: ALL_STAFF,
    parameters: noArgs,
    run: (_args, caller) => dashboardService.getDashboard({ role: caller.role }),
  },
  {
    name: 'get_reservation_detail',
    description: 'Full detail for one reservation by its id.',
    roles: DESK,
    parameters: {
      type: 'object',
      properties: { reservationId: { type: 'integer' } },
      required: ['reservationId'],
    },
    run: (args) => reservationService.findById(Number(args.reservationId)),
  },
  {
    name: 'get_folio',
    description: 'Charges posted to a reservation folio.',
    roles: [...DESK, Role.ACCOUNTANT],
    parameters: {
      type: 'object',
      properties: { reservationId: { type: 'integer' } },
      required: ['reservationId'],
    },
    run: (args) => reservationService.getFolio(Number(args.reservationId)),
  },
  {
    name: 'get_checkout_summary',
    description:
      'Server-computed bill for a reservation: charges, paid, and balance. Never add these up yourself.',
    roles: [...DESK, Role.ACCOUNTANT],
    parameters: {
      type: 'object',
      properties: { reservationId: { type: 'integer' } },
      required: ['reservationId'],
    },
    run: (args) => checkoutService.summary(Number(args.reservationId)),
  },
  {
    name: 'add_folio_charge',
    description:
      'Post a charge to a reservation folio, for example a minibar or laundry item. Confirm the amount and reservation before calling.',
    roles: [...DESK, Role.ACCOUNTANT],
    parameters: {
      type: 'object',
      properties: {
        reservationId: { type: 'integer' },
        description: { type: 'string' },
        amount: { type: 'number' },
        category: {
          type: 'string',
          enum: [
            'ROOM_SERVICE',
            'RESTAURANT',
            'BREAKFAST',
            'BAR',
            'MINIBAR',
            'SPA',
            'LAUNDRY',
            'PARKING',
            'TRANSPORT',
            'TOUR',
            'CONFERENCE',
            'TELEPHONE',
            'INTERNET',
            'GIFT_SHOP',
            'DAMAGE',
            'OTHER',
          ],
        },
      },
      required: ['reservationId', 'description', 'amount'],
    },
    run: (args, caller) =>
      reservationService.addFolioItems(
        Number(args.reservationId),
        {
          items: [
            {
              description: String(args.description),
              amount: Number(args.amount),
              category: (args.category as never) ?? 'OTHER',
            },
          ],
        } as never,
        caller.id,
      ),
  },
  {
    name: 'find_guest',
    description: 'Search guests by name, phone, or email.',
    roles: DESK,
    parameters: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
    run: async (args) => {
      const result = await guestService.findAll({
        search: String(args.query),
        page: 1,
        limit: 10,
      } as never);
      return result.data.map((g) => ({
        id: g.id,
        name: g.fullName,
        phone: g.phone,
        email: g.email,
        hasIdOnFile: Boolean(g.idUrl),
      }));
    },
  },
  {
    name: 'get_room_price',
    description: 'Quoted price for a room across a stay, seasonal rates included.',
    roles: DESK,
    parameters: {
      type: 'object',
      properties: {
        roomNumber: { type: 'string' },
        from: { type: 'string', description: 'YYYY-MM-DD' },
        to: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['roomNumber', 'from', 'to'],
    },
    run: async (args) => {
      const room = await prisma.room.findUnique({ where: { number: String(args.roomNumber) } });
      if (!room) throw new Error(`No room numbered ${args.roomNumber}`);
      return roomService.priceForStay(
        room.id,
        new Date(String(args.from)),
        new Date(String(args.to)),
      );
    },
  },
  {
    name: 'complete_housekeeping_task',
    description: 'Mark a housekeeping task done. This returns the room to available.',
    roles: [Role.OWNER, Role.MANAGER, Role.ADMIN, Role.HOUSE_KEEPING],
    parameters: {
      type: 'object',
      properties: { taskId: { type: 'integer' } },
      required: ['taskId'],
    },
    run: async (args, caller) => {
      const task = await housekeepingService.updateStatus(
        Number(args.taskId),
        { status: 'DONE' } as never,
        caller.id,
      );
      return { id: task.id, room: task.room.number, status: task.status };
    },
  },
  {
    name: 'set_room_status',
    description:
      'Change a room status. This affects availability, so confirm the room and status first.',
    roles: [Role.OWNER, Role.MANAGER, Role.ADMIN, Role.FRONT_DESK],
    parameters: {
      type: 'object',
      properties: {
        roomNumber: { type: 'string' },
        status: {
          type: 'string',
          enum: ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'OUT_OF_ORDER'],
        },
      },
      required: ['roomNumber', 'status'],
    },
    run: async (args, caller) => {
      const room = await prisma.room.findUnique({ where: { number: String(args.roomNumber) } });
      if (!room) throw new Error(`No room numbered ${args.roomNumber}`);
      const updated = await roomService.update(
        room.id,
        { status: args.status as never },
        caller.id,
      );
      return { number: updated.number, status: updated.status };
    },
  },
  {
    name: 'list_invoices',
    description: 'Invoices, optionally filtered by status or a guest name.',
    roles: [Role.OWNER, Role.MANAGER, Role.ACCOUNTANT],
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['ISSUED', 'PARTIALLY_PAID', 'PAID', 'VOID'] },
        search: { type: 'string', description: 'Invoice number or guest name' },
      },
    },
    run: async (args) => {
      const result = await invoiceService.findAll({
        status: args.status as never,
        search: asString(args.search),
        page: 1,
        limit: 10,
      } as never);
      return result.data.map((i) => ({
        id: i.id,
        number: i.number,
        billedTo: i.billedTo,
        total: i.total.toString(),
        status: i.status,
      }));
    },
  },
  {
    name: 'get_staff_performance',
    description: 'Bookings taken and tasks completed per staff member for a date range.',
    roles: [Role.OWNER, Role.MANAGER],
    parameters: {
      type: 'object',
      properties: { from: { type: 'string' }, to: { type: 'string' } },
      required: ['from', 'to'],
    },
    run: (args) =>
      reportService.staffPerformance({
        from: new Date(String(args.from)),
        to: new Date(String(args.to)),
      } as never),
  },
  {
    name: 'search_audit_log',
    description: 'Who changed what and when. Use for questions about who did something.',
    roles: [Role.OWNER, Role.MANAGER, Role.ADMIN],
    parameters: {
      type: 'object',
      properties: {
        entity: { type: 'string', description: 'Reservation, Room, Invoice, User, and so on' },
        entityId: { type: 'integer' },
        action: { type: 'string', enum: ['CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE'] },
      },
    },
    run: async (args) => {
      const result = await auditService.findAll({
        entity: asString(args.entity),
        entityId: args.entityId ? Number(args.entityId) : undefined,
        action: asString(args.action),
        page: 1,
        limit: 10,
      } as never);
      return result.data.map((row) => ({
        at: row.createdAt.toISOString(),
        who: row.user ? `${row.user.firstName} ${row.user.lastName}` : 'system',
        action: row.action,
        summary: row.summary,
      }));
    },
  },
  {
    name: 'get_revenue_summary',
    description: 'Occupancy, ADR, RevPAR, and revenue for a date range. Money figures.',
    roles: MONEY,
    parameters: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'YYYY-MM-DD' },
        to: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['from', 'to'],
    },
    run: (args) =>
      reportService.summary({
        from: new Date(String(args.from)),
        to: new Date(String(args.to)),
      } as never),
  },
];

export const toolsForRole = (role: Role) => assistantTools.filter((t) => t.roles.includes(role));

export async function runTool(
  name: string,
  args: Record<string, unknown>,
  caller: AssistantCaller,
) {
  const tool = assistantTools.find((t) => t.name === name);
  if (!tool) return { error: `Unknown tool ${name}` };

  // Re-checked at execution even though the model only sees permitted tools.
  if (!tool.roles.includes(caller.role))
    return { error: `Your role ${caller.role} is not permitted to use ${name}` };

  try {
    return await tool.run(args, caller);
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Tool failed' };
  }
}

// Decimal and Date do not survive JSON.stringify in a form the model reads well.
export function serializeForModel(value: unknown): unknown {
  if (value instanceof Prisma.Decimal) return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serializeForModel);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, serializeForModel(v)]),
    );
  return value;
}

export const KNOWN_STATUSES = { ReservationStatus, RoomStatus };
