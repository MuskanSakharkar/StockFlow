import React, { useState, useEffect } from 'react';
import {
  Search,
  QrCode,
  Plus,
  Package,
  Sparkles,
  Check,
  AlertTriangle,
  Layers,
  Image as ImageIcon,
  Tag,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Badge } from '../../../components/ui/Badge';
import { Product, Category } from '../../../types';
import { productsService } from '../../../services/supabase/productsService';
import { categoriesService } from '../../../services/supabase/categoriesService';
import { formatCurrency } from '../../../lib/utils';
import { useCartStore } from '../../../stores/cartStore';
import { useUIStore } from '../../../stores/uiStore';
import { ProductModal } from '../../inventory/ProductModal';

interface ProductSearchCatalogProps {
  shopId: string;
  currencySymbol: string;
  onOpenBarcodeModal: () => void;
}

export const ProductSearchCatalog: React.FC<ProductSearchCatalogProps> = ({
  shopId,
  currencySymbol,
  onOpenBarcodeModal,
}) => {
  const { addItem, items } = useCartStore();
  const { addToast } = useUIStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

  // Fetch shop categories for quick filter pills
  useEffect(() => {
    if (!shopId) return;
    categoriesService.getCategories(shopId).then(setCategories).catch(console.error);
  }, [shopId]);

  // Search products with debouncing
  useEffect(() => {
    if (!shopId) return;

    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await productsService.searchBillingProducts(shopId, searchQuery, 40);
        setProducts(data);
      } catch (err) {
        console.error('Error fetching billing products:', err);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [shopId, searchQuery]);

  // Filter products by selected category
  const filteredProducts = products.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category_id === selectedCategory;
  });

  const handleProductClick = (product: Product) => {
    const res = addItem(product, 1);
    if (res.success) {
      const inCart = items.find((i) => i.product.id === product.id);
      const newQty = (inCart ? inCart.quantity : 0) + 1;
      addToast({
        type: 'success',
        title: 'Product Added',
        message: `"${product.name}" added to cart (Qty: ${newQty}).`,
        duration: 2000,
      });
    } else {
      addToast({
        type: 'error',
        title: 'Cannot Add Product',
        message: res.message || 'Stock limit reached.',
      });
    }
  };

  const handleProductCreated = (newProd: Product) => {
    setIsAddProductModalOpen(false);
    // Add directly to products state & cart
    setProducts((prev) => [newProd, ...prev.filter((p) => p.id !== newProd.id)]);
    const res = addItem(newProd, 1);
    if (res.success) {
      addToast({
        type: 'success',
        title: 'Product Created & Added',
        message: `"${newProd.name}" was saved to inventory and added to your bill.`,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Search & Barcode Bar */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 relative">
            <Input
              placeholder="Search product by name, brand, SKU, or barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              className="py-2.5 text-xs sm:text-sm"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onOpenBarcodeModal}
              leftIcon={<QrCode className="w-4 h-4 text-blue-600" />}
              className="flex-1 sm:flex-none text-xs font-bold"
            >
              Scan Product
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setIsAddProductModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="flex-1 sm:flex-none text-xs"
            >
              Add Product
            </Button>
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-2.5 mt-2.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Items ({products.length})
            </button>
            {categories.map((cat) => {
              const count = products.filter((p) => p.category_id === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: cat.color || '#3b82f6' }}
                  />
                  <span>{cat.name}</span>
                  <span className="text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Product Catalog Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="p-3 space-y-2 animate-pulse">
              <div className="w-full h-24 bg-slate-200 dark:bg-slate-800 rounded-xl" />
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded-md w-1/2" />
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-md w-1/3" />
            </Card>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <Card className="p-10 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <Package className="w-7 h-7 stroke-1" />
          </div>
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {searchQuery ? `No products found for "${searchQuery}"` : 'No active products in inventory'}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-4">
            {searchQuery
              ? 'Try searching with another keyword or barcode, or add this product to inventory directly.'
              : 'Add products in Inventory or click below to create a new product on the fly.'}
          </p>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setIsAddProductModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create New Product
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredProducts.map((product) => {
            const inCartItem = items.find((i) => i.product.id === product.id);
            const inCartQty = inCartItem ? inCartItem.quantity : 0;
            const stock = Number(product.stock_quantity) || 0;
            const minStock = Number(product.min_stock_level) || 5;
            const isOutOfStock = stock <= 0;
            const isLowStock = stock > 0 && stock <= minStock;

            return (
              <div
                key={product.id}
                onClick={() => !isOutOfStock && handleProductClick(product)}
                className={`relative group text-left p-3 rounded-2xl border transition-all select-none flex flex-col justify-between ${
                  isOutOfStock
                    ? 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/60 opacity-60 cursor-not-allowed'
                    : inCartQty > 0
                    ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-300 dark:border-blue-700/80 shadow-xs cursor-pointer hover:border-blue-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-md cursor-pointer'
                }`}
              >
                {/* Quantity in Cart Badge */}
                {inCartQty > 0 && (
                  <div className="absolute -top-2 -right-2 bg-blue-600 text-white font-extrabold text-xs w-6 h-6 rounded-full flex items-center justify-center shadow-md ring-2 ring-white dark:ring-slate-900 z-10 animate-scaleIn">
                    {inCartQty}
                  </div>
                )}

                <div>
                  {/* Image or Icon Container */}
                  <div className="w-full h-24 sm:h-28 rounded-xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center overflow-hidden mb-2.5 relative border border-slate-100 dark:border-slate-800">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                        <Package className="w-8 h-8 stroke-1" />
                      </div>
                    )}

                    {/* Stock Status Badge */}
                    <div className="absolute bottom-1.5 left-1.5 z-1">
                      {isOutOfStock ? (
                        <span className="text-[9px] font-bold bg-rose-500 text-white px-1.5 py-0.5 rounded-md shadow-xs">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="text-[9px] font-bold bg-amber-500 text-white px-1.5 py-0.5 rounded-md shadow-xs">
                          Low: {stock} left
                        </span>
                      ) : (
                        <span className="text-[9px] font-semibold bg-slate-900/80 text-white dark:bg-slate-950/90 px-1.5 py-0.5 rounded-md backdrop-blur-xs">
                          {stock} {product.unit}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Product Title & Brand */}
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                    {product.name}
                  </h4>
                  {product.brand && (
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 truncate">
                      {product.brand}
                    </p>
                  )}

                  {/* SKU / Barcode indicator */}
                  {(product.barcode || product.sku) && (
                    <div className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {product.barcode || product.sku}
                    </div>
                  )}
                </div>

                {/* Price & Action */}
                <div className="pt-2 mt-2 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                      {formatCurrency(product.selling_price, currencySymbol)}
                    </div>
                    {product.gst_percent > 0 && (
                      <div className="text-[9px] text-slate-400">GST: {product.gst_percent}%</div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isOutOfStock}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                      isOutOfStock
                        ? 'bg-slate-100 text-slate-300 dark:bg-slate-800 dark:text-slate-600'
                        : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Add Product Modal */}
      {isAddProductModalOpen && (
        <ProductModal
          isOpen={isAddProductModalOpen}
          onClose={() => setIsAddProductModalOpen(false)}
          onSuccess={handleProductCreated}
          initialData={{
            name: searchQuery || '',
          }}
          categories={categories}
          currencySymbol={currencySymbol}
        />
      )}
    </div>
  );
};
