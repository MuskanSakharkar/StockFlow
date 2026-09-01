import { Product, StockStatus, ExpiryStatus } from '../types';

/**
 * Calculates real stock status based on current stock quantity and minimum threshold.
 */
export function calculateStockStatus(
  stockQuantity: number | string | null | undefined,
  minStockLevel: number | string | null | undefined = 5
): StockStatus {
  const qty = Number(stockQuantity) || 0;
  const min = Number(minStockLevel) || 0;

  if (qty <= 0) {
    return 'out_of_stock';
  }
  if (qty <= min) {
    return 'low_stock';
  }
  return 'in_stock';
}

/**
 * Calculates expiry status based on expiry date string (YYYY-MM-DD).
 * - 'expired': Date is earlier than today
 * - 'expiring_soon': Date is within next 30 days
 * - 'safe': Date is further than 30 days away or no expiry date provided
 */
export function calculateExpiryStatus(expiryDate: string | null | undefined): ExpiryStatus {
  if (!expiryDate) return 'safe';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const targetDate = new Date(expiryDate);
  targetDate.setHours(0, 0, 0, 0);

  if (isNaN(targetDate.getTime())) return 'safe';

  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return 'expired';
  }
  if (diffDays <= 30) {
    return 'expiring_soon';
  }
  return 'safe';
}

/**
 * Returns human-readable relative days for expiry date.
 */
export function getExpiryRelativeText(expiryDate: string | null | undefined): string {
  if (!expiryDate) return 'No expiry date';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const targetDate = new Date(expiryDate);
  targetDate.setHours(0, 0, 0, 0);

  if (isNaN(targetDate.getTime())) return 'Invalid date';

  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const daysAgo = Math.abs(diffDays);
    return `Expired ${daysAgo} day${daysAgo === 1 ? '' : 's'} ago`;
  }
  if (diffDays === 0) {
    return 'Expires today';
  }
  if (diffDays === 1) {
    return 'Expires tomorrow';
  }
  if (diffDays <= 30) {
    return `Expires in ${diffDays} days`;
  }
  return `Valid for ${diffDays} days`;
}

/**
 * Calculates profit margin and markup percentage.
 */
export function calculatePricingMetrics(purchasePrice: number, sellingPrice: number) {
  const purchase = Number(purchasePrice) || 0;
  const selling = Number(sellingPrice) || 0;
  const profit = selling - purchase;

  const profitMarginPercent = selling > 0 ? (profit / selling) * 100 : 0;
  const markupPercent = purchase > 0 ? (profit / purchase) * 100 : 0;

  return {
    profit,
    profitMarginPercent: Math.round(profitMarginPercent * 100) / 100,
    markupPercent: Math.round(markupPercent * 100) / 100,
  };
}

/**
 * Generates random standard SKU code: SF-PREFIX-XXXX
 */
export function generateRandomSku(productName?: string): string {
  const prefix = productName
    ? productName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase()
    : 'SF';
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `${prefix || 'SF'}-${randomNum}`;
}

/**
 * Generates EAN-13 style random 12-13 digit barcode string.
 */
export function generateRandomBarcode(): string {
  let result = '890'; // Common India EAN prefix
  for (let i = 0; i < 9; i++) {
    result += Math.floor(Math.random() * 10).toString();
  }
  return result;
}

/**
 * Format currency with shop currency symbol
 */
export function formatCurrency(amount: number | string | null | undefined, symbol = '₹'): string {
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
