import { Role } from '@prisma/client';
import { prisma } from '../prisma/client';
import { roomService } from './room.service';
import { reservationService } from './reservation.service';
import { housekeepingService } from './housekeeping.service';
import { invoiceService } from './invoice.service';
import { errorLogService } from './error-log.service';

function dayRange() {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const to = new Date(from);
  to.setUTCDate(to.getUTCDate() + 1);
  return { from, to };
}

type RoomStats = Awaited<ReturnType<typeof roomService.stats>>;

function occupancyOverview(r: RoomStats) {
  const total = r.total || 1;
  const pct = (n: number) => Math.round((n / total) * 100);
  return {
    occupied: pct(r.occupied),
    available: pct(r.available),
    cleaning: pct(r.cleaning),
    maintenance: pct(r.maintenance),
    outOfOrder: pct(r.outOfOrder),
  };
}

export const dashboardService = {
  async getDashboard(user: { role: Role }) {
    switch (user.role) {
      case Role.FRONT_DESK:
        return this.frontDesk();
      case Role.HOUSE_KEEPING:
        return this.housekeeping();
      case Role.ACCOUNTANT:
        return this.accountant();
      case Role.ADMIN:
        return this.admin();
      default:
        return this.management(user.role);
    }
  },

  async frontDesk() {
    const day = dayRange();
    const [rooms, res, invoices, todayCheckIns, todayCheckOuts] = await Promise.all([
      roomService.stats(),
      reservationService.stats(),
      invoiceService.stats(),
      prisma.reservation.count({ where: { checkIn: { gte: day.from, lt: day.to } } }),
      prisma.reservation.count({ where: { checkOut: { gte: day.from, lt: day.to } } }),
    ]);

    return {
      role: Role.FRONT_DESK,
      kpis: {
        todayCheckIns,
        todayCheckOuts,
        activeReservations: res.confirmed + res.checkedIn,
        roomsAvailable: rooms.available,
        partiallyPaid: invoices.partiallyPaid,
      },
    };
  },

  async housekeeping() {
    const [rooms, hk] = await Promise.all([roomService.stats(), housekeepingService.stats()]);
    return {
      role: Role.HOUSE_KEEPING,
      kpis: {
        pending: hk.pending,
        taskCompleted: hk.done,
        maintenanceIssue: hk.maintenance,
        roomsReady: rooms.available,
      },
      widgets: {
        taskSummary: {
          pending: hk.pending,
          done: hk.done,
          cleaning: hk.cleaning,
          maintenance: hk.maintenance,
          total: hk.total,
        },
      },
    };
  },

  async accountant() {
    const [invoices, recentPayments] = await Promise.all([
      invoiceService.stats(),
      invoiceService.recentPayments(5),
    ]);
    return {
      role: Role.ACCOUNTANT,
      kpis: {
        totalRevenue: invoices.totalRevenue,
        partiallyPaidPct: invoices.partiallyPaidPct,
        invoicesIssued: invoices.invoicesIssued,
        unbilledFolios: invoices.unbilledFolios,
      },
      widgets: {
        invoiceSummary: {
          paid: invoices.paid,
          partiallyPaid: invoices.partiallyPaid,
          unpaid: invoices.unpaid,
        },
        recentPayments,
      },
    };
  },

  async management(role: Role) {
    const [rooms, res, invoices, staff] = await Promise.all([
      roomService.stats(),
      reservationService.stats(),
      invoiceService.stats(),
      prisma.user.count({ where: { active: true } }),
    ]);

    return {
      role,
      kpis: {
        totalRevenue: invoices.totalRevenue,
        occupancyRate: rooms.total ? Math.round((rooms.occupied / rooms.total) * 100) : 0,
        totalBookings: res.total,
        totalStaff: staff,
      },
      widgets: {
        occupancyOverview: occupancyOverview(rooms),
        hotelHealth: {
          rooms: rooms.total,
          cleaning: rooms.cleaning,
          maintenanceIssues: rooms.maintenance,
          staff,
        },
      },
    };
  },

  async admin() {
    const [staff, invoices, systemErrors] = await Promise.all([
      prisma.user.count({ where: { active: true } }),
      invoiceService.stats(),
      errorLogService.serverErrorCount(),
    ]);
    return {
      role: Role.ADMIN,
      kpis: {
        totalStaff: staff,
        totalIncome: invoices.totalRevenue,
        systemErrors,
      },
    };
  },
};
