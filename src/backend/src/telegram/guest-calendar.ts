// A month grid for the raw Bot API. Published calendars all bind to a bot framework and pick
// a single date; a stay needs a range.

const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// 365 nights matches the front desk. The horizon only exists so the chevrons stop somewhere.
export const HORIZON_MONTHS = 24;
export const MAX_NIGHTS = 365;

export const isoOf = (d: Date) => d.toISOString().slice(0, 10);
export const todayIso = () => isoOf(new Date());
export const parseIso = (s: string) => new Date(`${s}T00:00:00Z`);

export const shiftDays = (iso: string, n: number) => {
  const d = parseIso(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return isoOf(d);
};

export const datesBetween = (from: string, to: string) => {
  const all: string[] = [];
  for (let d = from; d <= to; d = shiftDays(d, 1)) all.push(d);
  return all;
};

export const nightsBetween = (from: string, to: string) =>
  Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / 86400000);

const monthKey = (iso: string) => iso.slice(0, 7);
const firstOfMonth = (ym: string) => `${ym}-01`;

const shiftMonths = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return isoOf(d).slice(0, 7);
};

const daysInMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

const startColumn = (ym: string) => {
  const day = parseIso(firstOfMonth(ym)).getUTCDay();
  return day === 0 ? 6 : day - 1;
};

const ignore = { text: ' ', callback_data: 'x' };

// A figure space is digit width and is not trimmed, so it widens cells and keeps them aligned.
const FIG = '\u2007';
// Four is the ceiling: seven columns split the bubble width, and a wider label is clipped.
const CELL = 4;

// Fullwidth forms take two columns, so counting characters would centre them wrongly.
const columnsOf = (label: string) =>
  [...label].reduce((total, ch) => {
    const code = ch.codePointAt(0)!;
    const wide = (code >= 0xff01 && code <= 0xff60) || (code >= 0x3000 && code <= 0x303e);
    return total + (wide ? 2 : 1);
  }, 0);

const pad = (label: string, width = CELL) => {
  const spare = Math.max(0, width - columnsOf(label));
  const left = Math.floor(spare / 2);
  return FIG.repeat(left) + label + FIG.repeat(spare - left);
};

const OUTLINE = (day: number) =>
  day <= 20 ? String.fromCodePoint(0x2460 + day - 1) : String.fromCodePoint(0x3251 + day - 21);

// Solid circles stop at ⓴, so a solid day is built per digit instead: 21 is ❷❶.
const solidDigit = (digit: string) =>
  digit === '0' ? '\u24ff' : String.fromCodePoint(0x2776 + Number(digit) - 1);

const SOLID = (day: number) => String(day).split('').map(solidDigit).join('');

export interface CalendarOptions {
  month?: string;
  minDate: string;
  maxDate: string;
  marked?: string[];
  readOnly?: boolean;
  onlyMarked?: boolean;
  confirmed?: boolean;
  backTo: string;
}

export function calendarKeyboard(options: CalendarOptions) {
  const ym = options.month ?? monthKey(options.minDate);
  const marked = new Set(options.marked ?? []);
  const [year, month] = ym.split('-').map(Number);

  const days = daysInMonth(ym);
  const blank = { text: pad(' '), callback_data: 'x' };
  const cells: { text: string; callback_data: string }[] = Array.from(
    { length: startColumn(ym) },
    () => blank,
  );

  for (let day = 1; day <= days; day += 1) {
    const iso = `${ym}-${String(day).padStart(2, '0')}`;
    const selectable = iso >= options.minDate && iso <= options.maxDate;

    // Stays tappable so the stay can be adjusted from the confirm page too.
    if (marked.has(iso)) {
      const glyph = options.confirmed ? SOLID(day) : OUTLINE(day);
      cells.push({ text: pad(glyph), callback_data: `k:${iso}` });
      continue;
    }

    if (options.onlyMarked) {
      cells.push(blank);
      continue;
    }

    if (options.readOnly) {
      cells.push({ text: pad(String(day)), callback_data: 'x' });
      continue;
    }

    if (!selectable) {
      cells.push(blank);
      continue;
    }

    cells.push({ text: pad(String(day)), callback_data: `k:${iso}` });
  }

  while (cells.length % 7 !== 0) cells.push(blank);

  let grid: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) grid.push(cells.slice(i, i + 7));

  // An empty week is dead space once everything else is blanked.
  if (options.onlyMarked)
    grid = grid.filter((row) => row.some((cell) => cell.callback_data !== 'x' || cell !== blank));

  const step = (months: number, label: string) => {
    const target = shiftMonths(ym, months);
    const reachable =
      months < 0 ? `${target}-31` >= options.minDate : `${target}-01` <= options.maxDate;
    return reachable ? { text: label, callback_data: `c:${target}` } : ignore;
  };

  // Year and month get a row each so neither label wraps. Unreachable chevrons are omitted
  // rather than blanked, since a blank button reads as a dead control.
  const navRow = (label: string, back: typeof ignore, forward: typeof ignore) => {
    const cell = { text: label, callback_data: 'x' };
    if (options.readOnly) return [cell];
    return [...(back === ignore ? [] : [back]), cell, ...(forward === ignore ? [] : [forward])];
  };

  return {
    inline_keyboard: [
      navRow(String(year), step(-12, '‹'), step(12, '›')),
      navRow(MONTHS[month - 1], step(-1, '‹'), step(1, '›')),
      DOW.map((d) => ({ text: pad(d), callback_data: 'x' })),
      ...grid,
      [{ text: 'Back', callback_data: options.backTo }],
    ],
  };
}

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const prettyDate = (iso: string) => {
  const d = parseIso(iso);
  return `${d.getUTCDate()} ${SHORT[d.getUTCMonth()]}`;
};
