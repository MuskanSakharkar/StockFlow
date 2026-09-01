import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
import { filesystemService } from '../platform';

async function saveReportPdf(doc: jsPDF, filename: string): Promise<void> {
  const blob = doc.output('blob');
  await filesystemService.saveFile({
    fileName: filename,
    blob,
    mimeType: 'application/pdf',
  });
}

function formatPdfCurrency(amount: number | null | undefined, symbol: string = 'Rs.'): string {
  const val = typeof amount === 'number' && !isNaN(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
  const cleanSymbol = symbol ? (symbol === '₹' ? 'Rs. ' : `${symbol} `) : 'Rs. ';
  return `${cleanSymbol}${formatted}`;
}

function initPdfDocument(orientation: 'portrait' | 'landscape' = 'portrait'): jsPDF {
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  return doc;
}

function renderReportHeader(
  doc: jsPDF,
  shop: Shop,
  reportTitle: string,
  dateRangeLabel: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let currentY = margin;

  let leftMargin = margin;
  let availableWidth = pageWidth - margin * 2 - 80;
  let hasLogo = false;

  if (shop.logo_url) {
    try {
      const logoWidth = 16;
      const logoHeight = 12;
      const isJpg =
        shop.logo_url.includes('image/jpeg') ||
        shop.logo_url.includes('image/jpg') ||
        shop.logo_url.endsWith('.jpg') ||
        shop.logo_url.endsWith('.jpeg');
      const format = isJpg ? 'JPEG' : 'PNG';
      doc.addImage(shop.logo_url, format, margin, currentY + 1, logoWidth, logoHeight, undefined, 'FAST');
      leftMargin = margin + logoWidth + 3.5;
      availableWidth -= (logoWidth + 3.5);
      hasLogo = true;
    } catch (err) {
      console.warn('Could not embed shop logo in report PDF:', err);
      leftMargin = margin;
      hasLogo = false;
    }
  }

  // Shop Name & Details (Left)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42); // slate-900
  const shopName = shop.name || 'StockFlow Store';
  doc.text(shopName, leftMargin, currentY + 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // slate-600
  let detailsY = currentY + 7.5;

  const detailsList: string[] = [];
  if (shop.address) detailsList.push(shop.address);
  if (shop.phone) detailsList.push(`Phone: ${shop.phone}`);
  if (shop.gstin) detailsList.push(`GSTIN: ${shop.gstin}`);

  if (detailsList.length > 0) {
    const splitDetails = doc.splitTextToSize(detailsList.join(' | '), availableWidth);
    doc.text(splitDetails, leftMargin, detailsY);
    detailsY += splitDetails.length * 3.8;
  }

  if (hasLogo) {
    detailsY = Math.max(detailsY, currentY + 15);
  }

  // Report Title & Meta (Right)
  const rightX = pageWidth - margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(37, 99, 235); // blue-600
  doc.text(reportTitle.toUpperCase(), rightX, currentY + 3, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Period: ${dateRangeLabel}`, rightX, currentY + 8, { align: 'right' });
  doc.text(`Generated: ${formatDateTime(new Date())}`, rightX, currentY + 12, { align: 'right' });

  currentY = Math.max(detailsY + 3, currentY + 16);

  // Decorative divider
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.4);
  doc.line(margin, currentY, pageWidth - margin, currentY);

  return currentY + 4;
}

function addPageFooters(doc: jsPDF, shop: Shop) {
  const pageCount = (doc.internal as any).pages.length - 1;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // slate-400

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);

    doc.text(
      `StockFlow Business Cloud • ${shop.name || 'Store'}`,
      margin,
      pageHeight - 6
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 6,
      { align: 'right' }
    );
  }
}

export const reportPdfGenerator = {
  /**
   * Generates A4 Landscape Sales Performance & Invoice Register PDF.
   */
  generateSalesReportPdf(data: SalesReportData, shop: Shop, dateRangeLabel: string) {
    const doc = initPdfDocument('landscape');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'Sales & Revenue Report', dateRangeLabel, 'landscape');

    const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
    const margin = 14;

    // KPI Summary Grid (4 columns)
    const kpiBoxWidth = (pageWidth - margin * 2 - 9) / 4;
    const kpiBoxHeight = 16;

    const kpiCards = [
      { label: 'Total Gross Sales', value: formatPdfCurrency(data.kpis.totalGrossSales, currency), color: [37, 99, 235] },
      { label: 'Net Sales (After Disc.)', value: formatPdfCurrency(data.kpis.totalNetSales, currency), color: [16, 185, 129] },
      { label: 'Total Tax Collected', value: formatPdfCurrency(data.kpis.totalGst, currency), color: [139, 92, 246] },
      { label: 'Total Invoices', value: `${data.kpis.totalInvoices} Bills (${data.kpis.totalItemsSold} Items)`, color: [71, 85, 105] },
    ];

    kpiCards.forEach((kpi, idx) => {
      const x = margin + idx * (kpiBoxWidth + 3);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, currentY, kpiBoxWidth, kpiBoxHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label, x + 3.5, currentY + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
      doc.text(kpi.value, x + 3.5, currentY + 11.5);
    });

    currentY += kpiBoxHeight + 6;

    // Invoices Table
    const tableBody = data.bills.map((b, i) => [
      (i + 1).toString(),
      b.invoice_number,
      formatDate(b.created_at),
      b.customer_name || 'Walk-in',
      b.total_quantity.toString(),
      formatPdfCurrency(b.subtotal, currency),
      formatPdfCurrency(b.total_discount, currency),
      formatPdfCurrency(b.total_gst, currency),
      formatPdfCurrency(b.grand_total, currency),
      b.payment_method.toUpperCase(),
      b.payment_status.toUpperCase(),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Invoice No', 'Date', 'Customer', 'Qty', 'Subtotal', 'Discount', 'GST', 'Grand Total', 'Method', 'Status']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 28 },
        2: { cellWidth: 22 },
        3: { cellWidth: 42 },
        4: { halign: 'center', cellWidth: 12 },
        5: { halign: 'right', cellWidth: 26 },
        6: { halign: 'right', cellWidth: 22 },
        7: { halign: 'right', cellWidth: 24 },
        8: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
        9: { halign: 'center', cellWidth: 20 },
        10: { halign: 'center', cellWidth: 24 },
      },
      margin: { left: margin, right: margin, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Sales_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Product Performance & Margin Report PDF.
   */
  generateProductReportPdf(data: ProductReportData, shop: Shop, dateRangeLabel: string) {
    const doc = initPdfDocument('landscape');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'Product Profitability Report', dateRangeLabel, 'landscape');

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;

    // Summary cards
    const kpiBoxWidth = (pageWidth - margin * 2 - 9) / 4;
    const kpiBoxHeight = 16;

    const cards = [
      { label: 'Total Revenue', value: formatPdfCurrency(data.summary.totalRevenue, currency), color: [37, 99, 235] },
      { label: 'Cost of Goods (COGS)', value: formatPdfCurrency(data.summary.totalCostOfGoodsSold, currency), color: [225, 29, 72] },
      { label: 'Gross Profit', value: formatPdfCurrency(data.summary.totalGrossProfit, currency), color: [16, 185, 129] },
      { label: 'Profit Margin', value: `${data.summary.overallProfitMargin.toFixed(1)}% (${data.summary.totalUnitsSold} units)`, color: [71, 85, 105] },
    ];

    cards.forEach((kpi, idx) => {
      const x = margin + idx * (kpiBoxWidth + 3);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, currentY, kpiBoxWidth, kpiBoxHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label, x + 3.5, currentY + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
      doc.text(kpi.value, x + 3.5, currentY + 11.5);
    });

    currentY += kpiBoxHeight + 6;

    const tableBody = data.products.map((p, i) => [
      (i + 1).toString(),
      p.productName,
      p.sku || '-',
      p.categoryName,
      p.currentStock.toString(),
      formatPdfCurrency(p.purchasePrice, currency),
      formatPdfCurrency(p.sellingPrice, currency),
      p.unitsSold.toString(),
      formatPdfCurrency(p.totalRevenue, currency),
      formatPdfCurrency(p.grossProfit, currency),
      `${p.profitMarginPercent.toFixed(1)}%`,
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Product Name', 'SKU', 'Category', 'Stock', 'Cost Price', 'Sell Price', 'Sold', 'Revenue', 'Gross Profit', 'Margin %']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 50 },
        2: { cellWidth: 22 },
        3: { cellWidth: 26 },
        4: { halign: 'center', cellWidth: 14 },
        5: { halign: 'right', cellWidth: 22 },
        6: { halign: 'right', cellWidth: 22 },
        7: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
        8: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
        9: { halign: 'right', cellWidth: 28 },
        10: { halign: 'center', fontStyle: 'bold', cellWidth: 20 },
      },
      margin: { left: margin, right: margin, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Product_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Category Sales Report PDF.
   */
  generateCategoryReportPdf(data: CategoryReportData, shop: Shop, dateRangeLabel: string) {
    const doc = initPdfDocument('portrait');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'Category Performance Report', dateRangeLabel, 'portrait');

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;

    const tableBody = data.categories.map((c, i) => [
      (i + 1).toString(),
      c.categoryName,
      c.totalProductsCount.toString(),
      c.currentStockUnits.toString(),
      formatPdfCurrency(c.inventoryRetailValue, currency),
      c.unitsSold.toString(),
      formatPdfCurrency(c.totalRevenue, currency),
      `${c.revenuePercentage.toFixed(1)}%`,
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Category Name', 'Products', 'Stock Units', 'Stock Value', 'Units Sold', 'Revenue', 'Share %']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 42 },
        2: { halign: 'center', cellWidth: 18 },
        3: { halign: 'center', cellWidth: 20 },
        4: { halign: 'right', cellWidth: 28 },
        5: { halign: 'center', cellWidth: 20 },
        6: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
        7: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      },
      margin: { left: margin, right: margin, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Category_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Landscape GSTR-1 GST & Tax Liability Report PDF.
   */
  generateGstReportPdf(data: GstReportData, shop: Shop, dateRangeLabel: string) {
    const doc = initPdfDocument('landscape');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'GST Tax Compliance Report (GSTR-1)', dateRangeLabel, 'landscape');

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;

    // Slabs Summary Section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('GST Rate Slab Summary', margin, currentY + 3);
    currentY += 5;

    const slabBody = data.slabs.map((s) => [
      `${s.gstRate}%`,
      formatPdfCurrency(s.taxableAmount, currency),
      formatPdfCurrency(s.cgstAmount, currency),
      formatPdfCurrency(s.sgstAmount, currency),
      formatPdfCurrency(s.igstAmount, currency),
      formatPdfCurrency(s.totalTax, currency),
      formatPdfCurrency(s.totalInvoiceValue, currency),
      s.billCount.toString(),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Rate Slab', 'Taxable Turnover', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Total Invoiced', 'Bills Count']],
      body: slabBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
        1: { halign: 'right', cellWidth: 38 },
        2: { halign: 'right', cellWidth: 32 },
        3: { halign: 'right', cellWidth: 32 },
        4: { halign: 'right', cellWidth: 32 },
        5: { halign: 'right', fontStyle: 'bold', cellWidth: 38 },
        6: { halign: 'right', fontStyle: 'bold', cellWidth: 42 },
        7: { halign: 'center', cellWidth: 24 },
      },
      margin: { left: margin, right: margin },
    });

    currentY = (doc as any).lastAutoTable.finalY + 8;

    // Invoices register
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('Invoice Tax Register', margin, currentY + 3);
    currentY += 5;

    const invBody = data.invoices.map((inv, idx) => [
      (idx + 1).toString(),
      inv.invoiceNumber,
      formatDate(inv.date),
      inv.customerName,
      inv.customerGstin,
      formatPdfCurrency(inv.taxableAmount, currency),
      formatPdfCurrency(inv.cgstTotal, currency),
      formatPdfCurrency(inv.sgstTotal, currency),
      formatPdfCurrency(inv.totalTax, currency),
      formatPdfCurrency(inv.grandTotal, currency),
      inv.gstSlabsIncluded.map((r) => `${r}%`).join(',') || '0%',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Invoice No', 'Date', 'Customer', 'GSTIN', 'Taxable', 'CGST', 'SGST', 'Total GST', 'Grand Total', 'Slabs']],
      body: invBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7,
        cellPadding: 1.8,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 26 },
        2: { cellWidth: 20 },
        3: { cellWidth: 38 },
        4: { cellWidth: 30 },
        5: { halign: 'right', cellWidth: 26 },
        6: { halign: 'right', cellWidth: 22 },
        7: { halign: 'right', cellWidth: 22 },
        8: { halign: 'right', fontStyle: 'bold', cellWidth: 26 },
        9: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
        10: { halign: 'center', cellWidth: 16 },
      },
      margin: { left: margin, right: margin, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_GST_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Landscape Inventory Valuation & Health Report PDF.
   */
  generateInventoryReportPdf(data: InventoryValuationData, shop: Shop) {
    const doc = initPdfDocument('landscape');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'Inventory Valuation Report', 'Current Stock Level', 'landscape');

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;

    const cards = [
      { label: 'Total Stock Units', value: `${data.summary.totalUnitsInStock} Units in Stock`, color: [71, 85, 105] },
      { label: 'Cost Valuation (Purchase)', value: formatPdfCurrency(data.summary.totalCostValue, currency), color: [37, 99, 235] },
      { label: 'Retail Valuation (Selling)', value: formatPdfCurrency(data.summary.totalRetailValue, currency), color: [16, 185, 129] },
      { label: 'Potential Gross Profit', value: `${formatPdfCurrency(data.summary.potentialGrossProfit, currency)} (${data.summary.potentialGrossMarginPercent.toFixed(1)}%)`, color: [139, 92, 246] },
    ];

    const kpiBoxWidth = (pageWidth - margin * 2 - 9) / 4;
    const kpiBoxHeight = 16;

    cards.forEach((kpi, idx) => {
      const x = margin + idx * (kpiBoxWidth + 3);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, currentY, kpiBoxWidth, kpiBoxHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label, x + 3.5, currentY + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
      doc.text(kpi.value, x + 3.5, currentY + 11.5);
    });

    currentY += kpiBoxHeight + 6;

    const tableBody = data.allProducts.map((p, i) => [
      (i + 1).toString(),
      p.name,
      p.sku || '-',
      p.category?.name || 'Uncategorized',
      p.stock_quantity.toString(),
      p.unit,
      formatPdfCurrency(p.purchase_price, currency),
      formatPdfCurrency(p.selling_price, currency),
      formatPdfCurrency(p.stock_quantity * p.purchase_price, currency),
      formatPdfCurrency(p.stock_quantity * p.selling_price, currency),
      p.stock_quantity === 0 ? 'Out of Stock' : p.stock_quantity <= p.min_stock_level ? 'Low Stock' : 'In Stock',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Product Name', 'SKU', 'Category', 'Stock', 'Unit', 'Cost Price', 'Sell Price', 'Cost Value', 'Retail Value', 'Health']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 50 },
        2: { cellWidth: 22 },
        3: { cellWidth: 26 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 14 },
        5: { halign: 'center', cellWidth: 12 },
        6: { halign: 'right', cellWidth: 22 },
        7: { halign: 'right', cellWidth: 22 },
        8: { halign: 'right', cellWidth: 28 },
        9: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
        10: { halign: 'center', cellWidth: 24 },
      },
      margin: { left: margin, right: margin, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Inventory_Valuation_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Landscape Stock Movement Ledger PDF.
   */
  generateInventoryMovementsPdf(data: InventoryMovementData, shop: Shop, dateRangeLabel: string) {
    const doc = initPdfDocument('portrait');
    let currentY = renderReportHeader(doc, shop, 'Inventory Movement Audit', dateRangeLabel, 'portrait');

    const tableBody = data.transactions.map((tx, i) => [
      (i + 1).toString(),
      formatDateTime(tx.created_at),
      tx.product_name,
      tx.transaction_type.replace(/_/g, ' ').toUpperCase(),
      tx.quantity_change > 0 ? `+${tx.quantity_change}` : tx.quantity_change.toString(),
      tx.previous_quantity.toString(),
      tx.new_quantity.toString(),
      tx.reason || '-',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Date & Time', 'Product', 'Type', 'Change', 'Before', 'After', 'Reason']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
        textColor: [51, 65, 85],
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { cellWidth: 32 },
        2: { fontStyle: 'bold', cellWidth: 42 },
        3: { cellWidth: 26 },
        4: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
        5: { halign: 'center', cellWidth: 14 },
        6: { halign: 'center', cellWidth: 14 },
        7: { cellWidth: 30 },
      },
      margin: { left: 14, right: 14, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Movements_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Landscape Suppliers List PDF.
   */
  generateSuppliersPdf(suppliers: (Supplier & { product_count?: number })[], shop: Shop) {
    const doc = initPdfDocument('portrait');
    let currentY = renderReportHeader(doc, shop, 'Suppliers & Vendors Directory', 'Master List', 'portrait');

    const tableBody = suppliers.map((s, i) => [
      (i + 1).toString(),
      s.name,
      s.contact_person || '-',
      s.phone || '-',
      s.email || '-',
      s.gstin || '-',
      (s.product_count || 0).toString(),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Supplier Name', 'Contact Person', 'Phone', 'Email', 'GSTIN', 'Products']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.2,
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 40 },
        2: { cellWidth: 32 },
        3: { cellWidth: 26 },
        4: { cellWidth: 36 },
        5: { cellWidth: 26 },
        6: { halign: 'center', cellWidth: 14 },
      },
      margin: { left: 14, right: 14, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Suppliers_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Landscape Customers List PDF.
   */
  generateCustomersPdf(customers: Customer[], shop: Shop) {
    const doc = initPdfDocument('portrait');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'Customers Directory & Sales', 'Master List', 'portrait');

    const tableBody = customers.map((c, i) => [
      (i + 1).toString(),
      c.name,
      c.phone || '-',
      c.email || '-',
      c.gstin || '-',
      (c.total_bills || 0).toString(),
      formatPdfCurrency(c.total_spent || 0, currency),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Customer Name', 'Phone', 'Email', 'GSTIN', 'Total Bills', 'Total Spent']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.2,
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 42 },
        2: { cellWidth: 28 },
        3: { cellWidth: 38 },
        4: { cellWidth: 26 },
        5: { halign: 'center', cellWidth: 18 },
        6: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
      },
      margin: { left: 14, right: 14, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Customers_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Landscape Bills List PDF.
   */
  generateBillsListPdf(bills: Bill[], shop: Shop, dateRangeLabel: string = 'All Bills') {
    const doc = initPdfDocument('landscape');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(doc, shop, 'Invoices & Bills Register', dateRangeLabel, 'landscape');

    const tableBody = bills.map((b, i) => [
      (i + 1).toString(),
      b.invoice_number,
      formatDateTime(b.created_at),
      b.customer_name || 'Walk-in',
      b.total_quantity.toString(),
      formatPdfCurrency(b.taxable_amount, currency),
      formatPdfCurrency(b.total_gst, currency),
      formatPdfCurrency(b.grand_total, currency),
      b.payment_method.toUpperCase(),
      b.payment_status.toUpperCase(),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Invoice No', 'Date & Time', 'Customer', 'Qty', 'Taxable', 'GST', 'Grand Total', 'Method', 'Status']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2,
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 28 },
        2: { cellWidth: 32 },
        3: { cellWidth: 46 },
        4: { halign: 'center', cellWidth: 14 },
        5: { halign: 'right', cellWidth: 28 },
        6: { halign: 'right', cellWidth: 24 },
        7: { halign: 'right', fontStyle: 'bold', cellWidth: 32 },
        8: { halign: 'center', cellWidth: 24 },
        9: { halign: 'center', cellWidth: 28 },
      },
      margin: { left: 14, right: 14, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Bills_Register_${new Date().toISOString().slice(0, 10)}.pdf`);
  },

  /**
   * Generates A4 Category Products PDF.
   */
  generateCategoryProductsPdf(category: Category, products: Product[], shop: Shop) {
    const doc = initPdfDocument('portrait');
    const currency = shop.currency_symbol || '₹';
    let currentY = renderReportHeader(
      doc,
      shop,
      `Category: ${category.name}`,
      `Total: ${products.length} Products`,
      'portrait'
    );

    const tableBody = products.map((p, i) => [
      (i + 1).toString(),
      p.name,
      p.sku || '-',
      p.stock_quantity.toString(),
      p.unit,
      formatPdfCurrency(p.purchase_price, currency),
      formatPdfCurrency(p.selling_price, currency),
      `${p.gst_percent}%`,
      p.stock_quantity === 0 ? 'Out' : p.stock_quantity <= p.min_stock_level ? 'Low' : 'OK',
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Product Name', 'SKU', 'Stock', 'Unit', 'Cost', 'Sell Price', 'GST', 'Health']],
      body: tableBody,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2,
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { fontStyle: 'bold', cellWidth: 48 },
        2: { cellWidth: 22 },
        3: { halign: 'center', fontStyle: 'bold', cellWidth: 14 },
        4: { halign: 'center', cellWidth: 12 },
        5: { halign: 'right', cellWidth: 20 },
        6: { halign: 'right', fontStyle: 'bold', cellWidth: 22 },
        7: { halign: 'center', cellWidth: 14 },
        8: { halign: 'center', cellWidth: 16 },
      },
      margin: { left: 14, right: 14, bottom: 16 },
      showHead: 'everyPage',
    });

    addPageFooters(doc, shop);
    saveReportPdf(doc, `StockFlow_Category_${category.name.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
  },
};
