import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Camera,
  Usb,
  Bluetooth,
  Keyboard,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Layers,
  History,
  X,
  ShoppingCart,
  Plus,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useUIStore } from '../../stores/uiStore';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import { useBarcodeScanner } from '../../hooks/useBarcodeScanner';
import { ScannerMode, ScanResult } from '../../services/scanner/scannerService';
import { CameraScannerView } from './CameraScannerView';
import { HardwareScannerView } from './HardwareScannerView';
import { ManualScannerView } from './ManualScannerView';
import { ScanFeedbackCard } from './ScanFeedbackCard';
import { ProductModal } from '../../features/inventory/ProductModal';
import { ProductDetailModal } from '../../features/inventory/ProductDetailModal';
import { StockAdjustModal } from '../../features/inventory/StockAdjustModal';
import { Product, InventoryTransactionType } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { productsService } from '../../services/supabase/productsService';

export interface UnifiedScannerModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  context?: 'billing' | 'inventory' | 'general';
  onProductSelect?: (product: Product) => void;
}

export const UnifiedScannerModal: React.FC<UnifiedScannerModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
  context: propContext,
  onProductSelect,
}) => {
  const { currentShop, user } = useAuthStore();
  const {
    isBarcodeModalOpen,
    setBarcodeModalOpen,
    barcodeScannerContext,
    addToast,
  } = useUIStore();
  const { items, addItem, updateQuantity, removeItem, getGrandTotal, getTotalQuantity } = useCartStore();

  const isOpen = propIsOpen !== undefined ? propIsOpen : isBarcodeModalOpen;
  const context = propContext || barcodeScannerContext || 'billing';

  const grandTotal = getGrandTotal();
  const totalQuantity = getTotalQuantity();

  const handleClose = () => {
    if (propOnClose) {
      propOnClose();
    } else {
      setBarcodeModalOpen(false);
    }
  };

  // Scanner Hook
  const {
    mode,
    setMode,
    isSearching,
    lastResult,
    notFoundBarcode,
    setNotFoundBarcode,
    continuousMode,
    toggleContinuousMode,
    recentScans,
    isMuted,
    toggleMute,
    scannerListening,
    lastHardwareInput,
    processBarcode,
    resetSession,
  } = useBarcodeScanner({
    shopId: currentShop?.id,
    context,
    isOpen,
    onProductFound: (prod, res) => {
      if (onProductSelect) onProductSelect(prod);
    },
  });

  // Secondary sub-modals for inventory and quick creation
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [newProductBarcode, setNewProductBarcode] = useState<string>('');

  const currencySymbol = currentShop?.currency_symbol || '₹';

  // Reset session on modal open
  useEffect(() => {
    if (isOpen) {
      resetSession();
    }
  }, [isOpen, resetSession]);

  // Cart Qty Helpers
  const getProductCartQty = (productId: string) => {
    const item = items.find((i) => i.product.id === productId);
    return item ? item.quantity : 0;
  };

  const handleIncrementCart = (product: Product) => {
    const res = addItem(product, 1);
    if (!res.success) {
      addToast({
        type: 'error',
        title: 'Stock Limit',
        message: res.message || 'Cannot add more units.',
      });
    }
  };

  const handleDecrementCart = (productId: string) => {
    const currentQty = getProductCartQty(productId);
    if (currentQty <= 1) {
      removeItem(productId);
    } else {
      updateQuantity(productId, currentQty - 1);
    }
  };

  const handleRemoveFromCart = (productId: string) => {
    removeItem(productId);
  };

  // Add new product with pre-filled barcode
  const handleOpenAddProduct = (barcode: string) => {
    setNewProductBarcode(barcode);
    setEditingProduct(null);
    setIsProductModalOpen(true);
  };

  const handleProductSaved = (savedProduct: Product) => {
    setIsProductModalOpen(false);
    if (savedProduct) {
      if (context === 'billing') {
        const res = addItem(savedProduct, 1);
        if (res.success) {
          addToast({
            type: 'success',
            title: 'Product Created & Billed',
            message: `"${savedProduct.name}" created and added to active bill.`,
          });
        }
      } else {
        addToast({
          type: 'success',
          title: 'Product Created',
          message: `"${savedProduct.name}" added to inventory catalog.`,
        });
      }
      processBarcode(savedProduct.barcode || savedProduct.sku || '', mode);
    }
  };

  const handleConfirmStockAdjust = async (params: {
    quantityChange: number;
    transactionType: InventoryTransactionType;
    reason: string;
    referenceId?: string;
  }) => {
    if (!currentShop?.id || !adjustProduct) return;
    try {
      await productsService.adjustStock(
        currentShop.id,
        adjustProduct.id,
        {
          quantityChange: params.quantityChange,
          transactionType: params.transactionType,
          reason: params.reason,
          userId: user?.id,
          referenceId: params.referenceId,
        }
      );
      addToast({
        type: 'success',
        title: 'Stock Adjusted',
        message: `Stock updated for "${adjustProduct.name}".`,
      });
      setAdjustProduct(null);
      // Refresh current product
      processBarcode(adjustProduct.barcode || adjustProduct.sku || '', mode);
    } catch (err: any) {
      console.error('Error adjusting stock:', err);
      addToast({
        type: 'error',
        title: 'Adjustment Failed',
        message: err.message || 'Failed to record stock adjustment.',
      });
    }
  };

  const isSubModalOpen =
    isProductModalOpen || Boolean(detailProduct) || Boolean(adjustProduct);

  return (
    <>
      <Modal
        isOpen={isOpen && !isSubModalOpen}
        onClose={handleClose}
        title={
          <div className="flex items-center justify-between w-full pr-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    Scan Product
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                    {context}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Select camera, USB gun, Bluetooth scanner, or manual code
                </p>
              </div>
            </div>

            {/* Header Tool Utilities (Audio Mute & Continuous Mode) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                className={`p-2 rounded-xl border transition-all text-xs ${
                  isMuted
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                    : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800'
                }`}
                title={isMuted ? 'Unmute Scanner Audio' : 'Mute Scanner Audio'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        }
        maxWidth="lg"
      >
        <div className="space-y-4 pt-1">
          {/* Method Selection Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode('camera')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                mode === 'camera'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Camera</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('usb')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                mode === 'usb'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Usb className="w-4 h-4" />
              <span>USB Scanner</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('bluetooth')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                mode === 'bluetooth'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bluetooth className="w-4 h-4" />
              <span>Bluetooth</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                mode === 'manual'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              <span>Enter Manually</span>
            </button>
          </div>

          {/* Active Scanner View Area */}
          <div className="min-h-[220px]">
            {mode === 'camera' && (
              <CameraScannerView
                onScan={(barcode) => processBarcode(barcode, 'camera')}
                isPaused={isSearching}
              />
            )}

            {(mode === 'usb' || mode === 'bluetooth') && (
              <HardwareScannerView
                mode={mode}
                isListening={scannerListening}
                lastScannedInput={lastHardwareInput}
                onManualSubmit={(code) => processBarcode(code, mode)}
              />
            )}

            {mode === 'manual' && (
              <ManualScannerView
                onSubmit={(code) => processBarcode(code, 'manual')}
                isSearching={isSearching}
                context={context}
              />
            )}
          </div>

          {/* Live Scanned Product Feedback Card */}
          {lastResult && (
            <ScanFeedbackCard
              result={lastResult}
              currencySymbol={currencySymbol}
              context={context}
              inCartQuantity={
                lastResult.product ? getProductCartQty(lastResult.product.id) : 0
              }
              onIncrementCart={handleIncrementCart}
              onDecrementCart={handleDecrementCart}
              onRemoveFromCart={handleRemoveFromCart}
              onViewProduct={(prod) => setDetailProduct(prod)}
              onAdjustStock={(prod) => setAdjustProduct(prod)}
              onEditProduct={(prod) => {
                setEditingProduct(prod);
                setIsProductModalOpen(true);
              }}
              onAddNewProduct={handleOpenAddProduct}
            />
          )}

          {/* Combined Total Bar in Billing Context */}
          {context === 'billing' && items.length > 0 && (
            <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white dark:from-slate-900 dark:to-slate-800 border border-slate-700/80 shadow-md flex items-center justify-between gap-3 animate-in fade-in duration-150">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shrink-0 shadow-xs">
                  <ShoppingCart className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">Active Bill Summary</div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {totalQuantity} {totalQuantity === 1 ? 'unit' : 'units'} ({items.length} {items.length === 1 ? 'product' : 'products'})
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm sm:text-base font-black font-mono text-emerald-400">
                  {formatCurrency(grandTotal, currencySymbol)}
                </div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">
                  Combined Total
                </div>
              </div>
            </div>
          )}

          {/* Session Scans Activity History Tray */}
          {recentScans.length > 1 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  Recent Scans in This Session ({recentScans.length})
                </span>
                <button
                  type="button"
                  onClick={resetSession}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Clear History
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 max-w-full text-xs">
                {recentScans.map((scan, idx) => (
                  <div
                    key={`${scan.barcode}-${scan.timestamp}-${idx}`}
                    className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 ${
                      scan.status === 'found'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : scan.status === 'out_of_stock'
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <span className="font-bold truncate max-w-[120px]">
                      {scan.product?.name || scan.barcode}
                    </span>
                    {scan.product && (
                      <span className="font-mono text-[10px] opacity-75">
                        {formatCurrency(scan.product.selling_price, currencySymbol)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Modal Footer Controls (Responsive & never overflowing) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Ready for barcodes &bull; Audio active</span>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={handleClose}
              className="w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white shadow-md transition-all"
            >
              Done / Close Scanner
            </Button>
          </div>
        </div>
      </Modal>

      {/* Sub-Modal: Add / Edit Product with Pre-filled Barcode */}
      {isProductModalOpen && (
        <ProductModal
          isOpen={isProductModalOpen}
          onClose={() => {
            setIsProductModalOpen(false);
            setEditingProduct(null);
          }}
          product={editingProduct}
          initialData={{
            barcode: newProductBarcode,
          }}
          onSuccess={handleProductSaved}
          currencySymbol={currencySymbol}
        />
      )}

      {/* Sub-Modal: Product Details View */}
      {detailProduct && (
        <ProductDetailModal
          isOpen={Boolean(detailProduct)}
          onClose={() => setDetailProduct(null)}
          product={detailProduct}
          currencySymbol={currencySymbol}
          onEdit={() => {
            const prod = detailProduct;
            setDetailProduct(null);
            setEditingProduct(prod);
            setIsProductModalOpen(true);
          }}
          onAdjustStock={() => {
            const prod = detailProduct;
            setDetailProduct(null);
            setAdjustProduct(prod);
          }}
        />
      )}

      {/* Sub-Modal: Stock Adjustment */}
      {adjustProduct && (
        <StockAdjustModal
          isOpen={Boolean(adjustProduct)}
          onClose={() => setAdjustProduct(null)}
          product={adjustProduct}
          onConfirm={handleConfirmStockAdjust}
        />
      )}
    </>
  );
};
