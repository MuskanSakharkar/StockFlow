import { supabase, isSupabaseConfigured } from './client';
import { Bill, InventoryTransaction, Product } from '../../types';

export interface HomeSummaryData {
  totalProducts: number;
  inventoryValue: number;
  retailValue: number;
  todaySales: number;
  todayBillsCount: number;
  monthlySales: number;
  monthlyBillsCount: number;
  totalBills: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  recentBills: Bill[];
  recentTransactions: InventoryTransaction[];
  topSellingProducts: {
    productId: string;
    productName: string;
    totalQuantity: number;
    totalRevenue: number;
  }[];
  salesTrend: {
    date: string;
    label: string;
    sales: number;
    billsCount: number;
  }[];
}

export const homeService = {
  /**
   * Fetches all real business statistics and recent records for the active shop.
   * All metrics are strictly scoped by shop_id and computed from PostgreSQL tables.
   */
  async getHomeData(shopId: string): Promise<HomeSummaryData> {
    if (!isSupabaseConfigured || !shopId) {
      return {
        totalProducts: 0,
        inventoryValue: 0,
        retailValue: 0,
        todaySales: 0,
        todayBillsCount: 0,
        monthlySales: 0,
        monthlyBillsCount: 0,
        totalBills: 0,
        inStockCount: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
        expiringSoonCount: 0,
        expiredCount: 0,
        recentBills: [],
        recentTransactions: [],
        topSellingProducts: [],
        salesTrend: [],
      };
    }

    // 1. Fetch Product Inventory metrics (non-archived)
    const { data: productsData, count: productsCount, error: productsError } = await supabase
      .from('products')
      .select('id, name, stock_quantity, min_stock_level, purchase_price, selling_price, expiry_date', { count: 'exact' })
      .eq('shop_id', shopId)
      .eq('is_archived', false);

    if (productsError) {
      console.error('Error fetching products for home:', productsError);
    }

    let inventoryValue = 0;
    let retailValue = 0;
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const todayTimestamp = todayDate.getTime();
    const in30DaysTimestamp = todayTimestamp + 30 * 24 * 60 * 60 * 1000;

    (productsData || []).forEach((p: any) => {
      const qty = Number(p.stock_quantity) || 0;
      const min = Number(p.min_stock_level) || 5;
      const buyPrice = Number(p.purchase_price) || 0;
      const sellPrice = Number(p.selling_price) || 0;

      inventoryValue += qty * buyPrice;
      retailValue += qty * sellPrice;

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
          if (expTime < todayTimestamp) {
            expiredCount++;
          } else if (expTime <= in30DaysTimestamp) {
            expiringSoonCount++;
          }
        }
      }
    });

    const totalProducts = productsCount ?? productsData?.length ?? 0;

    // 2. Fetch Bills metrics (Today, Month, Total Count, Recent Bills)
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0).toISOString();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0).toISOString();

    // Query for total bills count and recent bills
    const { data: billsData, count: totalBillsCount, error: billsError } = await supabase
      .from('bills')
      .select('*', { count: 'exact' })
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false });

    if (billsError) {
      console.error('Error fetching bills for home:', billsError);
    }

    const allBills: Bill[] = billsData || [];
    const totalBills = totalBillsCount ?? allBills.length;

    let todaySales = 0;
    let todayBillsCount = 0;
    let monthlySales = 0;
    let monthlyBillsCount = 0;

    const last7DaysMap: Record<string, { label: string; sales: number; count: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      last7DaysMap[dateKey] = { label: dayName, sales: 0, count: 0 };
    }

    allBills.forEach((bill) => {
      const billTime = new Date(bill.created_at).getTime();
      const grandTotal = Number(bill.grand_total) || 0;

      if (billTime >= new Date(startOfToday).getTime()) {
        todaySales += grandTotal;
        todayBillsCount++;
      }

      if (billTime >= new Date(startOfMonth).getTime()) {
        monthlySales += grandTotal;
        monthlyBillsCount++;
      }

      const billDateKey = bill.created_at.split('T')[0];
      if (last7DaysMap[billDateKey]) {
        last7DaysMap[billDateKey].sales += grandTotal;
        last7DaysMap[billDateKey].count++;
      }
    });

    const salesTrend = Object.entries(last7DaysMap).map(([date, val]) => ({
      date,
      label: val.label,
      sales: val.sales,
      billsCount: val.count,
    }));

    const recentBills = allBills.slice(0, 5);

    // 3. Fetch Recent Inventory Transactions
    const { data: txData, error: txError } = await supabase
      .from('inventory_transactions')
      .select('*')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false })
      .limit(6);

    if (txError) {
      console.error('Error fetching recent transactions for home:', txError);
    }

    const recentTransactions: InventoryTransaction[] = txData || [];

    // 4. Calculate Top Selling Products if bill_items table exists
    let topSellingProducts: {
      productId: string;
      productName: string;
      totalQuantity: number;
      totalRevenue: number;
    }[] = [];

    try {
      if (allBills.length > 0) {
        const billIds = allBills.slice(0, 50).map((b) => b.id);
        const { data: itemsData } = await supabase
          .from('bill_items')
          .select('product_id, product_name, quantity, total_amount')
          .in('bill_id', billIds);

        if (itemsData && itemsData.length > 0) {
          const productMap: Record<
            string,
            { productId: string; productName: string; totalQuantity: number; totalRevenue: number }
          > = {};

          itemsData.forEach((item) => {
            const key = item.product_id || item.product_name;
            if (!productMap[key]) {
              productMap[key] = {
                productId: item.product_id || '',
                productName: item.product_name,
                totalQuantity: 0,
                totalRevenue: 0,
              };
            }
            productMap[key].totalQuantity += Number(item.quantity) || 0;
            productMap[key].totalRevenue += Number(item.total_amount) || 0;
          });

          topSellingProducts = Object.values(productMap)
            .sort((a, b) => b.totalQuantity - a.totalQuantity)
            .slice(0, 5);
        }
      }
    } catch (err) {
      console.warn('Bill items query skipped or not populated yet:', err);
    }

    return {
      totalProducts,
      inventoryValue,
      retailValue,
      todaySales,
      todayBillsCount,
      monthlySales,
      monthlyBillsCount,
      totalBills,
      inStockCount,
      lowStockCount,
      outOfStockCount,
      expiringSoonCount,
      expiredCount,
      recentBills,
      recentTransactions,
      topSellingProducts,
      salesTrend,
    };
  },
};
