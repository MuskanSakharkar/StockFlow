import React from 'react';
import {
  Check,
  AlertCircle,
  Plus,
  Minus,
  ShoppingCart,
  Layers,
  Edit2,
  SlidersHorizontal,
  Eye,
  AlertTriangle,
  Sparkles,
  Package,
  Trash2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge, StockStatusBadge } from '../ui/Badge';
import { Product } from '../../types';
import { ScanResult } from '../../services/scanner/scannerService';
import { formatCurrency } from '../../lib/utils';
import { calculateStockStatus } from '../../utils/inventoryUtils';

interface ScanFeedbackCardProps {
  result: ScanResult;
  currencySymbol?: string;
  context?: 'billing' | 'inventory' | 'general';
  inCartQuantity?: number;
  onIncrementCart?: (product: Product) => void;
  onDecrementCart?: (productId: string) => void;
  onRemoveFromCart?: (productId: string) => void;
  onViewProduct?: (product: Product) => void;
  onAdjustStock?: (product: Product) => void;
  onEditProduct?: (product: Product) => void;
  onAddNewProduct?: (barcode: string) => void;
}

export const ScanFeedbackCard: React.FC<ScanFeedbackCardProps> = ({
  result,
  currencySymbol = '₹',
  context = 'billing',
  inCartQuantity = 0,
  onIncrementCart,
  onDecrementCart,
  onRemoveFromCart,
  onViewProduct,
  onAdjustStock,
  onEditProduct,
  onAddNewProduct,
}) => {
  const { status, product, barcode } = result;

  // Case 1: Product Found Successfully
  if (status === 'found' && product) {
    // If billing context and quantity is 0, the item was removed from cart
    if (context === 'billing' && inCartQuantity <= 0) {
      return null;
    }

    const stockStatus = calculateStockStatus(
      product.stock_quantity,
      product.min_stock_level
    );

    const unitPrice = Number(product.selling_price) || 0;
    const lineTotal = unitPrice * (inCartQuantity > 0 ? inCartQuantity : 1);

    return (
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700/80 shadow-md space-y-3 animate-in fade-in zoom-in-95 duration-150 ring-1 ring-emerald-500/20">
        {/* Header Ribbon */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <span>
              {context === 'billing'
                ? inCartQuantity > 1
                  ? `In Active Bill (${inCartQuantity} units)`
                  : 'Product Added to Bill'
                : 'Product Found in Inventory'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {product.category && (
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-medium">
                {product.category.name}
              </span>
            )}
            <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
              {product.barcode || product.sku || barcode}
            </span>
          </div>
        </div>

        {/* Product Details with Image & Pricing */}
        <div className="flex items-start gap-3 pt-1">
          {/* Product Image / Icon */}
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <Package className="w-6 h-6 text-slate-400 dark:text-slate-500" />
            )}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  {product.name}
                </h4>
                {product.brand && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Brand: {product.brand}
                  </p>
                )}
              </div>

              {/* Unit Price */}
              <div className="text-right shrink-0">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Rate: {formatCurrency(unitPrice, currencySymbol)}
                </div>
                {context === 'billing' && inCartQuantity > 1 && (
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    &times; {inCartQuantity}
                  </div>
                )}
              </div>
            </div>

            {/* SKU / Stock status */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 mt-1">
              {product.sku && (
                <span>
                  SKU: <strong className="font-mono">{product.sku}</strong>
                </span>
              )}
              <span>
                Stock:{' '}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {product.stock_quantity} {product.unit}
                </strong>
              </span>
              <StockStatusBadge status={stockStatus} />
            </div>
          </div>
        </div>

        {/* Context-Specific Action Bar with Quantity Controls & Line Total */}
        {context === 'billing' ? (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            {/* Quantity Controls & Remove */}
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/80 p-0.5 shadow-xs">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                  onClick={() => {
                    if (onDecrementCart) onDecrementCart(product.id);
                  }}
                  title="Decrease Quantity (Removes item when 0)"
                >
                  <Minus className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200" />
                </Button>

                <span className="w-9 text-center font-mono font-black text-xs text-slate-900 dark:text-white">
                  {inCartQuantity}
                </span>

                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                  onClick={() => {
                    if (onIncrementCart) onIncrementCart(product);
                  }}
                  disabled={inCartQuantity >= Number(product.stock_quantity)}
                  title="Increase Quantity"
                >
                  <Plus className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200" />
                </Button>
              </div>

              {/* Remove Button */}
              {onRemoveFromCart && (
                <button
                  type="button"
                  onClick={() => onRemoveFromCart(product.id)}
                  className="flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 px-2 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  title="Remove product from active bill"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {/* Line Total Calculation */}
            <div className="flex items-center justify-between sm:justify-end gap-2 text-right">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium sm:hidden">
                Product Total:
              </span>
              <div>
                <div className="text-sm sm:text-base font-black text-blue-600 dark:text-blue-400 font-mono">
                  {formatCurrency(lineTotal, currencySymbol)}
                </div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500">
                  Incl. {product.gst_percent}% GST
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Inventory Context Action Buttons */
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {onViewProduct && (
              <Button
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => onViewProduct(product)}
                leftIcon={<Eye className="w-3.5 h-3.5" />}
              >
                View Details
              </Button>
            )}
            {onAdjustStock && (
              <Button
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => onAdjustStock(product)}
                leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
              >
                Adjust Stock
              </Button>
            )}
            {onEditProduct && (
              <Button
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => onEditProduct(product)}
                leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              >
                Edit Product
              </Button>
            )}
            {onIncrementCart && (
              <Button
                size="sm"
                variant="primary"
                className="text-xs font-bold ml-auto"
                onClick={() => onIncrementCart(product)}
                leftIcon={<ShoppingCart className="w-3.5 h-3.5" />}
                disabled={Number(product.stock_quantity) <= 0}
              >
                Add to Bill
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  // Case 2: Out of Stock Product
  if (status === 'out_of_stock' && product) {
    return (
      <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 shadow-xs space-y-3 animate-in fade-in duration-150">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Product Out of Stock</span>
          </div>
          <span className="text-[10px] font-mono bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md">
            {product.barcode || product.sku || barcode}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <div>
            <div className="font-bold text-slate-900 dark:text-white">{product.name}</div>
            <div className="text-amber-700 dark:text-amber-300 mt-0.5">
              Available Stock: <strong>0 {product.unit}</strong>. Stock replenishment required before billing.
            </div>
          </div>
          <div className="text-right font-bold text-slate-700 dark:text-slate-300 font-mono">
            {formatCurrency(product.selling_price, currencySymbol)}
          </div>
        </div>

        {context === 'inventory' && onAdjustStock && (
          <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/60 flex justify-end">
            <Button
              size="sm"
              variant="primary"
              onClick={() => onAdjustStock(product)}
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              Add Restock Transaction
            </Button>
          </div>
        )}
      </div>
    );
  }

  // Case 3: Product Not Found
  if (status === 'not_found') {
    return (
      <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 shadow-xs space-y-3 animate-in fade-in duration-150">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-rose-900 dark:text-rose-200">
              Product Not Found in Catalog
            </h5>
            <p className="text-xs text-rose-700 dark:text-rose-300">
              No active catalog item exists with barcode / SKU <strong className="font-mono">{barcode}</strong> in your active shop.
            </p>
          </div>
        </div>

        {onAddNewProduct && (
          <div className="pt-2 border-t border-rose-200/60 dark:border-rose-800/60 flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => onAddNewProduct(barcode)}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="text-xs font-bold"
            >
              + Create Product ({barcode})
            </Button>
          </div>
        )}
      </div>
    );
  }

  return null;
};

