import { Role } from '@prisma/client';
import { runTool, toolsForRole } from '../../src/services/assistant-tools';
import { prisma } from '../../src/prisma/client';

const caller = (role: Role) => ({ id: 1, role, name: 'Test' });

afterAll(async () => {
  await prisma.$disconnect();
});

describe('assistant tool role guards', () => {
  it('hides revenue tools from housekeeping and front desk', () => {
    for (const role of [Role.HOUSE_KEEPING, Role.FRONT_DESK]) {
      const names = toolsForRole(role).map((t) => t.name);
      expect(names).not.toContain('get_revenue_summary');
    }
  });

  it('exposes revenue tools to the money roles', () => {
    for (const role of [Role.OWNER, Role.MANAGER, Role.ACCOUNTANT]) {
      const names = toolsForRole(role).map((t) => t.name);
      expect(names).toContain('get_revenue_summary');
    }
  });

  it('hides guest and reservation lookups from housekeeping', () => {
    const names = toolsForRole(Role.HOUSE_KEEPING).map((t) => t.name);
    expect(names).not.toContain('find_reservation');
    expect(names).not.toContain('get_arrivals_and_departures');
  });

  it('refuses a forbidden tool even when called directly', async () => {
    const result = await runTool('get_revenue_summary', {}, caller(Role.HOUSE_KEEPING));
    expect(result).toEqual({ error: expect.stringContaining('not permitted') });
  });

  it('refuses an unknown tool', async () => {
    const result = await runTool('drop_all_tables', {}, caller(Role.OWNER));
    expect(result).toEqual({ error: expect.stringContaining('Unknown tool') });
  });

  it('returns a tool error rather than throwing', async () => {
    const result = await runTool(
      'create_housekeeping_task',
      { roomNumber: 'does-not-exist-9999' },
      caller(Role.MANAGER),
    );
    expect(result).toEqual({ error: expect.stringContaining('No room numbered') });
  });

  it('gives every staff role at least one tool', () => {
    for (const role of Object.values(Role)) {
      expect(toolsForRole(role).length).toBeGreaterThan(0);
    }
  });

  it('keeps money and folio tools away from housekeeping', () => {
    const names = toolsForRole(Role.HOUSE_KEEPING).map((t) => t.name);
    for (const tool of ['get_folio', 'get_checkout_summary', 'list_invoices', 'add_folio_charge']) {
      expect(names).not.toContain(tool);
    }
  });

  it('keeps staff performance and audit away from the non-management roles', () => {
    for (const role of [Role.FRONT_DESK, Role.HOUSE_KEEPING, Role.ACCOUNTANT]) {
      const names = toolsForRole(role).map((t) => t.name);
      expect(names).not.toContain('get_staff_performance');
    }
    expect(toolsForRole(Role.HOUSE_KEEPING).map((t) => t.name)).not.toContain('search_audit_log');
  });

  it('lets the accountant read folios but not change rooms', () => {
    const names = toolsForRole(Role.ACCOUNTANT).map((t) => t.name);
    expect(names).toContain('get_folio');
    expect(names).toContain('list_invoices');
    expect(names).not.toContain('set_room_status');
    expect(names).not.toContain('create_housekeeping_task');
  });

  it('exposes no tool that creates users or touches auth', () => {
    const every = Object.values(Role).flatMap((r) => toolsForRole(r).map((t) => t.name));
    for (const forbidden of [
      'create_user',
      'update_user',
      'reset_password',
      'login',
      'void_invoice',
    ]) {
      expect(every).not.toContain(forbidden);
    }
  });

  it('refuses each write tool for a role that lacks it', async () => {
    const cases: [string, Role][] = [
      ['set_room_status', Role.HOUSE_KEEPING],
      ['add_folio_charge', Role.HOUSE_KEEPING],
      ['complete_housekeeping_task', Role.ACCOUNTANT],
      ['get_staff_performance', Role.FRONT_DESK],
    ];

    for (const [tool, role] of cases) {
      const result = await runTool(tool, {}, caller(role));
      expect(result).toEqual({ error: expect.stringContaining('not permitted') });
    }
  });
});
