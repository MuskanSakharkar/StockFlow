import { supabase } from './client';
import {
  Bill,
  BillItem,
  Product,
  Category,
  PaymentMethod,
  PaymentStatus,
  InventoryTransaction,
  InventoryTransactionType,
} from '../../types';

export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_year'
  | 'custom';

export interface DateRangeFilter {
  startDate?: string;
  endDate?: string;
  preset?: DateFilterPreset;
}

export function getDateRangeFromPreset(
  preset: DateFilterPreset,
  customStart?: string,
  customEnd?: string
): { startDate?: string; endDate?: string; label: string } {
  const now = new Date();

  if (preset === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { startDate: start.toISOString(), endDate: end.toISOString(), label: 'Today' };
  }

  if (preset === 'yesterday') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
    return { startDate: start.toISOString(), endDate: end.toISOString(), label: 'Yesterday' };
  }

  if (preset === 'this_week') {
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday as first day
    const start = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString(), label: 'This Week' };
  }

  if (preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString(), label: 'This Month' };
  }

  if (preset === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { startDate: start.toISOString(), endDate: end.toISOString(), label: 'Last Month' };
  }

  if (preset === 'last_7_days') {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { startDate: start.toISOString(), endDate: now.toISOString(), label: 'Last 7 Days' };
  }

  if (preset === 'last_30_days') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { startDate: start.toISOString(), endDate: now.toISOString(), label: 'Last 30 Days' };
  }

  if (preset === 'this_year') {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString(), label: 'This Year' };
  }

  if (preset === 'custom') {
    const start = customStart ? new Date(`${customStart}T00:00:00.000`).toISOString() : undefined;
    const end = customEnd ? new Date(`${customEnd}T23:59:59.999`).toISOString() : undefined;
    return { startDate: start, endDate: end, label: `${customStart || ''} to ${customEnd || ''}` };
  }

  return { label: 'All Time' };
}

export interface SalesReportKpis {
  totalGrossSales: number;
  totalNetSales: number;
  totalInvoices: number;
  totalItemsSold: number;
  averageBillValue: number;
  totalDiscount: number;
  totalGst: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  totalAmountPaid: number;
  totalBalanceDue: number;
  cashSalesAmount: number;
  cashSalesCount: number;
  upiSalesAmount: number;
  upiSalesCount: number;
  otherSalesAmount: number;
  otherSalesCount: number;
  paidBillsCount: number;
  partialBillsCount: number;
  dueBillsCount: number;
}

export interface DailySalesDataPoint {
  date: string; // YYYY-MM-DD
  displayDate: string;
  totalSales: number;
  billCount: number;
  cashAmount: number;
  upiAmount: number;
  totalDiscount: number;
  totalTax: number;
}

export interface PaymentMethodBreakdown {
  method: PaymentMethod;
  label: string;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface SalesReportData {
  kpis: SalesReportKpis;
  trend: DailySalesDataPoint[];
  paymentBreakdown: PaymentMethodBreakdown[];
  bills: Bill[];
  totalBillsCount: number;
}

export interface ProductPerformanceItem {
  productId: string;
  productName: string;
  sku: string | null;
  categoryName: string;
  currentStock: number;
  purchasePrice: number;
  sellingPrice: number;
  stockCostValue: number;
  stockRetailValue: number;
  unitsSold: number;
  totalRevenue: number;
  totalDiscountGiven: number;
  totalTaxCollected: number;
  costOfGoodsSold: number; // Based on historical snapshot purchase_price in bill_items
  grossProfit: number; // totalRevenue - costOfGoodsSold
  profitMarginPercent: number; // (grossProfit / totalRevenue) * 100
  totalBillsPresentIn: number;
}

export interface ProductReportData {
  summary: {
    totalProductsSold: number;
    totalUnitsSold: number;
    totalRevenue: number;
    totalCostOfGoodsSold: number;
    totalGrossProfit: number;
    overallProfitMargin: number;
  };
  products: ProductPerformanceItem[];
  topByRevenue: ProductPerformanceItem[];
  topByQuantity: ProductPerformanceItem[];
  topByProfit: ProductPerformanceItem[];
  slowMoving: ProductPerformanceItem[];
}

export interface CategoryPerformanceItem {
  categoryId: string;
  categoryName: string;
  color: string;
  totalProductsCount: number;
  currentStockUnits: number;
  inventoryCostValue: number;
  inventoryRetailValue: number;
  unitsSold: number;
  totalRevenue: number;
  totalGrossProfit: number;
  revenuePercentage: number;
  products: {
    id: string;
    name: string;
    sku: string | null;
    currentStock: number;
    unitsSold: number;
    revenue: number;
  }[];
}

export interface CategoryReportData {
  summary: {
    totalCategories: number;
    activeCategoriesWithSales: number;
    totalRevenue: number;
    totalUnitsSold: number;
  };
  categories: CategoryPerformanceItem[];
}

export interface GstSlabSummaryItem {
  gstRate: number; // 0, 5, 12, 18, 28
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  totalInvoiceValue: number;
  itemCount: number;
  billCount: number;
}

export interface GstInvoiceRegisterItem {
  id: string;
  invoiceNumber: string;
  date: string;
  customerName: string;
  customerGstin: string;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  totalTax: number;
  grandTotal: number;
  gstSlabsIncluded: number[];
  paymentStatus: PaymentStatus;
}

export interface GstReportData {
  summary: {
    totalTaxableAmount: number;
    totalCgst: number;
    totalSgst: number;
    totalIgst: number;
    totalTaxLiability: number;
    totalGrossInvoiced: number;
    totalInvoicesWithGst: number;
  };
  slabs: GstSlabSummaryItem[];
  invoices: GstInvoiceRegisterItem[];
}

export interface InventoryValuationData {
  summary: {
    totalProducts: number;
    totalUnitsInStock: number;
    totalCostValue: number; // stock * purchase_price
    totalRetailValue: number; // stock * selling_price
    potentialGrossProfit: number;
    potentialGrossMarginPercent: number;
    inStockCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    expiredCount: number;
    expiringSoonCount: number;
  };
  categoryValuation: {
    categoryName: string;
    color: string;
    productCount: number;
    stockUnits: number;
    costValue: number;
    retailValue: number;
    sharePercent: number;
  }[];
  lowStockItems: Product[];
  outOfStockItems: Product[];
  expiringSoonItems: Product[];
  expiredItems: Product[];
  allProducts: Product[];
}

export interface MovementSummaryItem {
  type: InventoryTransactionType;
  label: string;
  count: number;
  totalQuantity: number;
}

export interface InventoryMovementData {
  summary: {
    totalTransactions: number;
    totalStockIn: number;
    totalStockOut: number;
    netStockChange: number;
  };
  byType: MovementSummaryItem[];
  transactions: InventoryTransaction[];
}

export const reportsService = {
  /**
   * Generates a comprehensive sales performance report for the active shop in the selected date range.
   */
  async getSalesReport(
    shopId: string,
    filter: DateRangeFilter & {
      paymentMethod?: PaymentMethod | 'all';
      paymentStatus?: PaymentStatus | 'all';
    } = {}
  ): Promise<SalesReportData> {
    if (!shopId) throw new Error('Shop ID is required for sales report.');

    let query = supabase
      .from('bills')
      .select('*, items:bill_items(*)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false });

    if (filter.startDate) {
      query = query.gte('created_at', filter.startDate);
    }
    if (filter.endDate) {
      query = query.lte('created_at', filter.endDate);
    }
    if (filter.paymentMethod && filter.paymentMethod !== 'all') {
      query = query.eq('payment_method', filter.paymentMethod);
    }
    if (filter.paymentStatus && filter.paymentStatus !== 'all') {
      query = query.eq('payment_status', filter.paymentStatus);
    }

    const { data: billsData, error } = await query;
    if (error) {
      console.error('Error fetching sales report bills:', error);
      throw error;
    }

    const bills: Bill[] = (billsData || []).map((b: any) => ({
      ...b,
      items: b.items || [],
    }));

    // Calculate aggregated KPIs
    let totalGrossSales = 0;
    let totalNetSales = 0;
    let totalItemsSold = 0;
    let totalDiscount = 0;
    let totalGst = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;
    let totalAmountPaid = 0;
    let totalBalanceDue = 0;
    let cashSalesAmount = 0;
    let cashSalesCount = 0;
    let upiSalesAmount = 0;
    let upiSalesCount = 0;
    let otherSalesAmount = 0;
    let otherSalesCount = 0;
    let paidBillsCount = 0;
    let partialBillsCount = 0;
    let dueBillsCount = 0;

    const dailyTrendMap = new Map<string, DailySalesDataPoint>();

    for (const bill of bills) {
      const grandTotal = Number(bill.grand_total) || 0;
      const subtotal = Number(bill.subtotal) || 0;
      const discount = Number(bill.total_discount) || 0;
      const gst = Number(bill.total_gst) || 0;
      const cgst = Number(bill.cgst_total) || 0;
      const sgst = Number(bill.sgst_total) || 0;
      const igst = Number(bill.igst_total) || 0;
      const paid = Number(bill.amount_paid) || 0;
      const due = Number(bill.balance_due) || 0;
      const qty = Number(bill.total_quantity) || 0;

      totalGrossSales += grandTotal;
      totalNetSales += subtotal - discount;
      totalItemsSold += qty;
      totalDiscount += discount;
      totalGst += gst;
      cgstTotal += cgst;
      sgstTotal += sgst;
      igstTotal += igst;
      totalAmountPaid += paid;
      totalBalanceDue += due;

      if (bill.payment_method === 'cash') {
        cashSalesAmount += grandTotal;
        cashSalesCount++;
      } else if (bill.payment_method === 'upi') {
        upiSalesAmount += grandTotal;
        upiSalesCount++;
      } else {
        otherSalesAmount += grandTotal;
        otherSalesCount++;
      }

      if (bill.payment_status === 'paid') {
        paidBillsCount++;
      } else if (bill.payment_status === 'partially_paid') {
        partialBillsCount++;
      } else {
        dueBillsCount++;
      }

      // Group by calendar day (YYYY-MM-DD)
      const dateKey = bill.created_at ? bill.created_at.slice(0, 10) : 'Unknown';
      if (!dailyTrendMap.has(dateKey)) {
        const d = new Date(dateKey);
        const displayDate = isNaN(d.getTime())
          ? dateKey
          : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(d);

        dailyTrendMap.set(dateKey, {
          date: dateKey,
          displayDate,
          totalSales: 0,
          billCount: 0,
          cashAmount: 0,
          upiAmount: 0,
          totalDiscount: 0,
          totalTax: 0,
        });
      }

      const trendEntry = dailyTrendMap.get(dateKey)!;
      trendEntry.totalSales += grandTotal;
      trendEntry.billCount += 1;
      trendEntry.totalDiscount += discount;
      trendEntry.totalTax += gst;
      if (bill.payment_method === 'cash') trendEntry.cashAmount += grandTotal;
      if (bill.payment_method === 'upi') trendEntry.upiAmount += grandTotal;
    }

    const totalInvoices = bills.length;
    const averageBillValue = totalInvoices > 0 ? totalGrossSales / totalInvoices : 0;

    // Sort trend chronologically ascending
    const trend = Array.from(dailyTrendMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    // Payment breakdown
    const paymentBreakdown: PaymentMethodBreakdown[] = [
      {
        method: 'cash',
        label: 'Cash',
        totalAmount: cashSalesAmount,
        count: cashSalesCount,
        percentage: totalGrossSales > 0 ? (cashSalesAmount / totalGrossSales) * 100 : 0,
      },
      {
        method: 'upi',
        label: 'UPI',
        totalAmount: upiSalesAmount,
        count: upiSalesCount,
        percentage: totalGrossSales > 0 ? (upiSalesAmount / totalGrossSales) * 100 : 0,
      },
    ];

    if (otherSalesAmount > 0) {
      paymentBreakdown.push({
        method: 'other',
        label: 'Other',
        totalAmount: otherSalesAmount,
        count: otherSalesCount,
        percentage: totalGrossSales > 0 ? (otherSalesAmount / totalGrossSales) * 100 : 0,
      });
    }

    return {
      kpis: {
        totalGrossSales,
        totalNetSales,
        totalInvoices,
        totalItemsSold,
        averageBillValue,
        totalDiscount,
        totalGst,
        cgstTotal,
        sgstTotal,
        igstTotal,
        totalAmountPaid,
        totalBalanceDue,
        cashSalesAmount,
        cashSalesCount,
        upiSalesAmount,
        upiSalesCount,
        otherSalesAmount,
        otherSalesCount,
        paidBillsCount,
        partialBillsCount,
        dueBillsCount,
      },
      trend,
      paymentBreakdown,
      bills,
      totalBillsCount: bills.length,
    };
  },

  /**
   * Generates a Product Performance & Margin report from bill_items historical snapshots and current stock.
   */
  async getProductSalesReport(
    shopId: string,
    filter: DateRangeFilter & { categoryId?: string | 'all' } = {}
  ): Promise<ProductReportData> {
    if (!shopId) throw new Error('Shop ID is required.');

    // 1. Fetch current master products for catalog details & stock
    let prodQuery = supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('shop_id', shopId);

    if (filter.categoryId && filter.categoryId !== 'all') {
      prodQuery = prodQuery.eq('category_id', filter.categoryId);
    }

    const { data: rawProducts, error: prodError } = await prodQuery;
    if (prodError) {
      console.error('Error fetching products for report:', prodError);
      throw prodError;
    }

    const productsMap = new Map<string, Product>();
    for (const p of rawProducts || []) {
      productsMap.set(p.id, p);
    }

    // 2. Fetch bill_items in the date range
    let billItemsQuery = supabase
      .from('bill_items')
      .select('*, bill:bills!inner(id, shop_id, created_at)')
      .eq('bill.shop_id', shopId);

    if (filter.startDate) {
      billItemsQuery = billItemsQuery.gte('bill.created_at', filter.startDate);
    }
    if (filter.endDate) {
      billItemsQuery = billItemsQuery.lte('bill.created_at', filter.endDate);
    }

    const { data: rawItems, error: itemsError } = await billItemsQuery;
    if (itemsError) {
      console.error('Error fetching bill items for product report:', itemsError);
      throw itemsError;
    }

    // 3. Aggregate item sales by product_id or product_name
    interface AggregatedProduct {
      productId: string;
      productName: string;
      sku: string | null;
      categoryName: string;
      currentStock: number;
      purchasePrice: number;
      sellingPrice: number;
      unitsSold: number;
      totalRevenue: number;
      totalDiscount: number;
      totalTax: number;
      costOfGoodsSold: number;
      billIds: Set<string>;
    }

    const perfMap = new Map<string, AggregatedProduct>();

    // Seed map with existing catalog products if category matches
    for (const p of rawProducts || []) {
      perfMap.set(p.id, {
        productId: p.id,
        productName: p.name,
        sku: p.sku || null,
        categoryName: p.category?.name || 'Uncategorized',
        currentStock: Number(p.stock_quantity) || 0,
        purchasePrice: Number(p.purchase_price) || 0,
        sellingPrice: Number(p.selling_price) || 0,
        unitsSold: 0,
        totalRevenue: 0,
        totalDiscount: 0,
        totalTax: 0,
        costOfGoodsSold: 0,
        billIds: new Set(),
      });
    }

    for (const item of rawItems || []) {
      const pid = item.product_id || `adhoc_${item.product_name}`;
      const qty = Number(item.quantity) || 0;
      const totalAmount = Number(item.total_amount) || 0;
      const discount = Number(item.discount_amount) || 0;
      const tax =
        (Number(item.cgst_amount) || 0) +
        (Number(item.sgst_amount) || 0) +
        (Number(item.igst_amount) || 0);
      // Use historical purchase_price snapshot from bill_item, fallback to master product purchase_price
      const snapshotCost =
        typeof item.purchase_price === 'number'
          ? item.purchase_price
          : productsMap.get(item.product_id)?.purchase_price || 0;
      const cogs = snapshotCost * qty;

      if (!perfMap.has(pid)) {
        perfMap.set(pid, {
          productId: pid,
          productName: item.product_name,
          sku: item.sku || null,
          categoryName: 'General',
          currentStock: 0,
          purchasePrice: snapshotCost,
          sellingPrice: Number(item.unit_price) || 0,
          unitsSold: 0,
          totalRevenue: 0,
          totalDiscount: 0,
          totalTax: 0,
          costOfGoodsSold: 0,
          billIds: new Set(),
        });
      }

      const entry = perfMap.get(pid)!;
      entry.unitsSold += qty;
      entry.totalRevenue += totalAmount;
      entry.totalDiscount += discount;
      entry.totalTax += tax;
      entry.costOfGoodsSold += cogs;
      if (item.bill_id) entry.billIds.add(item.bill_id);
    }

    const performanceList: ProductPerformanceItem[] = Array.from(perfMap.values()).map(
      (entry) => {
        const grossProfit = entry.totalRevenue - entry.costOfGoodsSold;
        const profitMarginPercent =
          entry.totalRevenue > 0 ? (grossProfit / entry.totalRevenue) * 100 : 0;
        const stockCostValue = entry.currentStock * entry.purchasePrice;
        const stockRetailValue = entry.currentStock * entry.sellingPrice;

        return {
          productId: entry.productId,
          productName: entry.productName,
          sku: entry.sku,
          categoryName: entry.categoryName,
          currentStock: entry.currentStock,
          purchasePrice: entry.purchasePrice,
          sellingPrice: entry.sellingPrice,
          stockCostValue,
          stockRetailValue,
          unitsSold: entry.unitsSold,
          totalRevenue: entry.totalRevenue,
          totalDiscountGiven: entry.totalDiscount,
          totalTaxCollected: entry.totalTax,
          costOfGoodsSold: entry.costOfGoodsSold,
          grossProfit,
          profitMarginPercent,
          totalBillsPresentIn: entry.billIds.size,
        };
      }
    );

    // Summary calculations
    let totalProductsSold = 0;
    let totalUnitsSold = 0;
    let totalRevenue = 0;
    let totalCostOfGoodsSold = 0;

    for (const p of performanceList) {
      if (p.unitsSold > 0) {
        totalProductsSold++;
        totalUnitsSold += p.unitsSold;
        totalRevenue += p.totalRevenue;
        totalCostOfGoodsSold += p.costOfGoodsSold;
      }
    }

    const totalGrossProfit = totalRevenue - totalCostOfGoodsSold;
    const overallProfitMargin = totalRevenue > 0 ? (totalGrossProfit / totalRevenue) * 100 : 0;

    const topByRevenue = [...performanceList]
      .filter((p) => p.totalRevenue > 0)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10);

    const topByQuantity = [...performanceList]
      .filter((p) => p.unitsSold > 0)
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 10);

    const topByProfit = [...performanceList]
      .filter((p) => p.grossProfit > 0)
      .sort((a, b) => b.grossProfit - a.grossProfit)
      .slice(0, 10);

    const slowMoving = [...performanceList]
      .filter((p) => p.currentStock > 0 && p.unitsSold === 0)
      .sort((a, b) => b.currentStock - a.currentStock)
      .slice(0, 10);

    return {
      summary: {
        totalProductsSold,
        totalUnitsSold,
        totalRevenue,
        totalCostOfGoodsSold,
        totalGrossProfit,
        overallProfitMargin,
      },
      products: performanceList.sort((a, b) => b.totalRevenue - a.totalRevenue),
      topByRevenue,
      topByQuantity,
      topByProfit,
      slowMoving,
    };
  },

  /**
   * Generates Category-level sales and revenue breakdown.
   */
  async getCategorySalesReport(
    shopId: string,
    filter: DateRangeFilter = {}
  ): Promise<CategoryReportData> {
    if (!shopId) throw new Error('Shop ID is required.');

    // 1. Fetch categories
    const { data: rawCats, error: catsError } = await supabase
      .from('categories')
      .select('*')
      .eq('shop_id', shopId)
      .order('name');

    if (catsError) {
      console.error('Error fetching categories:', catsError);
      throw catsError;
    }

    const categories: Category[] = rawCats || [];

    // 2. Fetch products grouped by category
    const { data: rawProds, error: prodsError } = await supabase
      .from('products')
      .select('*')
      .eq('shop_id', shopId);

    if (prodsError) throw prodsError;

    const products: Product[] = rawProds || [];
    const prodCategoryMap = new Map<string, string>(); // prodId -> categoryId
    const categoryProdsMap = new Map<string, Product[]>(); // categoryId -> Product[]

    for (const p of products) {
      const catId = p.category_id || 'uncategorized';
      prodCategoryMap.set(p.id, catId);
      if (!categoryProdsMap.has(catId)) {
        categoryProdsMap.set(catId, []);
      }
      categoryProdsMap.get(catId)!.push(p);
    }

    // 3. Fetch bill_items in date range
    let billItemsQuery = supabase
      .from('bill_items')
      .select('*, bill:bills!inner(id, shop_id, created_at)')
      .eq('bill.shop_id', shopId);

    if (filter.startDate) {
      billItemsQuery = billItemsQuery.gte('bill.created_at', filter.startDate);
    }
    if (filter.endDate) {
      billItemsQuery = billItemsQuery.lte('bill.created_at', filter.endDate);
    }

    const { data: rawItems, error: itemsError } = await billItemsQuery;
    if (itemsError) throw itemsError;

    // 4. Group sales by category
    interface CatSalesAcc {
      unitsSold: number;
      revenue: number;
      grossProfit: number;
      prodSalesMap: Map<string, { unitsSold: number; revenue: number }>;
    }

    const catSalesMap = new Map<string, CatSalesAcc>();

    let totalStoreRevenue = 0;
    let totalStoreUnits = 0;

    for (const item of rawItems || []) {
      const catId = (item.product_id && prodCategoryMap.get(item.product_id)) || 'uncategorized';
      const qty = Number(item.quantity) || 0;
      const rev = Number(item.total_amount) || 0;
      const snapshotCost = Number(item.purchase_price) || 0;
      const profit = rev - snapshotCost * qty;

      totalStoreRevenue += rev;
      totalStoreUnits += qty;

      if (!catSalesMap.has(catId)) {
        catSalesMap.set(catId, {
          unitsSold: 0,
          revenue: 0,
          grossProfit: 0,
          prodSalesMap: new Map(),
        });
      }

      const acc = catSalesMap.get(catId)!;
      acc.unitsSold += qty;
      acc.revenue += rev;
      acc.grossProfit += profit;

      const pid = item.product_id || item.product_name;
      if (!acc.prodSalesMap.has(pid)) {
        acc.prodSalesMap.set(pid, { unitsSold: 0, revenue: 0 });
      }
      const pEntry = acc.prodSalesMap.get(pid)!;
      pEntry.unitsSold += qty;
      pEntry.revenue += rev;
    }

    // Build category results
    const performanceCategories: CategoryPerformanceItem[] = [];

    // Helper for uncategorized
    const uncategorizedProds = categoryProdsMap.get('uncategorized') || [];
    const uncategorizedSales = catSalesMap.get('uncategorized');

    for (const cat of categories) {
      const catProds = categoryProdsMap.get(cat.id) || [];
      const sales = catSalesMap.get(cat.id) || {
        unitsSold: 0,
        revenue: 0,
        grossProfit: 0,
        prodSalesMap: new Map(),
      };

      let stockUnits = 0;
      let costVal = 0;
      let retailVal = 0;

      for (const p of catProds) {
        const qty = Number(p.stock_quantity) || 0;
        stockUnits += qty;
        costVal += qty * (Number(p.purchase_price) || 0);
        retailVal += qty * (Number(p.selling_price) || 0);
      }

      const prodBreakdown = catProds.map((p) => {
        const ps = sales.prodSalesMap.get(p.id) || { unitsSold: 0, revenue: 0 };
        return {
          id: p.id,
          name: p.name,
          sku: p.sku || null,
          currentStock: Number(p.stock_quantity) || 0,
          unitsSold: ps.unitsSold,
          revenue: ps.revenue,
        };
      });

      performanceCategories.push({
        categoryId: cat.id,
        categoryName: cat.name,
        color: cat.color || '#3b82f6',
        totalProductsCount: catProds.length,
        currentStockUnits: stockUnits,
        inventoryCostValue: costVal,
        inventoryRetailValue: retailVal,
        unitsSold: sales.unitsSold,
        totalRevenue: sales.revenue,
        totalGrossProfit: sales.grossProfit,
        revenuePercentage: totalStoreRevenue > 0 ? (sales.revenue / totalStoreRevenue) * 100 : 0,
        products: prodBreakdown.sort((a, b) => b.revenue - a.revenue),
      });
    }

    if (uncategorizedProds.length > 0 || (uncategorizedSales && uncategorizedSales.revenue > 0)) {
      let stockUnits = 0;
      let costVal = 0;
      let retailVal = 0;

      for (const p of uncategorizedProds) {
        const qty = Number(p.stock_quantity) || 0;
        stockUnits += qty;
        costVal += qty * (Number(p.purchase_price) || 0);
        retailVal += qty * (Number(p.selling_price) || 0);
      }

      const sales = uncategorizedSales || {
        unitsSold: 0,
        revenue: 0,
        grossProfit: 0,
        prodSalesMap: new Map(),
      };

      const prodBreakdown = uncategorizedProds.map((p) => {
        const ps = sales.prodSalesMap.get(p.id) || { unitsSold: 0, revenue: 0 };
        return {
          id: p.id,
          name: p.name,
          sku: p.sku || null,
          currentStock: Number(p.stock_quantity) || 0,
          unitsSold: ps.unitsSold,
          revenue: ps.revenue,
        };
      });

      performanceCategories.push({
        categoryId: 'uncategorized',
        categoryName: 'Uncategorized',
        color: '#94a3b8',
        totalProductsCount: uncategorizedProds.length,
        currentStockUnits: stockUnits,
        inventoryCostValue: costVal,
        inventoryRetailValue: retailVal,
        unitsSold: sales.unitsSold,
        totalRevenue: sales.revenue,
        totalGrossProfit: sales.grossProfit,
        revenuePercentage: totalStoreRevenue > 0 ? (sales.revenue / totalStoreRevenue) * 100 : 0,
        products: prodBreakdown.sort((a, b) => b.revenue - a.revenue),
      });
    }

    const activeWithSales = performanceCategories.filter((c) => c.totalRevenue > 0).length;

    return {
      summary: {
        totalCategories: performanceCategories.length,
        activeCategoriesWithSales: activeWithSales,
        totalRevenue: totalStoreRevenue,
        totalUnitsSold: totalStoreUnits,
      },
      categories: performanceCategories.sort((a, b) => b.totalRevenue - a.totalRevenue),
    };
  },

  /**
   * Generates a GSTR-1 compliant GST/Tax report using historical snapshots in bills and bill_items.
   */
  async getGstTaxReport(shopId: string, filter: DateRangeFilter = {}): Promise<GstReportData> {
    if (!shopId) throw new Error('Shop ID is required.');

    let query = supabase
      .from('bills')
      .select('*, items:bill_items(*)')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false });

    if (filter.startDate) {
      query = query.gte('created_at', filter.startDate);
    }
    if (filter.endDate) {
      query = query.lte('created_at', filter.endDate);
    }

    const { data: rawBills, error } = await query;
    if (error) {
      console.error('Error fetching bills for GST report:', error);
      throw error;
    }

    const bills = rawBills || [];

    // GST Slabs aggregation (0%, 5%, 12%, 18%, 28%)
    const slabMap = new Map<
      number,
      {
        taxable: number;
        cgst: number;
        sgst: number;
        igst: number;
        totalTax: number;
        totalInvoiced: number;
        itemCount: number;
        billIds: Set<string>;
      }
    >();

    let totalTaxableAmount = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalGrossInvoiced = 0;
    let totalInvoicesWithGst = 0;

    const invoices: GstInvoiceRegisterItem[] = [];

    for (const bill of bills) {
      const items = bill.items || [];
      const billTaxable = Number(bill.taxable_amount) || 0;
      const billCgst = Number(bill.cgst_total) || 0;
      const billSgst = Number(bill.sgst_total) || 0;
      const billIgst = Number(bill.igst_total) || 0;
      const billTax = Number(bill.total_gst) || 0;
      const billGrandTotal = Number(bill.grand_total) || 0;

      totalTaxableAmount += billTaxable;
      totalCgst += billCgst;
      totalSgst += billSgst;
      totalIgst += billIgst;
      totalGrossInvoiced += billGrandTotal;
      if (billTax > 0) totalInvoicesWithGst++;

      const billSlabs = new Set<number>();

      for (const item of items) {
        const rate = Number(item.gst_percent) || 0;
        const itemTaxable = Number(item.taxable_amount) || 0;
        const itemCgst = Number(item.cgst_amount) || 0;
        const itemSgst = Number(item.sgst_amount) || 0;
        const itemIgst = Number(item.igst_amount) || 0;
        const itemTax = itemCgst + itemSgst + itemIgst;
        const itemTotal = Number(item.total_amount) || itemTaxable + itemTax;

        billSlabs.add(rate);

        if (!slabMap.has(rate)) {
          slabMap.set(rate, {
            taxable: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            totalTax: 0,
            totalInvoiced: 0,
            itemCount: 0,
            billIds: new Set(),
          });
        }

        const slabEntry = slabMap.get(rate)!;
        slabEntry.taxable += itemTaxable;
        slabEntry.cgst += itemCgst;
        slabEntry.sgst += itemSgst;
        slabEntry.igst += itemIgst;
        slabEntry.totalTax += itemTax;
        slabEntry.totalInvoiced += itemTotal;
        slabEntry.itemCount += Number(item.quantity) || 1;
        slabEntry.billIds.add(bill.id);
      }

      invoices.push({
        id: bill.id,
        invoiceNumber: bill.invoice_number,
        date: bill.created_at,
        customerName: bill.customer_name || 'Walk-in Customer',
        customerGstin: bill.customer_gstin || '-',
        taxableAmount: billTaxable,
        cgstTotal: billCgst,
        sgstTotal: billSgst,
        igstTotal: billIgst,
        totalTax: billTax,
        grandTotal: billGrandTotal,
        gstSlabsIncluded: Array.from(billSlabs).sort((a, b) => a - b),
        paymentStatus: bill.payment_status,
      });
    }

    const slabs: GstSlabSummaryItem[] = Array.from(slabMap.entries())
      .map(([rate, acc]) => ({
        gstRate: rate,
        taxableAmount: acc.taxable,
        cgstAmount: acc.cgst,
        sgstAmount: acc.sgst,
        igstAmount: acc.igst,
        totalTax: acc.totalTax,
        totalInvoiceValue: acc.totalInvoiced,
        itemCount: acc.itemCount,
        billCount: acc.billIds.size,
      }))
      .sort((a, b) => a.gstRate - b.gstRate);

    const totalTaxLiability = totalCgst + totalSgst + totalIgst;

    return {
      summary: {
        totalTaxableAmount,
        totalCgst,
        totalSgst,
        totalIgst,
        totalTaxLiability,
        totalGrossInvoiced,
        totalInvoicesWithGst,
      },
      slabs,
      invoices,
    };
  },

  /**
   * Generates the real-time Inventory Valuation and Stock Health breakdown.
   */
  async getInventoryValuationReport(shopId: string): Promise<InventoryValuationData> {
    if (!shopId) throw new Error('Shop ID is required.');

    const { data: rawProducts, error } = await supabase
      .from('products')
      .select('*, category:categories(*), supplier:suppliers(*)')
      .eq('shop_id', shopId)
      .order('name');

    if (error) {
      console.error('Error loading inventory products:', error);
      throw error;
    }

    const products: Product[] = rawProducts || [];

    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    let totalProducts = products.length;
    let totalUnitsInStock = 0;
    let totalCostValue = 0;
    let totalRetailValue = 0;
    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiredCount = 0;
    let expiringSoonCount = 0;

    const lowStockItems: Product[] = [];
    const outOfStockItems: Product[] = [];
    const expiringSoonItems: Product[] = [];
    const expiredItems: Product[] = [];

    const categoryMap = new Map<
      string,
      {
        name: string;
        color: string;
        productCount: number;
        stockUnits: number;
        costValue: number;
        retailValue: number;
      }
    >();

    for (const p of products) {
      const stock = Number(p.stock_quantity) || 0;
      const minStock = Number(p.min_stock_level) || 0;
      const purchasePrice = Number(p.purchase_price) || 0;
      const sellingPrice = Number(p.selling_price) || 0;

      const pCost = stock * purchasePrice;
      const pRetail = stock * sellingPrice;

      totalUnitsInStock += stock;
      totalCostValue += pCost;
      totalRetailValue += pRetail;

      if (stock === 0) {
        outOfStockCount++;
        outOfStockItems.push(p);
      } else if (stock <= minStock) {
        lowStockCount++;
        lowStockItems.push(p);
      } else {
        inStockCount++;
      }

      if (p.expiry_date) {
        const expDate = new Date(p.expiry_date);
        if (!isNaN(expDate.getTime())) {
          if (expDate < now) {
            expiredCount++;
            expiredItems.push(p);
          } else if (expDate <= thirtyDaysFromNow) {
            expiringSoonCount++;
            expiringSoonItems.push(p);
          }
        }
      }

      const catName = p.category?.name || 'Uncategorized';
      const catColor = p.category?.color || '#64748b';

      if (!categoryMap.has(catName)) {
        categoryMap.set(catName, {
          name: catName,
          color: catColor,
          productCount: 0,
          stockUnits: 0,
          costValue: 0,
          retailValue: 0,
        });
      }

      const catEntry = categoryMap.get(catName)!;
      catEntry.productCount++;
      catEntry.stockUnits += stock;
      catEntry.costValue += pCost;
      catEntry.retailValue += pRetail;
    }

    const potentialGrossProfit = totalRetailValue - totalCostValue;
    const potentialGrossMarginPercent =
      totalRetailValue > 0 ? (potentialGrossProfit / totalRetailValue) * 100 : 0;

    const categoryValuation = Array.from(categoryMap.values())
      .map((c) => ({
        categoryName: c.name,
        color: c.color,
        productCount: c.productCount,
        stockUnits: c.stockUnits,
        costValue: c.costValue,
        retailValue: c.retailValue,
        sharePercent: totalRetailValue > 0 ? (c.retailValue / totalRetailValue) * 100 : 0,
      }))
      .sort((a, b) => b.retailValue - a.retailValue);

    return {
      summary: {
        totalProducts,
        totalUnitsInStock,
        totalCostValue,
        totalRetailValue,
        potentialGrossProfit,
        potentialGrossMarginPercent,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        expiredCount,
        expiringSoonCount,
      },
      categoryValuation,
      lowStockItems,
      outOfStockItems,
      expiringSoonItems,
      expiredItems,
      allProducts: products,
    };
  },

  /**
   * Generates the aggregated Stock Movement analysis from inventory_transactions.
   */
  async getInventoryMovementReport(
    shopId: string,
    filter: DateRangeFilter & { type?: InventoryTransactionType | 'all' } = {}
  ): Promise<InventoryMovementData> {
    if (!shopId) throw new Error('Shop ID is required.');

    let query = supabase
      .from('inventory_transactions')
      .select('*')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: false });

    if (filter.startDate) {
      query = query.gte('created_at', filter.startDate);
    }
    if (filter.endDate) {
      query = query.lte('created_at', filter.endDate);
    }
    if (filter.type && filter.type !== 'all') {
      query = query.eq('transaction_type', filter.type);
    }

    const { data: rawTx, error } = await query;
    if (error) {
      console.error('Error fetching inventory transactions:', error);
      throw error;
    }

    const transactions: InventoryTransaction[] = rawTx || [];

    const typeLabels: Record<InventoryTransactionType, string> = {
      stock_added: 'Stock Added / Purchase',
      stock_removed: 'Stock Removed',
      sale: 'POS Sales Deduction',
      manual_adjustment: 'Manual Adjustment',
      return: 'Customer Return',
      import: 'Initial / Batch Import',
      damage: 'Damaged / Waste',
    };

    const typeMap = new Map<InventoryTransactionType, { count: number; qty: number }>();

    let totalStockIn = 0;
    let totalStockOut = 0;

    for (const tx of transactions) {
      const change = Number(tx.quantity_change) || 0;
      if (change > 0) totalStockIn += change;
      else totalStockOut += Math.abs(change);

      if (!typeMap.has(tx.transaction_type)) {
        typeMap.set(tx.transaction_type, { count: 0, qty: 0 });
      }
      const entry = typeMap.get(tx.transaction_type)!;
      entry.count++;
      entry.qty += change;
    }

    const byType: MovementSummaryItem[] = Array.from(typeMap.entries()).map(([type, acc]) => ({
      type,
      label: typeLabels[type] || type,
      count: acc.count,
      totalQuantity: acc.qty,
    }));

    return {
      summary: {
        totalTransactions: transactions.length,
        totalStockIn,
        totalStockOut,
        netStockChange: totalStockIn - totalStockOut,
      },
      byType,
      transactions,
    };
  },
};
