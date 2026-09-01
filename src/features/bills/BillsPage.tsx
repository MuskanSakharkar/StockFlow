import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Search,
  Filter,
  Calendar,
  FileText,
  Download,
  Printer,
  Plus,
  Loader2,
  Banknote,
  QrCode,
  User,
  ChevronRight,
  RefreshCw,
  Eye,
  Trash2,
  ArrowUpDown,
  SlidersHorizontal,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { billsService, PaginatedBillsResponse } from '../../services/supabase/billsService';
import { Bill, PaymentStatus, PaymentMethod } from '../../types';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { Modal } from '../../components/ui/Modal';
import { InvoiceDetailModal } from './components/InvoiceDetailModal';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import { invoicePdfGenerator } from '../../services/pdf/invoicePdfGenerator';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';

export const BillsPage: React.FC = () => {
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();
  const currencySymbol = currentShop?.currency_symbol || '₹';

  const [billsResponse, setBillsResponse] = useState<PaginatedBillsResponse>({
    data: [],
    totalCount: 0,
    page: 1,
    pageSize: 20,
    totalPages: 0,
    summary: { totalRevenue: 0, totalBillsCount: 0, paidCount: 0, dueCount: 0 },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'this_week' | 'this_month' | 'custom'>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<PaymentMethod | 'all'>('all');
  const [sortBy, setSortBy] = useState<'created_at' | 'grand_total' | 'invoice_number'>('created_at');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  // Modals state
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [previewBill, setPreviewBill] = useState<Bill | null>(null);
  const [billToDelete, setBillToDelete] = useState<Bill | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchBills = async () => {
    if (!currentShop?.id) return;
    setIsLoading(true);

    try {
      let startDate: string | undefined;
      let endDate: string | undefined;
      const now = new Date();

      if (dateFilter === 'today') {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        startDate = startOfDay.toISOString();
      } else if (dateFilter === 'this_week') {
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        startDate = startOfWeek.toISOString();
      } else if (dateFilter === 'this_month') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate = startOfMonth.toISOString();
      } else if (dateFilter === 'custom') {
        if (customStartDate) {
          startDate = new Date(customStartDate).toISOString();
        }
        if (customEndDate) {
          const end = new Date(customEndDate);
          end.setHours(23, 59, 59, 999);
          endDate = end.toISOString();
        }
      }

      const res = await billsService.getBills(currentShop.id, {
        search,
        startDate,
        endDate,
        paymentStatus: paymentStatusFilter,
        paymentMethod: paymentMethodFilter,
        page,
        pageSize: 20,
        sortBy,
        sortOrder,
      });

      setBillsResponse(res);
    } catch (err) {
      console.error('Error loading bills:', err);
      addToast({
        type: 'error',
        title: 'Loading Invoices Failed',
        message: 'Could not fetch invoices from database.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, [
    currentShop?.id,
    search,
    dateFilter,
    customStartDate,
    customEndDate,
    paymentStatusFilter,
    paymentMethodFilter,
    sortBy,
    sortOrder,
    page,
  ]);

  const handleQuickDownload = (bill: Bill, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentShop) return;
    try {
      invoicePdfGenerator.downloadPdf(bill, currentShop);
      addToast({
        type: 'success',
        title: 'Invoice Downloaded',
        message: `StockFlow_${bill.invoice_number}.pdf generated successfully.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: 'Could not generate PDF invoice.',
      });
    }
  };

  const handleQuickPrint = async (bill: Bill, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentShop) return;
    try {
      await invoicePdfGenerator.printPdf(bill, currentShop);
      addToast({
        type: 'info',
        title: 'Printing Document',
        message: 'Sent clean A4 tax invoice to printer.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Print Failed',
        message: 'Could not print invoice.',
      });
    }
  };

  const handleDeleteBill = async () => {
    if (!billToDelete || !currentShop) return;
    setIsDeleting(true);

    try {
      const ok = await billsService.deleteBill(currentShop.id, billToDelete.id);
      if (ok) {
        addToast({
          type: 'success',
          title: 'Invoice Deleted',
          message: `Invoice #${billToDelete.invoice_number} was successfully removed.`,
        });
        setBillToDelete(null);
        fetchBills();
      } else {
        throw new Error('Failed to delete bill.');
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: 'Could not delete invoice from database.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportBillsExcel = () => {
    if (!currentShop) return;
    try {
      excelExporter.exportBillsList(billsResponse.data, currentShop);
      addToast({
        type: 'success',
        title: 'Excel Export Ready',
        message: `${billsResponse.data.length} bills exported to spreadsheet.`,
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not export bills.',
      });
    }
  };

  const handleExportBillsPdf = () => {
    if (!currentShop) return;
    try {
      reportPdfGenerator.generateBillsListPdf(billsResponse.data, currentShop, 'Current Filter');
      addToast({
        type: 'success',
        title: 'PDF Export Ready',
        message: 'Invoices register PDF has been generated.',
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
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Receipt className="w-6 h-6 text-blue-600" />
            <span>Bills &amp; Invoices History</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Search, review, generate commercial A4 PDFs, and print sales invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportBillsExcel}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            className="text-xs"
          >
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportBillsPdf}
            leftIcon={<Download className="w-3.5 h-3.5 text-rose-600" />}
            className="text-xs"
          >
            PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchBills}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-xs"
          >
            Refresh
          </Button>
          <NavLink to="/billing">
            <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
              Create Bill
            </Button>
          </NavLink>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800/40">
          <div className="text-[11px] font-semibold text-slate-500">Total Sales Volume</div>
          <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
            {formatCurrency(billsResponse.summary.totalRevenue, currencySymbol)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">All-time recorded turnover</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800/40">
          <div className="text-[11px] font-semibold text-slate-500">Total Bills Issued</div>
          <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
            {billsResponse.summary.totalBillsCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Completed commercial invoices</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800/40">
          <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Fully Paid</div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {billsResponse.summary.paidCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Zero balance remaining</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-800/40">
          <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">Credit / Due</div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {billsResponse.summary.dueCount}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Pending collection</div>
        </Card>
      </div>

      {/* Advanced Filter Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Search Box */}
          <div className="flex-1 w-full lg:w-auto min-w-0">
            <Input
              placeholder="Search by Invoice #, Customer Name, Phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              className="py-2 text-xs"
            />
          </div>

          {/* Quick Select Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value as any);
                setPage(1);
              }}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              <option value="custom">Custom Date Range</option>
            </select>

            {/* Payment Status Filter */}
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="due">Credit / Due</option>
            </select>

            {/* Payment Method Filter */}
            <select
              value={paymentMethodFilter}
              onChange={(e) => {
                setPaymentMethodFilter(e.target.value as any);
                setPage(1);
              }}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Modes</option>
              <option value="cash">Cash Only</option>
              <option value="upi">UPI Only</option>
            </select>

            {/* Sort Field */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split('-');
                setSortBy(sb as any);
                setSortOrder(so as any);
                setPage(1);
              }}
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="created_at-desc">Newest First</option>
              <option value="created_at-asc">Oldest First</option>
              <option value="grand_total-desc">Highest Amount</option>
              <option value="grand_total-asc">Lowest Amount</option>
              <option value="invoice_number-asc">Invoice # Asc</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range Picker when selected */}
        {dateFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold">Custom Range:</span>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">From:</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-300"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">To:</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-300"
              />
            </div>
            {(customStartDate || customEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setCustomStartDate('');
                  setCustomEndDate('');
                }}
                className="text-xs text-rose-600 hover:underline"
              >
                Clear Dates
              </button>
            )}
          </div>
        )}
      </Card>

      {/* Invoices List / Table */}
      {isLoading ? (
        <Card className="p-16 text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-medium">Fetching sales invoice records...</p>
        </Card>
      ) : billsResponse.data.length === 0 ? (
        <Card className="p-12 sm:p-16 text-center">
          <div className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8 stroke-1" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {search || dateFilter !== 'all' || paymentStatusFilter !== 'all' || paymentMethodFilter !== 'all'
              ? 'No matching invoices found'
              : 'No invoices yet'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1.5 mb-6">
            {search || dateFilter !== 'all' || paymentStatusFilter !== 'all' || paymentMethodFilter !== 'all'
              ? 'Try clearing or changing your search terms and filter criteria.'
              : 'Your completed invoices will appear here after you create your first bill.'}
          </p>
          <NavLink to="/billing">
            <Button size="md" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
              Create Bill
            </Button>
          </NavLink>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Invoice #</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Payment Method</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Grand Total</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {billsResponse.data.map((bill) => (
                  <tr
                    key={bill.id}
                    onClick={() => setSelectedBill(bill)}
                    className="hover:bg-blue-50/40 dark:hover:bg-slate-800/50 cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
                        {bill.invoice_number}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {bill.items?.length || bill.total_quantity} item(s)
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(bill.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {bill.customer_name || 'Walk-in Customer'}
                      </div>
                      {bill.customer_phone ? (
                        <div className="text-[10px] text-slate-400 font-mono">{bill.customer_phone}</div>
                      ) : (
                        <div className="text-[10px] text-slate-400 italic">Direct Counter</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-medium capitalize text-slate-700 dark:text-slate-300">
                        {bill.payment_method === 'cash' ? (
                          <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <QrCode className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        <span>{bill.payment_method}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          bill.payment_status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                            : bill.payment_status === 'partially_paid'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                        }`}
                      >
                        {bill.payment_status.toUpperCase().replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-extrabold text-slate-900 dark:text-white font-mono text-sm">
                      {formatCurrency(bill.grand_total, currencySymbol)}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="Preview A4 PDF"
                          onClick={() => setPreviewBill(bill)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Download PDF"
                          onClick={(e) => handleQuickDownload(bill, e)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Print Tax Invoice"
                          onClick={(e) => handleQuickPrint(bill, e)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="View Full Details"
                          onClick={() => setSelectedBill(bill)}
                          className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-2 text-xs text-slate-500">
            <div>
              Showing {billsResponse.data.length} of {billsResponse.totalCount} invoices
              {billsResponse.totalPages > 1 && ` (Page ${billsResponse.page} of ${billsResponse.totalPages})`}
            </div>
            {billsResponse.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <div className="text-xs font-semibold px-2">
                  {page} / {billsResponse.totalPages}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= billsResponse.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      {selectedBill && (
        <InvoiceDetailModal
          isOpen={Boolean(selectedBill)}
          onClose={() => setSelectedBill(null)}
          bill={selectedBill}
          shop={currentShop}
        />
      )}

      {/* Standalone Live A4 PDF Preview Modal */}
      {previewBill && (
        <InvoicePreviewModal
          isOpen={Boolean(previewBill)}
          onClose={() => setPreviewBill(null)}
          bill={previewBill}
          shop={currentShop}
        />
      )}

      {/* Delete Invoice Safety Confirmation Modal */}
      {billToDelete && (
        <Modal
          isOpen={Boolean(billToDelete)}
          onClose={() => setBillToDelete(null)}
          title="Confirm Invoice Deletion"
          maxWidth="sm"
        >
          <div className="space-y-4 pt-1">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to permanently delete Invoice #{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {billToDelete.invoice_number}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setBillToDelete(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={isDeleting}
                onClick={handleDeleteBill}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete Invoice
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
