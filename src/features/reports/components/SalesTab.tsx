import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Receipt,
  ShoppingBag,
  Percent,
  Coins,
  CreditCard,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  AlertCircle,
  Clock,
  Banknote,
  QrCode,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { SalesReportData } from '../../../services/supabase/reportsService';
import { Bill, PaymentMethod, PaymentStatus } from '../../../types';
import { formatCurrency, formatDateTime, formatDate } from '../../../lib/utils';
import { SalesTrendChart } from './SalesTrendChart';
import { PaymentBreakdownChart } from './PaymentBreakdownChart';

interface SalesTabProps {
  data: SalesReportData;
  currencySymbol: string;
  onViewInvoice?: (bill: Bill) => void;
}

export const SalesTab: React.FC<SalesTabProps> = ({ data, currencySymbol, onViewInvoice }) => {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'created_at' | 'grand_total' | 'invoice_number'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const filteredBills = useMemo(() => {
    let result = [...data.bills];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (b) =>
          b.invoice_number.toLowerCase().includes(q) ||
          (b.customer_name && b.customer_name.toLowerCase().includes(q)) ||
          (b.customer_phone && b.customer_phone.includes(q))
      );
    }

    if (methodFilter !== 'all') {
      result = result.filter((b) => b.payment_method === methodFilter);
    }

    if (statusFilter !== 'all') {
      result = result.filter((b) => b.payment_status === statusFilter);
    }

    result.sort((a, b) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];
      if (sortBy === 'grand_total') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [data.bills, search, methodFilter, statusFilter, sortBy, sortOrder]);

  const totalPages = Math.ceil(filteredBills.length / pageSize) || 1;
  const paginatedBills = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBills.slice(start, start + pageSize);
  }, [filteredBills, currentPage, pageSize]);

  const toggleSort = (col: 'created_at' | 'grand_total' | 'invoice_number') => {
    if (sortBy === col) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-blue-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Gross Sales
            </span>
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.kpis.totalGrossSales, currencySymbol)}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            <span>Net: {formatCurrency(data.kpis.totalNetSales, currencySymbol)}</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Paid: {formatCurrency(data.kpis.totalAmountPaid, currencySymbol)}
            </span>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-purple-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Invoices &amp; Items
            </span>
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.kpis.totalInvoices} <span className="text-sm font-semibold text-slate-500">bills</span>
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            <span>{data.kpis.totalItemsSold} items sold</span>
            <span className="font-semibold text-purple-600 dark:text-purple-400">
              AOV: {formatCurrency(data.kpis.averageBillValue, currencySymbol)}
            </span>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-emerald-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Payment Collections
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.kpis.cashSalesAmount + data.kpis.upiSalesAmount, currencySymbol)}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            <span>Cash: {formatCurrency(data.kpis.cashSalesAmount, currencySymbol)}</span>
            <span className="font-semibold text-purple-600 dark:text-purple-400">
              UPI: {formatCurrency(data.kpis.upiSalesAmount, currencySymbol)}
            </span>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-amber-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-amber-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Tax &amp; Discounts
            </span>
            <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.kpis.totalGst, currencySymbol)}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            <span>Disc: {formatCurrency(data.kpis.totalDiscount, currencySymbol)}</span>
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              Due: {formatCurrency(data.kpis.totalBalanceDue, currencySymbol)}
            </span>
          </div>
        </Card>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Sales &amp; Revenue Trend
          </h3>
          <SalesTrendChart data={data.trend} currencySymbol={currencySymbol} />
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Payment Mode Distribution
          </h3>
          <PaymentBreakdownChart
            data={data.paymentBreakdown}
            currencySymbol={currencySymbol}
            totalSales={data.kpis.totalGrossSales}
          />
        </Card>
      </div>

      {/* Detailed Sales Register Table */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Itemized Sales Register
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredBills.length} completed customer invoices in the selected period.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-48">
              <Input
                placeholder="Search invoice or customer..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                leftIcon={<Search className="w-3.5 h-3.5" />}
                className="text-xs h-9"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="text-xs h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash Only</option>
              <option value="upi">UPI Only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="text-xs h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="due">Due</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th
                  className="py-3 px-3.5 cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('invoice_number')}
                >
                  <div className="flex items-center gap-1">
                    Invoice No.
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  className="py-3 px-3 cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('created_at')}
                >
                  <div className="flex items-center gap-1">
                    Date &amp; Time
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3 text-center">Items</th>
                <th className="py-3 px-3 text-right">Subtotal</th>
                <th className="py-3 px-3 text-right">Discount</th>
                <th className="py-3 px-3 text-right">GST</th>
                <th
                  className="py-3 px-3 text-right cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('grand_total')}
                >
                  <div className="flex items-center justify-end gap-1">
                    Grand Total
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-3 px-3 text-center">Method</th>
                <th className="py-3 px-3 text-center">Status</th>
                {onViewInvoice && <th className="py-3 px-3 text-center">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedBills.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    No sales invoices found matching your filters.
                  </td>
                </tr>
              ) : (
                paginatedBills.map((bill) => (
                  <tr
                    key={bill.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                      {bill.invoice_number}
                    </td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(bill.created_at)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                        {bill.customer_name || 'Walk-in Customer'}
                      </div>
                      {bill.customer_phone && (
                        <div className="text-[10px] text-slate-400">{bill.customer_phone}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center font-medium text-slate-700 dark:text-slate-300">
                      {bill.total_quantity}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(bill.subtotal, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right text-amber-600 dark:text-amber-400">
                      {bill.total_discount > 0
                        ? `-${formatCurrency(bill.total_discount, currencySymbol)}`
                        : '-'}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-400">
                      {formatCurrency(bill.total_gst, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(bill.grand_total, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {bill.payment_method === 'cash' ? (
                          <Banknote className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <QrCode className="w-3 h-3 text-purple-500" />
                        )}
                        {bill.payment_method.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          bill.payment_status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : bill.payment_status === 'partially_paid'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                        }`}
                      >
                        {bill.payment_status === 'paid'
                          ? 'PAID'
                          : bill.payment_status === 'partially_paid'
                          ? 'PARTIAL'
                          : 'DUE'}
                      </span>
                    </td>
                    {onViewInvoice && (
                      <td className="py-3 px-3 text-center">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => onViewInvoice(bill)}
                          title="View Invoice Details"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Page {currentPage} of {totalPages} ({filteredBills.length} records)
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="xs"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </Button>
              <Button
                variant="outline"
                size="xs"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
