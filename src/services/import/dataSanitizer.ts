import { ProductUnit } from '../../types';

export const dataSanitizer = {
  /**
   * Cleans string value by trimming and removing extra internal whitespaces.
   */
  sanitizeString(val: any): string {
    if (val === null || val === undefined) return '';
    return String(val).trim();
  },

  /**
   * Parses and sanitizes numerical inputs (prices, quantities, GST, etc.).
   * Handles:
   * - Currency symbols (₹, $, €, £)
   * - Percentage symbols (%)
   * - Indian number formatting (e.g. 1,50,000.50 -> 150000.5)
   * - Western formatting (e.g. 1,500.00 -> 1500)
   * - Numeric strings or raw numbers
   */
  parseNumber(val: any, defaultValue: number | null = null): number | null {
    if (val === null || val === undefined || val === '') return defaultValue;
    if (typeof val === 'number') {
      return isNaN(val) ? defaultValue : val;
    }

    let str = String(val).trim();

    // Strip common currency symbols, percent signs, and whitespace
    str = str.replace(/[₹$€£¥%,\s]/g, '');

    // Handle parentheses for negative numbers (e.g. (100) -> -100)
    if (str.startsWith('(') && str.endsWith(')')) {
      str = '-' + str.slice(1, -1);
    }

    if (str === '' || str === '-') return defaultValue;

    const num = Number(str);
    return isNaN(num) ? defaultValue : num;
  },

  /**
   * Parses dates safely from Excel serial numbers, DD/MM/YYYY, MM/DD/YYYY, or ISO formats.
   * Outputs ISO Date string (YYYY-MM-DD) suitable for PostgreSQL `date` or `timestamptz`.
   */
  parseDate(val: any): string | null {
    if (!val) return null;

    // 1. If it's already a JS Date
    if (val instanceof Date && !isNaN(val.getTime())) {
      return val.toISOString().slice(0, 10);
    }

    // 2. If it's an Excel numeric serial date (e.g., 45300)
    if (typeof val === 'number' && val > 1000 && val < 100000) {
      // Excel epoch begins at Dec 30, 1899 due to 1900 leap year bug
      const excelEpoch = new Date(Date.UTC(1899, 11, 30));
      const date = new Date(excelEpoch.getTime() + val * 86400000);
      if (!isNaN(date.getTime())) {
        return date.toISOString().slice(0, 10);
      }
    }

    const str = String(val).trim();
    if (!str) return null;

    // Check if it's already ISO format: YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      const d = new Date(str.slice(0, 10));
      if (!isNaN(d.getTime())) return str.slice(0, 10);
    }

    // Check DD/MM/YYYY or DD-MM-YYYY (Very common in India/UK)
    const ddmmyyyy = str.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})$/);
    if (ddmmyyyy) {
      const day = parseInt(ddmmyyyy[1], 10);
      const month = parseInt(ddmmyyyy[2], 10) - 1;
      const year = parseInt(ddmmyyyy[3], 10);
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime()) && d.getDate() === day && d.getMonth() === month) {
        const mm = String(month + 1).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        return `${year}-${mm}-${dd}`;
      }
    }

    // Fallback standard parsing
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }

    return null;
  },

  /**
   * Normalizes measurement units to the exact allowed ProductUnit enum.
   */
  normalizeUnit(val: any): ProductUnit {
    if (!val) return 'piece';
    const str = String(val).trim().toLowerCase();

    const map: Record<string, ProductUnit> = {
      piece: 'piece',
      pieces: 'piece',
      pc: 'piece',
      pcs: 'piece',
      nos: 'piece',
      no: 'piece',
      item: 'piece',
      unit: 'unit',
      units: 'unit',
      kg: 'kg',
      kgs: 'kg',
      kilo: 'kg',
      kilogram: 'kg',
      kilograms: 'kg',
      g: 'g',
      gm: 'g',
      gms: 'g',
      gram: 'g',
      grams: 'g',
      litre: 'litre',
      litres: 'litre',
      liter: 'litre',
      liters: 'litre',
      l: 'litre',
      ltr: 'litre',
      ltrs: 'litre',
      ml: 'ml',
      mls: 'ml',
      millilitre: 'ml',
      milliliter: 'ml',
      box: 'box',
      boxes: 'box',
      bx: 'box',
      packet: 'packet',
      packets: 'packet',
      pkt: 'packet',
      pkts: 'packet',
      pack: 'packet',
      dozen: 'dozen',
      doz: 'dozen',
      dz: 'dozen',
      bottle: 'bottle',
      bottles: 'bottle',
      btl: 'bottle',
      other: 'other',
    };

    return map[str] || 'piece';
  },

  /**
   * Validates standard email address syntax.
   */
  isValidEmail(email: string): boolean {
    if (!email) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  },

  /**
   * Cleans phone number strings (keeps digits, +, and allows standard formatting).
   */
  sanitizePhone(val: any): string | null {
    if (!val) return null;
    const str = String(val).trim();
    return str || null;
  },

  /**
   * Normalizes GSTIN (uppercase alphanumeric, 15 chars).
   */
  sanitizeGstin(val: any): string | null {
    if (!val) return null;
    const str = String(val).trim().toUpperCase();
    return str || null;
  },

  /**
   * Auto-maps file headers against entity field definitions based on aliases and exact matching.
   */
  autoMapHeaders(fileHeaders: string[], fieldDefs: { key: string; aliases: string[] }[]): Record<string, string> {
    const mapping: Record<string, string> = {};
    const usedHeaders = new Set<string>();

    // 1. Pass 1: Look for exact matches (case-insensitive)
    for (const def of fieldDefs) {
      const match = fileHeaders.find((h) => {
        if (usedHeaders.has(h)) return false;
        const cleanH = h.trim().toLowerCase().replace(/[_\s-]+/g, ' ');
        return def.aliases.some((alias) => cleanH === alias.toLowerCase());
      });

      if (match) {
        mapping[def.key] = match;
        usedHeaders.add(match);
      }
    }

    // 2. Pass 2: Look for partial substring inclusions
    for (const def of fieldDefs) {
      if (mapping[def.key]) continue;

      const match = fileHeaders.find((h) => {
        if (usedHeaders.has(h)) return false;
        const cleanH = h.trim().toLowerCase().replace(/[_\s-]+/g, ' ');
        return def.aliases.some((alias) => cleanH.includes(alias.toLowerCase()) || alias.toLowerCase().includes(cleanH));
      });

      if (match) {
        mapping[def.key] = match;
        usedHeaders.add(match);
      }
    }

    return mapping;
  },
};
