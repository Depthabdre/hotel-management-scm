import { Role } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { signAccessToken } from '../../src/utils/jwt';
import { prisma } from '../../src/prisma/client';
import { invoiceService } from '../../src/services/invoice.service';

const tokenFor = (role: Role) => signAccessToken({ sub: 999000, role });

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/v1/dashboard', () => {
  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/v1/dashboard');
    expect(res.status).toBe(401);
  });

  it('returns the FRONT_DESK shape', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenFor(Role.FRONT_DESK)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('FRONT_DESK');
    expect(Object.keys(res.body.data.kpis).sort()).toEqual(
      [
        'activeReservations',
        'partiallyPaid',
        'roomsAvailable',
        'todayCheckIns',
        'todayCheckOuts',
      ].sort(),
    );
  });

  it('returns the HOUSE_KEEPING shape', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenFor(Role.HOUSE_KEEPING)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('HOUSE_KEEPING');
    expect(Object.keys(res.body.data.kpis).sort()).toEqual(
      ['maintenanceIssue', 'pending', 'roomsReady', 'taskCompleted'].sort(),
    );
    expect(Object.keys(res.body.data.widgets.taskSummary).sort()).toEqual(
      ['cleaning', 'done', 'maintenance', 'pending', 'total'].sort(),
    );
  });

  it('returns the ACCOUNTANT shape', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenFor(Role.ACCOUNTANT)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('ACCOUNTANT');
    expect(Object.keys(res.body.data.kpis).sort()).toEqual(
      ['invoicesIssued', 'partiallyPaidPct', 'totalRevenue', 'unbilledFolios'].sort(),
    );
    expect(Object.keys(res.body.data.widgets.invoiceSummary).sort()).toEqual(
      ['paid', 'partiallyPaid', 'unpaid'].sort(),
    );
    expect(Array.isArray(res.body.data.widgets.recentPayments)).toBe(true);
  });

  it('returns the MANAGER shape', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenFor(Role.MANAGER)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('MANAGER');
    expect(Object.keys(res.body.data.kpis).sort()).toEqual(
      ['occupancyRate', 'totalBookings', 'totalRevenue', 'totalStaff'].sort(),
    );
    expect(Object.keys(res.body.data.widgets.occupancyOverview).sort()).toEqual(
      ['available', 'cleaning', 'maintenance', 'occupied', 'outOfOrder'].sort(),
    );
    expect(res.body.data.kpis.occupancyRate).toBeGreaterThanOrEqual(0);
    expect(res.body.data.kpis.occupancyRate).toBeLessThanOrEqual(100);
  });

  it('returns the same shape for OWNER', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenFor(Role.OWNER)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('OWNER');
    expect(res.body.data.widgets.hotelHealth).toHaveProperty('staff');
  });

  it('returns the ADMIN shape', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${tokenFor(Role.ADMIN)}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('ADMIN');
    expect(Object.keys(res.body.data.kpis).sort()).toEqual(
      ['systemErrors', 'totalIncome', 'totalStaff'].sort(),
    );
    expect(typeof res.body.data.kpis.systemErrors).toBe('number');
  });
});

describe('invoiceService.stats', () => {
  it('is internally consistent', async () => {
    const s = await invoiceService.stats();
    expect(s.invoicesIssued).toBe(s.paid + s.partiallyPaid + s.unpaid);
    expect(s.partiallyPaidPct).toBeGreaterThanOrEqual(0);
    expect(s.partiallyPaidPct).toBeLessThanOrEqual(100);
    expect(typeof s.totalRevenue).toBe('string');
  });
});
