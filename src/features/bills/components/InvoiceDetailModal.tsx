import React, { useState } from 'react';
import {
  Receipt,
  FileText,
  Download,
  Printer,
  Share2,
  Eye,
  RefreshCw,
  Store,
  User,
  Calendar,
  CreditCard,
  Banknote,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  Info,
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Bill, Shop } from '../../../types';
import { formatCurrency, formatDateTime, cn } from '../../../lib/utils';
import { invoicePdfGenerator } from '../../../services/pdf/invoicePdfGenerator';
import { signatureService } from '../../../services/supabase/signatureService';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { useUIStore } from '../../../stores/uiStore';
import { DynamicUpiPaymentQr } from '../../../components/payment/DynamicUpiPaymentQr';

interface InvoiceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  bill: Bill | null;
  shop: Shop | null;
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
  isOpen,
  onClose,
  bill,
  shop,
}) => {
  const { addToast } = useUIStore();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  if (!bill || !shop) return null;

  const currencySymbol = shop.currency_symbol || '₹';
  const shopSignature = signatureService.getShopSignature(shop.id, shop.signature_url);

  const handleDownload = () => {
    try {
      invoicePdfGenerator.downloadPdf(bill, shop);
      addToast({
        type: 'success',
        title: 'Invoice Downloaded',
        message: `StockFlow_${bill.invoice_number}.pdf has been downloaded.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Download Error',
        message: 'Could not generate and download PDF invoice.',
      });
    }
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await invoicePdfGenerator.printPdf(bill, shop);
      addToast({
        type: 'info',
        title: 'Printing Document',
        message: 'Sent clean A4 tax invoice to printer.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Print Failed',
        message: 'Could not send invoice to printer.',
      });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const res = await invoicePdfGenerator.sharePdf(bill, shop);
      if (res.message) {
        addToast({
          type: res.success ? 'success' : 'info',
          title: 'Invoice Share',
          message: res.message,
        });
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Share Failed',
        message: 'Could not share invoice document.',
      });
    } finally {
      setIsSharing(false);
    }
  };

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      // Re-trigger fresh PDF generation from snapshot data
      invoicePdfGenerator.downloadPdf(bill, shop);
      addToast({
        type: 'success',
        title: 'PDF Regenerated',
        message: `Fresh PDF generated using historical snapshot data for #${bill.invoice_number}.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Regeneration Error',
        message: 'Could not regenerate invoice PDF.',
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen && !isPreviewOpen}
        onClose={onClose}
        title={
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Invoice Details #{bill.invoice_number}
              </span>
              <p className="text-[11px] text-slate-500 font-normal">
                Tax Invoice • Snapshot line items &amp; financial records
              </p>
            </div>
          </div>
        }
        maxWidth="2xl"
      >
        <div className="space-y-4 pt-1 max-h-[80vh] overflow-y-auto pr-1">
          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 sticky top-0 z-10 backdrop-blur-sm">
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  bill.payment_status === 'paid'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                    : bill.payment_status === 'partially_paid'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                }`}
              >
                {bill.payment_status.toUpperCase().replace('_', ' ')}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {formatDateTime(bill.created_at)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                className="text-xs justify-center"
                onClick={() => setIsPreviewOpen(true)}
                leftIcon={<Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
              >
                Preview PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs justify-center"
                onClick={handlePrint}
                disabled={isPrinting}
                leftIcon={<Printer className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />}
              >
                Print
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs justify-center"
                onClick={handleShare}
                disabled={isSharing}
                leftIcon={<Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              >
                Share
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs justify-center"
                onClick={handleRegenerate}
                disabled={isRegenerating}
                leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />}
              >
                Regenerate
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="text-xs justify-center col-span-2 sm:col-span-1 font-bold"
                onClick={handleDownload}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Download PDF
              </Button>
            </div>
          </div>

          {/* Business & Invoice Header Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Shop Details */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-white text-sm mb-1">
                {shop.logo_url ? (
                  <img
                    src={shop.logo_url}
                    alt={shop.name || 'Store Logo'}
                    className="w-8 h-8 rounded-lg object-contain bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0 shadow-2xs"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                      const fb = e.currentTarget.nextElementSibling as HTMLElement;
                      if (fb) fb.style.display = 'inline-block';
                    }}
                  />
                ) : null}
                <Store
                  className={cn(
                    'w-4 h-4 text-blue-600 shrink-0',
                    shop.logo_url ? 'hidden' : 'inline-block'
                  )}
                />
                <span className="truncate">{shop.name}</span>
              </div>
              {shop.address && <div className="text-slate-600 dark:text-slate-400">{shop.address}</div>}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500">
                {shop.phone && <span>Phone: {shop.phone}</span>}
                {shop.email && <span>Email: {shop.email}</span>}
              </div>
              {shop.gstin && (
                <div className="font-semibold text-slate-800 dark:text-slate-200 pt-1">
                  GSTIN: <span className="font-mono">{shop.gstin}</span>
                </div>
              )}
            </div>

            {/* Customer Details */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white text-sm mb-1">
                <User className="w-4 h-4 text-indigo-600" />
                <span>Billed To: {bill.customer_name || 'Walk-in Customer'}</span>
              </div>
              {bill.customer_phone ? (
                <div className="text-slate-600 dark:text-slate-400">Phone: {bill.customer_phone}</div>
              ) : (
                <div className="text-slate-400 italic">Direct Counter Sale</div>
              )}
              {bill.customer_address && (
                <div className="text-slate-600 dark:text-slate-400">{bill.customer_address}</div>
              )}
              {bill.customer_gstin && (
                <div className="font-semibold text-slate-800 dark:text-slate-200 pt-1">
                  Customer GSTIN: <span className="font-mono">{bill.customer_gstin}</span>
                </div>
              )}
            </div>
          </div>

          {/* Historical Snapshot Line Items Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
              <span>Billed Products &amp; Services</span>
              <span className="text-[11px] text-blue-600 dark:text-blue-400 font-normal">
                Preserved Historical Snapshot
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 text-center w-10">#</th>
                    <th className="py-2.5 px-3">Product Name &amp; SKU</th>
                    <th className="py-2.5 px-3 text-center">HSN</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    <th className="py-2.5 px-3 text-center">GST %</th>
                    <th className="py-2.5 px-3 text-right">Discount</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(bill.items || []).map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.product_name}
                          {item.weight_volume && (
                            <span className="text-slate-400 font-normal ml-1">({item.weight_volume})</span>
                          )}
                        </div>
                        {item.sku && (
                          <div className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                        {item.hsn_code || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-800 dark:text-slate-200">
                        {item.quantity} {item.unit || 'pcs'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatCurrency(item.unit_price, currencySymbol)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-600 dark:text-slate-400">
                        {item.gst_percent}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-600 font-mono">
                        {item.discount_amount > 0
                          ? `-${formatCurrency(item.discount_amount, currencySymbol)}`
                          : '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white font-mono">
                        {formatCurrency(item.total_amount, currencySymbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Breakdown & Payment Section Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Payment Summary */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>Payment Information</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Payment Mode:</span>
                  <span className="font-semibold text-slate-900 dark:text-white capitalize flex items-center gap-1">
                    {bill.payment_method === 'cash' ? (
                      <>
                        <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Cash</span>
                      </>
                    ) : (
                      <>
                        <QrCode className="w-3.5 h-3.5 text-blue-600" />
                        <span>UPI Payment</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Amount Paid:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(bill.amount_paid, currencySymbol)}
                  </span>
                </div>
                {bill.balance_due > 0 && (
                  <div className="flex justify-between text-rose-600 font-bold">
                    <span>Balance Due:</span>
                    <span>{formatCurrency(bill.balance_due, currencySymbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span>Payment Status:</span>
                  <span className="font-bold text-emerald-600 capitalize">{bill.payment_status}</span>
                </div>

                {/* Dynamic UPI Payment QR for this invoice if shop has UPI configured */}
                {shop.upi_id && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <DynamicUpiPaymentQr
                      shop={shop}
                      amount={bill.balance_due > 0 ? bill.balance_due : bill.grand_total}
                      invoiceNumber={bill.invoice_number}
                      size="sm"
                      showDetails={false}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Invoice Totals Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal:</span>
                <span className="font-semibold">{formatCurrency(bill.subtotal, currencySymbol)}</span>
              </div>
              {bill.total_discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount:</span>
                  <span>-{formatCurrency(bill.total_discount, currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Taxable Amount:</span>
                <span>{formatCurrency(bill.taxable_amount, currencySymbol)}</span>
              </div>
              {bill.cgst_total > 0 || bill.sgst_total > 0 ? (
                <>
                  <div className="flex justify-between text-slate-500 text-[11px]">
                    <span>CGST:</span>
                    <span>{formatCurrency(bill.cgst_total, currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-[11px]">
                    <span>SGST:</span>
                    <span>{formatCurrency(bill.sgst_total, currencySymbol)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>GST Total:</span>
                  <span>{formatCurrency(bill.total_gst, currencySymbol)}</span>
                </div>
              )}
              {bill.round_off !== 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Round Off:</span>
                  <span>{formatCurrency(bill.round_off, currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                <span>Grand Total:</span>
                <span className="text-blue-600 dark:text-blue-400">
                  {formatCurrency(bill.grand_total, currencySymbol)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Terms & Authorized Signature Display */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-end text-xs">
            <div className="space-y-1.5 text-slate-500">
              <div className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                Terms &amp; Policy
              </div>
              <div className="text-[11px] leading-relaxed">
                {shop.invoice_terms || 'Goods once sold are subject to store return policy. Thank you for your business!'}
              </div>
              <div className="italic text-slate-400 text-[11px] pt-1">
                {shop.invoice_thank_you || 'Thank you for shopping with us! Please visit again.'}
              </div>
            </div>

            {/* Signature Area */}
            <div className="flex flex-col items-center md:items-end justify-center text-center md:text-right space-y-1 pt-2 md:pt-0">
              {shopSignature ? (
                <div className="p-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 inline-block mb-1">
                  <img
                    src={shopSignature}
                    alt="Authorized Signature"
                    className="h-12 max-w-[140px] object-contain"
                  />
                </div>
              ) : (
                <div className="h-10 border-b border-dashed border-slate-300 dark:border-slate-700 w-36 mb-1"></div>
              )}
              <div className="font-bold text-slate-900 dark:text-white text-[11px]">
                Authorized Signatory
              </div>
              <div className="text-[10px] text-slate-400">{shop.name}</div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Embedded Live A4 PDF Preview Modal */}
      {isPreviewOpen && (
        <InvoicePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          bill={bill}
          shop={shop}
        />
      )}
    </>
  );
};
