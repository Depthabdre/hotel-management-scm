import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import {
  formatCurrency,
  formatDate as formatDateI18n,
  formatDateTime as formatDateTimeI18n,
  formatTime as formatTimeI18n,
  formatCategory as formatCategoryI18n,
} from "./i18n/formatters"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrencyETB(amount: number | string, locale: string = 'en'): string {
  return formatCurrency(amount, locale);
}

export function formatDate(dateString?: string | Date | number | null, locale: string = 'en'): string {
  if (!dateString) return '';
  return formatDateI18n(dateString, locale);
}

export function formatTime(dateString?: string | Date | number | null, locale: string = 'en'): string {
  if (!dateString) return '';
  return formatTimeI18n(dateString, locale);
}

export function formatDateTime(dateString?: string | Date | number | null, locale: string = 'en'): string {
  if (!dateString) return '';
  return formatDateTimeI18n(dateString, locale);
}

export function formatCategory(category: string): string {
  return formatCategoryI18n(category);
}

