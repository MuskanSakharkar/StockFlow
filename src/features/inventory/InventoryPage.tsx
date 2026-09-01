import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Clock,
  ArrowUpDown,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  Star,
  RefreshCw,
  TrendingDown,
  Layers,
  Sparkles,
  SlidersHorizontal,
  Archive,
  History,
  DollarSign,
  ChevronDown,
  FileSpreadsheet,
  Download,
  QrCode,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge, StockStatusBadge, ExpiryStatusBadge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ProductModal, ProductFormData } from './ProductModal';
import { StockAdjustModal } from './StockAdjustModal';
import { ProductDetailModal } from './ProductDetailModal';
import { StockTransactionsTable } from './StockTransactionsTable';
import { ImportButton } from '../../components/import/ImportButton';
import { productsService, PaginatedProductsResponse } from '../../services/supabase/productsService';
import { categoriesService } from '../../services/supabase/categoriesService';
import { suppliersService } from '../../services/supabase/suppliersService';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';
import { reportsService } from '../../services/supabase/reportsService';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import {
  Product,
  Category,
  Supplier,
  StockStatus,
  ExpiryStatus,
  InventoryTransactionType,
} from '../../types';
import {
  calculateStockStatus,
  calculateExpiryStatus,
  getExpiryRelativeText,
  formatCurrency,
} from '../../utils/inventoryUtils';

export const InventoryPage: React.FC = () => {
  const { currentShop, user } = useAuthStore();
  const { addToast, setBarcodeModalOpen } = useUIStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('category') || 'all';
  const initialStock = (searchParams.get('stock') as StockStatus) || 'all';
  const initialTab = (searchParams.get('tab') as 'all' | 'low_stock' | 'out_of_stock' | 'expiry' | 'history') || 'all';

  const currencySymbol = currentShop?.currency_symbol || '₹';

  // Tabs
  const [activeTab, setActiveTab] = useState<'all' | 'low_stock' | 'out_of_stock' | 'expiry' | 'history'>(initialTab);

  // Data state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [summary, setSummary] = useState<PaginatedProductsResponse['summary']>({
    totalItems: 0,
    inStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    expiringSoonCount: 0,
    expiredCount: 0,
    totalStockValue: 0,
    totalRetailValue: 0,
  });

  // Query & Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedSupplier, setSelectedSupplier] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<StockStatus | 'all'>(initialStock);
  const [expiryFilter, setExpiryFilter] = useState<ExpiryStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'stock_quantity' | 'selling_price' | 'expiry_date' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showFilters, setShowFilters] = useState(Boolean(initialCat !== 'all' || initialStock !== 'all'));

  // Modals
  const [isLoading, setIsLoading] = useState(true);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [isAdjusting, setIsAdjusting] = useState(false);

  const [detailTarget, setDetailTarget] = useState<Product | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load auxiliary lists (categories & suppliers)
  useEffect(() => {
    if (!currentShop?.id) return;
    const fetchAux = async () => {
      try {
        const [cats, sups] = await Promise.all([
          categoriesService.getCategories(currentShop.id),
          suppliersService.getSuppliers(currentShop.id),
        ]);
        setCategories(cats);
        setSuppliers(sups);
      } catch (e) {
        console.error('Error fetching categories/suppliers:', e);
      }
    };
    fetchAux();
  }, [currentShop?.id]);

  // Load Products list
  const loadProducts = useCallback(async () => {
    if (!currentShop?.id) return;
    setIsLoading(true);

    // Apply tab-specific presets
    let currentStockStatus = stockFilter;
    let currentExpiryStatus = expiryFilter;

    if (activeTab === 'low_stock') {
      currentStockStatus = 'low_stock';
    } else if (activeTab === 'out_of_stock') {
      currentStockStatus = 'out_of_stock';
    } else if (activeTab === 'expiry') {
      currentExpiryStatus = 'expiring_soon';
    }

    try {
      const res = await productsService.getProducts(currentShop.id, {
        search,
        categoryId: selectedCategory,
        supplierId: selectedSupplier,
        stockStatus: currentStockStatus,
        expiryStatus: currentExpiryStatus,
        sortBy,
        sortOrder,
        page,
        pageSize,
      });

      setProducts(res.data);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
      setSummary(res.summary);
    } catch (err: any) {
      console.error('Failed to load products:', err);
      addToast({
        type: 'error',
        title: 'Error loading inventory',
        message: err.message || 'Could not fetch products from database.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    currentShop?.id,
    activeTab,
    search,
    selectedCategory,
    selectedSupplier,
    stockFilter,
    expiryFilter,
    sortBy,
    sortOrder,
    page,
    pageSize,
    addToast,
  ]);

  useEffect(() => {
    if (activeTab !== 'history') {
      loadProducts();
    }
  }, [loadProducts, activeTab]);

  // Handlers
  const handleOpenAddProduct = () => {
    setSelectedProduct(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setSelectedProduct(prod);
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (data: ProductFormData) => {
    if (!currentShop?.id) return;
    setIsSubmitting(true);
    try {
      if (selectedProduct) {
        await productsService.updateProduct(currentShop.id, selectedProduct.id, data, user?.id);
        addToast({
          type: 'success',
          title: 'Product Saved',
          message: `Product "${data.name}" was successfully updated.`,
        });
      } else {
        await productsService.createProduct(currentShop.id, data, user?.id);
        addToast({
          type: 'success',
          title: 'Product Added',
          message: `Product "${data.name}" has been added to inventory.`,
        });
      }
      setIsProductModalOpen(false);
      setSelectedProduct(null);
      await loadProducts();
    } catch (err: any) {
      console.error('Error saving product:', err);
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.message || 'Failed to save product in database.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmStockAdjust = async (params: {
    quantityChange: number;
    transactionType: InventoryTransactionType;
    reason: string;
    referenceId?: string;
  }) => {
    if (!currentShop?.id || !adjustTarget) return;
    setIsAdjusting(true);
    try {
      await productsService.adjustStock(currentShop.id, adjustTarget.id, {
        ...params,
        userId: user?.id,
      });
      addToast({
        type: 'success',
        title: 'Stock Updated',
        message: `Inventory for "${adjustTarget.name}" adjusted successfully.`,
      });
      setAdjustTarget(null);
      await loadProducts();
    } catch (err: any) {
      console.error('Error adjusting stock:', err);
      addToast({
        type: 'error',
        title: 'Adjustment Failed',
        message: err.message || 'Failed to update stock quantity.',
      });
    } finally {
      setIsAdjusting(false);
    }
  };

  const handleToggleFavorite = async (prod: Product) => {
    if (!currentShop?.id) return;
    try {
      const nextFav = !prod.is_favorite;
      await productsService.toggleFavorite(currentShop.id, prod.id, nextFav);
      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, is_favorite: nextFav } : p))
      );
    } catch (e) {
      console.error('Error toggling favorite:', e);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!currentShop?.id || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await productsService.deleteProduct(currentShop.id, deleteTarget.id);
      addToast({
        type: 'success',
        title: 'Product Deleted',
        message: `Product "${deleteTarget.name}" was permanently removed.`,
      });
      setDeleteTarget(null);
      await loadProducts();
    } catch (err: any) {
      console.error('Error deleting product:', err);
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Failed to delete product.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportProductsExcel = () => {
    if (!currentShop) return;
    try {
      excelExporter.exportProductsList(products, currentShop);
      addToast({
        type: 'success',
        title: 'Excel Export Ready',
        message: `${products.length} products exported successfully.`,
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not export products.',
      });
    }
  };

  const handleExportProductsPdf = async () => {
    if (!currentShop) return;
    try {
      const valuation = await reportsService.getInventoryValuationReport(currentShop.id);
      reportPdfGenerator.generateInventoryReportPdf(valuation, currentShop);
      addToast({
        type: 'success',
        title: 'PDF Export Ready',
        message: 'Inventory report PDF has been generated.',
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not generate PDF.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Inventory &amp; Products
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time stock tracking, expiry monitoring, GST pricing, and automated inventory audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ImportButton
            entityType="products"
            entityTitle="Products"
            onSuccess={() => {
              addToast({
                type: 'success',
                title: 'Import Complete',
                message: 'Product catalog updated successfully.',
              });
              loadProducts();
            }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportProductsExcel}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            className="text-xs"
          >
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportProductsPdf}
            leftIcon={<Download className="w-3.5 h-3.5 text-rose-600" />}
            className="text-xs"
          >
            PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadProducts()}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-xs"
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setBarcodeModalOpen(true, 'inventory')}
            leftIcon={<QrCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
            className="text-xs font-bold"
          >
            Scan Product
          </Button>
          <Button size="sm" onClick={handleOpenAddProduct} leftIcon={<Plus className="w-4 h-4" />}>
            Add Product
          </Button>
        </div>
      </div>

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Total Items</span>
            <Package className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-2">
            {summary.totalItems}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Catalog SKUs</div>
        </Card>

        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">In Stock</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
            {summary.inStockCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Optimal inventory</div>
        </Card>

        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Low Stock</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {summary.lowStockCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">&le; min threshold</div>
        </Card>

        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Out of Stock</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-2">
            {summary.outOfStockCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Zero stock balance</div>
        </Card>

        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Expiring Soon</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {summary.expiringSoonCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Within 30 days</div>
        </Card>

        <Card className="p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Stock Value</span>
            <DollarSign className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-base sm:text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-2 truncate">
            {formatCurrency(summary.totalStockValue, currencySymbol)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">At purchase cost</div>
        </Card>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar scroll-smooth pb-0.5 max-w-full">
        <button
          onClick={() => {
            setActiveTab('all');
            setStockFilter('all');
            setExpiryFilter('all');
            setPage(1);
          }}
          className={`shrink-0 whitespace-nowrap pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer touch-manipulation ${
            activeTab === 'all'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Package className="w-4 h-4" />
          All Products
        </button>

        <button
          onClick={() => {
            setActiveTab('low_stock');
            setStockFilter('low_stock');
            setExpiryFilter('all');
            setPage(1);
          }}
          className={`shrink-0 whitespace-nowrap pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer touch-manipulation ${
            activeTab === 'low_stock'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          Low Stock
          {summary.lowStockCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
              {summary.lowStockCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            setActiveTab('out_of_stock');
            setStockFilter('out_of_stock');
            setExpiryFilter('all');
            setPage(1);
          }}
          className={`shrink-0 whitespace-nowrap pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer touch-manipulation ${
            activeTab === 'out_of_stock'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <TrendingDown className="w-4 h-4 text-rose-500" />
          Out of Stock
          {summary.outOfStockCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold">
              {summary.outOfStockCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            setActiveTab('expiry');
            setExpiryFilter('expiring_soon');
            setPage(1);
          }}
          className={`shrink-0 whitespace-nowrap pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer touch-manipulation ${
            activeTab === 'expiry'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Clock className="w-4 h-4 text-rose-500" />
          Expiry Alerts
          {(summary.expiringSoonCount > 0 || summary.expiredCount > 0) && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold">
              {summary.expiringSoonCount + summary.expiredCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`shrink-0 whitespace-nowrap pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer touch-manipulation ${
            activeTab === 'history'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <History className="w-4 h-4 text-slate-500" />
          Inventory Ledger
        </button>
      </div>

      {/* RENDER VIEW ACCORDING TO ACTIVE TAB */}
      {activeTab === 'history' ? (
        <StockTransactionsTable />
      ) : (
        <div className="space-y-4">
          {/* Search & Filter Toolbar */}
          <Card className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-lg">
                <Input
                  placeholder="Search products by name, brand, SKU, barcode, HSN..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  leftIcon={<Search className="w-4 h-4" />}
                  className="py-2"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  variant={showFilters ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                >
                  Filters
                </Button>

                {/* Sort dropdown */}
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [field, ord] = e.target.value.split('-');
                    setSortBy(field as any);
                    setSortOrder(ord as any);
                    setPage(1);
                  }}
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="created_at-desc">Newest First</option>
                  <option value="name-asc">Name (A to Z)</option>
                  <option value="stock_quantity-asc">Stock (Lowest First)</option>
                  <option value="stock_quantity-desc">Stock (Highest First)</option>
                  <option value="selling_price-desc">Price (High to Low)</option>
                  <option value="expiry_date-asc">Expiry Date (Earliest)</option>
                </select>
              </div>
            </div>

            {/* Expandable Advanced Filters */}
            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs animate-in fade-in duration-150">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      setPage(1);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Supplier
                  </label>
                  <select
                    value={selectedSupplier}
                    onChange={(e) => {
                      setSelectedSupplier(e.target.value);
                      setPage(1);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">All Suppliers</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Stock Level Status
                  </label>
                  <select
                    value={stockFilter}
                    onChange={(e) => {
                      setStockFilter(e.target.value as any);
                      setPage(1);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">All Stock Statuses</option>
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock (At / below min)</option>
                    <option value="out_of_stock">Out of Stock (Zero count)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Expiry Status
                  </label>
                  <select
                    value={expiryFilter}
                    onChange={(e) => {
                      setExpiryFilter(e.target.value as any);
                      setPage(1);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="all">All Expiry Statuses</option>
                    <option value="safe">Safe (30+ days / No expiry)</option>
                    <option value="expiring_soon">Expiring Soon (30 days)</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
              </div>
            )}
          </Card>

          {/* Products Table Card */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Product Info</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Stock Status</th>
                    <th className="py-3.5 px-4">Expiry Date</th>
                    <th className="py-3.5 px-4 text-right">Cost Price</th>
                    <th className="py-3.5 px-4 text-right">Selling Price</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {isLoading && (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                        Loading inventory items...
                      </td>
                    </tr>
                  )}

                  {!isLoading && products.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-16 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
                          <Package className="w-6 h-6" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          No products found
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                          {search || selectedCategory !== 'all' || stockFilter !== 'all'
                            ? 'No products matched your current filters. Try resetting search.'
                            : 'Start by adding your first product with barcode, GST slab, and initial stock.'}
                        </p>
                        {!search && (
                          <Button size="sm" onClick={handleOpenAddProduct} leftIcon={<Plus className="w-3.5 h-3.5" />}>
                            Add First Product
                          </Button>
                        )}
                      </td>
                    </tr>
                  )}

                  {!isLoading &&
                    products.map((prod) => {
                      const stockStatus = calculateStockStatus(prod.stock_quantity, prod.min_stock_level);
                      const expiryStatus = calculateExpiryStatus(prod.expiry_date);
                      const expiryText = getExpiryRelativeText(prod.expiry_date);

                      return (
                        <tr
                          key={prod.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
                        >
                          {/* Product Info */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleToggleFavorite(prod)}
                                className="text-slate-300 hover:text-amber-500 transition-colors shrink-0"
                                title={prod.is_favorite ? 'Remove favorite' : 'Add to favorites'}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    prod.is_favorite
                                      ? 'text-amber-500 fill-amber-500'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              </button>

                              <div>
                                <button
                                  onClick={() => setDetailTarget(prod)}
                                  className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-left transition-colors"
                                >
                                  {prod.name}
                                </button>
                                <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                                  {prod.brand && <span className="font-sans font-medium text-slate-500 dark:text-slate-400">{prod.brand}</span>}
                                  {prod.sku && <span>SKU: {prod.sku}</span>}
                                  {prod.barcode && <span>• {prod.barcode}</span>}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3.5 px-4">
                            {prod.category ? (
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold text-white shadow-2xs"
                                style={{ backgroundColor: prod.category.color || '#2563EB' }}
                              >
                                {prod.category.name}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Unassigned</span>
                            )}
                          </td>

                          {/* Stock Status */}
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <StockStatusBadge status={stockStatus} count={prod.stock_quantity} />
                              <div className="text-[11px] text-slate-400">
                                {prod.stock_quantity} {prod.unit} (Min: {prod.min_stock_level})
                              </div>
                            </div>
                          </td>

                          {/* Expiry */}
                          <td className="py-3.5 px-4">
                            {prod.expiry_date ? (
                              <div className="space-y-0.5">
                                <ExpiryStatusBadge status={expiryStatus} dateText={expiryText} />
                                <div className="text-[11px] text-slate-400">
                                  {new Date(prod.expiry_date).toLocaleDateString()}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px]">No Expiry</span>
                            )}
                          </td>

                          {/* Cost Price */}
                          <td className="py-3.5 px-4 text-right font-mono text-slate-600 dark:text-slate-300">
                            {currencySymbol}
                            {Number(prod.purchase_price).toFixed(2)}
                          </td>

                          {/* Selling Price */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                              {currencySymbol}
                              {Number(prod.selling_price).toFixed(2)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {prod.gst_percent}% GST
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setAdjustTarget(prod)}
                                className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Quick Adjust Stock"
                              >
                                <Package className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDetailTarget(prod)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenEditProduct(prod)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Edit Product"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(prod)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                title="Delete Product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {!isLoading && totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <div>
                  Showing {(page - 1) * pageSize + 1} to{' '}
                  {Math.min(page * pageSize, totalCount)} of {totalCount} items
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="px-3 py-1 font-bold text-slate-700 dark:text-slate-300">
                    {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Product Add / Edit Modal */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => {
          setIsProductModalOpen(false);
          setSelectedProduct(null);
        }}
        onSubmit={handleSaveProduct}
        product={selectedProduct}
        categories={categories}
        suppliers={suppliers}
        currencySymbol={currencySymbol}
        defaultGstPercent={currentShop?.default_gst_percent ?? 18}
        isLoading={isSubmitting}
      />

      {/* Stock Adjust Modal */}
      <StockAdjustModal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        onSubmit={handleConfirmStockAdjust}
        product={adjustTarget}
        isLoading={isAdjusting}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        product={detailTarget}
        currencySymbol={currencySymbol}
        onEdit={(prod) => handleOpenEditProduct(prod)}
        onAdjustStock={(prod) => setAdjustTarget(prod)}
      />

      {/* Delete Product Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Product?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All product records, inventory levels, and stock logs for this product will be permanently removed.`}
        confirmText="Delete Product"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};
