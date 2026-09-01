import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Package,
  ShoppingCart,
  Receipt,
  TrendingUp,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Plus,
  ArrowUpRight,
  Store,
  RefreshCw,
  Tags,
  Truck,
  Users,
  Calendar,
  DollarSign,
  ChevronRight,
  ShieldAlert,
  ArrowDownRight,
  CheckCircle2,
  Boxes,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProductModal, ProductFormData } from '../inventory/ProductModal';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { formatCurrency } from '../../lib/utils';
import { homeService, HomeSummaryData } from '../../services/supabase/homeService';
import { productsService } from '../../services/supabase/productsService';
import { categoriesService } from '../../services/supabase/categoriesService';
import { suppliersService } from '../../services/supabase/suppliersService';
import { Category, Supplier, InventoryTransactionType } from '../../types';

export const DashboardPage: React.FC = () => {
  const { currentShop, user } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  const currencySymbol = currentShop?.currency_symbol || '₹';

  const [data, setData] = useState<HomeSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Quick Add Product Modal state
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const loadHomeData = useCallback(async (showRefreshIndicator = false) => {
    if (!currentShop?.id) return;

    if (showRefreshIndicator) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const summary = await homeService.getHomeData(currentShop.id);
      setData(summary);
    } catch (err: any) {
      console.error('Failed to load home metrics:', err);
      setError('Unable to load real-time business statistics. Please check your connection and retry.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [currentShop?.id]);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  // Load auxiliary data for quick ProductModal if opened
  const handleOpenAddProduct = async () => {
    if (!currentShop?.id) return;
    try {
      const [catsRes, suppsRes] = await Promise.all([
        categoriesService.getCategories(currentShop.id),
        suppliersService.getSuppliers(currentShop.id),
      ]);
      setCategories(catsRes);
      setSuppliers(suppsRes);
      setIsAddProductOpen(true);
    } catch (err) {
      console.error('Failed to fetch categories/suppliers for product modal:', err);
      navigate('/inventory');
    }
  };

  const handleCreateProduct = async (formData: ProductFormData) => {
    if (!currentShop?.id) return;
    setIsSavingProduct(true);
    try {
      await productsService.createProduct(
        currentShop.id,
        {
          name: formData.name,
          brand: formData.brand || null,
          category_id: formData.category_id || null,
          sku: formData.sku || null,
          barcode: formData.barcode || null,
          qr_code: formData.qr_code || null,
          hsn_code: formData.hsn_code || null,
          gst_percent: formData.gst_percent,
          purchase_price: formData.purchase_price,
          selling_price: formData.selling_price,
          mrp: formData.mrp,
          stock_quantity: formData.stock_quantity,
          min_stock_level: formData.min_stock_level,
          unit: formData.unit,
          weight: formData.weight ?? null,
          volume: formData.volume ?? null,
          supplier_id: formData.supplier_id || null,
          manufacturer: formData.manufacturer || null,
          expiry_date: formData.expiry_date || null,
          batch_number: formData.batch_number || null,
          shelf_location: formData.shelf_location || null,
          image_url: formData.image_url || null,
          description: formData.description || null,
          is_favorite: formData.is_favorite ?? false,
          is_archived: formData.is_archived ?? false,
        },
        user?.id
      );

      addToast({
        type: 'success',
        title: 'Product Created',
        message: `${formData.name} was successfully registered.`,
      });

      setIsAddProductOpen(false);
      loadHomeData(true);
    } catch (err: any) {
      console.error('Error creating product:', err);
      addToast({
        type: 'error',
        title: 'Failed to create product',
        message: err.message || 'An error occurred while saving to database.',
      });
    } finally {
      setIsSavingProduct(false);
    }
  };

  const renderTransactionBadge = (type: InventoryTransactionType) => {
    switch (type) {
      case 'stock_added':
      case 'import':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <TrendingUp className="w-3 h-3 text-emerald-600" />
            Stock In
          </span>
        );
      case 'stock_removed':
      case 'damage':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
            <ArrowDownRight className="w-3 h-3 text-rose-600" />
            Stock Out
          </span>
        );
      case 'sale':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
            <ShoppingCart className="w-3 h-3 text-blue-600" />
            Billed Sale
          </span>
        );
      case 'manual_adjustment':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
            <Boxes className="w-3 h-3 text-amber-600" />
            Audit Adjusted
          </span>
        );
      case 'return':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
            <RefreshCw className="w-3 h-3 text-purple-600" />
            Customer Return
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {type}
          </span>
        );
    }
  };

  const currentDateFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Store className="w-4 h-4" />
            <span>StockFlow &bull; Home</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {currentShop?.name || 'StockFlow Retail'}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1.5">
            <span className="flex items-center gap-1 text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              {currentDateFormatted}
            </span>
            <span className="text-slate-600">&bull;</span>
            <span className="capitalize bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded font-medium text-[11px]">
              {currentShop?.business_type?.replace('_', ' ') || 'Retail'}
            </span>
            <span className="text-slate-600">&bull;</span>
            <span className="text-slate-400">
              Default GST: <strong className="text-slate-200">{currentShop?.default_gst_percent ?? 18}%</strong>
            </span>
          </div>
        </div>

        {/* Action Shortcuts */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => loadHomeData(true)}
            disabled={isLoading || isRefreshing}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={handleOpenAddProduct}
            className="bg-white/15 hover:bg-white/25 text-white border border-white/20"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Product
          </Button>

          <NavLink to="/billing">
            <Button
              size="md"
              className="bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/30 font-bold"
              leftIcon={<ShoppingCart className="w-4 h-4" />}
            >
              Quick Billing
            </Button>
          </NavLink>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-medium min-w-0">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => loadHomeData(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* 2. Business Overview Cards (8 Required Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Products */}
        <Card
          onClick={() => navigate('/inventory')}
          className="cursor-pointer hover:border-blue-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Products
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalProducts.toLocaleString() ?? 0}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>Active catalog items</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-blue-600" />
            </div>
          </div>
        </Card>

        {/* 2. Inventory Value */}
        <Card
          onClick={() => navigate('/inventory')}
          className="cursor-pointer hover:border-indigo-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Inventory Value
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                {formatCurrency(data?.inventoryValue ?? 0, currencySymbol)}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>Total Buy Valuation</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600" />
            </div>
          </div>
        </Card>

        {/* 3. Today's Sales */}
        <Card
          onClick={() => navigate('/bills')}
          className="cursor-pointer hover:border-emerald-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Today&apos;s Sales
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
                {formatCurrency(data?.todaySales ?? 0, currencySymbol)}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>{data?.todayBillsCount ?? 0} invoices today</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-emerald-600" />
            </div>
          </div>
        </Card>

        {/* 4. Monthly Sales */}
        <Card
          onClick={() => navigate('/bills')}
          className="cursor-pointer hover:border-emerald-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Monthly Sales
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                {formatCurrency(data?.monthlySales ?? 0, currencySymbol)}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>{data?.monthlyBillsCount ?? 0} bills this month</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-teal-600" />
            </div>
          </div>
        </Card>

        {/* 5. Total Bills */}
        <Card
          onClick={() => navigate('/bills')}
          className="cursor-pointer hover:border-blue-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Bills
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {data?.totalBills.toLocaleString() ?? 0}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>All-time completed</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-sky-600" />
            </div>
          </div>
        </Card>

        {/* 6. Low Stock */}
        <Card
          onClick={() => navigate('/inventory?tab=low_stock')}
          className="cursor-pointer hover:border-amber-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Low Stock
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                {data?.lowStockCount ?? 0}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>Reorder threshold</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-amber-600" />
            </div>
          </div>
        </Card>

        {/* 7. Out of Stock */}
        <Card
          onClick={() => navigate('/inventory?stock=out_of_stock')}
          className="cursor-pointer hover:border-rose-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Out of Stock
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <AlertOctagon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {data?.outOfStockCount ?? 0}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>Zero stock items</span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-rose-600" />
            </div>
          </div>
        </Card>

        {/* 8. Expiring Soon */}
        <Card
          onClick={() => navigate('/inventory?tab=expiry')}
          className="cursor-pointer hover:border-purple-500/50 transition-all hover:shadow-md flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Expiring Soon
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
                {data?.expiringSoonCount ?? 0}
              </div>
            )}
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>
                {data?.expiredCount ? `${data.expiredCount} expired` : 'Next 30 days'}
              </span>
              <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* 3. Quick Actions Section */}
      <Card className="p-6">
        <CardHeader className="pb-3 mb-2">
          <div>
            <CardTitle>Quick Business Operations</CardTitle>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Instant entry points for billing, inventory management, vendor contacts, and master catalogs.
            </p>
          </div>
        </CardHeader>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mt-3">
          {/* Quick Billing */}
          <NavLink
            to="/billing"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/30 hover:border-blue-500 hover:bg-blue-100/50 dark:hover:bg-blue-900/40 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-2 shadow-sm group-hover:scale-105 transition-transform">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs text-blue-700 dark:text-blue-300">Quick Billing</span>
            <span className="text-[10px] text-blue-600/70 dark:text-blue-400/70 mt-0.5">Fast POS checkout</span>
          </NavLink>

          {/* Add Product */}
          <button
            type="button"
            onClick={handleOpenAddProduct}
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Plus className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">Add Product</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Catalog &amp; Barcode</span>
          </button>

          {/* Billing / POS */}
          <NavLink
            to="/billing"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Receipt className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">Billing</span>
            <span className="text-[10px] text-slate-400 mt-0.5">New Sale Register</span>
          </NavLink>

          {/* Categories */}
          <NavLink
            to="/categories"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-500 hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Tags className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">Categories</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Organize groups</span>
          </NavLink>

          {/* Inventory */}
          <NavLink
            to="/inventory"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">Inventory</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Full stock list</span>
          </NavLink>

          {/* Suppliers */}
          <NavLink
            to="/suppliers"
            className="flex flex-col items-center text-center p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-500 hover:bg-amber-50/30 dark:hover:bg-amber-950/20 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Truck className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">Suppliers</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Vendor directory</span>
          </NavLink>
        </div>
      </Card>

      {/* 4. Sales Overview & Inventory Breakdown (Two Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Sales Overview (7 cols) */}
        <Card className="lg:col-span-7 flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" />
                Sales &amp; Revenue Overview
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Real sales generated from completed bills in your active store.
              </p>
            </div>
            <NavLink to="/bills" className="text-xs font-semibold text-blue-600 hover:underline">
              View All Bills
            </NavLink>
          </CardHeader>

          {isLoading ? (
            <div className="py-12 space-y-3">
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3 animate-pulse" />
              <div className="h-40 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            </div>
          ) : data?.totalBills === 0 || !data?.salesTrend.some((d) => d.sales > 0) ? (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No sales data yet
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-5">
                Completed invoices will appear here as your business makes sales through POS billing.
              </p>
              <NavLink to="/billing">
                <Button size="sm" variant="primary" leftIcon={<ShoppingCart className="w-3.5 h-3.5" />}>
                  Open POS &amp; Create First Bill
                </Button>
              </NavLink>
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              {/* Sales Key Metrics Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">Today&apos;s Revenue</div>
                  <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(data.todaySales, currencySymbol)}
                  </div>
                  <div className="text-[10px] text-slate-500">{data.todayBillsCount} bills today</div>
                </div>

                <div>
                  <div className="text-[11px] text-slate-400 font-medium">This Month</div>
                  <div className="text-base font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(data.monthlySales, currencySymbol)}
                  </div>
                  <div className="text-[10px] text-slate-500">{data.monthlyBillsCount} monthly bills</div>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-slate-400 font-medium">Avg. Ticket Value</div>
                  <div className="text-base font-extrabold text-slate-900 dark:text-white">
                    {data.totalBills > 0
                      ? formatCurrency(data.monthlySales / Math.max(data.monthlyBillsCount, 1), currencySymbol)
                      : formatCurrency(0, currencySymbol)}
                  </div>
                  <div className="text-[10px] text-slate-500">Per bill average</div>
                </div>
              </div>

              {/* 7-Day Trend Visual Bars */}
              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Last 7 Days Sales Trend
                </div>
                <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4 px-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                  {(() => {
                    const maxSales = Math.max(...data.salesTrend.map((d) => d.sales), 1);
                    return data.salesTrend.map((item, idx) => {
                      const heightPercent = Math.max(Math.round((item.sales / maxSales) * 100), 8);
                      const isToday = idx === data.salesTrend.length - 1;
                      return (
                        <div key={item.date} className="flex flex-col items-center h-full justify-end group relative">
                          {/* Tooltip on hover */}
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow pointer-events-none whitespace-nowrap z-10">
                            {formatCurrency(item.sales, currencySymbol)} ({item.billsCount} bills)
                          </div>

                          <div
                            className={`w-full max-w-[28px] rounded-t-md transition-all ${
                              isToday
                                ? 'bg-emerald-500 hover:bg-emerald-400'
                                : 'bg-blue-500/80 hover:bg-blue-500'
                            }`}
                            style={{ height: `${heightPercent}%` }}
                          />
                          <span className={`text-[10px] mt-1.5 font-medium ${isToday ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                            {item.label}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Right Column: Inventory Overview & Health (5 cols) */}
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Boxes className="w-4 h-4 text-blue-600" />
                Inventory Health
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Real stock status distribution in Supabase.
              </p>
            </div>
            <NavLink to="/inventory" className="text-xs font-semibold text-blue-600 hover:underline">
              Manage
            </NavLink>
          </CardHeader>

          {isLoading ? (
            <div className="py-12 space-y-3">
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2 animate-pulse" />
              <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            </div>
          ) : data?.totalProducts === 0 ? (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3">
                <Package className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No inventory items registered
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto mt-1 mb-5">
                Add products with buy prices, MRP, and stock quantities to monitor live stock health.
              </p>
              <Button size="sm" variant="primary" onClick={handleOpenAddProduct} leftIcon={<Plus className="w-3.5 h-3.5" />}>
                Add First Product
              </Button>
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              {/* Distribution Bar */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                  <span>Stock Distribution</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {data?.totalProducts} Total Items
                  </span>
                </div>
                <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                  {data && data.totalProducts > 0 && (
                    <>
                      <div
                        style={{ width: `${(data.inStockCount / data.totalProducts) * 100}%` }}
                        className="bg-emerald-500"
                        title={`In Stock: ${data.inStockCount}`}
                      />
                      <div
                        style={{ width: `${(data.lowStockCount / data.totalProducts) * 100}%` }}
                        className="bg-amber-500"
                        title={`Low Stock: ${data.lowStockCount}`}
                      />
                      <div
                        style={{ width: `${(data.outOfStockCount / data.totalProducts) * 100}%` }}
                        className="bg-rose-500"
                        title={`Out of Stock: ${data.outOfStockCount}`}
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Status List Breakdown */}
              <div className="space-y-2">
                <NavLink
                  to="/inventory"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Optimal In Stock
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {data?.inStockCount ?? 0}
                  </span>
                </NavLink>

                <NavLink
                  to="/inventory?tab=low_stock"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Low Stock (Reorder Alert)
                    </span>
                  </div>
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                    {data?.lowStockCount ?? 0}
                  </span>
                </NavLink>

                <NavLink
                  to="/inventory?stock=out_of_stock"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Out of Stock (Zero Inventory)
                    </span>
                  </div>
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {data?.outOfStockCount ?? 0}
                  </span>
                </NavLink>

                <NavLink
                  to="/inventory?tab=expiry"
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Expiring Soon / Expired
                    </span>
                  </div>
                  <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                    {(data?.expiringSoonCount ?? 0) + (data?.expiredCount ?? 0)}
                  </span>
                </NavLink>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 5. Recent Bills & Recent Inventory Activity (Two Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bills Card */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-600" />
                Recent Bills &amp; Invoices
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Latest completed retail sales
              </p>
            </div>
            <NavLink to="/bills" className="text-xs font-semibold text-blue-600 hover:underline">
              View All Bills
            </NavLink>
          </CardHeader>

          {isLoading ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !data?.recentBills || data.recentBills.length === 0 ? (
            <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                <Receipt className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium">Your completed invoices will appear here.</p>
              <NavLink to="/billing" className="inline-block mt-1">
                <Button size="sm" variant="outline">
                  Create First Bill
                </Button>
              </NavLink>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {data.recentBills.map((bill) => (
                <div
                  key={bill.id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-xl transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                        {bill.invoice_number}
                      </span>
                      <span className="capitalize text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                        {bill.payment_method}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {bill.customer_name || 'Walk-in Customer'} &bull;{' '}
                      {new Date(bill.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(Number(bill.grand_total) || 0, currencySymbol)}
                    </div>
                    <span
                      className={`inline-block text-[10px] font-semibold px-2 py-0.2 rounded-full ${
                        bill.payment_status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {bill.payment_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Activity Audit Ledger */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Recent Inventory Activity
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Real stock movements and audit records
              </p>
            </div>
            <NavLink to="/inventory?tab=history" className="text-xs font-semibold text-blue-600 hover:underline">
              View Audit Ledger
            </NavLink>
          </CardHeader>

          {isLoading ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !data?.recentTransactions || data.recentTransactions.length === 0 ? (
            <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                <Boxes className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium">No stock movements or adjustments recorded yet.</p>
              <NavLink to="/inventory" className="inline-block mt-1">
                <Button size="sm" variant="outline">
                  Go to Inventory
                </Button>
              </NavLink>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {data.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                        {tx.product_name}
                      </span>
                      {renderTransactionBadge(tx.transaction_type)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                      {tx.reason || 'Inventory update'} &bull;{' '}
                      {new Date(tx.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-mono font-bold ${
                        tx.quantity_change > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : tx.quantity_change < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-600'
                      }`}
                    >
                      {tx.quantity_change > 0 ? `+${tx.quantity_change}` : tx.quantity_change}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Balance: {tx.new_quantity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Top-Selling Products (if available) */}
      {data && data.topSellingProducts.length > 0 && (
        <Card className="p-6">
          <CardHeader className="pb-3 mb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Top Selling Products
              </CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Calculated from completed bill items in your active store.
              </p>
            </div>
          </CardHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-3">
            {data.topSellingProducts.map((item, idx) => (
              <div
                key={item.productId || item.productName}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {item.totalQuantity} sold
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                    {item.productName}
                  </h4>
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
                  {formatCurrency(item.totalRevenue, currencySymbol)} revenue
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quick Add Product Modal */}
      <ProductModal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        onSubmit={handleCreateProduct}
        categories={categories}
        suppliers={suppliers}
        currencySymbol={currencySymbol}
        defaultGstPercent={currentShop?.default_gst_percent ?? 18}
        isLoading={isSavingProduct}
      />
    </div>
  );
};
