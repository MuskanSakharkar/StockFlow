import React from 'react';
import {
  Tag,
  DollarSign,
  Package,
  Calendar,
  Building,
  MapPin,
  Barcode,
  Layers,
  Sparkles,
  Edit2,
  TrendingUp,
  Clock,
  Archive,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { StockStatusBadge, ExpiryStatusBadge } from '../../components/ui/Badge';
import { Product } from '../../types';
import {
  calculateStockStatus,
  calculateExpiryStatus,
  getExpiryRelativeText,
  calculatePricingMetrics,
} from '../../utils/inventoryUtils';

export interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onEdit: (product: Product) => void;
  onAdjustStock: (product: Product) => void;
  currencySymbol?: string;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  isOpen,
  onClose,
  product,
  onEdit,
  onAdjustStock,
  currencySymbol = '₹',
}) => {
  if (!product) return null;

  const stockStatus = calculateStockStatus(product.stock_quantity, product.min_stock_level);
  const expiryStatus = calculateExpiryStatus(product.expiry_date);
  const expiryText = getExpiryRelativeText(product.expiry_date);
  const { profit, profitMarginPercent, markupPercent } = calculatePricingMetrics(
    product.purchase_price,
    product.selling_price
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product.name}
      description={product.brand ? `Brand: ${product.brand}` : 'Product Details & Stock Metrics'}
      maxWidth="2xl"
    >
      <div className="p-6 space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <StockStatusBadge status={stockStatus} count={product.stock_quantity} />
              {product.expiry_date && (
                <ExpiryStatusBadge status={expiryStatus} dateText={expiryText} />
              )}
              {product.is_favorite && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                  <Sparkles className="w-3 h-3 text-amber-500 fill-amber-500" />
                  Favorite
                </span>
              )}
              {product.is_archived && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  <Archive className="w-3 h-3" />
                  Archived
                </span>
              )}
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
              {product.category && (
                <span
                  className="px-2 py-0.5 rounded text-white text-[11px] font-semibold"
                  style={{ backgroundColor: product.category.color || '#2563EB' }}
                >
                  {product.category.name}
                </span>
              )}
              <span>Unit: <strong className="text-slate-700 dark:text-slate-200 uppercase">{product.unit}</strong></span>
              {product.hsn_code && <span>HSN: <strong className="font-mono text-slate-700 dark:text-slate-200">{product.hsn_code}</strong></span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onAdjustStock(product);
              }}
              leftIcon={<Package className="w-3.5 h-3.5" />}
            >
              Adjust Stock
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              leftIcon={<Edit2 className="w-3.5 h-3.5" />}
            >
              Edit
            </Button>
          </div>
        </div>

        {/* Pricing & Profit Grid */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5" />
            Pricing &amp; Margins
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
              <div className="text-[11px] text-slate-400">Purchase Cost</div>
              <div className="text-base font-extrabold text-slate-800 dark:text-white mt-0.5">
                {currencySymbol}
                {Number(product.purchase_price).toFixed(2)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
              <div className="text-[11px] text-slate-400">Selling Price</div>
              <div className="text-base font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                {currencySymbol}
                {Number(product.selling_price).toFixed(2)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
              <div className="text-[11px] text-slate-400">Profit / Margin</div>
              <div
                className={`text-base font-extrabold mt-0.5 ${
                  profit >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {currencySymbol}
                {profit.toFixed(2)}{' '}
                <span className="text-xs font-medium">({profitMarginPercent}%)</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
              <div className="text-[11px] text-slate-400">GST Slab / MRP</div>
              <div className="text-base font-extrabold text-slate-800 dark:text-white mt-0.5">
                {product.gst_percent}% GST{' '}
                {product.mrp ? (
                  <span className="text-xs text-slate-400 font-normal">
                    (MRP {currencySymbol}{product.mrp})
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Inventory & Tracking Details */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
            <Barcode className="w-3.5 h-3.5" />
            Inventory &amp; Codes
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Current Stock:</span>
                <strong className="text-slate-900 dark:text-white">
                  {product.stock_quantity} {product.unit}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Low Stock Alert:</span>
                <strong className="text-slate-900 dark:text-white">
                  &le; {product.min_stock_level} {product.unit}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Shelf Location:</span>
                <strong className="text-slate-900 dark:text-white">
                  {product.shelf_location || 'Not Specified'}
                </strong>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">SKU:</span>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {product.sku || 'N/A'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Barcode:</span>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {product.barcode || 'N/A'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Batch Number:</span>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {product.batch_number || 'N/A'}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Supplier & Expiry Section */}
        {(product.supplier || product.expiry_date || product.manufacturer) && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5" />
              Supplier &amp; Expiry
            </h4>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs">
              {product.supplier && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Supplier:</span>
                  <strong className="text-slate-900 dark:text-white">
                    {product.supplier.name} {product.supplier.phone ? `(${product.supplier.phone})` : ''}
                  </strong>
                </div>
              )}
              {product.expiry_date && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Expiry Date:</span>
                  <strong className="text-slate-900 dark:text-white">
                    {new Date(product.expiry_date).toLocaleDateString()} ({expiryText})
                  </strong>
                </div>
              )}
              {product.manufacturer && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Manufacturer:</span>
                  <span className="text-slate-700 dark:text-slate-300">{product.manufacturer}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Description */}
        {product.description && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Description / Notes
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              {product.description}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
