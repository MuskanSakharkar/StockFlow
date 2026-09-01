import { supabase, isSupabaseConfigured } from './client';
import { InventoryTransaction, InventoryTransactionType } from '../../types';

export interface TransactionQueryParams {
  productId?: string;
  transactionType?: InventoryTransactionType | 'all';
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'created_at' | 'quantity_change' | 'product_name';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedTransactionsResponse {
  data: InventoryTransaction[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const inventoryTransactionsService = {
  /**
   * Fetches paginated inventory transactions for a given shop with filters.
   */
  async getTransactions(
    shopId: string,
    params: TransactionQueryParams = {}
  ): Promise<PaginatedTransactionsResponse> {
    if (!isSupabaseConfigured || !shopId) {
      return { data: [], totalCount: 0, page: 1, pageSize: 25, totalPages: 0 };
    }

    const {
      productId,
      transactionType,
      search,
      startDate,
      endDate,
      page = 1,
      pageSize = 25,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = params;

    let query = supabase
      .from('inventory_transactions')
      .select('*', { count: 'exact' })
      .eq('shop_id', shopId);

    if (productId) {
      query = query.eq('product_id', productId);
    }

    if (transactionType && transactionType !== 'all') {
      query = query.eq('transaction_type', transactionType);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`product_name.ilike.%${s}%,reason.ilike.%${s}%,reference_id.ilike.%${s}%`);
    }

    if (startDate) {
      query = query.gte('created_at', startDate);
    }

    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) {
      console.error('Error fetching inventory transactions:', error);
      throw error;
    }

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / pageSize);

    return {
      data: data || [],
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  },

  /**
   * Creates an inventory audit transaction log.
   */
  async recordTransaction(
    shopId: string,
    payload: {
      productId: string;
      productName: string;
      transactionType: InventoryTransactionType;
      quantityChange: number;
      previousQuantity: number;
      newQuantity: number;
      referenceId?: string | null;
      reason?: string | null;
      userId?: string | null;
    }
  ): Promise<InventoryTransaction> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase not configured or missing shop ID');
    }

    const { data, error } = await supabase
      .from('inventory_transactions')
      .insert({
        shop_id: shopId,
        product_id: payload.productId,
        product_name: payload.productName,
        transaction_type: payload.transactionType,
        quantity_change: payload.quantityChange,
        previous_quantity: payload.previousQuantity,
        new_quantity: payload.newQuantity,
        reference_id: payload.referenceId || null,
        reason: payload.reason || null,
        created_by: payload.userId || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error recording inventory transaction:', error);
      throw error;
    }

    return data;
  },
};
