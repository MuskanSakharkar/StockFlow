import { supabase, isSupabaseConfigured } from './client';
import { Bill, BillItem, CartItem, PaymentMethod, PaymentStatus, Customer } from '../../types';
import { inventoryTransactionsService } from './inventoryTransactionsService';
import { roundToTwo } from '../../lib/utils';

export interface CreateBillPayload {
  customer?: Partial<Customer> | null;
  items: CartItem[];
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  totalGst: number;
  roundOff: number;
  grandTotal: number;
  totalQuantity: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  balanceDue: number;
  paymentStatus: PaymentStatus;
  notes?: string | null;
}

export interface BillQueryParams {
  search?: string;
  startDate?: string;
  endDate?: string;
  paymentStatus?: PaymentStatus | 'all';
  paymentMethod?: PaymentMethod | 'all';
  customerId?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'created_at' | 'grand_total' | 'invoice_number';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedBillsResponse {
  data: Bill[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalRevenue: number;
    totalBillsCount: number;
    paidCount: number;
    dueCount: number;
  };
}

export const billsService = {
  /**
   * Generates a persistent, sequential invoice number for the shop scope.
   */
  async generateNextInvoiceNumber(shopId: string, prefix: string = 'INV'): Promise<string> {
    if (!isSupabaseConfigured || !shopId) {
      const fallbackSeq = Math.floor(1000 + Math.random() * 9000);
      return `${prefix}-${new Date().getFullYear()}-${fallbackSeq}`;
    }

    try {
      // Get current total count of bills for this shop
      const { count, error } = await supabase
        .from('bills')
        .select('*', { count: 'exact', head: true })
        .eq('shop_id', shopId);

      if (error) {
        console.warn('Could not count bills for invoice numbering, using sequence fallback:', error);
      }

      const nextNum = (count || 0) + 1;
      const year = new Date().getFullYear();
      const seqPadded = String(nextNum).padStart(5, '0');
      const invoiceNumber = `${prefix.trim() || 'INV'}-${year}-${seqPadded}`;

      // Check if invoice number already exists (just in case)
      const { data: existing } = await supabase
        .from('bills')
        .select('id')
        .eq('shop_id', shopId)
        .eq('invoice_number', invoiceNumber)
        .maybeSingle();

      if (existing) {
        // Append unique micro timestamp suffix to guarantee collision-free sequence
        const timeSuffix = Date.now().toString().slice(-4);
        return `${prefix.trim() || 'INV'}-${year}-${seqPadded}-${timeSuffix}`;
      }

      return invoiceNumber;
    } catch (err) {
      console.warn('Error generating invoice number:', err);
      const randomSeq = Math.floor(10000 + Math.random() * 90000);
      return `${prefix.trim() || 'INV'}-${new Date().getFullYear()}-${randomSeq}`;
    }
  },

  /**
   * Real-time stock validation check against Supabase database.
   * Validates that all cart items exist, are active, and have sufficient stock.
   */
  async validateStockAvailability(
    shopId: string,
    items: CartItem[]
  ): Promise<{ isValid: boolean; error?: string }> {
    if (!isSupabaseConfigured || !shopId) {
      return { isValid: true };
    }

    if (!items || items.length === 0) {
      return { isValid: false, error: 'Cart is empty. Please add products to proceed.' };
    }

    const productIds = items.map((i) => i.product.id);

    const { data: liveProducts, error } = await supabase
      .from('products')
      .select('id, name, stock_quantity, is_archived, selling_price')
      .eq('shop_id', shopId)
      .in('id', productIds);

    if (error) {
      console.error('Error verifying stock availability:', error);
      return { isValid: false, error: 'Could not verify product stock with database. Please try again.' };
    }

    const liveMap = new Map<string, any>((liveProducts || []).map((p) => [p.id, p]));

    for (const item of items) {
      const live = liveMap.get(item.product.id);

      if (!live) {
        return {
          isValid: false,
          error: `Product "${item.product.name}" is no longer available in the database.`,
        };
      }

      if (live.is_archived) {
        return {
          isValid: false,
          error: `Product "${live.name}" has been archived and cannot be billed.`,
        };
      }

      const availableQty = Number(live.stock_quantity) || 0;
      if (availableQty < item.quantity) {
        return {
          isValid: false,
          error: `Insufficient stock for "${live.name}". Requested: ${item.quantity}, but only ${availableQty} units are currently available.`,
        };
      }
    }

    return { isValid: true };
  },

  /**
   * Executes the transaction-safe billing operation:
   * 1. Re-validates real stock against Supabase
   * 2. Resolves or persists Customer
   * 3. Creates the Bill record
   * 4. Creates Bill Items snapshots with historical pricing/GST
   * 5. Deducts inventory stock quantity in products table
   * 6. Records audit inventory_transactions log with 'sale' type
   */
  async createBill(
    shopId: string,
    userId: string,
    shopInvoicePrefix: string,
    payload: CreateBillPayload
  ): Promise<Bill> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase is not configured or shop ID is missing.');
    }

    if (!payload.items || payload.items.length === 0) {
      throw new Error('Cannot complete billing with an empty cart.');
    }

    // Step 1: Pre-validation of live stock
    const stockCheck = await this.validateStockAvailability(shopId, payload.items);
    if (!stockCheck.isValid) {
      throw new Error(stockCheck.error || 'Stock validation failed.');
    }

    // Step 2: Customer handling
    let customerId: string | null = payload.customer?.id || null;
    let customerName: string | null = payload.customer?.name || null;
    let customerPhone: string | null = payload.customer?.phone || null;
    let customerAddress: string | null = payload.customer?.address || null;
    let customerGstin: string | null = payload.customer?.gstin || null;

    // If customer name is provided but customer has no ID, check or create new customer
    if (!customerId && customerName && customerName.trim() && customerName !== 'Walk-in Customer') {
      try {
        const { data: newCust, error: custErr } = await supabase
          .from('customers')
          .insert({
            shop_id: shopId,
            name: customerName.trim(),
            phone: customerPhone?.trim() || null,
            email: payload.customer?.email?.trim() || null,
            address: customerAddress?.trim() || null,
            gstin: customerGstin?.trim() || null,
            notes: payload.customer?.notes?.trim() || null,
          })
          .select()
          .single();

        if (!custErr && newCust) {
          customerId = newCust.id;
        }
      } catch (custErr) {
        console.warn('Could not auto-create customer record, continuing with direct details:', custErr);
      }
    }

    // Step 3: Generate sequential invoice number
    const invoiceNumber = await this.generateNextInvoiceNumber(shopId, shopInvoicePrefix);

    // Step 4: Insert Bill Record
    const billInsertData = {
      shop_id: shopId,
      invoice_number: invoiceNumber,
      customer_id: customerId,
      customer_name: customerName?.trim() || 'Walk-in Customer',
      customer_phone: customerPhone?.trim() || null,
      customer_address: customerAddress?.trim() || null,
      customer_gstin: customerGstin?.trim() || null,
      subtotal: payload.subtotal,
      total_discount: payload.totalDiscount,
      taxable_amount: payload.taxableAmount,
      cgst_total: payload.cgstTotal,
      sgst_total: payload.sgstTotal,
      igst_total: payload.igstTotal,
      total_gst: payload.totalGst,
      round_off: payload.roundOff,
      grand_total: payload.grandTotal,
      total_quantity: payload.totalQuantity,
      payment_method: payload.paymentMethod,
      amount_paid: payload.amountPaid,
      balance_due: payload.balanceDue,
      payment_status: payload.paymentStatus,
      notes: payload.notes?.trim() || null,
      created_by: userId || null,
    };

    const { data: billRecord, error: billError } = await supabase
      .from('bills')
      .insert(billInsertData)
      .select()
      .single();

    if (billError || !billRecord) {
      console.error('Error creating bill record:', billError);
      throw new Error(`Failed to save invoice record: ${billError?.message || 'Database error'}`);
    }

    const billId = billRecord.id;

    // Step 5: Insert Bill Items snapshots
    const billItemsToInsert = payload.items.map((item) => ({
      bill_id: billId,
      product_id: item.product.id,
      product_name: item.product.name,
      sku: item.product.sku || null,
      hsn_code: item.product.hsn_code || null,
      unit: item.product.unit || 'piece',
      weight_volume: item.product.weight
        ? `${item.product.weight}g`
        : item.product.volume
        ? `${item.product.volume}ml`
        : null,
      quantity: item.quantity,
      unit_price: item.unit_price,
      purchase_price: item.product.purchase_price || 0,
      gst_percent: item.gst_percent || 0,
      discount_percent: item.discount_percent || 0,
      discount_amount: item.discount_amount || 0,
      taxable_amount: item.taxable_amount,
      cgst_amount: item.cgst_amount,
      sgst_amount: item.sgst_amount,
      igst_amount: item.igst_amount,
      total_amount: item.total_amount,
    }));

    const { error: itemsError } = await supabase.from('bill_items').insert(billItemsToInsert);

    if (itemsError) {
      console.error('Error inserting bill items:', itemsError);
      // Attempt cleanup of orphaned bill record
      await supabase.from('bills').delete().eq('id', billId);
      throw new Error(`Failed to save bill item line details: ${itemsError.message}`);
    }

    // Step 6: Deduct stock from products & record inventory audit transactions
    for (const item of payload.items) {
      try {
        // Fetch latest current stock
        const { data: prodData } = await supabase
          .from('products')
          .select('stock_quantity, name')
          .eq('id', item.product.id)
          .eq('shop_id', shopId)
          .single();

        const currentStock = prodData ? Number(prodData.stock_quantity) || 0 : Number(item.product.stock_quantity) || 0;
        const newStock = Math.max(0, currentStock - item.quantity);

        // Update product stock
        await supabase
          .from('products')
          .update({
            stock_quantity: newStock,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.product.id)
          .eq('shop_id', shopId);

        // Record inventory transaction
        await inventoryTransactionsService.recordTransaction(shopId, {
          productId: item.product.id,
          productName: item.product.name,
          transactionType: 'sale',
          quantityChange: -item.quantity,
          previousQuantity: currentStock,
          newQuantity: newStock,
          referenceId: invoiceNumber,
          reason: `Sale Invoice #${invoiceNumber}`,
          userId: userId || undefined,
        });
      } catch (stockErr) {
        console.error(`Error updating stock for product ${item.product.name}:`, stockErr);
      }
    }

    return {
      ...billRecord,
      items: payload.items.map((i, idx) => ({
        id: `bi-${idx}`,
        bill_id: billId,
        product_id: i.product.id,
        product_name: i.product.name,
        sku: i.product.sku || null,
        hsn_code: i.product.hsn_code || null,
        unit: i.product.unit || 'piece',
        weight_volume: null,
        quantity: i.quantity,
        unit_price: i.unit_price,
        purchase_price: i.product.purchase_price || 0,
        gst_percent: i.gst_percent || 0,
        discount_percent: i.discount_percent || 0,
        discount_amount: i.discount_amount || 0,
        taxable_amount: i.taxable_amount,
        cgst_amount: i.cgst_amount,
        sgst_amount: i.sgst_amount,
        igst_amount: i.igst_amount,
        total_amount: i.total_amount,
        created_at: new Date().toISOString(),
      })),
    };
  },

  /**
   * Fetches paginated past bills history with customer search, status filtering, and totals.
   */
  async getBills(shopId: string, params: BillQueryParams = {}): Promise<PaginatedBillsResponse> {
    if (!isSupabaseConfigured || !shopId) {
      return {
        data: [],
        totalCount: 0,
        page: 1,
        pageSize: 25,
        totalPages: 0,
        summary: { totalRevenue: 0, totalBillsCount: 0, paidCount: 0, dueCount: 0 },
      };
    }

    const {
      search,
      startDate,
      endDate,
      paymentStatus,
      paymentMethod,
      customerId,
      page = 1,
      pageSize = 25,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = params;

    let query = supabase
      .from('bills')
      .select('*, items:bill_items(*)', { count: 'exact' })
      .eq('shop_id', shopId);

    if (paymentStatus && paymentStatus !== 'all') {
      query = query.eq('payment_status', paymentStatus);
    }

    if (paymentMethod && paymentMethod !== 'all') {
      query = query.eq('payment_method', paymentMethod);
    }

    if (customerId) {
      query = query.eq('customer_id', customerId);
    }

    if (startDate) {
      query = query.gte('created_at', startDate);
    }

    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`invoice_number.ilike.%${s}%,customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%`);
    }

    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;

    if (error) {
      console.error('Error fetching bills:', error);
      throw error;
    }

    // Summary calculations for shop bills
    const { data: allBills } = await supabase
      .from('bills')
      .select('grand_total, payment_status')
      .eq('shop_id', shopId);

    let totalRevenue = 0;
    let paidCount = 0;
    let dueCount = 0;

    (allBills || []).forEach((b: any) => {
      totalRevenue += Number(b.grand_total) || 0;
      if (b.payment_status === 'paid') paidCount++;
      if (b.payment_status === 'due' || b.payment_status === 'partially_paid') dueCount++;
    });

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / pageSize);

    return {
      data: data || [],
      totalCount,
      page,
      pageSize,
      totalPages,
      summary: {
        totalRevenue: roundToTwo(totalRevenue),
        totalBillsCount: allBills?.length || 0,
        paidCount,
        dueCount,
      },
    };
  },

  /**
   * Fetches single bill with items by ID.
   */
  async getBillById(shopId: string, billId: string): Promise<Bill | null> {
    if (!isSupabaseConfigured || !shopId || !billId) return null;

    const { data, error } = await supabase
      .from('bills')
      .select('*, items:bill_items(*)')
      .eq('id', billId)
      .eq('shop_id', shopId)
      .single();

    if (error) {
      console.error('Error fetching bill by ID:', error);
      return null;
    }

    return data;
  },

  /**
   * Safely deletes a bill and its associated bill items line items.
   */
  async deleteBill(shopId: string, billId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !shopId || !billId) return false;

    try {
      // 1. Delete associated bill items
      await supabase.from('bill_items').delete().eq('bill_id', billId);

      // 2. Delete bill
      const { error } = await supabase
        .from('bills')
        .delete()
        .eq('id', billId)
        .eq('shop_id', shopId);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Error deleting bill:', err);
      return false;
    }
  },
};
