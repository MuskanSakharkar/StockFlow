import React, { useState, useEffect } from 'react';
import {
  X,
  Package,
  Search,
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { productsService } from '../../services/supabase/productsService';
import { useAuthStore } from '../../stores/authStore';
import { Category, Product, StockStatus } from '../../types';

interface CategoryProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  onAddProduct?: (categoryId: string) => void;
}

export const CategoryProductsModal: React.FC<CategoryProductsModalProps> = ({
  isOpen,
  onClose,
  category,
  onAddProduct,
}) => {
  const navigate = useNavigate();
  const { currentShop } = useAuthStore();
  const currencySymbol = currentShop?.currency_symbol || '₹';

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && category && currentShop?.id) {
      loadCategoryProducts();
    } else {
      setProducts([]);
      setSearch('');
    }
  }, [isOpen, category?.id, currentShop?.id]);

  const loadCategoryProducts = async () => {
    if (!category || !currentShop?.id) return;
    setIsLoading(true);
    try {
      const res = await productsService.getProducts(currentShop.id, {
        categoryId: category.id,
        search: search.trim() || undefined,
        pageSize: 100,
        sortBy: 'name',
        sortOrder: 'asc',
      });
      setProducts(res.data);
    } catch (err) {
      console.error('Failed to load products for category:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadCategoryProducts();
  };

  const getStockBadge = (product: Product) => {
    const qty = Number(product.stock_quantity) || 0;
    const min = Number(product.min_stock_level) || 5;

    if (qty <= 0) {
      return <Badge variant="danger" size="sm">Out of Stock (0)</Badge>;
    }
    if (qty <= min) {
      return <Badge variant="warning" size="sm">Low Stock ({qty})</Badge>;
    }
    return <Badge variant="success" size="sm">In Stock ({qty})</Badge>;
  };

  if (!category) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs"
            style={{ backgroundColor: category.color || '#2563EB' }}
          >
            {category.name.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {category.name}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                {products.length} Products
              </span>
            </div>
            {category.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {category.description}
              </p>
            )}
          </div>
        </div>
      }
      size="2xl"
    >
      <div className="space-y-4">
        {/* Search & Actions Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <Input
              placeholder={`Search products in ${category.name}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
              className="py-1.5 text-xs"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setTimeout(loadCategoryProducts, 0);
                }}
              >
                Clear
              </Button>
            )}
          </form>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={loadCategoryProducts}
              disabled={isLoading}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                navigate(`/inventory?category=${category.id}`);
              }}
              rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
            >
              Manage in Inventory
            </Button>
          </div>
        </div>

        {/* Product List */}
        {isLoading ? (
          <div className="space-y-2 py-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
              <Package className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No products found in this category
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              {search
                ? `No products in "${category.name}" matched your search term "${search}".`
                : `Assign items to "${category.name}" when creating or editing products in Inventory.`}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onClose();
                navigate('/inventory');
              }}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Go to Products Inventory
            </Button>
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100 dark:divide-slate-800">
            {products.map((product) => {
              const sellPrice = Number(product.selling_price) || 0;
              const buyPrice = Number(product.purchase_price) || 0;
              const profitMargin =
                sellPrice > 0 ? (((sellPrice - buyPrice) / sellPrice) * 100).toFixed(1) : '0.0';

              return (
                <div
                  key={product.id}
                  className="pt-2 pb-2 first:pt-0 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 p-2.5 rounded-xl transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {product.name}
                      </span>
                      {product.brand && (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                          • {product.brand}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {product.sku && (
                        <span>
                          SKU: <span className="font-mono text-slate-700 dark:text-slate-300">{product.sku}</span>
                        </span>
                      )}
                      {product.barcode && (
                        <span>
                          Bar: <span className="font-mono text-slate-700 dark:text-slate-300">{product.barcode}</span>
                        </span>
                      )}
                      {product.unit && (
                        <span className="capitalize">Unit: {product.unit}</span>
                      )}
                      {product.gst_percent !== undefined && (
                        <span>GST: {product.gst_percent}%</span>
                      )}
                    </div>
                  </div>

                  {/* Pricing & Stock Column */}
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {currencySymbol}
                        {sellPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                      {buyPrice > 0 && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          ({profitMargin}% margin)
                        </span>
                      )}
                    </div>
                    <div>{getStockBadge(product)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            Linked to Shop Database in Supabase
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
