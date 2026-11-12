import {
  FolioCategory,
  InvoiceStatus,
  Prisma,
  ReservationSource,
  ReservationStatus,
  RoomStatus,
} from '@prisma/client';
import { prisma } from '../prisma/client';
import { nightsBetween } from '../utils/dates';
import {
  ReportHourlySeriesQuery,
  ReportPdfQuery,
  ReportRangeQuery,
  ReportSeriesQuery,
} from '../validators/report.validators';
import type { ReportPdfData } from './report-pdf.service';

const STAY_STATUSES: ReservationStatus[] = [
  ReservationStatus.CHECKED_IN,
  ReservationStatus.CHECKED_OUT,
];

const iso = (d: Date) => d.toISOString().slice(0, 10);
const monthStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
// Monday of the given day's week (ISO weeks), so weekly buckets are stable.
const weekStart = (d: Date) => {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = x.getUTCDay(); // 0=Sun..6=Sat
  x.setUTCDate(x.getUTCDate() + (day === 0 ? -6 : 1 - day));
  return x;
};

// Nights of a stay that fall inside [from, to).
const nightsInRange = (checkIn: Date, checkOut: Date, from: Date, to: Date) => {
  const start = checkIn > from ? checkIn : from;
  const end = checkOut < to ? checkOut : to;
  const n = nightsBetween(start, end);
  return n > 0 ? n : 0;
};

const round = (value: number, dp = 4) => {
  const f = 10 ** dp;
  return Math.round(value * f) / f;
};

// Percentage change of a metric vs the previous window; null when there is no prior base.
const deltaPct = (current: number, previous: number) =>
  previous === 0 ? null : round(((current - previous) / previous) * 100, 1);

// Core occupancy/revenue metrics for one window, kept as raw numbers so deltas can reuse them.
async function windowMetrics(from: Date, to: Date) {
  const rangeNights = nightsBetween(from, to);

  const [activeRooms, stays, invoiceSum] = await Promise.all([
    prisma.room.count({ where: { active: true } }),
    prisma.reservation.findMany({
      where: { status: { in: STAY_STATUSES }, checkIn: { lt: to }, checkOut: { gt: from } },
      select: { checkIn: true, checkOut: true, totalAmount: true },
    }),
    prisma.invoice.aggregate({
      where: { status: { not: 'VOID' }, issuedAt: { gte: from, lt: to } },
      _sum: { total: true },
    }),
  ]);

  let roomNightsSold = 0;
  let roomRevenue = new Prisma.Decimal(0);
  for (const stay of stays) {
    const stayNights = nightsBetween(stay.checkIn, stay.checkOut);
    const sold = nightsInRange(stay.checkIn, stay.checkOut, from, to);
    if (sold === 0 || stayNights === 0) continue;
    roomNightsSold += sold;
    roomRevenue = roomRevenue.add(stay.totalAmount.div(stayNights).mul(sold));
  }

  const roomNightsAvailable = activeRooms * rangeNights;
  const occupancyRate = roomNightsAvailable > 0 ? roomNightsSold / roomNightsAvailable : 0;
  const adr = roomNightsSold > 0 ? roomRevenue.div(roomNightsSold) : new Prisma.Decimal(0);
  const revPar =
    roomNightsAvailable > 0 ? roomRevenue.div(roomNightsAvailable) : new Prisma.Decimal(0);
  const totalRevenue = invoiceSum._sum.total ?? new Prisma.Decimal(0);

  return {
    rangeNights,
    activeRooms,
    roomNightsAvailable,
    roomNightsSold,
    occupancyRate,
    adr,
    revPar,
    roomRevenue,
    totalRevenue,
  };
}

const SOURCE_LABELS: Record<ReservationSource, string> = {
  [ReservationSource.WALK_IN]: 'Walk-in',
  [ReservationSource.ONLINE]: 'Online',
  [ReservationSource.PHONE]: 'Phone call',
};

const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  [RoomStatus.AVAILABLE]: 'Available',
  [RoomStatus.OCCUPIED]: 'Occupied',
  [RoomStatus.CLEANING]: 'Cleaning',
  [RoomStatus.MAINTENANCE]: 'Maintenance',
  [RoomStatus.OUT_OF_ORDER]: 'Out of order',
};

// The chart plots five lines, so every folio category has to land in one of them.
const SERVICES = [
  { key: 'roomAccommodation', name: 'Room Accommodation' },
  { key: 'foodAndBeverage', name: 'Food & Beverage' },
  { key: 'laundryService', name: 'Laundry Service' },
  { key: 'spaAndWellness', name: 'Spa & Wellness' },
  { key: 'others', name: 'Others' },
] as const;

type ServiceKey = (typeof SERVICES)[number]['key'];

const SERVICE_OF: Record<FolioCategory, ServiceKey> = {
  [FolioCategory.ROOM]: 'roomAccommodation',
  [FolioCategory.ROOM_SERVICE]: 'foodAndBeverage',
  [FolioCategory.RESTAURANT]: 'foodAndBeverage',
  [FolioCategory.BREAKFAST]: 'foodAndBeverage',
  [FolioCategory.BAR]: 'foodAndBeverage',
  [FolioCategory.MINIBAR]: 'foodAndBeverage',
  [FolioCategory.LAUNDRY]: 'laundryService',
  [FolioCategory.SPA]: 'spaAndWellness',
  [FolioCategory.PARKING]: 'others',
  [FolioCategory.TRANSPORT]: 'others',
  [FolioCategory.TOUR]: 'others',
  [FolioCategory.CONFERENCE]: 'others',
  [FolioCategory.TELEPHONE]: 'others',
  [FolioCategory.INTERNET]: 'others',
  [FolioCategory.GIFT_SHOP]: 'others',
  [FolioCategory.DAMAGE]: 'others',
  [FolioCategory.OTHER]: 'others',
};

const pct = (part: number, whole: number) => (whole > 0 ? round((part / whole) * 100, 1) : 0);

const hourStart = (d: Date) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours()));

const hourLabel = (d: Date) => {
  const h = d.getUTCHours();
  if (h === 0) return '12 AM';
  if (h === 12) return '12 PM';
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

const bucketLabel = (d: Date, by: ReportHourlySeriesQuery['by']) => {
  if (by === 'hour') return hourLabel(d);
  if (by === 'month') return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if (by === 'week') return `${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCDate())}`;
  return `${DAYS[d.getUTCDay()]} ${pad(d.getUTCDate())}`;
};

/**
 * The charts read `date` for their x axis, so every row carries one: a plain day for the wider
 * buckets and a full timestamp for hourly. `timestamp` repeats it where the contract asked.
 */
const stampOf = (start: Date, by: ReportHourlySeriesQuery['by']) => ({
  date: by === 'hour' ? start.toISOString() : iso(start),
  ...(by === 'hour' ? { timestamp: start.toISOString() } : {}),
  label: bucketLabel(start, by),
});

const dayStartOf = (d: Date) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

/** The bucket a timestamp belongs to, so a charge at 14:30 lands on its day rather than itself. */
const bucketStartOf = (d: Date, by: ReportHourlySeriesQuery['by']) =>
  by === 'month'
    ? monthStart(d)
    : by === 'week'
      ? weekStart(d)
      : by === 'hour'
        ? hourStart(d)
        : dayStartOf(d);

/** Bucket starts covering [from, to), one per day, week, month or hour. */
function bucketStarts(from: Date, to: Date, by: ReportHourlySeriesQuery['by']) {
  const starts: Date[] = [];
  const step = (c: Date) => {
    if (by === 'month') c.setUTCMonth(c.getUTCMonth() + 1);
    else if (by === 'week') c.setUTCDate(c.getUTCDate() + 7);
    else if (by === 'hour') c.setUTCHours(c.getUTCHours() + 1);
    else c.setUTCDate(c.getUTCDate() + 1);
  };

  for (const c = bucketStartOf(from, by); c < to; step(c)) starts.push(new Date(c));
  return starts;
}

const bucketEnd = (start: Date, by: ReportHourlySeriesQuery['by']) => {
  const end = new Date(start);
  if (by === 'month') end.setUTCMonth(end.getUTCMonth() + 1);
  else if (by === 'week') end.setUTCDate(end.getUTCDate() + 7);
  else if (by === 'hour') end.setUTCHours(end.getUTCHours() + 1);
  else end.setUTCDate(end.getUTCDate() + 1);
  return end;
};

export const reportService = {
  async reservationsBySource(query: ReportRangeQuery) {
    const { from, to } = query;

    const groups = await prisma.reservation.groupBy({
      by: ['source'],
      where: { createdAt: { gte: from, lt: to } },
      _count: { _all: true },
    });

    const counts = new Map(groups.map((g) => [g.source, g._count._all]));
    const totalBookings = groups.reduce((sum, g) => sum + g._count._all, 0);

    // Every source is listed even at zero, so the progress bars keep their rows.
    const sources = Object.values(ReservationSource).map((source) => {
      const count = counts.get(source) ?? 0;
      return { source, label: SOURCE_LABELS[source], count, percentage: pct(count, totalBookings) };
    });

    return { totalBookings, sources };
  },

  async staffStatus() {
    const [totalStaff, active] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { active: true } }),
    ]);
    const deactivated = totalStaff - active;

    return {
      totalStaff,
      active,
      activePercentage: pct(active, totalStaff),
      deactivated,
      deactivatedPercentage: pct(deactivated, totalStaff),
    };
  },

  async roomStatusDistribution() {
    const groups = await prisma.room.groupBy({
      by: ['status'],
      where: { active: true },
      _count: { _all: true },
    });

    const counts = new Map(groups.map((g) => [g.status, g._count._all]));
    const totalRooms = groups.reduce((sum, g) => sum + g._count._all, 0);

    // Deactivated rooms are left out: they are not available, occupied or being cleaned.
    const breakdown = Object.values(RoomStatus).map((status) => {
      const count = counts.get(status) ?? 0;
      return {
        status,
        label: ROOM_STATUS_LABELS[status],
        count,
        percentage: pct(count, totalRooms),
      };
    });

    return { totalRooms, breakdown };
  },

  /**
   * Folio line items grouped into the five service lines. These are pre-tax charges, so the
   * totals here are lower than the invoice revenue reported by /reports/revenue.
   */
  async revenueByService(query: ReportHourlySeriesQuery) {
    const { from, to, by } = query;

    const items = await prisma.folioItem.findMany({
      where: { createdAt: { gte: from, lt: to } },
      select: { createdAt: true, amount: true, category: true },
    });

    const starts = bucketStarts(from, to, by);
    const blank = () =>
      Object.fromEntries(SERVICES.map((s) => [s.key, new Prisma.Decimal(0)])) as Record<
        ServiceKey,
        Prisma.Decimal
      >;
    const buckets = new Map(starts.map((d) => [d.toISOString(), blank()]));

    for (const item of items) {
      const bucket = buckets.get(bucketStartOf(item.createdAt, by).toISOString());
      if (!bucket) continue;
      const key = SERVICE_OF[item.category];
      bucket[key] = bucket[key].add(item.amount);
    }

    const data = starts.map((start) => {
      const bucket = buckets.get(start.toISOString())!;
      const total = SERVICES.reduce((sum, s) => sum.add(bucket[s.key]), new Prisma.Decimal(0));
      const amounts = Object.fromEntries(SERVICES.map((s) => [s.key, bucket[s.key].toFixed(2)]));

      return { ...stampOf(start, by), ...amounts, total: total.toFixed(2) };
    });

    return { services: SERVICES.map((s) => ({ ...s })), data };
  },

  /**
   * ADR is revenue per room night sold and RevPAR is revenue per room available, so an hourly
   * bucket reports the day so far rather than that hour alone: at 2 PM it is the average rate
   * of the rooms occupied by 2 PM.
   */
  async revParVsAdr(query: ReportHourlySeriesQuery) {
    const { from, to, by } = query;

    const [activeRooms, stays] = await Promise.all([
      prisma.room.count({ where: { active: true } }),
      prisma.reservation.findMany({
        where: { status: { in: STAY_STATUSES }, checkIn: { lt: to }, checkOut: { gt: from } },
        select: { checkIn: true, checkOut: true, totalAmount: true, checkedInAt: true },
      }),
    ]);

    const nightly = (stay: (typeof stays)[number]) => {
      const total = nightsBetween(stay.checkIn, stay.checkOut);
      return total > 0 ? stay.totalAmount.div(total) : new Prisma.Decimal(0);
    };

    const point = (stamp: Date, sold: number, revenue: Prisma.Decimal, available: number) => ({
      ...stampOf(stamp, by),
      adr: (sold > 0 ? revenue.div(sold) : new Prisma.Decimal(0)).toFixed(2),
      revPar: (available > 0 ? revenue.div(available) : new Prisma.Decimal(0)).toFixed(2),
    });

    if (by === 'hour') {
      const dayStart = dayStartOf(from);
      return bucketStarts(from, to, by).map((start) => {
        const end = bucketEnd(start, by);
        // Counted once they have actually checked in, so the day builds up hour by hour.
        const arrived = stays.filter(
          (s) => s.checkIn < end && s.checkOut > dayStart && s.checkedInAt && s.checkedInAt < end,
        );
        const revenue = arrived.reduce((sum, s) => sum.add(nightly(s)), new Prisma.Decimal(0));
        return point(start, arrived.length, revenue, activeRooms);
      });
    }

    return bucketStarts(from, to, by).map((start) => {
      const end = bucketEnd(start, by);
      let sold = 0;
      let revenue = new Prisma.Decimal(0);

      for (const stay of stays) {
        const nights = nightsInRange(stay.checkIn, stay.checkOut, start, end);
        if (nights === 0) continue;
        sold += nights;
        revenue = revenue.add(nightly(stay).mul(nights));
      }

      return point(start, sold, revenue, activeRooms * nightsBetween(start, end));
    });
  },

  /** The same figures the staff performance report carries, on their own for the gauge. */
  async housekeepingCompletion(query: ReportRangeQuery) {
    const { from, to } = query;
    const createdIn = { createdAt: { gte: from, lt: to } };

    const [total, completed] = await Promise.all([
      prisma.houseKeepingTask.count({ where: createdIn }),
      prisma.houseKeepingTask.count({ where: { ...createdIn, status: 'DONE' } }),
    ]);

    const completionRate = total > 0 ? round(completed / total) : 0;
    return { completed, total, completionRate, targetMet: completionRate >= 0.8 };
  },

  /**
   * Nothing in the product collects reviews yet, so there is no score to report. The shape is
   * here so the widget can render an empty state; it fills in when reviews exist.
   */
  async guestSatisfaction(_query: ReportRangeQuery) {
    return {
      overallScore: null,
      maxScore: 5.0,
      totalReviews: 0,
      categories: [
        { key: 'staffService', label: 'Staff Service', score: null },
        { key: 'serviceQuality', label: 'Service Quality', score: null },
        { key: 'facilities', label: 'Facilities', score: null },
        { key: 'valueForMoney', label: 'Value for Money', score: null },
        { key: 'cleanliness', label: 'Cleanliness', score: null },
      ],
    };
  },
  async summary(query: ReportRangeQuery) {
    const { from, to } = query;
    const previousFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));

    const [cur, prev] = await Promise.all([
      windowMetrics(from, to),
      windowMetrics(previousFrom, from),
    ]);

    return {
      from: iso(from),
      to: iso(to),
      nights: cur.rangeNights,
      activeRooms: cur.activeRooms,
      roomNightsAvailable: cur.roomNightsAvailable,
      roomNightsSold: cur.roomNightsSold,
      occupancyRate: round(cur.occupancyRate),
      adr: cur.adr.toFixed(2),
      revPar: cur.revPar.toFixed(2),
      roomRevenue: cur.roomRevenue.toFixed(2),
      totalRevenue: cur.totalRevenue.toFixed(2),
      // period-over-period change vs the preceding equal-length window, as signed percentages
      deltas: {
        occupancyRate: deltaPct(cur.occupancyRate, prev.occupancyRate),
        adr: deltaPct(cur.adr.toNumber(), prev.adr.toNumber()),
        revPar: deltaPct(cur.revPar.toNumber(), prev.revPar.toNumber()),
        totalRevenue: deltaPct(cur.totalRevenue.toNumber(), prev.totalRevenue.toNumber()),
      },
    };
  },

  async occupancySeries(query: ReportSeriesQuery) {
    const { from, to, by } = query;

    const [activeRooms, stays] = await Promise.all([
      prisma.room.count({ where: { active: true } }),
      prisma.reservation.findMany({
        where: { status: { in: STAY_STATUSES }, checkIn: { lt: to }, checkOut: { gt: from } },
        select: { checkIn: true, checkOut: true },
      }),
    ]);

    const days: { date: string; occupied: number }[] = [];
    for (const d = new Date(from); d < to; d.setUTCDate(d.getUTCDate() + 1)) {
      const occupied = stays.filter((s) => s.checkIn <= d && s.checkOut > d).length;
      days.push({ date: iso(d), occupied });
    }

    const point = (date: string, occupied: number) => ({
      date,
      occupied,
      available: activeRooms,
      occupancyRate: round(activeRooms > 0 ? occupied / activeRooms : 0),
    });

    if (by === 'day') return days.map((d) => point(d.date, d.occupied));

    // Bucket days by their week (Monday) or month (first day); occupancy averages, it does not sum.
    const bucketKey = (dateStr: string) =>
      by === 'week' ? iso(weekStart(new Date(dateStr))) : dateStr.slice(0, 7) + '-01';
    const byBucket = new Map<string, { sum: number; count: number }>();
    for (const d of days) {
      const key = bucketKey(d.date);
      const b = byBucket.get(key) ?? { sum: 0, count: 0 };
      b.sum += d.occupied;
      b.count += 1;
      byBucket.set(key, b);
    }
    return [...byBucket.entries()].map(([key, b]) => point(key, round(b.sum / b.count, 2)));
  },

  async revenueSeries(query: ReportSeriesQuery) {
    const { from, to, by } = query;

    const invoices = await prisma.invoice.findMany({
      where: { status: { not: 'VOID' }, issuedAt: { gte: from, lt: to } },
      select: { issuedAt: true, total: true },
    });

    const keyOf = (d: Date) =>
      by === 'month' ? iso(monthStart(d)) : by === 'week' ? iso(weekStart(d)) : iso(d);
    const byKey = new Map<string, Prisma.Decimal>();
    for (const invoice of invoices) {
      const key = keyOf(invoice.issuedAt);
      byKey.set(key, (byKey.get(key) ?? new Prisma.Decimal(0)).add(invoice.total));
    }

    // Revenue sums per bucket; walk every bucket so quiet periods report an explicit zero.
    const series: { date: string; revenue: string }[] = [];
    const push = (key: string) =>
      series.push({ date: key, revenue: (byKey.get(key) ?? new Prisma.Decimal(0)).toFixed(2) });
    if (by === 'month') {
      for (const c = monthStart(from); c < to; c.setUTCMonth(c.getUTCMonth() + 1)) push(iso(c));
    } else if (by === 'week') {
      for (const c = weekStart(from); c < to; c.setUTCDate(c.getUTCDate() + 7)) push(iso(c));
    } else {
      for (const c = new Date(from); c < to; c.setUTCDate(c.getUTCDate() + 1)) push(iso(c));
    }
    return series;
  },

  async staffPerformance(query: ReportRangeQuery) {
    const { from, to } = query;
    const createdIn = { createdAt: { gte: from, lt: to } };

    const [bookingGroups, tasksTotal, tasksDone] = await Promise.all([
      prisma.reservation.groupBy({ by: ['createdById'], where: createdIn, _count: { _all: true } }),
      prisma.houseKeepingTask.count({ where: createdIn }),
      prisma.houseKeepingTask.count({ where: { ...createdIn, status: 'DONE' } }),
    ]);

    const userIds = bookingGroups.map((g) => g.createdById);
    const users = userIds.length
      ? await prisma.user.findMany({ where: { id: { in: userIds } } })
      : [];
    const usersById = new Map(users.map((u) => [u.id, u]));

    const byStaff = bookingGroups
      .map((g) => {
        const user = usersById.get(g.createdById);
        return {
          userId: g.createdById,
          name: user ? `${user.firstName} ${user.lastName}` : null,
          role: user?.role ?? null,
          bookingsCreated: g._count._all,
        };
      })
      .sort((a, b) => b.bookingsCreated - a.bookingsCreated);

    return {
      byStaff,
      housekeeping: {
        completed: tasksDone,
        total: tasksTotal,
        completionRate: round(tasksTotal > 0 ? tasksDone / tasksTotal : 0),
      },
    };
  },

  async invoiceSummary(query: ReportRangeQuery) {
    const { from, to } = query;

    const groups = await prisma.invoice.groupBy({
      by: ['status'],
      where: { issuedAt: { gte: from, lt: to } },
      _count: { _all: true },
      _sum: { total: true },
    });

    const g = (s: InvoiceStatus) => groups.find((x) => x.status === s);
    const count = (s: InvoiceStatus) => g(s)?._count._all ?? 0;
    const amount = (s: InvoiceStatus) => g(s)?._sum.total ?? new Prisma.Decimal(0);

    const paid = count(InvoiceStatus.PAID);
    const partiallyPaid = count(InvoiceStatus.PARTIALLY_PAID);
    const unpaid = count(InvoiceStatus.ISSUED);
    const active = paid + partiallyPaid + unpaid;
    const pct = (n: number) => (active > 0 ? Math.round((n / active) * 100) : 0);

    return {
      from: iso(from),
      to: iso(to),
      counts: { paid, partiallyPaid, unpaid, void: count(InvoiceStatus.VOID) },
      percentages: { paid: pct(paid), partiallyPaid: pct(partiallyPaid), unpaid: pct(unpaid) },
      amounts: {
        paid: amount(InvoiceStatus.PAID).toFixed(2),
        partiallyPaid: amount(InvoiceStatus.PARTIALLY_PAID).toFixed(2),
        unpaid: amount(InvoiceStatus.ISSUED).toFixed(2),
      },
    };
  },

  // Assemble only the requested sections for the PDF. Skipped sections skip their queries.
  async pdfReport(query: ReportPdfQuery): Promise<ReportPdfData> {
    const { from, to, by, sections } = query;
    const has = (s: string) => (sections as string[]).includes(s);

    const [summary, invoiceMix, staff] = await Promise.all([
      has('kpis') ? this.summary(query) : Promise.resolve(null),
      has('invoices') ? this.invoiceSummary(query) : Promise.resolve(null),
      has('staff') ? this.staffPerformance(query) : Promise.resolve(null),
    ]);

    let trend: ReportPdfData['trend'] = null;
    if (has('trend')) {
      // Bucket invoice revenue by the report's own granularity (kept local so this stays
      // decoupled from the series endpoints).
      const bucketOf = (d: Date) => {
        if (by === 'month') return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
        if (by === 'week') {
          const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
          const w = x.getUTCDay();
          x.setUTCDate(x.getUTCDate() + (w === 0 ? -6 : 1 - w));
          return x;
        }
        return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      };
      const invoices = await prisma.invoice.findMany({
        where: { status: { not: 'VOID' }, issuedAt: { gte: from, lt: to } },
        select: { issuedAt: true, total: true },
      });
      const byKey = new Map<string, Prisma.Decimal>();
      for (const inv of invoices) {
        const key = iso(bucketOf(inv.issuedAt));
        byKey.set(key, (byKey.get(key) ?? new Prisma.Decimal(0)).add(inv.total));
      }
      const points: { date: string; revenue: string }[] = [];
      const cursor = bucketOf(from);
      while (cursor < to) {
        const key = iso(cursor);
        points.push({ date: key, revenue: (byKey.get(key) ?? new Prisma.Decimal(0)).toFixed(2) });
        if (by === 'month') cursor.setUTCMonth(cursor.getUTCMonth() + 1);
        else if (by === 'week') cursor.setUTCDate(cursor.getUTCDate() + 7);
        else cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      trend = { by, points };
    }

    return {
      from: iso(from),
      to: iso(to),
      summary: summary && {
        occupancyRate: summary.occupancyRate,
        adr: summary.adr,
        revPar: summary.revPar,
        totalRevenue: summary.totalRevenue,
        roomRevenue: summary.roomRevenue,
        roomNightsSold: summary.roomNightsSold,
        roomNightsAvailable: summary.roomNightsAvailable,
        activeRooms: summary.activeRooms,
        nights: summary.nights,
        deltas: summary.deltas,
      },
      invoices: invoiceMix && { counts: invoiceMix.counts, amounts: invoiceMix.amounts },
      staff: staff && { byStaff: staff.byStaff, housekeeping: staff.housekeeping },
      trend,
    };
  },
};
