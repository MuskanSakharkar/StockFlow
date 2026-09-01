import React, { useState } from 'react';
import {
  CreditCard,
  Banknote,
  QrCode,
  Percent,
  Receipt,
  User,
  Check,
  AlertCircle,
  Sparkles,
  Info,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useCartStore } from '../../../stores/cartStore';
import { useAuthStore } from '../../../stores/authStore';
import { useUIStore } from '../../../stores/uiStore';
import { formatCurrency, roundToTwo } from '../../../lib/utils';
import { PaymentMethod, PaymentStatus } from '../../../types';
import { DynamicUpiPaymentQr } from '../../../components/payment/DynamicUpiPaymentQr';

interface PaymentCheckoutSectionProps {
  currencySymbol: string;
  onOpenCustomerModal: () => void;
  onCompleteBill: () => Promise<void>;
  isSubmitting: boolean;
}

export const PaymentCheckoutSection: React.FC<PaymentCheckoutSectionProps> = ({
  currencySymbol,
  onOpenCustomerModal,
  onCompleteBill,
  isSubmitting,
}) => {
  const {
    items,
    customer,
    paymentMethod,
    setPaymentMethod,
    amountPaid,
    setAmountPaid,
    discountType,
    discountPercent,
    discountAmount,
    setOverallDiscount,
    notes,
    setNotes,
    getSubtotal,
    getTotalDiscount,
    getTaxableAmount,
    getTotalGST,
    getCGST,
    getSGST,
    getRoundOff,
    getGrandTotal,
    getChange,
    getBalanceDue,
    getDerivedPaymentStatus,
    getTotalQuantity,
  } = useCartStore();

  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(false);
  const [upiConfirmed, setUpiConfirmed] = useState(false);

  const subtotal = getSubtotal();
  const totalDiscount = getTotalDiscount();
  const taxableAmount = getTaxableAmount();
  const totalGst = getTotalGST();
  const cgst = getCGST();
  const sgst = getSGST();
  const roundOff = getRoundOff();
  const grandTotal = getGrandTotal();
  const change = getChange();
  const balanceDue = getBalanceDue();
  const paymentStatus = getDerivedPaymentStatus();
  const totalQty = getTotalQuantity();

  const handleDiscountValueChange = (valStr: string) => {
    const val = parseFloat(valStr) || 0;
    if (val < 0) return;

    if (discountType === 'percent') {
      const clamped = Math.min(100, val);
      setOverallDiscount('percent', clamped);
    } else {
      const clamped = Math.min(subtotal, val);
      setOverallDiscount('flat', clamped);
    }
  };

  const handleQuickCash = (amt: number) => {
    setAmountPaid(amt);
  };

  const handleCompleteClick = async () => {
    if (items.length === 0) {
      addToast({
        type: 'error',
        title: 'Empty Cart',
        message: 'Please add products to the cart before checkout.',
      });
      return;
    }

    if (paymentMethod === 'upi' && !upiConfirmed) {
      addToast({
        type: 'warning',
        title: 'UPI Confirmation Required',
        message: 'Please verify and confirm receipt of UPI payment before completing the bill.',
      });
      return;
    }

    await onCompleteBill();
  };

  return (
    <div className="space-y-4">
      {/* Customer Quick Card */}
      <Card className="p-3.5">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-blue-600" />
            <span>Customer</span>
          </div>
          <button
            type="button"
            onClick={onOpenCustomerModal}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            {customer ? 'Change' : '+ Select / Add'}
          </button>
        </div>

        <div
          onClick={onOpenCustomerModal}
          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 cursor-pointer hover:border-blue-400 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              {customer ? customer.name : 'Walk-in Customer'}
            </div>
            <div className="text-[10px] text-slate-400">
              {customer?.phone ? `📞 ${customer.phone}` : 'Standard retail buyer'}
              {customer?.gstin && ` • GSTIN: ${customer.gstin}`}
            </div>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-800">
            {customer ? 'Registered' : 'Walk-in'}
          </span>
        </div>
      </Card>

      {/* Bill Discount Section */}
      <Card className="p-3.5">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Percent className="w-3.5 h-3.5 text-blue-600" />
            <span>Order Discount</span>
          </div>
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setOverallDiscount('percent', discountPercent)}
              className={`px-2 py-0.5 rounded-md transition-all ${
                discountType === 'percent'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              % Percent
            </button>
            <button
              type="button"
              onClick={() => setOverallDiscount('flat', discountAmount)}
              className={`px-2 py-0.5 rounded-md transition-all ${
                discountType === 'flat'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              ₹ Flat
            </button>
          </div>
        </div>

        <div className="relative">
          <Input
            type="number"
            min="0"
            max={discountType === 'percent' ? '100' : String(subtotal)}
            placeholder={discountType === 'percent' ? 'Discount percentage (e.g. 5)' : 'Flat amount discount (e.g. 50)'}
            value={discountType === 'percent' ? (discountPercent || '') : (discountAmount || '')}
            onChange={(e) => handleDiscountValueChange(e.target.value)}
            leftIcon={<Percent className="w-4 h-4" />}
            className="text-xs py-2"
          />
        </div>
      </Card>

      {/* Calculation & Tax Breakdown Summary */}
      <Card className="p-4 space-y-2">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span>Billing Summary</span>
          <span className="text-[11px] text-slate-400 font-normal">
            Total Qty: <strong>{totalQty}</strong>
          </span>
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {formatCurrency(subtotal, currencySymbol)}
            </span>
          </div>

          {totalDiscount > 0 && (
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
              <span>Total Discount</span>
              <span className="font-semibold">
                -{formatCurrency(totalDiscount, currencySymbol)}
              </span>
            </div>
          )}

          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Taxable Amount</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {formatCurrency(taxableAmount, currencySymbol)}
            </span>
          </div>

          {/* Collapsible GST Breakdown */}
          <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80">
            <div
              onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
              className="flex justify-between items-center text-slate-600 dark:text-slate-400 cursor-pointer hover:text-blue-600 py-0.5"
            >
              <div className="flex items-center gap-1">
                <span>Total GST</span>
                {showTaxBreakdown ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatCurrency(totalGst, currencySymbol)}
              </span>
            </div>

            {showTaxBreakdown && (
              <div className="pl-3 py-1 space-y-1 text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-lg my-1 p-2">
                <div className="flex justify-between">
                  <span>CGST</span>
                  <span>{formatCurrency(cgst, currencySymbol)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST</span>
                  <span>{formatCurrency(sgst, currencySymbol)}</span>
                </div>
              </div>
            )}
          </div>

          {roundOff !== 0 && (
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>Round Off</span>
              <span>{roundOff > 0 ? `+${formatCurrency(roundOff, currencySymbol)}` : formatCurrency(roundOff, currencySymbol)}</span>
            </div>
          )}

          {/* Grand Total */}
          <div className="flex justify-between items-baseline pt-2.5 border-t-2 border-slate-200 dark:border-slate-700 text-sm">
            <span className="font-extrabold text-slate-900 dark:text-white">Grand Total</span>
            <span className="text-lg font-black text-blue-600 dark:text-blue-400">
              {formatCurrency(grandTotal, currencySymbol)}
            </span>
          </div>
        </div>
      </Card>

      {/* Payment Method Selector (Cash & UPI ONLY in Phase 5) */}
      <Card className="p-4 space-y-3">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
            <span>Payment Method</span>
          </div>
          <span className="text-[10px] text-slate-400 font-normal">Cash &amp; UPI Supported</span>
        </div>

        {/* Method Toggle Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setPaymentMethod('cash');
              if (amountPaid === 0) setAmountPaid(grandTotal);
            }}
            className={`p-3 rounded-xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all ${
              paymentMethod === 'cash'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-600 text-blue-600 dark:text-blue-400 ring-1 ring-blue-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
            }`}
          >
            <Banknote className="w-5 h-5" />
            <span>Cash</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPaymentMethod('upi');
              setAmountPaid(grandTotal);
              setUpiConfirmed(false);
            }}
            className={`p-3 rounded-xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all ${
              paymentMethod === 'upi'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-600 text-blue-600 dark:text-blue-400 ring-1 ring-blue-600 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
            }`}
          >
            <QrCode className="w-5 h-5" />
            <span>UPI Payment</span>
          </button>
        </div>

        {/* CASH SECTION */}
        {paymentMethod === 'cash' && (
          <div className="space-y-2.5 pt-1">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <span>Amount Tendered / Paid</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  Status:{' '}
                  <strong
                    className={
                      paymentStatus === 'paid'
                        ? 'text-emerald-600'
                        : paymentStatus === 'partially_paid'
                        ? 'text-amber-600'
                        : 'text-rose-600'
                    }
                  >
                    {paymentStatus.toUpperCase().replace('_', ' ')}
                  </strong>
                </span>
              </div>
              <Input
                type="number"
                min="0"
                placeholder="0.00"
                value={amountPaid || ''}
                onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
                leftIcon={<Banknote className="w-4 h-4" />}
                className="text-xs font-bold"
              />
            </div>

            {/* Quick Tender Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => handleQuickCash(grandTotal)}
                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600"
              >
                Exact ({formatCurrency(grandTotal, currencySymbol)})
              </button>
              {[100, 200, 500, 1000, 2000]
                .filter((v) => v >= grandTotal)
                .slice(0, 3)
                .map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickCash(amt)}
                    className="px-2 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600"
                  >
                    ₹{amt}
                  </button>
                ))}
            </div>

            {/* Change or Balance Due Display */}
            {amountPaid > grandTotal && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                  Return Change to Customer:
                </span>
                <span className="font-extrabold text-emerald-700 dark:text-emerald-400 text-sm">
                  {formatCurrency(change, currencySymbol)}
                </span>
              </div>
            )}

            {amountPaid < grandTotal && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-800 dark:text-amber-300">
                  {amountPaid === 0 ? 'Full Balance Due (Credit):' : 'Remaining Balance Due:'}
                </span>
                <span className="font-extrabold text-amber-700 dark:text-amber-400 text-sm">
                  {formatCurrency(balanceDue, currencySymbol)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* UPI SECTION */}
        {paymentMethod === 'upi' && (
          <div className="space-y-3 pt-1">
            {/* Dynamic UPI Payment QR Component */}
            <DynamicUpiPaymentQr
              shop={currentShop}
              amount={grandTotal}
              size="md"
              showDetails={true}
            />

            {/* Cashier Verification Checkbox */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/80 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={upiConfirmed}
                onChange={(e) => setUpiConfirmed(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 mt-0.5"
              />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                I confirm that {formatCurrency(grandTotal, currencySymbol)} has been received in the shop's UPI account.
              </span>
            </label>
          </div>
        )}

        {/* Bill Notes (Optional) */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Bill Remarks / Notes (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Counter #1, Customer requested delivery"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Complete Bill / Checkout Action */}
        <Button
          type="button"
          onClick={handleCompleteClick}
          disabled={items.length === 0 || isSubmitting}
          className="w-full font-bold py-3 text-sm shadow-md"
          size="lg"
          variant="primary"
          leftIcon={
            isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Receipt className="w-4 h-4" />
            )
          }
        >
          {isSubmitting
            ? 'Completing & Saving Bill...'
            : `Complete Bill (${formatCurrency(grandTotal, currencySymbol)})`}
        </Button>
      </Card>
    </div>
  );
};
