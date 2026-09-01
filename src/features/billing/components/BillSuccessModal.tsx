import React, { useState } from 'react';
import {
  CheckCircle2,
  Receipt,
  ArrowRight,
  Plus,
  FileText,
  User,
  CreditCard,
  Banknote,
  QrCode,
  Calendar,
  Sparkles,
  Download,
  Printer,
  Eye,
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Bill } from '../../../types';
import { formatCurrency, formatDateTime } from '../../../lib/utils';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../stores/authStore';
import { useUIStore } from '../../../stores/uiStore';
import { invoicePdfGenerator } from '../../../services/pdf/invoicePdfGenerator';
import { InvoicePreviewModal } from '../../bills/components/InvoicePreviewModal';

interface BillSuccessModalProps {
  isOpen: boolean;
  bill: Bill | null;
  currencySymbol: string;
  onNewBill: () => void;
}

export const BillSuccessModal: React.FC<BillSuccessModalProps> = ({
  isOpen,
  bill,
  currencySymbol,
  onNewBill,
}) => {
  const navigate = useNavigate();
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!bill) return null;

  const handleDownloadPdf = () => {
    if (!currentShop) return;
    try {
      invoicePdfGenerator.downloadPdf(bill, currentShop);
      addToast({
        type: 'success',
        title: 'Invoice PDF Downloaded',
        message: `StockFlow_${bill.invoice_number}.pdf downloaded.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: 'Could not generate PDF invoice.',
      });
    }
  };

  const handlePrintPdf = async () => {
    if (!currentShop) return;
    setIsPrinting(true);
    try {
      await invoicePdfGenerator.printPdf(bill, currentShop);
      addToast({
        type: 'info',
        title: 'Print Document',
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

  return (
    <>
      <Modal
        isOpen={isOpen && !isPreviewOpen}
        onClose={onNewBill}
        title={
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">Bill Completed Successfully!</span>
              <p className="text-[11px] text-slate-500 font-normal">Inventory deducted &amp; transaction recorded</p>
            </div>
          </div>
        }
        maxWidth="md"
      >
        <div className="space-y-4 pt-1">
          {/* Invoice Highlight Card */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white dark:bg-slate-800 text-center space-y-2 relative overflow-hidden">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
              Invoice Number
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-blue-400">
              {bill.invoice_number}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-white pt-1">
              {formatCurrency(bill.grand_total, currencySymbol)}
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>
                {bill.payment_status === 'paid'
                  ? 'Payment Received (PAID)'
                  : bill.payment_status === 'partially_paid'
                  ? 'Partially Paid'
                  : 'Credit / Due'}
              </span>
            </div>
          </div>

          {/* Invoice Summary Details */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Customer</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {bill.customer_name || 'Walk-in Customer'}
              </span>
            </div>
            {bill.customer_phone && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Customer Phone</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{bill.customer_phone}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Payment Method</span>
              <span className="font-semibold text-slate-900 dark:text-white capitalize flex items-center gap-1">
                {bill.payment_method === 'cash' ? (
                  <>
                    <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Cash</span>
                  </>
                ) : (
                  <>
                    <QrCode className="w-3.5 h-3.5 text-blue-600" />
                    <span>UPI Payment (Recorded)</span>
                  </>
                )}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>Amount Paid</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatCurrency(bill.amount_paid, currencySymbol)}
              </span>
            </div>
            {bill.balance_due > 0 && (
              <div className="flex justify-between text-rose-600 font-semibold">
                <span>Balance Due</span>
                <span>{formatCurrency(bill.balance_due, currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-700">
              <span>Items Count</span>
              <span>{bill.items?.length || bill.total_quantity} item(s)</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[10px]">
              <span>Date &amp; Time</span>
              <span>{formatDateTime(bill.created_at)}</span>
            </div>
          </div>

          {/* Quick Invoice Actions */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsPreviewOpen(true)}
              leftIcon={<Eye className="w-3.5 h-3.5 text-blue-600" />}
              className="text-xs"
            >
              Preview
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrintPdf}
              disabled={isPrinting}
              leftIcon={<Printer className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />}
              className="text-xs"
            >
              Print
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              leftIcon={<Download className="w-3.5 h-3.5 text-emerald-600" />}
              className="text-xs"
            >
              Download
            </Button>
          </div>

          {/* Navigation Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              className="flex-1 text-xs"
              onClick={() => {
                onNewBill();
                navigate('/bills');
              }}
              leftIcon={<Receipt className="w-4 h-4" />}
            >
              View Invoices History
            </Button>
            <Button
              type="button"
              variant="primary"
              className="flex-1 text-xs font-bold shadow-md"
              onClick={onNewBill}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Create Next Bill
            </Button>
          </div>
        </div>
      </Modal>

      {/* Live A4 Preview Modal */}
      {isPreviewOpen && currentShop && (
        <InvoicePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          bill={bill}
          shop={currentShop}
        />
      )}
    </>
  );
};
