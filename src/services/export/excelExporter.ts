import * as XLSX from 'xlsx';
import {
  Shop,
  Bill,
  Product,
  Category,
  Supplier,
  Customer,
  InventoryTransaction,
} from '../../types';
import {
  SalesReportData,
  ProductReportData,
  CategoryReportData,
  GstReportData,
  InventoryValuationData,
  InventoryMovementData,
} from '../supabase/reportsService';
import { formatDateTime, formatDate } from '../../lib/utils';
import { platformService, filesystemService } from '../platform';

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_');
}

async function saveExcelWorkbook(wb: XLSX.WorkBook, filename: string): Promise<void> {
  if (platformService.isNative()) {
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    await filesystemService.saveFile({
      fileName: filename,
      base64Data: wbout,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  } else {
    XLSX.writeFile(wb, filename);
  }
}

export const excelExporter = {
  /**
   * Export Sales Report with Summary Sheet + Invoice Detail Sheet.
   */
  exportSalesReport(data: SalesReportData, shop: Shop, dateRangeLabel: string) {
    const wb = XLSX.utils.book_new();
    const currency = shop.currency_symbol || '₹';

    // Sheet 1: Executive KPI & Payment Summary
    const summaryRows = [
      ['STOCKFLOW SALES & REVENUE REPORT'],
      ['Store Name:', shop.name || 'StockFlow Store'],
      ['Address:', shop.address || '-'],
      ['GSTIN:', shop.gstin || '-'],
      ['Report Period:', dateRangeLabel],
      ['Generated On:', formatDateTime(new Date())],
      ['Currency:', `${shop.currency} (${currency})`],
      [],
      ['KEY PERFORMANCE INDICATORS (KPIs)'],
      ['Metric', 'Value'],
      ['Total Gross Sales (Revenue)', Number(data.kpis.totalGrossSales.toFixed(2))],
      ['Total Net Sales', Number(data.kpis.totalNetSales.toFixed(2))],
      ['Total Invoices Issued', data.kpis.totalInvoices],
      ['Total Items Sold (Qty)', data.kpis.totalItemsSold],
      ['Average Bill Value', Number(data.kpis.averageBillValue.toFixed(2))],
      ['Total Discounts Given', Number(data.kpis.totalDiscount.toFixed(2))],
      ['Total GST Collected', Number(data.kpis.totalGst.toFixed(2))],
      ['CGST Total', Number(data.kpis.cgstTotal.toFixed(2))],
      ['SGST Total', Number(data.kpis.sgstTotal.toFixed(2))],
      ['IGST Total', Number(data.kpis.igstTotal.toFixed(2))],
      ['Total Amount Paid', Number(data.kpis.totalAmountPaid.toFixed(2))],
      ['Total Balance Due', Number(data.kpis.totalBalanceDue.toFixed(2))],
      [],
      ['PAYMENT METHOD BREAKDOWN'],
      ['Payment Method', 'Transactions Count', 'Total Amount', 'Percentage Share (%)'],
      ...data.paymentBreakdown.map((p) => [
        p.label,
        p.count,
        Number(p.totalAmount.toFixed(2)),
        Number(p.percentage.toFixed(2)),
      ]),
      [],
      ['DAILY SALES TREND'],
      ['Date', 'Invoice Count', 'Total Sales', 'Cash Amount', 'UPI Amount', 'Discount', 'Tax'],
      ...data.trend.map((t) => [
        t.date,
        t.billCount,
        Number(t.totalSales.toFixed(2)),
        Number(t.cashAmount.toFixed(2)),
        Number(t.upiAmount.toFixed(2)),
        Number(t.totalDiscount.toFixed(2)),
        Number(t.totalTax.toFixed(2)),
      ]),
    ];

    const summaryWs = XLSX.utils.aoa_to_sheet(summaryRows);
    summaryWs['!cols'] = [{ wch: 32 }, { wch: 22 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Sales Summary');

    // Sheet 2: Detailed Invoices
    const invoiceRows = [
      [
        'Invoice Number',
        'Date & Time',
        'Customer Name',
        'Customer Phone',
        'Customer GSTIN',
        'Items Count',
        'Subtotal',
        'Discount',
        'Taxable Amount',
        'CGST',
        'SGST',
        'IGST',
        'Total GST',
        'Round Off',
        'Grand Total',
        'Payment Method',
        'Amount Paid',
        'Balance Due',
        'Payment Status',
      ],
      ...data.bills.map((b) => [
        b.invoice_number,
        formatDateTime(b.created_at),
        b.customer_name || 'Walk-in Customer',
        b.customer_phone || '-',
        b.customer_gstin || '-',
        b.total_quantity,
        Number(b.subtotal.toFixed(2)),
        Number(b.total_discount.toFixed(2)),
        Number(b.taxable_amount.toFixed(2)),
        Number(b.cgst_total.toFixed(2)),
        Number(b.sgst_total.toFixed(2)),
        Number(b.igst_total.toFixed(2)),
        Number(b.total_gst.toFixed(2)),
        Number(b.round_off.toFixed(2)),
        Number(b.grand_total.toFixed(2)),
        b.payment_method.toUpperCase(),
        Number(b.amount_paid.toFixed(2)),
        Number(b.balance_due.toFixed(2)),
        b.payment_status.toUpperCase(),
      ]),
    ];

    const invoiceWs = XLSX.utils.aoa_to_sheet(invoiceRows);
    invoiceWs['!cols'] = [
      { wch: 18 },
      { wch: 20 },
      { wch: 24 },
      { wch: 16 },
      { wch: 18 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, invoiceWs, 'Invoice Register');

    const filename = `StockFlow_Sales_Report_${sanitizeFilename(shop.name)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Product Performance & Margin Report.
   */
  exportProductReport(data: ProductReportData, shop: Shop, dateRangeLabel: string) {
    const wb = XLSX.utils.book_new();

    const summaryRows = [
      ['STOCKFLOW PRODUCT PERFORMANCE & PROFITABILITY REPORT'],
      ['Store Name:', shop.name || 'StockFlow Store'],
      ['Report Period:', dateRangeLabel],
      ['Generated On:', formatDateTime(new Date())],
      [],
      ['SUMMARY'],
      ['Total Products Sold:', data.summary.totalProductsSold],
      ['Total Units Sold:', data.summary.totalUnitsSold],
      ['Total Sales Revenue:', Number(data.summary.totalRevenue.toFixed(2))],
      ['Cost of Goods Sold (COGS):', Number(data.summary.totalCostOfGoodsSold.toFixed(2))],
      ['Gross Profit:', Number(data.summary.totalGrossProfit.toFixed(2))],
      ['Overall Profit Margin (%):', Number(data.summary.overallProfitMargin.toFixed(2))],
      [],
      ['PRODUCT BREAKDOWN'],
      [
        'Product Name',
        'SKU',
        'Category',
        'Current Stock',
        'Cost Price',
        'Selling Price',
        'Units Sold',
        'Sales Revenue',
        'Discounts Given',
        'Tax Collected',
        'Cost of Goods Sold (COGS)',
        'Gross Profit',
        'Profit Margin (%)',
        'Invoices Count',
      ],
      ...data.products.map((p) => [
        p.productName,
        p.sku || '-',
        p.categoryName,
        p.currentStock,
        Number(p.purchasePrice.toFixed(2)),
        Number(p.sellingPrice.toFixed(2)),
        p.unitsSold,
        Number(p.totalRevenue.toFixed(2)),
        Number(p.totalDiscountGiven.toFixed(2)),
        Number(p.totalTaxCollected.toFixed(2)),
        Number(p.costOfGoodsSold.toFixed(2)),
        Number(p.grossProfit.toFixed(2)),
        Number(p.profitMarginPercent.toFixed(2)),
        p.totalBillsPresentIn,
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(summaryRows);
    ws['!cols'] = [
      { wch: 30 },
      { wch: 16 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 20 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Product Performance');

    const filename = `StockFlow_Product_Report_${sanitizeFilename(shop.name)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Category Sales Report.
   */
  exportCategoryReport(data: CategoryReportData, shop: Shop, dateRangeLabel: string) {
    const wb = XLSX.utils.book_new();

    const categorySummaryRows = [
      ['STOCKFLOW CATEGORY SALES & DISTRIBUTION REPORT'],
      ['Store Name:', shop.name || 'StockFlow Store'],
      ['Report Period:', dateRangeLabel],
      ['Generated On:', formatDateTime(new Date())],
      [],
      ['Total Categories:', data.summary.totalCategories],
      ['Active Categories With Sales:', data.summary.activeCategoriesWithSales],
      ['Total Revenue:', Number(data.summary.totalRevenue.toFixed(2))],
      ['Total Units Sold:', data.summary.totalUnitsSold],
      [],
      ['CATEGORY PERFORMANCE'],
      [
        'Category Name',
        'Products Count',
        'Current Stock Units',
        'Inventory Cost Value',
        'Inventory Retail Value',
        'Units Sold',
        'Sales Revenue',
        'Gross Profit',
        'Sales Share (%)',
      ],
      ...data.categories.map((c) => [
        c.categoryName,
        c.totalProductsCount,
        c.currentStockUnits,
        Number(c.inventoryCostValue.toFixed(2)),
        Number(c.inventoryRetailValue.toFixed(2)),
        c.unitsSold,
        Number(c.totalRevenue.toFixed(2)),
        Number(c.totalGrossProfit.toFixed(2)),
        Number(c.revenuePercentage.toFixed(2)),
      ]),
    ];

    const catWs = XLSX.utils.aoa_to_sheet(categorySummaryRows);
    catWs['!cols'] = [
      { wch: 24 },
      { wch: 16 },
      { wch: 18 },
      { wch: 20 },
      { wch: 20 },
      { wch: 14 },
      { wch: 18 },
      { wch: 18 },
      { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, catWs, 'Category Performance');

    // Sheet 2: Products grouped by category
    const detailRows = [
      ['Category Name', 'Product Name', 'SKU', 'Current Stock', 'Units Sold (Period)', 'Revenue (Period)'],
    ];

    for (const cat of data.categories) {
      for (const p of cat.products) {
        detailRows.push([
          cat.categoryName,
          p.name,
          p.sku || '-',
          p.currentStock as any,
          p.unitsSold as any,
          Number(p.revenue.toFixed(2)) as any,
        ]);
      }
    }

    const detailWs = XLSX.utils.aoa_to_sheet(detailRows);
    detailWs['!cols'] = [
      { wch: 22 },
      { wch: 30 },
      { wch: 16 },
      { wch: 14 },
      { wch: 18 },
      { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, detailWs, 'Category Products');

    const filename = `StockFlow_Category_Report_${sanitizeFilename(shop.name)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export GST / Tax GSTR-1 Compliant Report.
   */
  exportGstReport(data: GstReportData, shop: Shop, dateRangeLabel: string) {
    const wb = XLSX.utils.book_new();

    // Sheet 1: GST Slab Breakdown
    const slabRows = [
      ['STOCKFLOW GST / TAX COMPLIANCE REPORT (GSTR-1 SUMMARY)'],
      ['Store Name:', shop.name || 'StockFlow Store'],
      ['GSTIN:', shop.gstin || '-'],
      ['Report Period:', dateRangeLabel],
      ['Generated On:', formatDateTime(new Date())],
      [],
      ['TAX LIABILITY SUMMARY'],
      ['Total Taxable Sales:', Number(data.summary.totalTaxableAmount.toFixed(2))],
      ['Total CGST:', Number(data.summary.totalCgst.toFixed(2))],
      ['Total SGST:', Number(data.summary.totalSgst.toFixed(2))],
      ['Total IGST:', Number(data.summary.totalIgst.toFixed(2))],
      ['Total Tax Liability:', Number(data.summary.totalTaxLiability.toFixed(2))],
      ['Total Gross Invoiced (Inc. Tax):', Number(data.summary.totalGrossInvoiced.toFixed(2))],
      ['Total Invoices with GST:', data.summary.totalInvoicesWithGst],
      [],
      ['GST RATE SLABS BREAKDOWN'],
      ['GST Rate (%)', 'Taxable Amount', 'CGST Amount', 'SGST Amount', 'IGST Amount', 'Total Tax', 'Total Invoiced Value', 'Items Count', 'Invoices Count'],
      ...data.slabs.map((s) => [
        `${s.gstRate}%`,
        Number(s.taxableAmount.toFixed(2)),
        Number(s.cgstAmount.toFixed(2)),
        Number(s.sgstAmount.toFixed(2)),
        Number(s.igstAmount.toFixed(2)),
        Number(s.totalTax.toFixed(2)),
        Number(s.totalInvoiceValue.toFixed(2)),
        s.itemCount,
        s.billCount,
      ]),
    ];

    const slabWs = XLSX.utils.aoa_to_sheet(slabRows);
    slabWs['!cols'] = [
      { wch: 16 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 20 },
      { wch: 14 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, slabWs, 'GST Slabs Summary');

    // Sheet 2: Invoice Tax Details
    const invoiceTaxRows = [
      ['Invoice Number', 'Date', 'Customer Name', 'Customer GSTIN', 'Taxable Amount', 'CGST', 'SGST', 'IGST', 'Total GST', 'Grand Total', 'GST Rates', 'Status'],
      ...data.invoices.map((inv) => [
        inv.invoiceNumber,
        formatDateTime(inv.date),
        inv.customerName,
        inv.customerGstin,
        Number(inv.taxableAmount.toFixed(2)),
        Number(inv.cgstTotal.toFixed(2)),
        Number(inv.sgstTotal.toFixed(2)),
        Number(inv.igstTotal.toFixed(2)),
        Number(inv.totalTax.toFixed(2)),
        Number(inv.grandTotal.toFixed(2)),
        inv.gstSlabsIncluded.map((r) => `${r}%`).join(', ') || '0%',
        inv.paymentStatus.toUpperCase(),
      ]),
    ];

    const invoiceTaxWs = XLSX.utils.aoa_to_sheet(invoiceTaxRows);
    invoiceTaxWs['!cols'] = [
      { wch: 18 },
      { wch: 20 },
      { wch: 24 },
      { wch: 18 },
      { wch: 16 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, invoiceTaxWs, 'Invoice Tax Register');

    const filename = `StockFlow_GST_Report_${sanitizeFilename(shop.name)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Inventory Valuation & Health Report.
   */
  exportInventoryReport(data: InventoryValuationData, shop: Shop) {
    const wb = XLSX.utils.book_new();

    const summaryRows = [
      ['STOCKFLOW INVENTORY VALUATION & STOCK HEALTH REPORT'],
      ['Store Name:', shop.name || 'StockFlow Store'],
      ['Generated On:', formatDateTime(new Date())],
      [],
      ['VALUATION SUMMARY'],
      ['Total Products in Catalog:', data.summary.totalProducts],
      ['Total Stock Units on Hand:', data.summary.totalUnitsInStock],
      ['Total Inventory Cost Value:', Number(data.summary.totalCostValue.toFixed(2))],
      ['Total Inventory Retail Value:', Number(data.summary.totalRetailValue.toFixed(2))],
      ['Potential Gross Profit:', Number(data.summary.potentialGrossProfit.toFixed(2))],
      ['Potential Gross Margin (%):', Number(data.summary.potentialGrossMarginPercent.toFixed(2))],
      ['In-Stock Items:', data.summary.inStockCount],
      ['Low Stock Alert Items:', data.summary.lowStockCount],
      ['Out of Stock Items:', data.summary.outOfStockCount],
      ['Expiring Soon (within 30 days):', data.summary.expiringSoonCount],
      ['Expired Items:', data.summary.expiredCount],
      [],
      ['CATEGORY VALUATION BREAKDOWN'],
      ['Category Name', 'Product Count', 'Stock Units', 'Cost Value', 'Retail Value', 'Share of Inventory (%)'],
      ...data.categoryValuation.map((c) => [
        c.categoryName,
        c.productCount,
        c.stockUnits,
        Number(c.costValue.toFixed(2)),
        Number(c.retailValue.toFixed(2)),
        Number(c.sharePercent.toFixed(2)),
      ]),
    ];

    const sumWs = XLSX.utils.aoa_to_sheet(summaryRows);
    sumWs['!cols'] = [
      { wch: 30 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, sumWs, 'Valuation Summary');

    // Sheet 2: Complete Products List (Useful as template / audit)
    const productRows = [
      [
        'Product Name',
        'SKU',
        'Barcode',
        'Category',
        'Supplier',
        'HSN Code',
        'Purchase Price',
        'Selling Price',
        'MRP',
        'GST %',
        'Current Stock',
        'Unit',
        'Min Stock Level',
        'Stock Cost Value',
        'Stock Retail Value',
        'Expiry Date',
        'Batch Number',
        'Shelf Location',
      ],
      ...data.allProducts.map((p) => [
        p.name,
        p.sku || '-',
        p.barcode || '-',
        p.category?.name || 'Uncategorized',
        p.supplier?.name || '-',
        p.hsn_code || '-',
        Number(p.purchase_price.toFixed(2)),
        Number(p.selling_price.toFixed(2)),
        Number(p.mrp.toFixed(2)),
        p.gst_percent,
        p.stock_quantity,
        p.unit,
        p.min_stock_level,
        Number((p.stock_quantity * p.purchase_price).toFixed(2)),
        Number((p.stock_quantity * p.selling_price).toFixed(2)),
        p.expiry_date ? formatDate(p.expiry_date) : '-',
        p.batch_number || '-',
        p.shelf_location || '-',
      ]),
    ];

    const prodWs = XLSX.utils.aoa_to_sheet(productRows);
    prodWs['!cols'] = [
      { wch: 30 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
      { wch: 20 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 10 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, prodWs, 'All Products');

    const filename = `StockFlow_Inventory_Report_${sanitizeFilename(shop.name)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Inventory Movement Ledger.
   */
  exportInventoryMovements(data: InventoryMovementData, shop: Shop, dateRangeLabel: string) {
    const wb = XLSX.utils.book_new();

    const movementRows = [
      ['STOCKFLOW INVENTORY MOVEMENT AUDIT TRAIL'],
      ['Store Name:', shop.name || 'StockFlow Store'],
      ['Report Period:', dateRangeLabel],
      ['Generated On:', formatDateTime(new Date())],
      [],
      ['MOVEMENT SUMMARY'],
      ['Total Stock Inflow (Units):', data.summary.totalStockIn],
      ['Total Stock Outflow (Units):', data.summary.totalStockOut],
      ['Net Quantity Change (Units):', data.summary.netStockChange],
      [],
      ['Transaction Date & Time', 'Product Name', 'Transaction Type', 'Qty Change', 'Before Qty', 'After Qty', 'Reason / Reference'],
      ...data.transactions.map((tx) => [
        formatDateTime(tx.created_at),
        tx.product_name,
        tx.transaction_type.replace(/_/g, ' ').toUpperCase(),
        tx.quantity_change > 0 ? `+${tx.quantity_change}` : tx.quantity_change,
        tx.previous_quantity,
        tx.new_quantity,
        tx.reason || tx.reference_id || '-',
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(movementRows);
    ws['!cols'] = [
      { wch: 22 },
      { wch: 32 },
      { wch: 24 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 28 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Stock Movements');

    const filename = `StockFlow_Inventory_Movements_${sanitizeFilename(shop.name)}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Products from Inventory page (formatted template-ready for Phase 8).
   */
  exportProductsCatalog(products: Product[], shop: Shop, categoryNameFilter?: string) {
    const wb = XLSX.utils.book_new();

    const rows = [
      [
        'Product Name',
        'SKU',
        'Barcode',
        'Category',
        'Supplier',
        'HSN Code',
        'Purchase Price',
        'Selling Price',
        'MRP',
        'GST %',
        'Current Stock',
        'Unit',
        'Min Stock Level',
        'Expiry Date',
        'Batch Number',
        'Shelf Location',
        'Status',
      ],
      ...products.map((p) => [
        p.name,
        p.sku || '',
        p.barcode || '',
        p.category?.name || '',
        p.supplier?.name || '',
        p.hsn_code || '',
        p.purchase_price,
        p.selling_price,
        p.mrp,
        p.gst_percent,
        p.stock_quantity,
        p.unit,
        p.min_stock_level,
        p.expiry_date || '',
        p.batch_number || '',
        p.shelf_location || '',
        p.stock_quantity === 0 ? 'Out of Stock' : p.stock_quantity <= p.min_stock_level ? 'Low Stock' : 'In Stock',
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 30 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
      { wch: 20 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 10 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ];

    const sheetName = categoryNameFilter ? categoryNameFilter.slice(0, 30) : 'Products';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const suffix = categoryNameFilter ? `_${sanitizeFilename(categoryNameFilter)}` : '';
    const filename = `StockFlow_Products${suffix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Categories catalog.
   */
  exportCategories(categories: (Category & { product_count?: number })[], shop: Shop) {
    const wb = XLSX.utils.book_new();

    const rows = [
      ['Category Name', 'Description', 'Color Hex', 'Total Products Count', 'Created Date'],
      ...categories.map((c) => [
        c.name,
        c.description || '-',
        c.color || '#3b82f6',
        c.product_count || 0,
        formatDate(c.created_at),
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 24 }, { wch: 32 }, { wch: 14 }, { wch: 20 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Categories');

    const filename = `StockFlow_Categories_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Suppliers list.
   */
  exportSuppliers(suppliers: (Supplier & { product_count?: number })[], shop: Shop) {
    const wb = XLSX.utils.book_new();

    const rows = [
      ['Supplier Name', 'Contact Person', 'Phone', 'Email', 'GSTIN', 'Address', 'Associated Products Count', 'Notes'],
      ...suppliers.map((s) => [
        s.name,
        s.contact_person || '-',
        s.phone || '-',
        s.email || '-',
        s.gstin || '-',
        s.address || '-',
        s.product_count || 0,
        s.notes || '-',
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 26 },
      { wch: 20 },
      { wch: 16 },
      { wch: 24 },
      { wch: 18 },
      { wch: 30 },
      { wch: 24 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Suppliers');

    const filename = `StockFlow_Suppliers_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Customers list.
   */
  exportCustomers(customers: Customer[], shop: Shop) {
    const wb = XLSX.utils.book_new();

    const rows = [
      ['Customer Name', 'Phone', 'Email', 'GSTIN', 'Address', 'Total Bills Count', 'Total Spent', 'Notes'],
      ...customers.map((c) => [
        c.name,
        c.phone || '-',
        c.email || '-',
        c.gstin || '-',
        c.address || '-',
        c.total_bills || 0,
        Number((c.total_spent || 0).toFixed(2)),
        c.notes || '-',
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 24 },
      { wch: 16 },
      { wch: 24 },
      { wch: 18 },
      { wch: 30 },
      { wch: 18 },
      { wch: 16 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Customers');

    const filename = `StockFlow_Customers_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  /**
   * Export Bills register.
   */
  exportBillsList(bills: Bill[], shop: Shop, dateRangeLabel?: string) {
    const wb = XLSX.utils.book_new();

    const rows = [
      [
        'Invoice Number',
        'Date & Time',
        'Customer Name',
        'Customer Phone',
        'Customer GSTIN',
        'Total Items (Qty)',
        'Subtotal',
        'Discount',
        'Taxable Amount',
        'CGST',
        'SGST',
        'IGST',
        'Total GST',
        'Round Off',
        'Grand Total',
        'Payment Method',
        'Amount Paid',
        'Balance Due',
        'Payment Status',
      ],
      ...bills.map((b) => [
        b.invoice_number,
        formatDateTime(b.created_at),
        b.customer_name || 'Walk-in Customer',
        b.customer_phone || '-',
        b.customer_gstin || '-',
        b.total_quantity,
        Number(b.subtotal.toFixed(2)),
        Number(b.total_discount.toFixed(2)),
        Number(b.taxable_amount.toFixed(2)),
        Number(b.cgst_total.toFixed(2)),
        Number(b.sgst_total.toFixed(2)),
        Number(b.igst_total.toFixed(2)),
        Number(b.total_gst.toFixed(2)),
        Number(b.round_off.toFixed(2)),
        Number(b.grand_total.toFixed(2)),
        b.payment_method.toUpperCase(),
        Number(b.amount_paid.toFixed(2)),
        Number(b.balance_due.toFixed(2)),
        b.payment_status.toUpperCase(),
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 18 },
      { wch: 20 },
      { wch: 24 },
      { wch: 16 },
      { wch: 18 },
      { wch: 16 },
      { wch: 14 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Bills History');

    const filename = `StockFlow_Bills_${new Date().toISOString().slice(0, 10)}.xlsx`;
    saveExcelWorkbook(wb, filename);
  },

  // Aliases for unified feature consumption across UI modules
  exportProductsList(products: Product[], shop: Shop) {
    return this.exportProductsCatalog(products, shop);
  },

  exportCategoriesList(categories: (Category & { product_count?: number })[], shop: Shop) {
    return this.exportCategories(categories, shop);
  },

  exportSuppliersList(suppliers: (Supplier & { product_count?: number })[], shop: Shop) {
    return this.exportSuppliers(suppliers, shop);
  },

  exportCustomersList(customers: Customer[], shop: Shop) {
    return this.exportCustomers(customers, shop);
  },

  exportInventoryValuation(data: InventoryValuationData, shop: Shop) {
    return this.exportInventoryReport(data, shop);
  },
};
