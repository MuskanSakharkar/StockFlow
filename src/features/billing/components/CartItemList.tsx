import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  Percent,
  AlertCircle,
  Tag,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { CartItem } from '../../../types';
import { formatCurrency } from '../../../lib/utils';
import { useCartStore } from '../../../stores/cartStore';
import { useUIStore } from '../../../stores/uiStore';

interface CartItemListProps {
  currencySymbol: string;
}

export const CartItemList: React.FC<CartItemListProps> = ({ currencySymbol }) => {
  const { items, updateQuantity, removeItem, updateItemDiscount, clearCart } = useCartStore();
  const { addToast } = useUIStore();

  const [activeDiscountItemId, setActiveDiscountItemId] = useState<string | null>(null);

  const handleQtyChange = (productId: string, newQty: number) => {
    const res = updateQuantity(productId, newQty);
    if (!res.success) {
      addToast({
        type: 'error',
        title: 'Quantity Exceeds Stock',
        message: res.message || 'Cannot exceed available inventory.',
      });
    }
  };

  if (items.length === 0) {
    return (
      <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
          <ShoppingCart className="w-6 h-6 stroke-1" />
        </div>
        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
          Cart is Empty
        </h4>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto mt-1">
          Click any product from the catalog or lookup a barcode to begin billing.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
        <span>Cart Items ({items.length})</span>
        <button
          type="button"
          onClick={clearCart}
          className="text-[11px] text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
        >
          <Trash2 className="w-3 h-3" />
          <span>Clear All</span>
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[320px] overflow-y-auto pr-1">
        {items.map((item) => {
          const availableStock = Number(item.product.stock_quantity) || 0;
          const isAtMaxStock = item.quantity >= availableStock;

          return (
            <div key={item.product.id} className="py-2.5 space-y-1.5 group">
              {/* Top Row: Title, Unit Price, Line Total, Delete */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.product.name}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>
                      {formatCurrency(item.unit_price, currencySymbol)} / {item.product.unit}
                    </span>
                    {item.gst_percent > 0 && (
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded text-slate-500">
                        GST: {item.gst_percent}%
                      </span>
                    )}
                    <span className="text-slate-400 font-mono">
                      (Stock: {availableStock})
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(item.total_amount, currencySymbol)}
                  </div>
                  {item.discount_amount > 0 && (
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      -{formatCurrency(item.discount_amount, currencySymbol)} ({item.discount_percent}%)
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.product.id)}
                  className="text-slate-300 hover:text-rose-600 dark:text-slate-600 dark:hover:text-rose-400 p-1 transition-colors"
                  title="Remove Item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bottom Row: Quantity Selector & Item Discount Button */}
              <div className="flex items-center justify-between pt-1">
                {/* Quantity Controls */}
                <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                  <button
                    type="button"
                    onClick={() => handleQtyChange(item.product.id, item.quantity - 1)}
                    className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 shadow-2xs flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold"
                  >
                    <Minus className="w-3 h-3" />
                  </button>

                  <input
                    type="number"
                    min="1"
                    max={availableStock}
                    value={item.quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val)) {
                        handleQtyChange(item.product.id, val);
                      }
                    }}
                    className="w-10 text-center text-xs font-bold bg-transparent text-slate-900 dark:text-white focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={isAtMaxStock}
                    onClick={() => handleQtyChange(item.product.id, item.quantity + 1)}
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shadow-2xs transition-colors ${
                      isAtMaxStock
                        ? 'bg-slate-100 text-slate-300 dark:bg-slate-800 dark:text-slate-600 cursor-not-allowed'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                {/* Item Discount Toggle */}
                <div className="flex items-center gap-1.5">
                  {activeDiscountItemId === item.product.id ? (
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-blue-400 rounded-lg p-0.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Disc %"
                        value={item.discount_percent || ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          updateItemDiscount(item.product.id, val);
                        }}
                        autoFocus
                        onBlur={() => setActiveDiscountItemId(null)}
                        className="w-14 text-xs font-bold px-1.5 py-0.5 text-center focus:outline-none text-slate-900 dark:text-white"
                      />
                      <span className="text-[10px] text-slate-400 pr-1">%</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveDiscountItemId(item.product.id)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded-lg border transition-colors flex items-center gap-1 ${
                        item.discount_percent > 0
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <Percent className="w-2.5 h-2.5" />
                      <span>{item.discount_percent > 0 ? `${item.discount_percent}% Disc` : 'Item Disc'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
