import { supabase, isSupabaseConfigured } from './client';
import { Product, ProductUnit, StockStatus, ExpiryStatus, InventoryTransactionType } from '../../types';
import { inventoryTransactionsService } from './inventoryTransactionsService';
import { normalizeBarcode } from '../../lib/utils';

export interface ProductQueryParams {
  search?: string;
  categoryId?: string | 'all';
  supplierId?: string | 'all';
  stockStatus?: StockStatus | 'all';
  expiryStatus?: ExpiryStatus | 'all';
  isFavorite?: boolean;
  isArchived?: boolean;
  sortBy?: 'name' | 'stock_quantity' | 'selling_price' | 'purchase_price' | 'expiry_date' | 'created_at';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedProductsResponse {
  data: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalItems: number;
    inStockCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    expiringSoonCount: number;
    expiredCount: number;
    totalStockValue: number;
    totalRetailValue: number;
  };
}

export const productsService = {
  /**
   * Fetches paginated products with full relational category and supplier data,
   * search, advanced multi-attribute filtering, and real-time inventory metrics.
   */
  async getProducts(
    shopId: string,
    params: ProductQueryParams = {}
  ): Promise<PaginatedProductsResponse> {
    if (!isSupabaseConfigured || !shopId) {
      return {
        data: [],
        totalCount: 0,
        page: 1,
        pageSize: 25,
        totalPages: 0,
        summary: {
          totalItems: 0,
          inStockCount: 0,
          lowStockCount: 0,
          outOfStockCount: 0,
          expiringSoonCount: 0,
          expiredCount: 0,
          totalStockValue: 0,
          totalRetailValue: 0,
        },
      };
    }

    const {
      search,
      categoryId,
      supplierId,
      stockStatus,
      expiryStatus,
      isFavorite,
      isArchived = false,
      sortBy = 'created_at',
      sortOrder = 'desc',
      page = 1,
      pageSize = 25,
    } = params;

    let query = supabase
      .from('products')
      .select('*, category:categories(*), supplier:suppliers(*)', { count: 'exact' })
      .eq('shop_id', shopId)
      .eq('is_archived', isArchived);

    if (categoryId && categoryId !== 'all') {
      query = query.eq('category_id', categoryId);
    }

    if (supplierId && supplierId !== 'all') {
      query = query.eq('supplier_id', supplierId);
    }

    if (isFavorite !== undefined) {
      query = query.eq('is_favorite', isFavorite);
    }

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(
        `name.ilike.%${s}%,brand.ilike.%${s}%,sku.ilike.%${s}%,barcode.ilike.%${s}%,hsn_code.ilike.%${s}%,batch_number.ilike.%${s}%`
      );
    }

    // Dynamic Database Filters for Stock Status
    if (stockStatus && stockStatus !== 'all') {
      if (stockStatus === 'out_of_stock') {
        query = query.lte('stock_quantity', 0);
      } else if (stockStatus === 'in_stock') {
        // In stock has quantity > min_stock_level
        // In PostgreSQL post-filter or via gt
        query = query.gt('stock_quantity', 0);
      } else if (stockStatus === 'low_stock') {
        query = query.gt('stock_quantity', 0);
      }
    }

    // Dynamic Filters for Expiry Status
    const todayStr = new Date().toISOString().split('T')[0];
    if (expiryStatus && expiryStatus !== 'all') {
      if (expiryStatus === 'expired') {
        query = query.not('expiry_date', 'is', null).lt('expiry_date', todayStr);
      } else if (expiryStatus === 'expiring_soon') {
        const in30Days = new Date();
        in30Days.setDate(in30Days.getDate() + 30);
        const in30DaysStr = in30Days.toISOString().split('T')[0];
        query = query
          .not('expiry_date', 'is', null)
          .gte('expiry_date', todayStr)
          .lte('expiry_date', in30DaysStr);
      } else if (expiryStatus === 'safe') {
        const in30Days = new Date();
        in30Days.setDate(in30Days.getDate() + 30);
        const in30DaysStr = in30Days.toISOString().split('T')[0];
        query = query.or(`expiry_date.is.null,expiry_date.gt.${in30DaysStr}`);
      }
    }

    // Sorting
    query = query.order(sortBy, { ascending: sortOrder === 'asc', nullsFirst: false });

    // Pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) {
      console.error('Error fetching products:', error);
      throw error;
    }

    // Also fetch shop inventory summary counts
    const { data: allShopProducts } = await supabase
      .from('products')
      .select('stock_quantity, min_stock_level, purchase_price, selling_price, expiry_date')
      .eq('shop_id', shopId)
      .eq('is_archived', isArchived);

    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;
    let totalStockValue = 0;
    let totalRetailValue = 0;

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const in30DaysTime = todayDate.getTime() + 30 * 24 * 60 * 60 * 1000;

    (allShopProducts || []).forEach((p: any) => {
      const qty = Number(p.stock_quantity) || 0;
      const min = Number(p.min_stock_level) || 0;
      const buyPrice = Number(p.purchase_price) || 0;
      const sellPrice = Number(p.selling_price) || 0;

      totalStockValue += qty * buyPrice;
      totalRetailValue += qty * sellPrice;

      if (qty <= 0) {
        outOfStockCount++;
      } else if (qty <= min) {
        lowStockCount++;
      } else {
        inStockCount++;
      }

      if (p.expiry_date) {
        const expTime = new Date(p.expiry_date).getTime();
        if (!isNaN(expTime)) {
          if (expTime < todayDate.getTime()) {
            expiredCount++;
          } else if (expTime <= in30DaysTime) {
            expiringSoonCount++;
          }
        }
      }
    });

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / pageSize);

    // Apply strict client-side low_stock refinement if user specifically filtered by low_stock
    let formattedData = data || [];
    if (stockStatus === 'low_stock') {
      formattedData = formattedData.filter(
        (p: any) => Number(p.stock_quantity) > 0 && Number(p.stock_quantity) <= Number(p.min_stock_level || 5)
      );
    } else if (stockStatus === 'in_stock') {
      formattedData = formattedData.filter(
        (p: any) => Number(p.stock_quantity) > Number(p.min_stock_level || 5)
      );
    }

    return {
      data: formattedData,
      totalCount,
      page,
      pageSize,
      totalPages,
      summary: {
        totalItems: allShopProducts?.length || 0,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        expiringSoonCount,
        expiredCount,
        totalStockValue,
        totalRetailValue,
      },
    };
  },

  /**
   * Fetches a single product by ID with full relations.
   */
  async getProductById(shopId: string, id: string): Promise<Product | null> {
    if (!isSupabaseConfigured || !shopId || !id) return null;

    const { data, error } = await supabase
      .from('products')
      .select('*, category:categories(*), supplier:suppliers(*)')
      .eq('id', id)
      .eq('shop_id', shopId)
      .single();

    if (error) {
      console.error('Error fetching product by ID:', error);
      return null;
    }

    return data;
  },

  /**
   * Creates a new product and records initial inventory transaction.
   */
  async createProduct(
    shopId: string,
    payload: Partial<Product>,
    userId?: string
  ): Promise<Product> {
    if (!isSupabaseConfigured || !shopId) {
      throw new Error('Supabase not configured or missing shop ID');
    }

    const initialStock = Number(payload.stock_quantity) || 0;

    const { data: newProduct, error } = await supabase
      .from('products')
      .insert({
        shop_id: shopId,
        name: payload.name?.trim() || '',
        brand: payload.brand?.trim() || null,
        category_id: payload.category_id || null,
        sku: payload.sku?.trim() || null,
        barcode: payload.barcode ? normalizeBarcode(payload.barcode) : null,
        qr_code: payload.qr_code?.trim() || null,
        hsn_code: payload.hsn_code?.trim() || null,
        gst_percent: Number(payload.gst_percent) || 0,
        purchase_price: Number(payload.purchase_price) || 0,
        selling_price: Number(payload.selling_price) || 0,
        mrp: Number(payload.mrp) || 0,
        stock_quantity: initialStock,
        min_stock_level: Number(payload.min_stock_level) || 5,
        unit: payload.unit || 'piece',
        weight: payload.weight ? Number(payload.weight) : null,
        volume: payload.volume ? Number(payload.volume) : null,
        supplier_id: payload.supplier_id || null,
        manufacturer: payload.manufacturer?.trim() || null,
        expiry_date: payload.expiry_date || null,
        batch_number: payload.batch_number?.trim() || null,
        shelf_location: payload.shelf_location?.trim() || null,
        image_url: payload.image_url?.trim() || null,
        description: payload.description?.trim() || null,
        is_favorite: Boolean(payload.is_favorite),
        is_archived: Boolean(payload.is_archived),
      })
      .select('*, category:categories(*), supplier:suppliers(*)')
      .single();

    if (error) {
      console.error('Error creating product:', error);
      throw error;
    }

    // Auto-record initial stock transaction if stock > 0
    if (initialStock > 0 && newProduct) {
      try {
        await inventoryTransactionsService.recordTransaction(shopId, {
          productId: newProduct.id,
          productName: newProduct.name,
          transactionType: 'stock_added',
          quantityChange: initialStock,
          previousQuantity: 0,
          newQuantity: initialStock,
          reason: 'Initial inventory creation',
          referenceId: newProduct.sku || newProduct.barcode || undefined,
          userId,
        });
      } catch (txErr) {
        console.warn('Could not record initial transaction log:', txErr);
      }
    }

    return newProduct;
  },

  /**
   * Updates an existing product and logs inventory transaction if stock was modified.
   */
  async updateProduct(
    shopId: string,
    id: string,
    payload: Partial<Product>,
    userId?: string
  ): Promise<Product> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    // Check previous stock quantity to detect manual stock changes
    let prevProduct: Product | null = null;
    if (payload.stock_quantity !== undefined) {
      prevProduct = await this.getProductById(shopId, id);
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.brand !== undefined) updates.brand = payload.brand?.trim() || null;
    if (payload.category_id !== undefined) updates.category_id = payload.category_id || null;
    if (payload.sku !== undefined) updates.sku = payload.sku?.trim() || null;
    if (payload.barcode !== undefined) updates.barcode = payload.barcode ? normalizeBarcode(payload.barcode) : null;
    if (payload.qr_code !== undefined) updates.qr_code = payload.qr_code?.trim() || null;
    if (payload.hsn_code !== undefined) updates.hsn_code = payload.hsn_code?.trim() || null;
    if (payload.gst_percent !== undefined) updates.gst_percent = Number(payload.gst_percent);
    if (payload.purchase_price !== undefined) updates.purchase_price = Number(payload.purchase_price);
    if (payload.selling_price !== undefined) updates.selling_price = Number(payload.selling_price);
    if (payload.mrp !== undefined) updates.mrp = Number(payload.mrp);
    if (payload.stock_quantity !== undefined) updates.stock_quantity = Number(payload.stock_quantity);
    if (payload.min_stock_level !== undefined) updates.min_stock_level = Number(payload.min_stock_level);
    if (payload.unit !== undefined) updates.unit = payload.unit;
    if (payload.weight !== undefined) updates.weight = payload.weight ? Number(payload.weight) : null;
    if (payload.volume !== undefined) updates.volume = payload.volume ? Number(payload.volume) : null;
    if (payload.supplier_id !== undefined) updates.supplier_id = payload.supplier_id || null;
    if (payload.manufacturer !== undefined) updates.manufacturer = payload.manufacturer?.trim() || null;
    if (payload.expiry_date !== undefined) updates.expiry_date = payload.expiry_date || null;
    if (payload.batch_number !== undefined) updates.batch_number = payload.batch_number?.trim() || null;
    if (payload.shelf_location !== undefined) updates.shelf_location = payload.shelf_location?.trim() || null;
    if (payload.image_url !== undefined) updates.image_url = payload.image_url?.trim() || null;
    if (payload.description !== undefined) updates.description = payload.description?.trim() || null;
    if (payload.is_favorite !== undefined) updates.is_favorite = Boolean(payload.is_favorite);
    if (payload.is_archived !== undefined) updates.is_archived = Boolean(payload.is_archived);

    const { data: updatedProduct, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .eq('shop_id', shopId)
      .select('*, category:categories(*), supplier:suppliers(*)')
      .single();

    if (error) {
      console.error('Error updating product:', error);
      throw error;
    }

    // Auto-record transaction if stock quantity changed
    if (
      prevProduct &&
      payload.stock_quantity !== undefined &&
      Number(prevProduct.stock_quantity) !== Number(payload.stock_quantity)
    ) {
      const prevQty = Number(prevProduct.stock_quantity) || 0;
      const newQty = Number(payload.stock_quantity) || 0;
      const diff = newQty - prevQty;

      try {
        await inventoryTransactionsService.recordTransaction(shopId, {
          productId: id,
          productName: updatedProduct.name,
          transactionType: 'manual_adjustment',
          quantityChange: diff,
          previousQuantity: prevQty,
          newQuantity: newQty,
          reason: 'Manual adjustment via product edit',
          referenceId: updatedProduct.sku || undefined,
          userId,
        });
      } catch (txErr) {
        console.warn('Could not record edit transaction log:', txErr);
      }
    }

    return updatedProduct;
  },

  /**
   * Adjusts stock quantity quickly (Add / Remove) with dedicated transaction logging.
   */
  async adjustStock(
    shopId: string,
    productId: string,
    params: {
      quantityChange: number;
      transactionType: InventoryTransactionType;
      reason: string;
      referenceId?: string;
      userId?: string;
    }
  ): Promise<Product> {
    if (!isSupabaseConfigured || !shopId || !productId) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const currentProduct = await this.getProductById(shopId, productId);
    if (!currentProduct) {
      throw new Error('Product not found');
    }

    const prevQty = Number(currentProduct.stock_quantity) || 0;
    const change = Number(params.quantityChange) || 0;
    const newQty = Math.max(0, prevQty + change);

    // Update product stock
    const { data: updatedProduct, error } = await supabase
      .from('products')
      .update({
        stock_quantity: newQty,
        updated_at: new Date().toISOString(),
      })
      .eq('id', productId)
      .eq('shop_id', shopId)
      .select('*, category:categories(*), supplier:suppliers(*)')
      .single();

    if (error) {
      console.error('Error adjusting product stock:', error);
      throw error;
    }

    // Log transaction
    await inventoryTransactionsService.recordTransaction(shopId, {
      productId,
      productName: currentProduct.name,
      transactionType: params.transactionType,
      quantityChange: change,
      previousQuantity: prevQty,
      newQuantity: newQty,
      reason: params.reason,
      referenceId: params.referenceId || null,
      userId: params.userId,
    });

    return updatedProduct;
  },

  /**
   * Toggles product favorite status.
   */
  async toggleFavorite(shopId: string, id: string, isFavorite: boolean): Promise<void> {
    if (!isSupabaseConfigured || !shopId || !id) return;

    const { error } = await supabase
      .from('products')
      .update({ is_favorite: isFavorite, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('shop_id', shopId);

    if (error) {
      console.error('Error toggling favorite:', error);
      throw error;
    }
  },

  /**
   * Toggles product archived status.
   */
  async toggleArchive(shopId: string, id: string, isArchived: boolean): Promise<void> {
    if (!isSupabaseConfigured || !shopId || !id) return;

    const { error } = await supabase
      .from('products')
      .update({ is_archived: isArchived, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('shop_id', shopId);

    if (error) {
      console.error('Error toggling archive:', error);
      throw error;
    }
  },

  /**
   * Fast POS product search for billing register.
   * Searches active products by Name, Brand, SKU, and Barcode.
   */
  async searchBillingProducts(shopId: string, search: string = '', limit: number = 30): Promise<Product[]> {
    if (!isSupabaseConfigured || !shopId) return [];

    let query = supabase
      .from('products')
      .select('*, category:categories(*), supplier:suppliers(*)')
      .eq('shop_id', shopId)
      .eq('is_archived', false);

    if (search && search.trim()) {
      const s = search.trim();
      query = query.or(`name.ilike.%${s}%,brand.ilike.%${s}%,sku.ilike.%${s}%,barcode.ilike.%${s}%`);
    }

    query = query.order('name', { ascending: true }).limit(limit);

    const { data, error } = await query;
    if (error) {
      console.error('Error searching billing products:', error);
      throw error;
    }

    return data || [];
  },

  /**
   * Fast exact/prefix barcode or SKU lookup for POS barcode gun / manual entry.
   */
  async lookupBarcode(shopId: string, barcodeOrSku: string): Promise<Product | null> {
    if (!isSupabaseConfigured || !shopId || !barcodeOrSku) return null;

    const normalized = normalizeBarcode(barcodeOrSku);
    if (!normalized) return null;

    try {
      // 1. Direct PostgREST exact & case-insensitive match on barcode, sku, or qr_code
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(*), supplier:suppliers(*)')
        .eq('shop_id', shopId)
        .eq('is_archived', false)
        .or(`barcode.eq.${normalized},sku.eq.${normalized},qr_code.eq.${normalized},barcode.ilike.${normalized},sku.ilike.${normalized}`)
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        return data;
      }

      // 2. Standard EAN-13 / UPC-A 12 vs 13 digit conversion handling
      let altCode: string | null = null;
      if (normalized.length === 13 && normalized.startsWith('0')) {
        altCode = normalized.substring(1); // 13-digit with leading 0 to 12-digit UPC
      } else if (normalized.length === 12 && /^\d+$/.test(normalized)) {
        altCode = `0${normalized}`; // 12-digit UPC to 13-digit EAN
      }

      if (altCode) {
        const { data: altData, error: altError } = await supabase
          .from('products')
          .select('*, category:categories(*), supplier:suppliers(*)')
          .eq('shop_id', shopId)
          .eq('is_archived', false)
          .or(`barcode.eq.${altCode},sku.eq.${altCode},barcode.ilike.${altCode}`)
          .limit(1)
          .maybeSingle();

        if (!altError && altData) {
          return altData;
        }
      }

      // 3. Fallback scan for un-trimmed legacy DB records in active shop
      const { data: allActive, error: listError } = await supabase
        .from('products')
        .select('*, category:categories(*), supplier:suppliers(*)')
        .eq('shop_id', shopId)
        .eq('is_archived', false)
        .limit(100);

      if (!listError && allActive && allActive.length > 0) {
        const match = allActive.find((p) => {
          const pBarcode = normalizeBarcode(p.barcode);
          const pSku = normalizeBarcode(p.sku);
          const pQr = normalizeBarcode(p.qr_code);

          return (
            (pBarcode && (pBarcode === normalized || (altCode && pBarcode === altCode))) ||
            (pSku && (pSku.toLowerCase() === normalized.toLowerCase() || (altCode && pSku === altCode))) ||
            (pQr && (pQr === normalized || (altCode && pQr === altCode)))
          );
        });

        if (match) return match;
      }
    } catch (err) {
      console.error('Error looking up barcode:', err);
    }

    return null;
  },

  /**
   * Deletes a product permanently.
   */
  async deleteProduct(shopId: string, id: string): Promise<void> {
    if (!isSupabaseConfigured || !shopId || !id) {
      throw new Error('Supabase not configured or missing parameters');
    }

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
      .eq('shop_id', shopId);

    if (error) {
      console.error('Error deleting product:', error);
      throw error;
    }
  },
};
