import React, { useState } from 'react';
import {
  ShoppingCart,
  QrCode,
  Trash2,
  Receipt,
  User,
  Plus,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { formatCurrency } from '../../lib/utils';
import { billsService } from '../../services/supabase/billsService';
import { Bill } from '../../types';

import { ProductSearchCatalog } from './components/ProductSearchCatalog';
import { CartItemList } from './components/CartItemList';
import { CustomerSelectModal } from './components/CustomerSelectModal';
import { PaymentCheckoutSection } from './components/PaymentCheckoutSection';
import { BillSuccessModal } from './components/BillSuccessModal';
import { BarcodeScannerModal } from '../../components/barcode/BarcodeScannerModal';

export const BillingPage: React.FC = () => {
  const { currentShop, user } = useAuthStore();
  const { isBarcodeModalOpen, setBarcodeModalOpen, addToast } = useUIStore();
  const {
    items,
    customer,
    paymentMethod,
    amountPaid,
    discountPercent,
    discountAmount,
    notes,
    getSubtotal,
    getTotalDiscount,
    getTaxableAmount,
    getTotalGST,
    getCGST,
    getSGST,
    getIGST,
    getRoundOff,
    getGrandTotal,
    getBalanceDue,
    getDerivedPaymentStatus,
    getTotalQuantity,
    clearCart,
  } = useCartStore();

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedBill, setCompletedBill] = useState<Bill | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currencySymbol = currentShop?.currency_symbol || '₹';
  const grandTotal = getGrandTotal();
  const totalQty = getTotalQuantity();

  const handleCompleteBill = async () => {
    if (!currentShop?.id) {
      addToast({
        type: 'error',
        title: 'Shop Required',
        message: 'Active shop session is missing. Please re-select your shop.',
      });
      return;
    }

    if (items.length === 0) {
      addToast({
        type: 'error',
        title: 'Cart is Empty',
        message: 'Please add products before completing the bill.',
      });
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // Step 1: Execute atomic billing operation
      const newBill = await billsService.createBill(
        currentShop.id,
        user?.id || '',
        currentShop.invoice_prefix || 'INV',
        {
          customer,
          items,
          subtotal: getSubtotal(),
          totalDiscount: getTotalDiscount(),
          taxableAmount: getTaxableAmount(),
          cgstTotal: getCGST(),
          sgstTotal: getSGST(),
          igstTotal: getIGST(),
          totalGst: getTotalGST(),
          roundOff: getRoundOff(),
          grandTotal: getGrandTotal(),
          totalQuantity: getTotalQuantity(),
          paymentMethod,
          amountPaid: paymentMethod === 'upi' ? getGrandTotal() : amountPaid,
          balanceDue: getBalanceDue(),
          paymentStatus: getDerivedPaymentStatus(),
          notes,
        }
      );

      // Step 2: Show success dialog & clear active cart
      setCompletedBill(newBill);
      clearCart();
      setIsMobileCartOpen(false);

      addToast({
        type: 'success',
        title: 'Bill Completed',
        message: `Invoice #${newBill.invoice_number} created and inventory deducted.`,
      });
    } catch (err: any) {
      console.error('Error completing bill:', err);
      const errMsg = err.message || 'An unexpected error occurred while completing the bill.';
      setErrorMessage(errMsg);
      addToast({
        type: 'error',
        title: 'Billing Failed',
        message: errMsg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewBill = () => {
    setCompletedBill(null);
    clearCart();
    setErrorMessage(null);
  };

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>POS Billing Register</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time stock validation, automated GST computation, customer assignment, and instant checkout.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={clearCart}
              leftIcon={<Trash2 className="w-4 h-4" />}
              className="text-xs"
            >
              Clear Cart ({items.length})
            </Button>
          </div>
        )}
      </div>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Billing Operation Error: </span>
              <span>{errorMessage}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Split POS Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Product Search, Category Filters, & Product Grid (7 Cols on Desktop) */}
        <div className="lg:col-span-7 space-y-4">
          <ProductSearchCatalog
            shopId={currentShop?.id || ''}
            currencySymbol={currencySymbol}
            onOpenBarcodeModal={() => setBarcodeModalOpen(true)}
          />
        </div>

        {/* Right Column: Cart, Customers, Totals, Payment & Checkout (5 Cols on Desktop) */}
        <div className="hidden lg:block lg:col-span-5 space-y-4 sticky top-20">
          <Card className="p-4 space-y-4">
            {/* Active Cart Line Items */}
            <CartItemList currencySymbol={currencySymbol} />

            {/* Customer, Discounts, Totals & Payment Section */}
            {items.length > 0 && (
              <PaymentCheckoutSection
                currencySymbol={currencySymbol}
                onOpenCustomerModal={() => setIsCustomerModalOpen(true)}
                onCompleteBill={handleCompleteBill}
                isSubmitting={isSubmitting}
              />
            )}
          </Card>
        </div>
      </div>

      {/* Mobile/Tablet Floating Rectangular Cart Card (Independent, elevated, and professional 2-line layout) */}
      {items.length > 0 && (
        <div className="lg:hidden fixed bottom-24 sm:bottom-28 inset-x-0 px-4 sm:px-6 z-30 pointer-events-none flex justify-center animate-slideUp">
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(true)}
            className="pointer-events-auto w-full max-w-sm sm:max-w-md bg-slate-900/95 dark:bg-slate-900/95 text-white rounded-2xl px-4 py-3 shadow-[0_16px_36px_-8px_rgba(0,0,0,0.45)] border border-slate-700/80 hover:bg-slate-900 active:scale-[0.98] transition-all backdrop-blur-md flex flex-col gap-1 text-left"
          >
            {/* First Row: 🛒 Cart Icon + View Cart & Checkout + Total Price */}
            <div className="flex items-center justify-between gap-2.5 w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <span className="text-white text-xs sm:text-sm font-extrabold tracking-tight truncate">
                  View Cart &amp; Checkout
                </span>
              </div>

              {/* Total Price on the right */}
              <div className="font-mono font-black text-emerald-400 text-sm sm:text-base tracking-tight shrink-0">
                {formatCurrency(grandTotal, currencySymbol)}
              </div>
            </div>

            {/* Second Row: Dynamic item count */}
            <div className="pl-9.5 text-[11px] text-slate-300 dark:text-slate-300 font-medium">
              {totalQty} {totalQty === 1 ? 'item in cart' : 'items in cart'}
            </div>
          </button>
        </div>
      )}

      {/* Mobile Slide-Over / Modal Cart Drawer */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto px-4 sm:px-5 pt-[max(1rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] space-y-4 shadow-2xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <ShoppingCart className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-900 dark:text-white text-base">
                      Active Cart ({items.length})
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {totalQty} total units in current bill
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Cart Items */}
              <CartItemList currencySymbol={currencySymbol} />

              {/* Mobile Checkout Section */}
              {items.length > 0 && (
                <PaymentCheckoutSection
                  currencySymbol={currencySymbol}
                  onOpenCustomerModal={() => setIsCustomerModalOpen(true)}
                  onCompleteBill={handleCompleteBill}
                  isSubmitting={isSubmitting}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Customer Selection Modal */}
      {isCustomerModalOpen && (
        <CustomerSelectModal
          isOpen={isCustomerModalOpen}
          onClose={() => setIsCustomerModalOpen(false)}
          shopId={currentShop?.id || ''}
        />
      )}

      {/* Bill Completion Success Modal */}
      {completedBill && (
        <BillSuccessModal
          isOpen={Boolean(completedBill)}
          bill={completedBill}
          currencySymbol={currencySymbol}
          onNewBill={handleNewBill}
        />
      )}
    </div>
  );
};
