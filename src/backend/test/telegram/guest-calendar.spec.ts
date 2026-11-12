import {
  calendarKeyboard,
  nightsBetween,
  shiftDays,
  MAX_NIGHTS,
} from '../../src/telegram/guest-calendar';

const keyboard = (over = {}) =>
  calendarKeyboard({
    month: '2026-09',
    minDate: '2026-09-10',
    maxDate: '2026-10-15',
    backTo: 'step:start',
    ...over,
  });

const flat = (k: ReturnType<typeof calendarKeyboard>) => k.inline_keyboard.flat();
/** Cells are padded with figure spaces to widen the grid, so compare the label itself. */
const label = (text: string) => text.replace(/\u2007/g, '').trim();
const days = (k: ReturnType<typeof calendarKeyboard>) =>
  flat(k).filter((b) => b.callback_data.startsWith('k:'));

describe('calendar layout', () => {
  it('lays out a weekday header and full weeks', () => {
    const k = keyboard();

    expect(k.inline_keyboard[2].map((b) => label(b.text))).toEqual([
      'Mo',
      'Tu',
      'We',
      'Th',
      'Fr',
      'Sa',
      'Su',
    ]);
    // Year, month, weekday header, then whole weeks, then Back.
    const grid = k.inline_keyboard.slice(3, -1);
    expect(grid.every((row) => row.length === 7)).toBe(true);
  });

  it('starts the month in the right column, Monday first', () => {
    // 1 September 2026 is a Tuesday, so exactly one blank leads the grid.
    const grid = keyboard({ minDate: '2026-09-01' }).inline_keyboard[3];

    expect(grid[0].callback_data).toBe('x');
    expect(grid[1].callback_data).toBe('k:2026-09-01');
    expect(grid[6].callback_data).toBe('k:2026-09-06');
  });

  it('offers every day in range and nothing outside it', () => {
    const picks = days(keyboard()).map((b) => b.callback_data.slice(2));

    expect(picks[0]).toBe('2026-09-10');
    expect(picks.at(-1)).toBe('2026-09-30');
    expect(picks).not.toContain('2026-09-09');
  });

  it('every button answers, so the client never spins', () => {
    expect(flat(keyboard()).every((b) => b.callback_data.length > 0)).toBe(true);
  });

  it('keeps callback data well inside the 64 byte limit', () => {
    const longest = Math.max(
      ...flat(keyboard()).map((b) => Buffer.byteLength(b.callback_data, 'utf8')),
    );
    expect(longest).toBeLessThanOrEqual(64);
  });
});

describe('calendar navigation', () => {
  it('draws no chevron where there is nowhere to page', () => {
    const nav = keyboard({ month: '2026-09', minDate: '2026-09-10' }).inline_keyboard[1];

    // A blank button reads as a dead control, so an unreachable direction is simply absent.
    expect(nav).toHaveLength(2);
    expect(nav[0].callback_data).toBe('x');
    expect(nav[1].callback_data).toBe('c:2026-10');
  });

  it('cannot page past the horizon', () => {
    const nav = keyboard({ month: '2026-10', maxDate: '2026-10-15' }).inline_keyboard[1];

    expect(nav).toHaveLength(2);
    expect(nav[0].callback_data).toBe('c:2026-09');
    expect(nav[1].callback_data).toBe('x');
  });

  it('pages a whole year from the top row', () => {
    const year = keyboard({
      month: '2026-10',
      minDate: '2025-01-01',
      maxDate: '2028-12-31',
    }).inline_keyboard[0];

    expect(year[0].callback_data).toBe('c:2025-10');
    expect(year[1].text).toBe('2026');
    expect(year[2].callback_data).toBe('c:2027-10');
  });

  it('collapses a nav row with nowhere to go rather than showing dead boxes', () => {
    const year = keyboard({
      month: '2026-09',
      minDate: '2026-09-01',
      maxDate: '2026-12-31',
    }).inline_keyboard[0];

    expect(year).toHaveLength(1);
    expect(year[0].text).toBe('2026');
  });

  it('offers a year jump when the range is wide enough to need one', () => {
    const year = keyboard({
      month: '2026-09',
      minDate: '2026-09-01',
      maxDate: '2027-12-31',
    }).inline_keyboard[0];

    expect(year).toHaveLength(2);
    expect(year[1].callback_data).toBe('c:2027-09');
  });

  it('gives the year and the month a row each so neither label wraps', () => {
    const k = keyboard({ month: '2026-10', minDate: '2025-01-01', maxDate: '2028-12-31' });
    const labelOf = (row: { text: string }[]) => row.map((b) => b.text).find((t) => t.length > 1);

    expect(labelOf(k.inline_keyboard[0])).toBe('2026');
    expect(labelOf(k.inline_keyboard[1])).toBe('October');
    // Both directions reachable here, so both chevrons are drawn.
    expect(k.inline_keyboard[0]).toHaveLength(3);
  });
});

describe('choosing a stay', () => {
  it('keeps a chosen day tappable so the stay can be adjusted', () => {
    const k = keyboard({ marked: ['2026-09-12'], minDate: '2026-09-13' });
    const marked = flat(k).find((b) => label(b.text) === '⑫');

    expect(marked).toBeDefined();
    // Tapping it starts the stay again from that day rather than doing nothing.
    expect(marked?.callback_data).toBe('k:2026-09-12');
  });

  it('cannot check out before checking in', () => {
    const from = '2026-09-12';
    const picks = days(
      keyboard({ minDate: shiftDays(from, 1), maxDate: shiftDays(from, MAX_NIGHTS) }),
    ).map((b) => b.callback_data.slice(2));

    expect(picks).not.toContain(from);
    expect(picks[0]).toBe('2026-09-13');
  });

  it('caps how long a stay can run', () => {
    const from = '2026-09-12';
    const latest = shiftDays(from, MAX_NIGHTS);
    expect(nightsBetween(from, latest)).toBe(MAX_NIGHTS);
  });

  it('counts nights across a month boundary', () => {
    expect(nightsBetween('2026-09-29', '2026-10-02')).toBe(3);
  });
});

describe('marking the chosen day', () => {
  const markerFor = (day: number, month = '2026-09') => {
    const iso = `${month}-${String(day).padStart(2, '0')}`;
    const k = keyboard({ month, marked: [iso], minDate: iso, maxDate: '2027-12-31' });
    return label(flat(k).find((b) => b.callback_data === `k:${iso}`)!.text);
  };

  it('keeps the number and stays one column wide', () => {
    expect(markerFor(4)).toBe('④');
    expect(markerFor(11)).toBe('⑪');
    expect(markerFor(20)).toBe('⑳');
    expect([...markerFor(24)]).toHaveLength(1);
  });

  it('covers every day a month can have', () => {
    for (let day = 1; day <= 31; day += 1) {
      const marker = markerFor(day, day <= 30 ? '2026-09' : '2026-10');
      expect(marker).not.toBe('');
      expect([...marker]).toHaveLength(1);
    }
  });
});

describe('the same limits as the front desk', () => {
  it('allows a stay as long as the reservation rules do', () => {
    expect(MAX_NIGHTS).toBe(365);
  });

  it('marks a range crossing the twentieth with one style throughout', () => {
    const k = keyboard({
      month: '2026-09',
      minDate: '2026-09-01',
      maxDate: '2027-09-01',
      marked: ['2026-09-19', '2026-09-20', '2026-09-21', '2026-09-22'],
    });

    const chosen = flat(k)
      .map((b) => label(b.text))
      .filter((t) => /[\u2460-\u2473\u3251-\u325f]/.test(t));

    expect(chosen).toHaveLength(4);
    // Filled circles stop at twenty, so a mixed range would read as a rendering bug.
    expect(chosen.some((t) => /[\u2776-\u277f\u24eb-\u24f4]/.test(t))).toBe(false);
  });
});

describe('the confirmed style on the confirm page', () => {
  const SOLID = (n: number) =>
    String(n)
      .split('')
      .map((d) => (d === '0' ? '\u24ff' : String.fromCodePoint(0x2776 + Number(d) - 1)))
      .join('');

  const glyphFor = (day: number, month = '2026-10') => {
    const iso = `${month}-${String(day).padStart(2, '0')}`;
    const k = keyboard({ month, marked: [iso], minDate: iso, confirmed: true });
    return label(flat(k).find((b) => b.callback_data === `k:${iso}`)!.text);
  };

  it('is solid for every day of the month, not just the first twenty', () => {
    // Whole number solid circles stop at twenty, so a stay crossing it used to look mixed.
    for (const day of [1, 9, 10, 20, 21, 30, 31]) expect(glyphFor(day)).toBe(SOLID(day));
  });

  it('draws a zero, which the whole number circles have no solid form for', () => {
    expect(glyphFor(10)).toBe('❶\u24ff');
    expect(glyphFor(20)).toBe('❷\u24ff');
    expect(glyphFor(30)).toBe('❸\u24ff');
  });

  it('stays inside the cell at two glyphs wide', () => {
    for (const day of [1, 10, 21, 31]) expect([...glyphFor(day)].length).toBeLessThanOrEqual(2);
  });

  it('is visibly different from the draft style', () => {
    const iso = '2026-10-21';
    const draft = keyboard({ month: '2026-10', marked: [iso], minDate: iso });

    expect(label(flat(draft).find((b) => b.callback_data === `k:${iso}`)!.text)).toBe('㉑');
    expect(glyphFor(21)).toBe('❷❶');
  });
});
