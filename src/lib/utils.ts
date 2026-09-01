import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currencySymbol: string = '₹'): string {
  if (isNaN(amount) || amount === null || amount === undefined) return `${currencySymbol}0.00`;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${currencySymbol}${formatted}`;
}

export function formatDate(dateString: string | Date | null | undefined): string {
  if (!dateString) return '-';
  const d = typeof dateString === 'string' ? new Date(dateString) : dateString;
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(dateString: string | Date | null | undefined): string {
  if (!dateString) return '-';
  const d = typeof dateString === 'string' ? new Date(dateString) : dateString;
  if (isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Normalizes raw barcode string for reliable scanning & inventory lookup:
 * - Trims leading and trailing whitespace
 * - Strips non-printable ASCII control characters (CR, LF, TAB, STX, ETX, etc.)
 * - Strips invisible Unicode characters (BOM, zero-width space, non-breaking space)
 * - Preserves string format, case, and meaningful leading zeros (never converts to Number)
 */
export function normalizeBarcode(rawBarcode: string | null | undefined): string {
  if (rawBarcode === null || rawBarcode === undefined) return '';
  const str = String(rawBarcode);
  return str
    .replace(/[\x00-\x1F\x7F]/g, '') // ASCII control characters
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '') // Zero-width spaces & non-breaking spaces
    .trim();
}

export function generateInvoiceNumber(prefix: string = 'INV', sequence: number = 1): string {
  const dateStr = new Date().toISOString().slice(2, 7).replace('-', '');
  const seqPadded = String(sequence).padStart(4, '0');
  return `${prefix}-${dateStr}-${seqPadded}`;
}
