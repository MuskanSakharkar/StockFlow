import { create } from 'zustand';
import { Product, CartItem, PaymentMethod, PaymentStatus, Customer } from '../types';
import { roundToTwo } from '../lib/utils';

export interface CartState {
  items: CartItem[];
  customer: Partial<Customer> | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amountPaid: number;
  discountType: 'percent' | 'flat';
  discountPercent: number;
  discountAmount: number;
  notes: string;

  // Actions
  addItem: (product: Product, quantity?: number) => { success: boolean; message?: string };
  updateQuantity: (productId: string, quantity: number) => { success: boolean; message?: string };
  removeItem: (productId: string) => void;
  updateItemDiscount: (productId: string, discountPercent: number) => void;
  setCustomer: (customer: Partial<Customer> | null) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPaymentStatus: (status: PaymentStatus) => void;
  setAmountPaid: (amount: number) => void;
  setOverallDiscount: (type: 'percent' | 'flat', value: number) => void;
  setNotes: (notes: string) => void;
  clearCart: () => void;

  // Calculation Selectors
  getSubtotal: () => number;
  getTotalDiscount: () => number;
  getTaxableAmount: () => number;
  getTotalGST: () => number;
  getCGST: () => number;
  getSGST: () => number;
  getIGST: () => number;
  getRoundOff: () => number;
  getGrandTotal: () => number;
  getChange: () => number;
  getBalanceDue: () => number;
  getDerivedPaymentStatus: () => PaymentStatus;
  getTotalQuantity: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  customer: null,
  paymentMethod: 'cash',
  paymentStatus: 'paid',
  amountPaid: 0,
  discountType: 'percent',
  discountPercent: 0,
  discountAmount: 0,
  notes: '',

  addItem: (product: Product, quantity = 1) => {
    const { items } = get();
    const availableStock = Number(product.stock_quantity) || 0;

    // Check 1: Out of stock
    if (availableStock <= 0) {
      return {
        success: false,
        message: `"${product.name}" is currently out of stock.`,
      };
    }

    const existingIndex = items.findIndex((i) => i.product.id === product.id);

    if (existingIndex > -1) {
      const existing = items[existingIndex];
      const targetQty = existing.quantity + quantity;

      // Check 2: Stock limit validation
      if (targetQty > availableStock) {
        return {
          success: false,
          message: `Only ${availableStock} units of "${product.name}" are currently available in inventory.`,
        };
      }

      const updated = [...items];
      const unitPrice = existing.unit_price;
      const itemDiscPct = existing.discount_percent || 0;
      const discAmt = roundToTwo((unitPrice * targetQty * itemDiscPct) / 100);
      const taxable = roundToTwo(unitPrice * targetQty - discAmt);
      const gstAmt = roundToTwo((taxable * existing.gst_percent) / 100);
      const halfGst = roundToTwo(gstAmt / 2);

      updated[existingIndex] = {
        ...existing,
        product, // Update product reference with latest stock data
        quantity: targetQty,
        discount_amount: discAmt,
        taxable_amount: taxable,
        cgst_amount: halfGst,
        sgst_amount: halfGst,
        igst_amount: 0,
        total_amount: roundToTwo(taxable + gstAmt),
      };

      set({ items: updated });
      return { success: true };
    } else {
      // Check 3: New item quantity check
      if (quantity > availableStock) {
        return {
          success: false,
          message: `Only ${availableStock} units of "${product.name}" are currently available in inventory.`,
        };
      }

      const unitPrice = Number(product.selling_price) || 0;
      const gstPercent = Number(product.gst_percent) || 0;
      const taxable = roundToTwo(unitPrice * quantity);
      const gstAmt = roundToTwo((taxable * gstPercent) / 100);
      const halfGst = roundToTwo(gstAmt / 2);

      const newItem: CartItem = {
        product,
        quantity,
        unit_price: unitPrice,
        discount_percent: 0,
        discount_amount: 0,
        gst_percent: gstPercent,
        taxable_amount: taxable,
        cgst_amount: halfGst,
        sgst_amount: halfGst,
        igst_amount: 0,
        total_amount: roundToTwo(taxable + gstAmt),
      };

      set({ items: [...items, newItem] });
      return { success: true };
    }
  },

  updateQuantity: (productId: string, quantity: number) => {
    if (quantity <= 0) {
      get().removeItem(productId);
      return { success: true };
    }

    const { items } = get();
    const item = items.find((i) => i.product.id === productId);
    if (!item) return { success: false, message: 'Item not found in cart' };

    const availableStock = Number(item.product.stock_quantity) || 0;
    if (quantity > availableStock) {
      return {
        success: false,
        message: `Only ${availableStock} units of "${item.product.name}" are currently available.`,
      };
    }

    const updated = items.map((i) => {
      if (i.product.id !== productId) return i;
      const itemDiscPct = i.discount_percent || 0;
      const discAmt = roundToTwo((i.unit_price * quantity * itemDiscPct) / 100);
      const taxable = roundToTwo(i.unit_price * quantity - discAmt);
      const gstAmt = roundToTwo((taxable * i.gst_percent) / 100);
      const halfGst = roundToTwo(gstAmt / 2);

      return {
        ...i,
        quantity,
        discount_amount: discAmt,
        taxable_amount: taxable,
        cgst_amount: halfGst,
        sgst_amount: halfGst,
        igst_amount: 0,
        total_amount: roundToTwo(taxable + gstAmt),
      };
    });

    set({ items: updated });
    return { success: true };
  },

  removeItem: (productId: string) => {
    set((state) => ({ items: state.items.filter((i) => i.product.id !== productId) }));
  },

  updateItemDiscount: (productId: string, discountPercent: number) => {
    const { items } = get();
    const safeDisc = Math.max(0, Math.min(100, discountPercent));

    const updated = items.map((item) => {
      if (item.product.id !== productId) return item;
      const discAmt = roundToTwo((item.unit_price * item.quantity * safeDisc) / 100);
      const taxable = roundToTwo(item.unit_price * item.quantity - discAmt);
      const gstAmt = roundToTwo((taxable * item.gst_percent) / 100);
      const halfGst = roundToTwo(gstAmt / 2);

      return {
        ...item,
        discount_percent: safeDisc,
        discount_amount: discAmt,
        taxable_amount: taxable,
        cgst_amount: halfGst,
        sgst_amount: halfGst,
        igst_amount: 0,
        total_amount: roundToTwo(taxable + gstAmt),
      };
    });

    set({ items: updated });
  },

  setCustomer: (customer) => set({ customer }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setPaymentStatus: (paymentStatus) => set({ paymentStatus }),
  setAmountPaid: (amountPaid) => set({ amountPaid: Math.max(0, amountPaid) }),

  setOverallDiscount: (type, value) => {
    const safeVal = Math.max(0, value);
    if (type === 'percent') {
      set({ discountType: 'percent', discountPercent: Math.min(100, safeVal), discountAmount: 0 });
    } else {
      set({ discountType: 'flat', discountAmount: safeVal, discountPercent: 0 });
    }
  },

  setNotes: (notes) => set({ notes }),

  clearCart: () =>
    set({
      items: [],
      customer: null,
      paymentMethod: 'cash',
      paymentStatus: 'paid',
      amountPaid: 0,
      discountType: 'percent',
      discountPercent: 0,
      discountAmount: 0,
      notes: '',
    }),

  getSubtotal: () => {
    const { items } = get();
    return roundToTwo(items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0));
  },

  getTotalDiscount: () => {
    const { items, discountType, discountPercent, discountAmount } = get();
    const itemDiscTotal = items.reduce((sum, i) => sum + (i.discount_amount || 0), 0);
    const subtotal = get().getSubtotal();

    let orderDisc = 0;
    if (discountType === 'percent' && discountPercent > 0) {
      orderDisc = roundToTwo((subtotal * discountPercent) / 100);
    } else if (discountType === 'flat' && discountAmount > 0) {
      orderDisc = Math.min(subtotal, discountAmount);
    }

    return roundToTwo(itemDiscTotal + orderDisc);
  },

  getTaxableAmount: () => {
    const subtotal = get().getSubtotal();
    const totalDiscount = get().getTotalDiscount();
    return roundToTwo(Math.max(0, subtotal - totalDiscount));
  },

  getTotalGST: () => {
    const { items } = get();
    return roundToTwo(
      items.reduce((sum, i) => sum + (i.cgst_amount || 0) + (i.sgst_amount || 0) + (i.igst_amount || 0), 0)
    );
  },

  getCGST: () => {
    const { items } = get();
    return roundToTwo(items.reduce((sum, i) => sum + (i.cgst_amount || 0), 0));
  },

  getSGST: () => {
    const { items } = get();
    return roundToTwo(items.reduce((sum, i) => sum + (i.sgst_amount || 0), 0));
  },

  getIGST: () => {
    const { items } = get();
    return roundToTwo(items.reduce((sum, i) => sum + (i.igst_amount || 0), 0));
  },

  getRoundOff: () => {
    const rawTotal = get().getTaxableAmount() + get().getTotalGST();
    const rounded = Math.round(rawTotal);
    return roundToTwo(rounded - rawTotal);
  },

  getGrandTotal: () => {
    const rawTotal = get().getTaxableAmount() + get().getTotalGST();
    return Math.round(rawTotal);
  },

  getChange: () => {
    const grandTotal = get().getGrandTotal();
    const { amountPaid, paymentMethod } = get();
    if (paymentMethod !== 'cash') return 0;
    if (amountPaid > grandTotal) {
      return roundToTwo(amountPaid - grandTotal);
    }
    return 0;
  },

  getBalanceDue: () => {
    const grandTotal = get().getGrandTotal();
    const { amountPaid, paymentMethod } = get();
    if (paymentMethod === 'upi') return 0; // UPI is full payment upon confirmation
    if (amountPaid < grandTotal) {
      return roundToTwo(grandTotal - amountPaid);
    }
    return 0;
  },

  getDerivedPaymentStatus: () => {
    const { paymentMethod, amountPaid } = get();
    const grandTotal = get().getGrandTotal();

    if (paymentMethod === 'upi') {
      return 'paid';
    }

    if (amountPaid >= grandTotal) {
      return 'paid';
    } else if (amountPaid > 0) {
      return 'partially_paid';
    } else {
      return 'due';
    }
  },

  getTotalQuantity: () => {
    const { items } = get();
    return items.reduce((sum, i) => sum + i.quantity, 0);
  },
}));
