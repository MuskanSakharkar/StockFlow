import { productsService } from '../supabase/productsService';
import { Product } from '../../types';
import { normalizeBarcode } from '../../lib/utils';

export type ScannerMode = 'camera' | 'usb' | 'bluetooth' | 'manual';

export type ScanStatus =
  | 'idle'
  | 'scanning'
  | 'found'
  | 'out_of_stock'
  | 'stock_limited'
  | 'not_found'
  | 'error';

export interface ScanResult {
  barcode: string;
  status: ScanStatus;
  product?: Product;
  message?: string;
  timestamp: number;
}

export interface LookupBarcodeOptions {
  shopId: string;
  code: string;
  sourceMode?: ScannerMode;
}

export class ScannerService {
  /**
   * Sanitizes raw barcode string by trimming whitespace and removing non-printable ASCII control characters.
   */
  sanitizeBarcode(rawCode: string): string {
    return normalizeBarcode(rawCode);
  }

  /**
   * Single unified lookup function for all barcode scanners (Camera, USB HID, Bluetooth HID, Manual).
   * Enforces shop isolation and unarchived status.
   */
  async lookupProduct(options: LookupBarcodeOptions): Promise<ScanResult> {
    const { shopId, code } = options;
    const sanitized = normalizeBarcode(code);
    const timestamp = Date.now();

    if (!sanitized) {
      return {
        barcode: '',
        status: 'error',
        message: 'Please provide a valid barcode or SKU number.',
        timestamp,
      };
    }

    if (!shopId) {
      return {
        barcode: sanitized,
        status: 'error',
        message: 'Active shop session is missing. Please select a shop.',
        timestamp,
      };
    }

    try {
      const product = await productsService.lookupBarcode(shopId, sanitized);

      if (!product) {
        return {
          barcode: sanitized,
          status: 'not_found',
          message: `Product with barcode/SKU "${sanitized}" was not found in your inventory.`,
          timestamp,
        };
      }

      const availableStock = Number(product.stock_quantity) || 0;
      if (availableStock <= 0) {
        return {
          barcode: sanitized,
          status: 'out_of_stock',
          product,
          message: `"${product.name}" is currently out of stock (0 units).`,
          timestamp,
        };
      }

      return {
        barcode: sanitized,
        status: 'found',
        product,
        message: `Found "${product.name}" (${availableStock} ${product.unit} in stock).`,
        timestamp,
      };
    } catch (err: any) {
      console.error('Unified scanner lookup error:', err);
      return {
        barcode: sanitized,
        status: 'error',
        message: err.message || 'An unexpected error occurred during database lookup.',
        timestamp,
      };
    }
  }
}

export const scannerService = new ScannerService();
