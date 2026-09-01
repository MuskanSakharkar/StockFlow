import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Bill, Shop } from '../../types';
import { formatDateTime } from '../../lib/utils';
import { signatureService } from '../supabase/signatureService';
import { upiPaymentService } from '../payment/upiPaymentService';
import { shareService, filesystemService } from '../platform';
import QRCode from 'qrcode';

export interface GeneratePdfOptions {
  includeSignature?: boolean;
}

/**
 * Format currency amount cleanly with 2 decimals and Indian formatting.
 */
function formatPdfCurrency(amount: number | null | undefined, symbol: string = 'Rs.'): string {
  const val = typeof amount === 'number' && !isNaN(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
  
  const cleanSymbol = symbol ? (symbol === '₹' ? 'Rs. ' : `${symbol} `) : 'Rs. ';
  return `${cleanSymbol}${formatted}`;
}

export const invoicePdfGenerator = {
  /**
   * Builds a complete, production-ready A4 PDF document with multi-page support.
   */
  generatePdf(bill: Bill, shop: Shop, options: GeneratePdfOptions = {}): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
    const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
    const margin = 14; // 14mm margins
    const contentWidth = pageWidth - margin * 2; // 182mm
    const currencySymbol = shop.currency_symbol || 'Rs.';

    let currentY = margin;

    // --- 1. SHOP HEADER & DOCUMENT META ---
    const headerStartY = currentY;

    // Left Column: Shop Profile (Max width 100mm)
    let leftMargin = margin;
    let availableLeftWidth = 100;
    let hasLogo = false;

    if (shop.logo_url) {
      try {
        const logoWidth = 18;
        const logoHeight = 14;
        const isJpg =
          shop.logo_url.includes('image/jpeg') ||
          shop.logo_url.includes('image/jpg') ||
          shop.logo_url.endsWith('.jpg') ||
          shop.logo_url.endsWith('.jpeg');
        const format = isJpg ? 'JPEG' : 'PNG';
        doc.addImage(shop.logo_url, format, margin, currentY + 1, logoWidth, logoHeight, undefined, 'FAST');
        leftMargin = margin + logoWidth + 3.5;
        availableLeftWidth = 100 - logoWidth - 3.5;
        hasLogo = true;
      } catch (err) {
        console.warn('Could not embed shop logo in PDF:', err);
        leftMargin = margin;
        availableLeftWidth = 100;
        hasLogo = false;
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42); // slate-900

    const shopName = shop.name || 'Store Invoice';
    const splitShopName = doc.splitTextToSize(shopName, availableLeftWidth);
    doc.text(splitShopName, leftMargin, currentY + 3);
    let leftTextY = currentY + 3 + splitShopName.length * 5.2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105); // slate-600

    if (shop.address) {
      const splitAddress = doc.splitTextToSize(shop.address, availableLeftWidth);
      doc.text(splitAddress, leftMargin, leftTextY);
      leftTextY += splitAddress.length * 3.8;
    }
    if (shop.phone) {
      doc.text(`Phone: ${shop.phone}`, leftMargin, leftTextY);
      leftTextY += 3.8;
    }
    if (shop.email) {
      doc.text(`Email: ${shop.email}`, leftMargin, leftTextY);
      leftTextY += 3.8;
    }
    if (shop.gstin) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`GSTIN: ${shop.gstin}`, leftMargin, leftTextY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      leftTextY += 4.2;
    }

    if (hasLogo) {
      leftTextY = Math.max(leftTextY, currentY + 16);
    }

    // Right Column: Tax Invoice Banner & Invoice Metadata
    const rightColX = pageWidth - margin;
    let rightTextY = headerStartY + 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(37, 99, 235); // blue-600
    doc.text('TAX INVOICE', rightColX, rightTextY, { align: 'right' });
    rightTextY += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text('ORIGINAL FOR RECIPIENT', rightColX, rightTextY, { align: 'right' });
    rightTextY += 5.5;

    // Invoice Details Grid
    const labelX = pageWidth - margin - 58;
    const valueX = pageWidth - margin;

    const renderMetaRow = (label: string, value: string, isBlue: boolean = false, isStatus: boolean = false) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(label, labelX, rightTextY);

      if (isBlue) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(37, 99, 235);
      } else if (isStatus) {
        doc.setFont('helvetica', 'bold');
        if (bill.payment_status === 'paid') {
          doc.setTextColor(16, 185, 129); // emerald-500
        } else if (bill.payment_status === 'partially_paid') {
          doc.setTextColor(245, 158, 11); // amber-500
        } else {
          doc.setTextColor(225, 29, 72); // rose-600
        }
      } else {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
      }

      doc.text(value, valueX, rightTextY, { align: 'right' });
      rightTextY += 4.2;
    };

    renderMetaRow('Invoice No:', bill.invoice_number || 'N/A', true);
    renderMetaRow('Date & Time:', formatDateTime(bill.created_at));
    renderMetaRow('Payment Mode:', (bill.payment_method || 'CASH').toUpperCase());
    renderMetaRow(
      'Payment Status:',
      (bill.payment_status || 'PAID').toUpperCase().replace('_', ' '),
      false,
      true
    );

    currentY = Math.max(leftTextY, rightTextY) + 2.5;

    // Header Divider Line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.3);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 3.5;

    // --- 2. BILLED TO (CUSTOMER DETAILS) SECTION ---
    const customerLines: string[] = [];
    if (bill.customer_phone) customerLines.push(`Phone: ${bill.customer_phone}`);
    if (bill.customer_gstin) customerLines.push(`GSTIN: ${bill.customer_gstin}`);

    let addressLines: string[] = [];
    if (bill.customer_address) {
      addressLines = doc.splitTextToSize(`Address: ${bill.customer_address}`, contentWidth - 8);
    }

    const baseCustHeight = 12;
    const extraLinesCount = (customerLines.length > 0 ? 1 : 0) + addressLines.length;
    const custBoxHeight = Math.max(16, baseCustHeight + extraLinesCount * 3.8);

    doc.setFillColor(248, 250, 252); // slate-50
    doc.roundedRect(margin, currentY, contentWidth, custBoxHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, currentY, contentWidth, custBoxHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text('BILLED TO (CUSTOMER DETAILS)', margin + 4, currentY + 4.5);

    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42); // slate-900
    const custName = bill.customer_name ? bill.customer_name.trim() : 'Walk-in Customer';
    doc.text(custName, margin + 4, currentY + 9.5);

    let custDetailsY = currentY + 13.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);

    if (customerLines.length > 0) {
      doc.text(customerLines.join('   |   '), margin + 4, custDetailsY);
      custDetailsY += 3.8;
    } else if (!bill.customer_address) {
      doc.text('Direct Retail Customer', margin + 4, custDetailsY);
    }

    if (addressLines.length > 0) {
      doc.text(addressLines, margin + 4, custDetailsY);
    }

    currentY += custBoxHeight + 3.5;

    // --- 3. ITEMS TABLE (Preserving bill_items Historical Snapshot) ---
    const tableBody = (bill.items || []).map((item, index) => {
      const unitStr = item.unit ? ` ${item.unit}` : '';
      const weightStr = item.weight_volume ? ` (${item.weight_volume})` : '';
      const skuStr = item.sku ? `\nSKU: ${item.sku}` : '';
      const discountDisplay =
        item.discount_amount > 0
          ? `-${formatPdfCurrency(item.discount_amount, currencySymbol)}`
          : '-';
      const gstDisplay = item.gst_percent > 0 ? `${item.gst_percent}%` : '0%';

      return [
        String(index + 1),
        `${item.product_name}${weightStr}${skuStr}`,
        item.hsn_code || '-',
        `${item.quantity}${unitStr}`,
        formatPdfCurrency(item.unit_price, currencySymbol),
        gstDisplay,
        discountDisplay,
        formatPdfCurrency(item.total_amount, currencySymbol),
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [
        [
          { content: '#', styles: { halign: 'center' } },
          { content: 'Item Description', styles: { halign: 'left' } },
          { content: 'HSN/SAC', styles: { halign: 'center' } },
          { content: 'Qty', styles: { halign: 'center' } },
          { content: 'Unit Price', styles: { halign: 'right' } },
          { content: 'GST %', styles: { halign: 'right' } },
          { content: 'Discount', styles: { halign: 'right' } },
          { content: 'Total Amount', styles: { halign: 'right' } },
        ],
      ],
      body: tableBody,
      margin: { left: margin, right: margin, top: margin, bottom: 25 },
      showHead: 'everyPage',
      theme: 'grid',
      headStyles: {
        font: 'helvetica',
        fontStyle: 'bold',
        fillColor: [30, 41, 59], // slate-800
        textColor: [255, 255, 255],
        fontSize: 8,
        cellPadding: 2.2,
      },
      styles: {
        font: 'helvetica',
        fontStyle: 'normal',
        fontSize: 8,
        textColor: [51, 65, 85], // slate-700
        cellPadding: 2,
        valign: 'middle',
        overflow: 'linebreak',
        lineColor: [226, 232, 240], // slate-200
        lineWidth: 0.2,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'left', cellWidth: 52 },
        2: { halign: 'center', cellWidth: 16 },
        3: { halign: 'center', cellWidth: 16 },
        4: { halign: 'right', cellWidth: 24 },
        5: { halign: 'right', cellWidth: 16 },
        6: { halign: 'right', cellWidth: 20 },
        7: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252], // slate-50
      },
    });

    // Position after table
    let finalY = (doc as any).lastAutoTable.finalY + 3.5;

    // Check if totals + footer fit on current page; if not, add page
    const requiredSummaryHeight = 58;
    if (finalY + requiredSummaryHeight > pageHeight - 20) {
      doc.addPage();
      finalY = margin + 4;
    }

    // --- 4. FINANCIAL SUMMARY & TOTALS BOX (Right) ---
    const totalsBoxWidth = 88;
    const totalsBoxX = pageWidth - margin - totalsBoxWidth; // 210 - 14 - 88 = 108
    const totalsY = finalY;

    // Determine total box height dynamically based on active tax rows
    const hasDiscount = bill.total_discount > 0;
    const hasGstSplit = bill.cgst_total > 0 || bill.sgst_total > 0 || bill.igst_total > 0;
    const hasRoundOff = bill.round_off !== 0;

    let totalRowsCount = 2; // Subtotal + Taxable
    if (hasDiscount) totalRowsCount++;
    if (bill.cgst_total > 0) totalRowsCount++;
    if (bill.sgst_total > 0) totalRowsCount++;
    if (bill.igst_total > 0) totalRowsCount++;
    if (!hasGstSplit && bill.total_gst > 0) totalRowsCount++;
    if (hasRoundOff) totalRowsCount++;

    const totalsBoxHeight = Math.max(44, 16 + totalRowsCount * 4.2);

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(totalsBoxX, totalsY, totalsBoxWidth, totalsBoxHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(totalsBoxX, totalsY, totalsBoxWidth, totalsBoxHeight, 2, 2, 'S');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);

    let rowY = totalsY + 4.5;
    const drawTotalRow = (label: string, value: string, isBold: boolean = false, isEmerald: boolean = false) => {
      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      if (isEmerald) {
        doc.setTextColor(16, 185, 129); // emerald-500
      } else {
        doc.setTextColor(71, 85, 105);
      }
      doc.text(label, totalsBoxX + 4, rowY);
      doc.text(value, totalsBoxX + totalsBoxWidth - 4, rowY, { align: 'right' });
      rowY += 4.2;
    };

    drawTotalRow('Subtotal:', formatPdfCurrency(bill.subtotal, currencySymbol));
    if (hasDiscount) {
      drawTotalRow('Total Discount:', `-${formatPdfCurrency(bill.total_discount, currencySymbol)}`, false, true);
    }
    drawTotalRow('Taxable Amount:', formatPdfCurrency(bill.taxable_amount, currencySymbol));

    if (bill.cgst_total > 0) {
      drawTotalRow('CGST:', formatPdfCurrency(bill.cgst_total, currencySymbol));
    }
    if (bill.sgst_total > 0) {
      drawTotalRow('SGST:', formatPdfCurrency(bill.sgst_total, currencySymbol));
    }
    if (bill.igst_total > 0) {
      drawTotalRow('IGST:', formatPdfCurrency(bill.igst_total, currencySymbol));
    }
    if (!hasGstSplit && bill.total_gst > 0) {
      drawTotalRow('Total GST:', formatPdfCurrency(bill.total_gst, currencySymbol));
    }

    if (hasRoundOff) {
      const sign = bill.round_off > 0 ? '+' : '';
      drawTotalRow('Round Off:', `${sign}${formatPdfCurrency(bill.round_off, currencySymbol)}`);
    }

    // Grand Total Solid Banner
    const grandTotalBannerY = totalsY + totalsBoxHeight - 9.5;
    doc.setFillColor(30, 41, 59); // slate-800
    doc.roundedRect(totalsBoxX + 1.5, grandTotalBannerY, totalsBoxWidth - 3, 8, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('GRAND TOTAL:', totalsBoxX + 4.5, grandTotalBannerY + 5.5);
    doc.setFontSize(9.5);
    doc.text(formatPdfCurrency(bill.grand_total, currencySymbol), totalsBoxX + totalsBoxWidth - 4.5, grandTotalBannerY + 5.5, {
      align: 'right',
    });

    // --- 5. PAYMENT INFORMATION & TRANSACTION SUMMARY (Left) ---
    const paymentBoxWidth = 90;
    const paymentBoxX = margin;
    const paymentBoxHeight = totalsBoxHeight;

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(paymentBoxX, totalsY, paymentBoxWidth, paymentBoxHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(paymentBoxX, totalsY, paymentBoxWidth, paymentBoxHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('PAYMENT SUMMARY', paymentBoxX + 4, totalsY + 4.5);

    // Check if shop has UPI configured for dynamic QR rendering
    const hasUpi = upiPaymentService.hasValidUpiConfig(shop);
    const textMaxWidth = hasUpi ? 58 : paymentBoxWidth - 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);

    let payY = totalsY + 9.5;
    const renderPayRow = (label: string, value: string, isHighlight: boolean = false, isRose: boolean = false) => {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(label, paymentBoxX + 4, payY);

      doc.setFont('helvetica', 'bold');
      if (isRose) {
        doc.setTextColor(225, 29, 72); // rose-600
      } else if (isHighlight) {
        doc.setTextColor(15, 23, 42);
      } else {
        doc.setTextColor(51, 65, 85);
      }
      doc.text(value, paymentBoxX + textMaxWidth, payY, { align: 'right' });
      payY += 4.5;
    };

    renderPayRow('Payment Mode:', (bill.payment_method || 'CASH').toUpperCase(), true);
    renderPayRow('Amount Paid:', formatPdfCurrency(bill.amount_paid, currencySymbol));

    if (bill.balance_due > 0) {
      renderPayRow('Balance Due:', formatPdfCurrency(bill.balance_due, currencySymbol), false, true);
    } else {
      renderPayRow('Balance Due:', formatPdfCurrency(0, currencySymbol));
    }

    renderPayRow(
      'Total Items & Qty:',
      `${bill.items?.length || 0} items • ${bill.total_quantity || 0} qty`
    );

    // Vector UPI QR code rendering on right side of payment box
    if (hasUpi && shop.upi_id) {
      try {
        const payableAmount = bill.balance_due > 0 ? bill.balance_due : bill.grand_total;
        const upiUri = upiPaymentService.generateUpiUri({
          upiId: shop.upi_id,
          merchantName: shop.upi_merchant_name || shop.name,
          amount: payableAmount,
          invoiceNumber: bill.invoice_number,
        });

        const qr = QRCode.create(upiUri, { errorCorrectionLevel: 'M' });
        const qrSize = 22; // 22mm x 22mm
        const qrX = paymentBoxX + paymentBoxWidth - qrSize - 3.5;
        const qrY = totalsY + 4;
        const moduleCount = qr.modules.size;
        const moduleSize = qrSize / moduleCount;

        // White background box with border
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, 1, 1, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, 1, 1, 'S');

        // Draw dark QR matrix modules
        doc.setFillColor(15, 23, 42);
        for (let r = 0; r < moduleCount; r++) {
          for (let c = 0; c < moduleCount; c++) {
            if (qr.modules.get(r, c)) {
              doc.rect(qrX + c * moduleSize, qrY + r * moduleSize, moduleSize, moduleSize, 'F');
            }
          }
        }

        // UPI Sub-label
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(37, 99, 235);
        doc.text('Scan to Pay UPI', qrX + qrSize / 2, qrY + qrSize + 3.2, { align: 'center' });
      } catch (qrErr) {
        console.warn('Could not generate vector UPI QR code on PDF:', qrErr);
      }
    }

    // --- 6. FOOTER: TERMS, POLICIES & AUTHORIZED SIGNATURE ---
    const footerY = totalsY + totalsBoxHeight + 4;

    // Terms & Conditions (Left side, max width 108mm)
    const termsWidth = 108;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('TERMS & CONDITIONS:', margin, footerY + 2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);

    const defaultTerms = 'Goods once sold are subject to store return policy. Thank you for your business!';
    const termsText = shop.invoice_terms ? shop.invoice_terms.trim() : defaultTerms;
    const splitTerms = doc.splitTextToSize(termsText, termsWidth);
    doc.text(splitTerms, margin, footerY + 5.5);

    const termsHeight = splitTerms.length * 3.2;
    const thankYouText = shop.invoice_thank_you
      ? shop.invoice_thank_you.trim()
      : 'Thank you for shopping with us! Please visit again.';
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(thankYouText, margin, footerY + 6.5 + termsHeight);

    // Authorized Signature Box (Right side, width 55mm)
    const sigWidth = 55;
    const sigBoxX = pageWidth - margin - sigWidth;
    const shopSig = signatureService.getShopSignature(shop.id, shop.signature_url);

    if (shopSig && options.includeSignature !== false) {
      try {
        // Embed signature image with constrained dimensions (max width 45mm, max height 12mm)
        doc.addImage(shopSig, 'PNG', sigBoxX + 5, footerY - 3, 45, 12, undefined, 'FAST');
      } catch (err) {
        console.warn('Could not draw signature image onto PDF:', err);
      }
    }

    // Signatory line
    doc.setDrawColor(148, 163, 184); // slate-400
    doc.setLineWidth(0.25);
    doc.line(sigBoxX, footerY + 11, pageWidth - margin, footerY + 11);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Authorized Signatory', sigBoxX + sigWidth / 2, footerY + 14.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(shop.name || 'Store Management', sigBoxX + sigWidth / 2, footerY + 17.5, { align: 'center' });

    // --- 7. GLOBAL MULTI-PAGE NUMBERING FOOTER ---
    const totalPages = (doc.internal as any).getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184); // slate-400

      // Left footer
      doc.text('StockFlow POS • Commercial Tax Invoice • GST Compliant', margin, pageHeight - 5);

      // Right footer
      doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
    }

    return doc;
  },

  /**
   * Generates a Blob for the A4 PDF.
   */
  getPdfBlob(bill: Bill, shop: Shop): Blob {
    const doc = this.generatePdf(bill, shop);
    return doc.output('blob');
  },

  /**
   * Generates an ArrayBuffer for in-app PDF.js canvas rendering.
   */
  getPdfArrayBuffer(bill: Bill, shop: Shop): ArrayBuffer {
    const doc = this.generatePdf(bill, shop);
    return doc.output('arraybuffer');
  },

  /**
   * Generates a Data URL string suitable for direct export.
   */
  getPdfDataUrl(bill: Bill, shop: Shop): string {
    const doc = this.generatePdf(bill, shop);
    return doc.output('dataurlstring');
  },

  /**
   * Downloads the PDF file to the user's device with proper naming.
   */
  async downloadPdf(bill: Bill, shop: Shop): Promise<void> {
    const blob = this.getPdfBlob(bill, shop);
    const safeInvoiceNumber = (bill.invoice_number || 'INV').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `StockFlow_${safeInvoiceNumber}.pdf`;
    
    await filesystemService.saveFile({
      fileName: filename,
      blob,
      mimeType: 'application/pdf',
    });
  },

  /**
   * Prints the invoice cleanly.
   */
  async printPdf(bill: Bill, shop: Shop): Promise<void> {
    const blob = this.getPdfBlob(bill, shop);
    const blobUrl = URL.createObjectURL(blob);

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    printFrame.src = blobUrl;

    document.body.appendChild(printFrame);

    return new Promise((resolve) => {
      printFrame.onload = () => {
        try {
          printFrame.contentWindow?.focus();
          printFrame.contentWindow?.print();
        } catch (err) {
          console.error('Print iframe error:', err);
          window.open(blobUrl, '_blank');
        }
        setTimeout(() => {
          try {
            document.body.removeChild(printFrame);
            URL.revokeObjectURL(blobUrl);
          } catch {}
          resolve();
        }, 3000);
      };
    });
  },

  /**
   * Shares the invoice PDF using native Capacitor Share Sheet or Web Share API.
   */
  async sharePdf(bill: Bill, shop: Shop): Promise<{ success: boolean; message?: string; cancelled?: boolean }> {
    try {
      const blob = this.getPdfBlob(bill, shop);
      const safeInvoiceNumber = (bill.invoice_number || 'INV').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `StockFlow_${safeInvoiceNumber}.pdf`;
      const symbol = shop.currency_symbol || '₹';

      const result = await shareService.shareFile({
        blob,
        fileName: filename,
        mimeType: 'application/pdf',
        title: `Invoice #${bill.invoice_number} - ${shop.name}`,
        text: `Here is your commercial sales invoice #${bill.invoice_number} from ${shop.name}. Grand Total: ${symbol}${bill.grand_total}`,
        dialogTitle: `Share Invoice #${bill.invoice_number}`,
      });

      if (!result.success && !result.cancelled) {
        // Fallback: download the file
        await this.downloadPdf(bill, shop);
        return { success: true, message: 'Share sheet was unavailable. Invoice PDF downloaded to your device.' };
      }

      return result;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return { success: true, message: 'Share action cancelled.' };
      }
      console.error('Error sharing PDF:', err);
      // Fallback download
      await this.downloadPdf(bill, shop);
      return { success: true, message: 'Invoice PDF downloaded.' };
    }
  },
};
