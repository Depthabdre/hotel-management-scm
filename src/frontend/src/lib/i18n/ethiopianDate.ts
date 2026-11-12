/**
 * Ethiopian Calendar (Ge'ez / ዓመተ ምሕረት) & Ethiopian 12-Hour Time System
 * 
 * Provides astronomical Julian Day Number (JDN) based calendar conversion
 * and authentic 6-hour offset dawn-to-dawn Ethiopian time formatting.
 */

export const ETHIOPIAN_MONTHS = [
  'መስከረም', // Meskerem (Month 1)
  'ጥቅምት',   // Tikimt (Month 2)
  'ኅዳር',    // Hidar (Month 3)
  'ታኅሣሥ',   // Tahsas (Month 4)
  'ጥር',      // Tir (Month 5)
  'የካቲት',   // Yekatit (Month 6)
  'መጋቢት',   // Megabit (Month 7)
  'ሚያዝያ',   // Miyazya (Month 8)
  'ግንቦት',   // Ginbot (Month 9)
  'ሰኔ',      // Sene (Month 10)
  'ሐምሌ',    // Hamle (Month 11)
  'ነሐሴ',    // Nehase (Month 12)
  'ጳጉሜ',    // Pagumē (Month 13 - 5 or 6 days)
] as const;

export const ETHIOPIAN_DAYS = [
  'እሑድ',   // Sunday
  'ሰኞ',    // Monday
  'ማክሰኞ',  // Tuesday
  'ረቡዕ',   // Wednesday
  'ሐሙስ',   // Thursday
  'ዓርብ',   // Friday
  'ቅዳሜ',   // Saturday
] as const;

export type EthiopianMonth = typeof ETHIOPIAN_MONTHS[number];
export type EthiopianPeriod = 'ጠዋት' | 'ከሰዓት' | 'ማታ' | 'ሌሊት';

export interface EthiopianDate {
  year: number;
  month: number; // 1 to 13
  day: number;   // 1 to 30 (1 to 5 or 6 for Pagume)
  monthName: EthiopianMonth;
  dayName: string;
}

export interface EthiopianTimeResult {
  hour: number;
  minute: number;
  second: number;
  period: EthiopianPeriod;
  formatted: string;
}

export interface EthiopianFormatOptions {
  format?: 'short' | 'medium' | 'long' | 'full' | 'monthYear' | 'dayMonth';
  includeEra?: boolean;
}

// Julian Day Number (JDN) of Ethiopian Epoch: 1 Meskerem 1 E.C. (August 29, 8 AD Julian)
export const ETHIOPIC_EPOCH = 1723856;

/**
 * Converts Gregorian date (year, month 1-12, day) to Julian Day Number (JDN)
 */
export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Converts Julian Day Number (JDN) to Ethiopian date (year, month 1-13, day)
 */
export function jdnToEthiopian(jdn: number): { year: number; month: number; day: number } {
  const r = (jdn - ETHIOPIC_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year = 4 * Math.floor((jdn - ETHIOPIC_EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return { year, month, day };
}

/**
 * Converts Ethiopian date (year, month 1-13, day) to Julian Day Number (JDN)
 */
export function ethiopianToJdn(year: number, month: number, day: number): number {
  return (ETHIOPIC_EPOCH - 1) + 365 * year + Math.floor(year / 4) + 30 * (month - 1) + day;
}

/**
 * Converts Julian Day Number (JDN) to Gregorian date (year, month 1-12, day)
 */
export function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const j = jdn + 32044;
  const g = Math.floor(j / 146097);
  const dg = j % 146097;
  const c = Math.floor(((Math.floor(dg / 36524) + 1) * 3) / 4);
  const dc = dg - c * 36524;
  const b = Math.floor(dc / 1461);
  const db = dc % 1461;
  const a = Math.floor(((Math.floor(db / 365) + 1) * 3) / 4);
  const da = db - a * 365;
  const y = g * 400 + c * 100 + b * 4 + a;
  const m = Math.floor((da * 5 + 308) / 153) - 2;
  const d = da - Math.floor(((m + 4) * 153) / 5) + 122;
  const year = y - 4800 + Math.floor((m + 2) / 12);
  const month = ((m + 2) % 12) + 1;
  const day = d + 1;
  return { year, month, day };
}

/**
 * Convert standard Date or ISO string to Ethiopian Date object
 */
export function toEthiopianDate(dateInput: Date | string | number): EthiopianDate | null {
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (!date || isNaN(date.getTime())) return null;

  const jdn = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const eth = jdnToEthiopian(jdn);
  const dayOfWeek = date.getDay(); // 0 = Sunday

  return {
    year: eth.year,
    month: eth.month,
    day: eth.day,
    monthName: ETHIOPIAN_MONTHS[eth.month - 1] || 'መስከረም',
    dayName: ETHIOPIAN_DAYS[dayOfWeek] || 'እሑድ',
  };
}

/**
 * Convert Date to Ethiopian 12-hour Time with 6-Hour Dawn Offset and cultural periods:
 * - 06:00 - 11:59 (6 AM - 11:59 AM) -> 12:00 - 5:59 ጠዋት (Morning)
 * - 12:00 - 15:59 (12 PM - 3:59 PM) -> 6:00 - 9:59 ከሰዓት (Afternoon)
 * - 16:00 - 18:59 (4 PM - 6:59 PM)  -> 10:00 - 12:59 ከሰዓት (Late Afternoon / Sunset)
 * - 19:00 - 23:59 (7 PM - 11:59 PM) -> 1:00 - 5:59 ማታ (Night)
 * - 00:00 - 05:59 (12 AM - 5:59 AM) -> 6:00 - 11:59 ሌሊት (Late Night / Dawn)
 */
export function toEthiopianTime(dateInput: Date | string | number): EthiopianTimeResult {
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (!date || isNaN(date.getTime())) {
    return { hour: 0, minute: 0, second: 0, period: 'ጠዋት', formatted: '' };
  }

  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  // 6-hour offset: 6 AM -> 12:00, 7 AM -> 1:00, 12 PM -> 6:00, 5 PM -> 11:00
  const ethHour = (hours + 6) % 12 || 12;

  let period: EthiopianPeriod;
  if (hours >= 6 && hours < 12) {
    period = 'ጠዋት';
  } else if (hours >= 12 && hours < 16) {
    period = 'ከሰዓት';
  } else if (hours >= 16 && hours < 19) {
    period = 'ከሰዓት';
  } else if (hours >= 19 && hours < 24) {
    period = 'ማታ';
  } else {
    period = 'ሌሊት';
  }

  const formattedMinutes = minutes.toString().padStart(2, '0');
  const formatted = `${ethHour}:${formattedMinutes} ${period}`;

  return {
    hour: ethHour,
    minute: minutes,
    second: seconds,
    period,
    formatted,
  };
}

/**
 * Format Date to authentic Ethiopian Date string
 * Example outputs:
 * - short: `16 ነሐሴ 2018`
 * - medium: `ነሐሴ 16, 2018`
 * - full: `ነሐሴ 16 ቀን 2018 ዓ.ም`
 * - monthYear: `ነሐሴ 2018`
 * - dayMonth: `16 ነሐሴ`
 */
export function formatEthiopianDate(
  dateInput?: Date | string | number | null,
  options?: EthiopianFormatOptions
): string {
  if (!dateInput) return '';
  const eth = toEthiopianDate(dateInput);
  if (!eth) return '';

  const format = options?.format || 'short';
  const era = options?.includeEra ? ' ዓ.ም' : '';

  switch (format) {
    case 'full':
      return `${eth.monthName} ${eth.day} ቀን ${eth.year} ዓ.ም`;
    case 'medium':
      return `${eth.monthName} ${eth.day}, ${eth.year}${era}`;
    case 'monthYear':
      return `${eth.monthName} ${eth.year}${era}`;
    case 'dayMonth':
      return `${eth.day} ${eth.monthName}`;
    case 'short':
    default:
      return `${eth.day} ${eth.monthName} ${eth.year}${era}`;
  }
}

/**
 * Format Date to authentic Ethiopian Time string (6-hour dawn offset)
 * Example: `11:30 ከሰዓት` (for 5:30 PM Gregorian), `1:15 ጠዋት` (for 7:15 AM Gregorian)
 */
export function formatEthiopianTime(dateInput?: Date | string | number | null): string {
  if (!dateInput) return '';
  const ethTime = toEthiopianTime(dateInput);
  return ethTime.formatted;
}

/**
 * Format Date to authentic Ethiopian Date + Time string
 * Example: `16 ነሐሴ 2018 11:30 ከሰዓት`
 */
export function formatEthiopianDateTime(
  dateInput?: Date | string | number | null,
  options?: EthiopianFormatOptions
): string {
  if (!dateInput) return '';
  const datePart = formatEthiopianDate(dateInput, options);
  const timePart = formatEthiopianTime(dateInput);
  if (!datePart) return '';
  if (!timePart) return datePart;
  return `${datePart} ${timePart}`;
}

/**
 * Format Relative Timestamp in natural Amharic with Ethiopian calendar fallback
 */
export function formatEthiopianRelativeTime(dateInput?: Date | string | number | null): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (!date || isNaN(date.getTime())) return '';

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds >= 0 && diffInSeconds < 60) {
    return 'አሁን';
  }
  if (diffInSeconds >= 60 && diffInSeconds < 3600) {
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    return `ከ ${diffInMinutes} ደቂቃ በፊት`;
  }
  if (diffInSeconds >= 3600 && diffInSeconds < 86400) {
    const diffInHours = Math.floor(diffInSeconds / 3600);
    return `ከ ${diffInHours} ሰዓት በፊት`;
  }
  const diffInDays = Math.floor(diffInSeconds / 86400);
  if (diffInDays === 1) {
    return 'ትናንት';
  }
  if (diffInDays > 1 && diffInDays < 7) {
    return `ከ ${diffInDays} ቀን በፊት`;
  }

  return formatEthiopianDate(date, { format: 'dayMonth' });
}
