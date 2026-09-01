import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  Package,
  Layers,
  Percent,
  Boxes,
  History,
  FileSpreadsheet,
  Download,
  Calendar,
  RefreshCw,
  AlertCircle,
  Clock,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Bill } from '../../types';
import {
  reportsService,
  DateFilterPreset,
  getDateRangeFromPreset,
  SalesReportData,
  ProductReportData,
  CategoryReportData,
  GstReportData,
  InventoryValuationData,
  InventoryMovementData,
} from '../../services/supabase/reportsService';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';
import { SalesTab } from './components/SalesTab';
import { ProductsTab } from './components/ProductsTab';
import { CategoriesTab } from './components/CategoriesTab';
import { GstTaxTab } from './components/GstTaxTab';
import { InventoryValuationTab } from './components/InventoryValuationTab';
import { StockMovementTab } from './components/StockMovementTab';
import { InvoiceDetailModal } from '../bills/components/InvoiceDetailModal';

type ReportTab = 'sales' | 'products' | 'categories' | 'tax' | 'inventory' | 'movements';

export const ReportsPage: React.FC = () => {
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();

  // Tab & Filter State
  const [activeTab, setActiveTab] = useState<ReportTab>('sales');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('this_month');
  const [customStartDate, setCustomStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [customEndDate, setCustomEndDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });

  // Report Data States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [salesData, setSalesData] = useState<SalesReportData | null>(null);
  const [productData, setProductData] = useState<ProductReportData | null>(null);
  const [categoryData, setCategoryData] = useState<CategoryReportData | null>(null);
  const [gstData, setGstData] = useState<GstReportData | null>(null);
  const [inventoryData, setInventoryData] = useState<InventoryValuationData | null>(null);
  const [movementData, setMovementData] = useState<InventoryMovementData | null>(null);

  // Selected bill for invoice preview modal
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  const currencySymbol = currentShop?.currency_symbol || '₹';

  // Load Data for active tab and date filter
  const fetchReportData = useCallback(async () => {
    if (!currentShop?.id) return;
    setLoading(true);
    setError(null);

    try {
      const range = getDateRangeFromPreset(datePreset, customStartDate, customEndDate);
      const options = {
        startDate: range.startDate,
        endDate: range.endDate,
        preset: datePreset,
      };

      if (activeTab === 'sales') {
        const res = await reportsService.getSalesReport(currentShop.id, options);
        setSalesData(res);
      } else if (activeTab === 'products') {
        const res = await reportsService.getProductSalesReport(currentShop.id, options);
        setProductData(res);
      } else if (activeTab === 'categories') {
        const res = await reportsService.getCategorySalesReport(currentShop.id, options);
        setCategoryData(res);
      } else if (activeTab === 'tax') {
        const res = await reportsService.getGstTaxReport(currentShop.id, options);
        setGstData(res);
      } else if (activeTab === 'inventory') {
        const res = await reportsService.getInventoryValuationReport(currentShop.id);
        setInventoryData(res);
      } else if (activeTab === 'movements') {
        const res = await reportsService.getInventoryMovementReport(currentShop.id, options);
        setMovementData(res);
      }
    } catch (err: any) {
      console.error('Failed to load report:', err);
      setError(err.message || 'Failed to load report analytics. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [currentShop?.id, activeTab, datePreset, customStartDate, customEndDate]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  // Current date range label helper
  const getDateRangeLabel = () => {
    if (activeTab === 'inventory') return 'Live Valuation';
    if (datePreset === 'today') return 'Today';
    if (datePreset === 'yesterday') return 'Yesterday';
    if (datePreset === 'this_week') return 'This Week';
    if (datePreset === 'this_month') return 'This Month';
    if (datePreset === 'last_month') return 'Last Month';
    if (datePreset === 'last_7_days') return 'Last 7 Days';
    if (datePreset === 'last_30_days') return 'Last 30 Days';
    if (datePreset === 'this_year') return 'This Year';
    return `${customStartDate} to ${customEndDate}`;
  };

  // Excel Export Handler
  const handleExportExcel = async () => {
    if (!currentShop) return;
    setExporting(true);
    try {
      const label = getDateRangeLabel();

      if (activeTab === 'sales' && salesData) {
        excelExporter.exportSalesReport(salesData, currentShop, label);
      } else if (activeTab === 'products' && productData) {
        excelExporter.exportProductReport(productData, currentShop, label);
      } else if (activeTab === 'categories' && categoryData) {
        excelExporter.exportCategoryReport(categoryData, currentShop, label);
      } else if (activeTab === 'tax' && gstData) {
        excelExporter.exportGstReport(gstData, currentShop, label);
      } else if (activeTab === 'inventory' && inventoryData) {
        excelExporter.exportInventoryValuation(inventoryData, currentShop);
      } else if (activeTab === 'movements' && movementData) {
        excelExporter.exportInventoryMovements(movementData, currentShop, label);
      } else {
        throw new Error('No data available to export.');
      }

      addToast({
        type: 'success',
        title: 'Excel Export Ready',
        message: 'The spreadsheet has been downloaded successfully.',
      });
    } catch (err: any) {
      console.error('Export failed:', err);
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: err.message || 'Could not export Excel file.',
      });
    } finally {
      setExporting(false);
    }
  };

  // PDF Export Handler
  const handleExportPdf = async () => {
    if (!currentShop) return;
    setExporting(true);
    try {
      const label = getDateRangeLabel();

      if (activeTab === 'sales' && salesData) {
        reportPdfGenerator.generateSalesReportPdf(salesData, currentShop, label);
      } else if (activeTab === 'products' && productData) {
        reportPdfGenerator.generateProductReportPdf(productData, currentShop, label);
      } else if (activeTab === 'categories' && categoryData) {
        reportPdfGenerator.generateCategoryReportPdf(categoryData, currentShop, label);
      } else if (activeTab === 'tax' && gstData) {
        reportPdfGenerator.generateGstReportPdf(gstData, currentShop, label);
      } else if (activeTab === 'inventory' && inventoryData) {
        reportPdfGenerator.generateInventoryReportPdf(inventoryData, currentShop);
      } else if (activeTab === 'movements' && movementData) {
        reportPdfGenerator.generateInventoryMovementsPdf(movementData, currentShop, label);
      } else {
        throw new Error('No report data available to export.');
      }

      addToast({
        type: 'success',
        title: 'PDF Export Ready',
        message: 'The formal report document has been generated.',
      });
    } catch (err: any) {
      console.error('PDF export failed:', err);
      addToast({
        type: 'error',
        title: 'PDF Generation Failed',
        message: err.message || 'Could not generate report PDF.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Reports &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time business intelligence, GST filing schedules, stock valuation, and audit trail exports.
          </p>
        </div>

        {/* Global Export & Action Buttons (Responsive Layout) */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReportData}
            disabled={loading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            className="text-xs flex-1 sm:flex-initial"
          >
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            disabled={loading || exporting}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex-1 sm:flex-initial"
          >
            Excel (.xlsx)
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={loading || exporting}
            leftIcon={<Download className="w-3.5 h-3.5 text-rose-600" />}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex-1 sm:flex-initial"
          >
            PDF Report
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.print()}
            title="Print Current Report View"
            className="hidden md:inline-flex text-xs shrink-0"
          >
            <Printer className="w-4 h-4 text-slate-500" />
          </Button>
        </div>
      </div>

      {/* Main Tabs Navigation (Smooth Horizontal Scrollable on Mobile/Tablet) */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 pt-0.5">
          <button
            onClick={() => setActiveTab('sales')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'sales'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Sales &amp; Revenue
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'products'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Product Profitability
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'categories'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Category Performance
          </button>

          <button
            onClick={() => setActiveTab('tax')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'tax'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Percent className="w-3.5 h-3.5" />
            GST &amp; Tax Liability
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'inventory'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            Inventory Valuation
          </button>

          <button
            onClick={() => setActiveTab('movements')}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'movements'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Stock Movement Ledger
          </button>
        </div>
      </div>

      {/* Date Filter Bar (Hidden for live Inventory Valuation) */}
      {activeTab !== 'inventory' && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mr-1 shrink-0">
              Period:
            </span>

            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'this_week', label: 'This Week' },
              { id: 'this_month', label: 'This Month' },
              { id: 'last_month', label: 'Last Month' },
              { id: 'last_7_days', label: 'Last 7 Days' },
              { id: 'last_30_days', label: 'Last 30 Days' },
              { id: 'this_year', label: 'This Year' },
              { id: 'custom', label: 'Custom' },
            ].map((preset) => (
              <button
                key={preset.id}
                onClick={() => setDatePreset(preset.id as DateFilterPreset)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  datePreset === preset.id
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Custom Date Picker Inputs */}
          {datePreset === 'custom' && (
            <div className="flex items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-700 shrink-0">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="text-xs h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="text-xs h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
            </div>
          )}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="xs" onClick={fetchReportData}>
            Retry
          </Button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
          <div className="h-72 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </div>
      ) : (
        <>
          {/* Sales Tab */}
          {activeTab === 'sales' && salesData && (
            <SalesTab
              data={salesData}
              currencySymbol={currencySymbol}
              onViewInvoice={(bill) => setSelectedBill(bill)}
            />
          )}

          {/* Products Tab */}
          {activeTab === 'products' && productData && (
            <ProductsTab data={productData} currencySymbol={currencySymbol} />
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && categoryData && (
            <CategoriesTab data={categoryData} currencySymbol={currencySymbol} />
          )}

          {/* GST / Tax Tab */}
          {activeTab === 'tax' && gstData && (
            <GstTaxTab data={gstData} currencySymbol={currencySymbol} />
          )}

          {/* Inventory Valuation Tab */}
          {activeTab === 'inventory' && inventoryData && (
            <InventoryValuationTab data={inventoryData} currencySymbol={currencySymbol} />
          )}

          {/* Stock Movements Tab */}
          {activeTab === 'movements' && movementData && (
            <StockMovementTab data={movementData} currencySymbol={currencySymbol} />
          )}
        </>
      )}

      {/* Invoice Detail Modal for direct sales inspection */}
      {selectedBill && (
        <InvoiceDetailModal
          isOpen={!!selectedBill}
          onClose={() => setSelectedBill(null)}
          bill={selectedBill}
          shop={currentShop}
        />
      )}
    </div>
  );
};
