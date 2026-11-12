/**
 * Type-safe formatters and mapping utilities for translating backend enums,
 * statuses, payment methods, roles, currency, and relative dates into localized strings.
 */

import { Role } from '@/types/user';
import { RoomStatus, RoomType } from '@/types/rooms';
import { ReservationStatus } from '@/types/reservations';
import { HouseKeepingStatus } from '@/types/housekeeping';
import { PaymentMethod, InvoiceStatus } from '@/types/invoices';
import { IdType } from '@/types/guests';
import { HmsError } from '@/types/error';

export type TaskStatus = HouseKeepingStatus;
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type TranslationFn = (key: string, values?: Record<string, string | number>) => string;

export const KNOWN_ROLES = new Set([
  'OWNER',
  'MANAGER',
  'FRONT_DESK',
  'HOUSE_KEEPING',
  'ACCOUNTANT',
  'ADMIN',
  'SYSTEM',
  'STAFF',
  'GUEST',
  'USER',
  'SUPER_ADMIN',
]);

export const KNOWN_ROOM_STATUSES = new Set([
  'AVAILABLE',
  'OCCUPIED',
  'DIRTY',
  'CLEANING',
  'MAINTENANCE',
  'OUT_OF_ORDER',
  'RESERVED',
]);

export const KNOWN_ROOM_TYPES = new Set([
  'SINGLE',
  'DOUBLE',
  'TWIN',
  'STANDARD',
  'DELUXE',
  'SUITE',
  'EXECUTIVE',
  'FAMILY',
  'PRESIDENTIAL',
  'VIP',
  'STUDIO',
  'ALL',
]);

export const KNOWN_RESERVATION_STATUSES = new Set([
  'PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'CHECKED_OUT',
  'CANCELLED',
  'NO_SHOW',
]);

export const KNOWN_HOUSEKEEPING_STATUSES = new Set([
  'PENDING',
  'IN_PROGRESS',
  'COMPLETED',
  'DONE',
  'INSPECTED',
]);

export const KNOWN_TASK_PRIORITIES = new Set([
  'LOW',
  'MEDIUM',
  'HIGH',
  'URGENT',
]);

export const KNOWN_PAYMENT_METHODS = new Set([
  'CASH',
  'TELEBIRR',
  'CBE_BIRR',
  'BANK_TRANSFER',
  'CARD',
  'CARD_POS',
  'POS',
  'CREDIT',
  'CHAPA',
  'OTHER',
]);

export const KNOWN_INVOICE_STATUSES = new Set([
  'ISSUED',
  'PAID',
  'UNPAID',
  'PARTIAL',
  'PARTIALLY_PAID',
  'REFUNDED',
  'CANCELLED',
  'VOID',
  'OVERDUE',
]);

export const KNOWN_AUDIT_ACTIONS = new Set([
  'CREATE',
  'CREATED',
  'UPDATE',
  'UPDATED',
  'DELETE',
  'DELETED',
  'LOGIN',
  'LOGOUT',
  'CHECK_IN',
  'CHECK_OUT',
  'PAYMENT',
  'PAYMENT_COLLECTED',
  'STATUS_CHANGE',
  'SYSTEM',
  'EXPORT',
  'REFUND',
  'CANCEL',
  'REINSTATE',
]);

export const KNOWN_AUDIT_ENTITIES = new Set([
  'USER',
  'ROOM',
  'ROOM_TYPE',
  'RESERVATION',
  'INVOICE',
  'PAYMENT',
  'FOLIO',
  'SEASONAL_PRICE',
  'HOUSE_KEEPING_TASK',
  'HOUSEKEEPING_TASK',
  'TASK',
  'SYSTEM_SETTING',
  'GUEST',
  'STAFF',
  'REPORT',
  'AUTH',
]);

export const KNOWN_ID_TYPES = new Set([
  'FAYDA',
  'PASSPORT',
  'NATIONAL_ID',
  'DRIVING_LICENSE',
  'KEBELE_ID',
  'OTHER',
]);

/**
 * Format User Role
 */
export function formatRole(role?: Role | string, t?: TranslationFn): string {
  if (!role) return '';
  const key = String(role).toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (t && KNOWN_ROLES.has(key)) {
    try {
      const translated = t(`Roles.${key}`);
      if (translated && !translated.startsWith('Roles.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'OWNER': return 'Owner';
    case 'MANAGER': return 'Manager';
    case 'FRONT_DESK': return 'Front Desk';
    case 'HOUSE_KEEPING': return 'Housekeeping';
    case 'ACCOUNTANT': return 'Accountant';
    case 'ADMIN': return 'System Admin';
    case 'SYSTEM': return 'System';
    case 'STAFF': return 'Staff';
    case 'GUEST': return 'Guest';
    case 'USER': return 'User';
    case 'SUPER_ADMIN': return 'Super Admin';
    default: return String(role);
  }
}

/**
 * Format Room Status
 */
export function formatRoomStatus(status?: RoomStatus | string, t?: TranslationFn): string {
  if (!status) return '';
  const key = String(status).toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (t && KNOWN_ROOM_STATUSES.has(key)) {
    try {
      const translated = t(`RoomStatus.${key}`);
      if (translated && !translated.startsWith('RoomStatus.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'AVAILABLE': return 'Available';
    case 'OCCUPIED': return 'Occupied';
    case 'DIRTY': return 'Needs Cleaning';
    case 'CLEANING': return 'Cleaning';
    case 'MAINTENANCE': return 'Maintenance';
    case 'OUT_OF_ORDER': return 'Out of Order';
    case 'RESERVED': return 'Reserved';
    default: return String(status);
  }
}

/**
 * Format Room Type
 */
export function formatRoomType(
  type?: RoomType | string | { id?: number; name?: string; code?: string } | null,
  t?: TranslationFn
): string {
  if (!type) return '';

  // Object handling (e.g. dynamic room type from API / database)
  if (typeof type === 'object') {
    const codeKey = type.code ? type.code.toUpperCase().trim().replace(/[\s-]+/g, '_') : '';
    if (codeKey && KNOWN_ROOM_TYPES.has(codeKey)) {
      if (t) {
        try {
          const translated = t(`RoomType.${codeKey}`);
          if (translated && !translated.startsWith('RoomType.')) return translated;
        } catch {
          // Fall back
        }
      }
    }
    // Return database-defined display name directly
    if (type.name) return type.name;
    if (type.code) return type.code;
    return '';
  }

  // String handling
  const rawStr = String(type).trim();
  const normalizedKey = rawStr.toUpperCase().replace(/[\s-]+/g, '_');

  if (KNOWN_ROOM_TYPES.has(normalizedKey)) {
    if (t) {
      try {
        const translated = t(`RoomType.${normalizedKey}`);
        if (translated && !translated.startsWith('RoomType.')) return translated;
      } catch {
        // Fall back
      }
    }
    switch (normalizedKey) {
      case 'SINGLE': return 'Single';
      case 'DOUBLE': return 'Double';
      case 'TWIN': return 'Twin';
      case 'STANDARD': return 'Standard';
      case 'DELUXE': return 'Deluxe';
      case 'SUITE': return 'Suite';
      case 'EXECUTIVE': return 'Executive';
      case 'FAMILY': return 'Family';
      case 'PRESIDENTIAL': return 'Presidential';
      case 'VIP': return 'VIP';
      case 'STUDIO': return 'Studio';
      case 'ALL': return 'All';
    }
  }

  // Custom room type string (e.g. "Executive Twin")
  return rawStr;
}

/**
 * Format Reservation Status
 */
export function formatReservationStatus(status?: ReservationStatus | string, t?: TranslationFn): string {
  if (!status) return '';
  const key = String(status).toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (t && KNOWN_RESERVATION_STATUSES.has(key)) {
    try {
      const translated = t(`ReservationStatus.${key}`);
      if (translated && !translated.startsWith('ReservationStatus.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'PENDING': return 'Pending';
    case 'CONFIRMED': return 'Confirmed';
    case 'CHECKED_IN': return 'Checked In';
    case 'CHECKED_OUT': return 'Checked Out';
    case 'CANCELLED': return 'Cancelled';
    case 'NO_SHOW': return 'No Show';
    default: return String(status);
  }
}

/**
 * Format Housekeeping Task Status
 */
export function formatHousekeepingStatus(status?: TaskStatus | string, t?: TranslationFn): string {
  if (!status) return '';
  const key = String(status).toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (t && KNOWN_HOUSEKEEPING_STATUSES.has(key)) {
    try {
      const translated = t(`HousekeepingStatus.${key}`);
      if (translated && !translated.startsWith('HousekeepingStatus.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'PENDING': return 'Pending';
    case 'IN_PROGRESS': return 'In Progress';
    case 'COMPLETED':
    case 'DONE': return 'Completed';
    case 'INSPECTED': return 'Inspected';
    default: return String(status);
  }
}

/**
 * Format Task Priority
 */
export function formatTaskPriority(priority?: TaskPriority | string, t?: TranslationFn): string {
  if (!priority) return '';
  const key = priority.toUpperCase();
  if (t && KNOWN_TASK_PRIORITIES.has(key)) {
    try {
      const translated = t(`TaskPriority.${key}`);
      if (translated && !translated.startsWith('TaskPriority.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'LOW': return 'Low';
    case 'MEDIUM': return 'Medium';
    case 'HIGH': return 'High';
    case 'URGENT': return 'Urgent';
    default: return priority;
  }
}

/**
 * Format Payment Method
 */
export function formatPaymentMethod(method?: PaymentMethod | string, t?: TranslationFn): string {
  if (!method) return '';
  const key = method.toUpperCase();
  if (t && KNOWN_PAYMENT_METHODS.has(key)) {
    try {
      const translated = t(`PaymentMethod.${key}`);
      if (translated && !translated.startsWith('PaymentMethod.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'CASH': return 'Cash';
    case 'TELEBIRR': return 'Telebirr';
    case 'CBE_BIRR': return 'CBE Birr';
    case 'BANK_TRANSFER': return 'Bank Transfer';
    case 'CARD':
    case 'CARD_POS':
    case 'POS': return 'Card / POS';
    case 'CREDIT': return 'Credit';
    case 'CHAPA': return 'Chapa';
    default: return method;
  }
}

/**
 * Format Invoice Status
 */
export function formatInvoiceStatus(status?: InvoiceStatus | string, t?: TranslationFn): string {
  if (!status) return '';
  const key = status.toUpperCase();
  if (t && KNOWN_INVOICE_STATUSES.has(key)) {
    try {
      const translated = t(`InvoiceStatus.${key}`);
      if (translated && !translated.startsWith('InvoiceStatus.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'ISSUED': return 'Issued';
    case 'PAID': return 'Paid';
    case 'UNPAID': return 'Unpaid';
    case 'PARTIAL':
    case 'PARTIALLY_PAID': return 'Partially Paid';
    case 'REFUNDED': return 'Refunded';
    case 'CANCELLED': return 'Cancelled';
    case 'VOID': return 'Void';
    case 'OVERDUE': return 'Overdue';
    default: return status;
  }
}

/**
 * Format Audit Log Actions
 */
export function formatAuditAction(action?: string, t?: TranslationFn): string {
  if (!action) return '';
  const key = action.toUpperCase();
  if (t && KNOWN_AUDIT_ACTIONS.has(key)) {
    try {
      const translated = t(`AuditAction.${key}`);
      if (translated && !translated.startsWith('AuditAction.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'CREATE':
    case 'CREATED': return 'Created';
    case 'UPDATE':
    case 'UPDATED': return 'Updated';
    case 'DELETE':
    case 'DELETED': return 'Deleted';
    case 'LOGIN': return 'Logged In';
    case 'LOGOUT': return 'Logged Out';
    case 'CHECK_IN': return 'Checked In';
    case 'CHECK_OUT': return 'Checked Out';
    case 'PAYMENT':
    case 'PAYMENT_COLLECTED': return 'Payment Processed';
    case 'STATUS_CHANGE': return 'Status Changed';
    case 'SYSTEM': return 'System Action';
    case 'EXPORT': return 'Exported';
    case 'REFUND': return 'Refunded';
    case 'CANCEL': return 'Cancelled';
    case 'REINSTATE': return 'Reinstated';
    default: return action;
  }
}

/**
 * Format Audit Log Entity
 */
export function formatAuditEntity(entity?: string, t?: TranslationFn): string {
  if (!entity) return '';
  const normalized = entity
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toUpperCase();
  if (t && KNOWN_AUDIT_ENTITIES.has(normalized)) {
    try {
      const translated = t(`AuditEntity.${normalized}`);
      if (translated && !translated.startsWith('AuditEntity.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (normalized) {
    case 'USER': return 'User';
    case 'ROOM': return 'Room';
    case 'ROOM_TYPE': return 'Room Type';
    case 'RESERVATION': return 'Reservation';
    case 'INVOICE': return 'Invoice';
    case 'PAYMENT': return 'Payment';
    case 'FOLIO': return 'Folio';
    case 'SEASONAL_PRICE': return 'Seasonal Price';
    case 'HOUSE_KEEPING_TASK':
    case 'HOUSEKEEPING_TASK':
    case 'TASK': return 'Housekeeping Task';
    case 'SYSTEM_SETTING': return 'System Setting';
    case 'GUEST': return 'Guest';
    case 'STAFF': return 'Staff';
    case 'REPORT': return 'Report';
    case 'AUTH': return 'Authentication';
    default:
      return entity
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

/**
 * Format ID Document Type
 */
export function formatIdType(idType?: IdType | string, t?: TranslationFn): string {
  if (!idType) return '';
  const key = idType.toUpperCase();
  if (t && KNOWN_ID_TYPES.has(key)) {
    try {
      const translated = t(`IdType.${key}`);
      if (translated && !translated.startsWith('IdType.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'FAYDA': return 'Fayda Digital ID';
    case 'PASSPORT': return 'Passport';
    case 'NATIONAL_ID': return 'National ID';
    case 'DRIVING_LICENSE': return 'Driving License';
    case 'KEBELE_ID': return 'Kebele ID';
    default: return idType;
  }
}

/**
 * Format Currency (ETB / ብር)
 * Formats standard amounts with thousands separators and 2 decimals by default.
 * In Amharic (`am`), appends "ብር". In English (`en`), appends "ETB".
 */
export function formatCurrency(
  amount: number | string,
  locale: string = 'en',
  options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
): string {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  const minDec = options?.minimumFractionDigits !== undefined ? options.minimumFractionDigits : 2;
  const maxDec = options?.maximumFractionDigits !== undefined ? options.maximumFractionDigits : 2;

  if (isNaN(numericAmount)) {
    return locale === 'am' ? `0.00 ብር` : `0.00 ETB`;
  }

  const formattedNum = numericAmount.toLocaleString('en-US', {
    minimumFractionDigits: minDec,
    maximumFractionDigits: maxDec,
  });

  return locale === 'am' ? `${formattedNum} ብር` : `${formattedNum} ETB`;
}

/**
 * Format Currency Unit Label (ETB / ብር)
 */
export function formatCurrencyUnit(locale: string = 'en'): string {
  return locale === 'am' ? 'ብር' : 'ETB';
}

import {
  formatEthiopianDate,
  formatEthiopianDateTime,
  formatEthiopianTime,
  formatEthiopianRelativeTime,
  toEthiopianDate,
  toEthiopianTime,
  EthiopianFormatOptions,
} from './ethiopianDate';

export {
  formatEthiopianDate,
  formatEthiopianDateTime,
  formatEthiopianTime,
  formatEthiopianRelativeTime,
  toEthiopianDate,
  toEthiopianTime,
};

/**
 * Format Date in localized format:
 * - When `locale === 'am'`: Converts to authentic Ethiopian Calendar (e.g. `16 ነሐሴ 2018`)
 * - When `locale === 'en'`: Formats standard Gregorian date (e.g. `Aug 22, 2026`)
 */
export function formatDate(
  dateInput?: string | Date | number | null,
  locale: string = 'en',
  options?: Intl.DateTimeFormatOptions & EthiopianFormatOptions
): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  if (locale === 'am') {
    return formatEthiopianDate(date, options);
  }

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  };

  return new Intl.DateTimeFormat('en-US', defaultOptions).format(date);
}

export const GREGORIAN_TO_ETHIOPIAN_MONTH_MAP = [
  'ጥር',      // 0: January -> Tir
  'የካቲት',   // 1: February -> Yekatit
  'መጋቢት',   // 2: March -> Megabit
  'ሚያዝያ',   // 3: April -> Miyazya
  'ግንቦት',   // 4: May -> Ginbot
  'ሰኔ',      // 5: June -> Sene
  'ሐምሌ',    // 6: July -> Hamle
  'ነሐሴ',    // 7: August -> Nehase
  'መስከረም', // 8: September -> Meskerem
  'ጥቅምት',   // 9: October -> Tikimt
  'ኅዳር',    // 10: November -> Hidar
  'ታኅሣሥ',   // 11: December -> Tahsas
] as const;

/**
 * Format Month & Year specifically for Gregorian Calendar views & navigation headers.
 * - When `locale === 'am'`: Uses the authentic Ethiopian month equivalent (e.g. August -> `ነሐሴ 2018`, September -> `መስከረም 2019`).
 * - When `locale === 'en'`: Uses standard Gregorian month format (e.g. `August 2026`).
 */
export function formatCalendarMonthYear(
  dateInput?: string | Date | number | null,
  locale: string = 'en'
): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  if (locale === 'am') {
    const monthIndex = date.getMonth();
    const monthName = GREGORIAN_TO_ETHIOPIAN_MONTH_MAP[monthIndex] || 'መስከረም';
    const ethYear = toEthiopianDate(new Date(date.getFullYear(), monthIndex, 15))?.year ?? (date.getFullYear() - 8);
    return `${monthName} ${ethYear}`;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Format Time in localized format:
 * - When `locale === 'am'`: Converts to authentic Ethiopian 12-Hour Time with 6-Hour Dawn Offset (e.g. `11:30 ከሰዓት`)
 * - When `locale === 'en'`: Formats standard Gregorian 12-Hour time (e.g. `5:30 PM`)
 */
export function formatTime(
  dateInput?: string | Date | number | null,
  locale: string = 'en'
): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  if (locale === 'am') {
    return formatEthiopianTime(date);
  }

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Format Date & Time in localized format:
 * - When `locale === 'am'`: Converts to authentic Ethiopian Calendar & 6-Hour Offset Time (e.g. `16 ነሐሴ 2018 11:30 ከሰዓት`)
 * - When `locale === 'en'`: Formats standard Gregorian date & time (e.g. `Aug 22, 2026, 05:30 PM`)
 */
export function formatDateTime(
  dateInput?: string | Date | number | null,
  locale: string = 'en',
  options?: Intl.DateTimeFormatOptions & EthiopianFormatOptions
): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  if (locale === 'am') {
    return formatEthiopianDateTime(date, options);
  }

  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    ...options,
  };

  return new Intl.DateTimeFormat('en-US', defaultOptions).format(date);
}

/**
 * Format Folio / Charge Category
 */
export function formatCategory(category?: string, t?: TranslationFn): string {
  if (!category) return '';
  const key = category.toUpperCase().replace(/\s+/g, '_');
  if (t) {
    try {
      const translated = t(`Category.${key}`);
      if (translated && !translated.startsWith('Category.')) return translated;
    } catch {
      // Fall back
    }
  }
  switch (key) {
    case 'ROOM':
    case 'ROOM_CHARGE': return 'Room Charge';
    case 'FOOD':
    case 'RESTAURANT': return 'Restaurant / Food';
    case 'BEVERAGE':
    case 'BAR': return 'Bar / Beverage';
    case 'LAUNDRY': return 'Laundry';
    case 'SPA': return 'Spa & Wellness';
    case 'TRANSPORT': return 'Transport';
    case 'MINIBAR': return 'Minibar';
    case 'OTHER': return 'Other';
    default:
      return category
        .toLowerCase()
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
  }
}

/**
 * Format Relative / Concise Timestamp
 */
export function formatRelativeTime(dateStr?: string | Date | number | null, locale: string = 'en'): string {
  if (!dateStr) return '';
  const date = typeof dateStr === 'string' || typeof dateStr === 'number' ? new Date(dateStr) : dateStr;
  if (isNaN(date.getTime())) return '';

  if (locale === 'am') {
    return formatEthiopianRelativeTime(date);
  }

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds >= 0 && diffInSeconds < 60) {
    return 'Just now';
  }
  if (diffInSeconds >= 60 && diffInSeconds < 3600) {
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    return `${diffInMinutes}m ago`;
  }
  if (diffInSeconds >= 3600 && diffInSeconds < 86400) {
    const diffInHours = Math.floor(diffInSeconds / 3600);
    return `${diffInHours}h ago`;
  }
  const diffInDays = Math.floor(diffInSeconds / 86400);
  if (diffInDays === 1) {
    return 'Yesterday';
  }
  if (diffInDays > 1 && diffInDays < 7) {
    return `${diffInDays}d ago`;
  }

  return formatDate(date, locale, { month: 'short', day: 'numeric' });
}

/**
 * Format API & Network Errors into localized user-friendly messages
 */
export function formatApiError(error: unknown, locale: string = 'en', t?: TranslationFn): string {
  if (t) {
    try {
      if (error instanceof HmsError) {
        if (error.isNetworkError || error.code === 'NETWORK_OFFLINE') {
          return t('Errors.networkOffline');
        }
        if (error.code === 'REQUEST_TIMEOUT' || error.code === 'ECONNABORTED' || error.status === 408) {
          return t('Errors.timeout');
        }
        if (error.status === 401 || error.code === 'UNAUTHORIZED' || error.code === 'INVALID_CREDENTIALS') {
          return t('Errors.invalidCredentials');
        }
        if (error.status === 403 || error.code === 'FORBIDDEN') {
          return t('Errors.forbidden');
        }
        if (error.status === 404 || error.code === 'NOT_FOUND') {
          return t('Errors.notFound');
        }
        if (error.status >= 500) {
          return t('Errors.serverError');
        }
        if (error.message) {
          return error.message;
        }
      }
    } catch {
      // Fallback to direct resolution
    }
  }

  // Fallback direct translation table without hook context (for query-client / background handlers)
  const isAm = locale === 'am';
  if (error instanceof HmsError) {
    if (error.isNetworkError || error.code === 'NETWORK_OFFLINE') {
      return isAm
        ? 'ከሰርቨሩ ጋር መገናኘት አልተቻለም። እባክዎ የበይነመረብ ግንኙነትዎን ያረጋግጡ።'
        : 'Cannot connect to the server. Please check your internet connection.';
    }
    if (error.code === 'REQUEST_TIMEOUT' || error.code === 'ECONNABORTED' || error.status === 408) {
      return isAm
        ? 'ጥያቄው ረጅም ጊዜ ወስዷል። እባክዎ እንደገና ይሞክሩ።'
        : 'The request took too long. Please try again.';
    }
    if (error.status === 401 || error.code === 'UNAUTHORIZED' || error.code === 'INVALID_CREDENTIALS') {
      return isAm
        ? 'የተሳሳተ ኢሜይል ወይም የይለፍ ቃል።'
        : 'Invalid email or password.';
    }
    if (error.status === 403 || error.code === 'FORBIDDEN') {
      return isAm
        ? 'ይህን ተግባር ለማከናወን የሚያስችል ፈቃድ የለዎትም።'
        : 'You do not have permission to perform this action.';
    }
    if (error.status === 404 || error.code === 'NOT_FOUND') {
      return isAm
        ? 'የተፈለገው መረጃ አልተገኘም።'
        : 'The requested resource was not found.';
    }
    if (error.status >= 500) {
      return isAm
        ? 'የስርዓት ብልሽት አጋጥሟል። እባክዎ ጥቂት ቆይተው እንደገና ይሞክሩ።'
        : 'A server error occurred. Please try again later.';
    }
    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return isAm ? 'ያልተጠበቀ ስህተት አጋጥሟል።' : 'An unexpected error occurred.';
}

