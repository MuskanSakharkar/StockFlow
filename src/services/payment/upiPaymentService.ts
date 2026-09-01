import QRCode from 'qrcode';

export interface UpiUriOptions {
  upiId: string;
  merchantName: string;
  amount: number;
  currency?: string;
  transactionNote?: string;
  invoiceNumber?: string;
}

export interface UpiValidationResult {
  isValid: boolean;
  error?: string;
}

export interface QrRenderOptions {
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
}

const QR_CACHE = new Map<string, string>();

export const upiPaymentService = {
  /**
   * Validates UPI VPA ID format according to NPCI specifications.
   * e.g. name@bank, phone@paytm, merchant.store@okhdfcbank
   */
  validateUpiId(rawUpiId: string | null | undefined): UpiValidationResult {
    if (!rawUpiId || !rawUpiId.trim()) {
      return { isValid: false, error: 'UPI ID is required' };
    }

    const trimmed = rawUpiId.trim();

    if (trimmed.length < 5 || trimmed.length > 80) {
      return { isValid: false, error: 'UPI ID must be between 5 and 80 characters long' };
    }

    if (!trimmed.includes('@')) {
      return { isValid: false, error: 'UPI ID must contain the "@" symbol (e.g. yourname@upi or 9876543210@paytm)' };
    }

    const parts = trimmed.split('@');
    if (parts.length !== 2) {
      return { isValid: false, error: 'UPI ID can only contain a single "@" separator' };
    }

    const [handle, psp] = parts;
    if (!handle || handle.length < 2) {
      return { isValid: false, error: 'UPI username/handle must be at least 2 characters' };
    }

    if (!psp || psp.length < 2) {
      return { isValid: false, error: 'UPI bank/provider handle (after @) must be at least 2 characters' };
    }

    // NPCI UPI VPA Regex check
    const upiRegex = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9.\-_]{2,32}$/;
    if (!upiRegex.test(trimmed)) {
      return { isValid: false, error: 'UPI ID contains invalid characters. Use letters, numbers, dots, hyphens, or underscores.' };
    }

    return { isValid: true };
  },

  /**
   * Constructs the standard NPCI compliant upi://pay URI for dynamic payment.
   */
  generateUpiUri(options: UpiUriOptions): string {
    const { upiId, merchantName, amount, currency = 'INR', transactionNote, invoiceNumber } = options;

    const safeUpiId = upiId.trim();
    const safeMerchant = merchantName.trim() || 'Store Merchant';
    const safeAmount = Math.max(0, Number(amount) || 0).toFixed(2);
    
    // Clean transaction note (max 50 chars for mobile banking compatibility)
    const defaultNote = invoiceNumber ? `Bill #${invoiceNumber}` : 'Payment for Bill';
    const rawNote = transactionNote || defaultNote;
    const cleanNote = rawNote.substring(0, 50).trim();

    const params = new URLSearchParams();
    params.set('pa', safeUpiId);
    params.set('pn', safeMerchant);
    params.set('am', safeAmount);
    params.set('cu', currency);
    params.set('tn', cleanNote);

    return `upi://pay?${params.toString()}`;
  },

  /**
   * Generates a high-resolution PNG Data URL for the dynamic UPI payment QR code.
   * Leverages caching for instantaneous recalculations during live cart edits.
   */
  async generateDynamicUpiQrDataUrl(
    options: UpiUriOptions,
    qrOptions: QrRenderOptions = {}
  ): Promise<string> {
    const { width = 280, margin = 1, darkColor = '#0f172a', lightColor = '#ffffff' } = qrOptions;
    const uri = this.generateUpiUri(options);
    const cacheKey = `${uri}_${width}_${margin}_${darkColor}_${lightColor}`;

    if (QR_CACHE.has(cacheKey)) {
      return QR_CACHE.get(cacheKey)!;
    }

    try {
      const dataUrl = await QRCode.toDataURL(uri, {
        errorCorrectionLevel: 'M',
        width,
        margin,
        color: {
          dark: darkColor,
          light: lightColor,
        },
      });

      // Keep cache size bounded (max 50 recent QRs)
      if (QR_CACHE.size > 50) {
        const firstKey = QR_CACHE.keys().next().value;
        if (firstKey) QR_CACHE.delete(firstKey);
      }

      QR_CACHE.set(cacheKey, dataUrl);
      return dataUrl;
    } catch (err) {
      console.error('Failed to generate dynamic UPI QR code:', err);
      throw new Error('Failed to generate UPI QR code');
    }
  },

  /**
   * Synchronously checks if a shop has a valid UPI configuration.
   */
  hasValidUpiConfig(shop: { upi_id?: string | null } | null | undefined): boolean {
    if (!shop || !shop.upi_id) return false;
    return this.validateUpiId(shop.upi_id).isValid;
  },
};
