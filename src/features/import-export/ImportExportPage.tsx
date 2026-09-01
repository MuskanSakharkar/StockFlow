import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  FileText,
  CheckCircle2,
  Package,
  Tags,
  Truck,
  Users,
  Receipt,
  Layers,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
  Sparkles,
  Info,
} from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ImportModal } from '../../components/import/ImportModal';
import { ImportEntityType, ENTITY_FIELD_DEFINITIONS } from '../../services/import/importTypes';
import { templateGenerator } from '../../services/import/templateGenerator';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';
import { productsService } from '../../services/supabase/productsService';
import { categoriesService } from '../../services/supabase/categoriesService';
import { suppliersService } from '../../services/supabase/suppliersService';
import { customersService } from '../../services/supabase/customersService';
import { billsService } from '../../services/supabase/billsService';
import { reportsService } from '../../services/supabase/reportsService';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';

export const ImportExportPage: React.FC = () => {
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();

  const [activeTab, setActiveTab] = useState<'import' | 'export'>('import');
  const [activeImportEntity, setActiveImportEntity] = useState<ImportEntityType | null>(null);

  // Counts for export widgets
  const [counts, setCounts] = useState({
    products: 0,
    categories: 0,
    suppliers: 0,
    customers: 0,
    bills: 0,
  });
  const [isLoadingCounts, setIsLoadingCounts] = useState(false);

  const loadCounts = async () => {
    if (!currentShop?.id) return;
    setIsLoadingCounts(true);
    try {
      const [prodsRes, cats, sups, custs, billsRes] = await Promise.all([
        productsService.getProducts(currentShop.id, { pageSize: 1 }),
        categoriesService.getCategories(currentShop.id),
        suppliersService.getSuppliers(currentShop.id),
        customersService.getCustomers(currentShop.id),
        billsService.getBills(currentShop.id, { pageSize: 1 }),
      ]);

      setCounts({
        products: prodsRes.summary.totalItems || 0,
        categories: cats.length || 0,
        suppliers: sups.length || 0,
        customers: custs.length || 0,
        bills: billsRes.totalCount || 0,
      });
    } catch (e) {
      console.error('Error fetching data counts:', e);
    } finally {
      setIsLoadingCounts(false);
    }
  };

  useEffect(() => {
    loadCounts();
  }, [currentShop?.id]);

  // Export handlers
  const handleExportAllProductsExcel = async () => {
    if (!currentShop) return;
    try {
      const res = await productsService.getProducts(currentShop.id, { pageSize: 5000 });
      excelExporter.exportProductsList(res.data, currentShop);
      addToast({
        type: 'success',
        title: 'Export Downloaded',
        message: `${res.data.length} products exported to Excel.`,
      });
    } catch (e: any) {
      addToast({ type: 'error', title: 'Export Failed', message: e.message });
    }
  };

  const handleExportAllBillsExcel = async () => {
    if (!currentShop) return;
    try {
      const res = await billsService.getBills(currentShop.id, { pageSize: 5000 });
      excelExporter.exportBillsList(res.data, currentShop);
      addToast({
        type: 'success',
        title: 'Export Downloaded',
        message: `${res.data.length} invoices exported to Excel.`,
      });
    } catch (e: any) {
      addToast({ type: 'error', title: 'Export Failed', message: e.message });
    }
  };

  const handleExportCategoriesExcel = async () => {
    if (!currentShop) return;
    try {
      const cats = await categoriesService.getCategories(currentShop.id);
      excelExporter.exportCategoriesList(cats, currentShop);
      addToast({
        type: 'success',
        title: 'Export Downloaded',
        message: `${cats.length} categories exported to Excel.`,
      });
    } catch (e: any) {
      addToast({ type: 'error', title: 'Export Failed', message: e.message });
    }
  };

  const handleExportSuppliersExcel = async () => {
    if (!currentShop) return;
    try {
      const sups = await suppliersService.getSuppliers(currentShop.id);
      excelExporter.exportSuppliersList(sups, currentShop);
      addToast({
        type: 'success',
        title: 'Export Downloaded',
        message: `${sups.length} suppliers exported to Excel.`,
      });
    } catch (e: any) {
      addToast({ type: 'error', title: 'Export Failed', message: e.message });
    }
  };

  const handleExportCustomersExcel = async () => {
    if (!currentShop) return;
    try {
      const custs = await customersService.getCustomers(currentShop.id);
      excelExporter.exportCustomersList(custs, currentShop);
      addToast({
        type: 'success',
        title: 'Export Downloaded',
        message: `${custs.length} customers exported to Excel.`,
      });
    } catch (e: any) {
      addToast({ type: 'error', title: 'Export Failed', message: e.message });
    }
  };

  const handleExportSalesReportExcel = async () => {
    if (!currentShop) return;
    try {
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const report = await reportsService.getSalesReport(currentShop.id, {
        startDate: firstDayOfMonth,
        endDate: now.toISOString(),
      });
      excelExporter.exportSalesReport(report, currentShop, 'Month-to-Date');
      addToast({
        type: 'success',
        title: 'Export Downloaded',
        message: 'Sales & Revenue report exported to Excel.',
      });
    } catch (e: any) {
      addToast({ type: 'error', title: 'Export Failed', message: e.message });
    }
  };

  const importEntitiesConfig: {
    type: ImportEntityType;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    bgLight: string;
    sampleFields: string[];
  }[] = [
    {
      type: 'products',
      title: 'Products & Inventory',
      description:
        'Bulk import or update catalog items, prices, barcodes, SKU codes, units, GST rates, and opening stock levels.',
      icon: Package,
      color: 'text-blue-600 dark:text-blue-400',
      bgLight: 'bg-blue-50 dark:bg-blue-900/30',
      sampleFields: ['Name', 'Selling Price', 'SKU', 'Barcode', 'Category', 'Stock Qty', 'GST%'],
    },
    {
      type: 'categories',
      title: 'Product Categories',
      description:
        'Import custom department classifications, color badges, descriptions, and organized retail groupings.',
      icon: Tags,
      color: 'text-emerald-600 dark:text-emerald-400',
      bgLight: 'bg-emerald-50 dark:bg-emerald-900/30',
      sampleFields: ['Category Name', 'Description', 'Color Hex', 'Icon Identifier'],
    },
    {
      type: 'suppliers',
      title: 'Suppliers & Vendors',
      description:
        'Import wholesale distributor contact cards, phone numbers, email addresses, GSTIN numbers, and payment terms.',
      icon: Truck,
      color: 'text-purple-600 dark:text-purple-400',
      bgLight: 'bg-purple-50 dark:bg-purple-900/30',
      sampleFields: ['Supplier Name', 'Contact Person', 'Phone', 'Email', 'GSTIN', 'Address'],
    },
    {
      type: 'customers',
      title: 'Customers & Clients',
      description:
        'Import retail and wholesale client directories, mobile numbers, WhatsApp contacts, GSTIN numbers, and addresses.',
      icon: Users,
      color: 'text-amber-600 dark:text-amber-400',
      bgLight: 'bg-amber-50 dark:bg-amber-900/30',
      sampleFields: ['Customer Name', 'Phone', 'Email', 'GSTIN', 'Address', 'Notes'],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Excel &amp; CSV Data Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Safely bulk import catalog records with live column mapping and export comprehensive financial spreadsheets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs bg-white dark:bg-slate-900 px-3 py-1 font-semibold">
            Active Shop: <strong className="text-blue-600 dark:text-blue-400 ml-1">{currentShop?.name}</strong>
          </Badge>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('import')}
          className={`pb-3 px-4 text-xs font-bold transition-all relative flex items-center gap-2 ${
            activeTab === 'import'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Data Import Hub</span>
          {activeTab === 'import' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('export')}
          className={`pb-3 px-4 text-xs font-bold transition-all relative flex items-center gap-2 ${
            activeTab === 'export'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Export Business Data</span>
          {activeTab === 'export' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t" />
          )}
        </button>
      </div>

      {/* TAB 1: DATA IMPORT HUB */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          {/* Security & RLS Assurance Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-100 dark:border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Isolated &amp; Validated Batch Ingestion</span>
                  <Badge variant="success" className="text-[10px] uppercase">
                    RLS Active
                  </Badge>
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  All imports strictly bind to <strong>{currentShop?.name}</strong> (Shop ID:{' '}
                  <code className="text-[10px] bg-blue-100 dark:bg-blue-900/60 px-1 py-0.5 rounded">{currentShop?.id}</code>).
                  Existing items are safely detected by SKU, Barcode, GSTIN, or Name and updated without duplicate creation.
                </p>
              </div>
            </div>
          </div>

          {/* Grid of Entity Import Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {importEntitiesConfig.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.type} className="p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${item.bgLight} ${item.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </h3>
                          <span className="text-[10px] text-slate-400 font-semibold uppercase">
                            Supports .xlsx, .xls, .csv
                          </span>
                        </div>
                      </div>

                      <Badge variant="outline" className="text-[10px] bg-slate-50 dark:bg-slate-800">
                        Add &amp; Update
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                      {item.description}
                    </p>

                    {/* Supported columns chips */}
                    <div className="mb-4">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                        Key Supported Fields:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {item.sampleFields.map((f) => (
                          <span
                            key={f}
                            className="text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {/* Template download buttons */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => templateGenerator.downloadExcelTemplate(item.type)}
                        className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                        title="Download sample Excel file"
                      >
                        <Download className="w-3 h-3" />
                        <span>Excel Template</span>
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <button
                        onClick={() => templateGenerator.downloadCsvTemplate(item.type)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"
                        title="Download sample CSV file"
                      >
                        <Download className="w-3 h-3" />
                        <span>CSV</span>
                      </button>
                    </div>

                    {/* Trigger Import Modal */}
                    <Button
                      size="sm"
                      onClick={() => setActiveImportEntity(item.type)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-8"
                    >
                      <Upload className="w-3.5 h-3.5 mr-1" />
                      Import {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Step-by-Step Instructions & Mapping Rules */}
          <Card className="p-5">
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-xs sm:text-sm font-bold flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                Data Import Guide &amp; Best Practices
              </CardTitle>
            </CardHeader>
            <div className="p-0 pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px]">
                    1
                  </span>
                  Download Sample Template
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Start with our pre-formatted template with standard headers or use your existing accounting export files.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px]">
                    2
                  </span>
                  Flexible Column Mapping
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  StockFlow automatically recognizes common synonyms (e.g. "Rate", "Price", "MRP", "Qty", "Stock", "Category").
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px]">
                    3
                  </span>
                  Review &amp; Audit Logs
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Every imported stock change automatically creates an inventory transaction audit record in your log ledger.
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: DATA EXPORT */}
      {activeTab === 'export' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Products Export */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                    <Package className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {counts.products} Records
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Inventory &amp; Products List
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Export product names, SKUs, barcodes, purchase prices, retail prices, GST%, stock quantities, and expiry dates.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportAllProductsExcel}
                className="w-full justify-between"
              >
                <span>Export Excel (.xlsx)</span>
                <Download className="w-4 h-4 text-emerald-600" />
              </Button>
            </Card>

            {/* Invoices & Bills Export */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {counts.bills} Records
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Sales &amp; Invoices Register
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Export complete transaction history including invoice numbers, customer info, payment modes, GST taxes, and totals.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportAllBillsExcel}
                className="w-full justify-between"
              >
                <span>Export Excel (.xlsx)</span>
                <Download className="w-4 h-4 text-emerald-600" />
              </Button>
            </Card>

            {/* Month-to-Date Sales & Tax Export */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    Current Month
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Monthly Financial Summary
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Export aggregated net sales, gross revenue, GST collection breakdown (CGST/SGST/IGST), and payment splits.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportSalesReportExcel}
                className="w-full justify-between"
              >
                <span>Export Excel (.xlsx)</span>
                <Download className="w-4 h-4 text-indigo-600" />
              </Button>
            </Card>

            {/* Categories Export */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                    <Tags className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {counts.categories} Records
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Product Categories
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Export product categories list, associated item counts, color badges, and descriptions.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCategoriesExcel}
                className="w-full justify-between"
              >
                <span>Export Excel (.xlsx)</span>
                <Download className="w-4 h-4 text-purple-600" />
              </Button>
            </Card>

            {/* Suppliers Export */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                    <Truck className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {counts.suppliers} Records
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Suppliers &amp; Vendors
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Export supplier vendor contacts, GSTIN numbers, phone numbers, emails, addresses, and supply notes.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportSuppliersExcel}
                className="w-full justify-between"
              >
                <span>Export Excel (.xlsx)</span>
                <Download className="w-4 h-4 text-orange-600" />
              </Button>
            </Card>

            {/* Customers Export */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400">
                    <Users className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {counts.customers} Records
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Customers Directory
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                  Export customer client directory, phone numbers, emails, addresses, GSTINs, and purchase notes.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCustomersExcel}
                className="w-full justify-between"
              >
                <span>Export Excel (.xlsx)</span>
                <Download className="w-4 h-4 text-teal-600" />
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* Active Import Modal */}
      {activeImportEntity && (
        <ImportModal
          isOpen={Boolean(activeImportEntity)}
          onClose={() => setActiveImportEntity(null)}
          entityType={activeImportEntity}
          onSuccess={() => {
            loadCounts();
            addToast({
              type: 'success',
              title: 'Data Imported',
              message: `${activeImportEntity.charAt(0).toUpperCase() + activeImportEntity.slice(1)} imported successfully.`,
            });
          }}
        />
      )}
    </div>
  );
};
