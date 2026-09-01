import React, { useState, useMemo } from 'react';
import {
  Percent,
  FileSpreadsheet,
  CheckCircle2,
  Building2,
  Users,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { GstReportData } from '../../../services/supabase/reportsService';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { GstSlabBreakdownChart } from './GstSlabBreakdownChart';

interface GstTaxTabProps {
  data: GstReportData;
  currencySymbol: string;
}

export const GstTaxTab: React.FC<GstTaxTabProps> = ({ data, currencySymbol }) => {
  const [search, setSearch] = useState('');
  const [b2bFilter, setB2bFilter] = useState<'all' | 'b2b' | 'b2c'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const filteredInvoices = useMemo(() => {
    let result = [...data.invoices];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.customerName.toLowerCase().includes(q) ||
          (inv.customerGstin && inv.customerGstin.toLowerCase().includes(q))
      );
    }

    if (b2bFilter === 'b2b') {
      result = result.filter((inv) => !!inv.customerGstin);
    } else if (b2bFilter === 'b2c') {
      result = result.filter((inv) => !inv.customerGstin);
    }

    return result;
  }, [data.invoices, search, b2bFilter]);

  const totalPages = Math.ceil(filteredInvoices.length / pageSize) || 1;
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInvoices.slice(start, start + pageSize);
  }, [filteredInvoices, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-blue-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Taxable Turnover
            </span>
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalTaxableAmount, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Total sales base before taxes
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-emerald-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total GST Output Tax
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalTaxLiability, currencySymbol)}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            <span>CGST: {formatCurrency(data.summary.totalCgst, currencySymbol)}</span>
            <span>SGST: {formatCurrency(data.summary.totalSgst, currencySymbol)}</span>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-purple-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              B2B vs B2C Split
            </span>
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.summary.b2bInvoicesCount}{' '}
            <span className="text-xs font-semibold text-slate-500">B2B</span> / {data.summary.b2cInvoicesCount}{' '}
            <span className="text-xs font-semibold text-slate-500">B2C</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {data.summary.totalInvoices} total tax invoices
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-amber-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-amber-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Gross Invoiced Total
            </span>
            <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalInvoiceAmount, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            GSTR-1 compliant sales total
          </p>
        </Card>
      </div>

      {/* Slabs Breakdown Widget */}
      <Card className="p-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
          GST Rate Slabs (0%, 5%, 12%, 18%, 28%) Summary
        </h3>
        <GstSlabBreakdownChart
          slabs={data.slabs}
          currencySymbol={currencySymbol}
          totalTaxLiability={data.summary.totalTaxLiability}
        />
      </Card>

      {/* Invoice Level Tax Register */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Invoice Tax Register
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete tax audit trail showing taxable base, CGST, SGST, IGST and GSTIN details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-48">
              <Input
                placeholder="Search invoice or GSTIN..."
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
              value={b2bFilter}
              onChange={(e) => {
                setB2bFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="text-xs h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Invoices</option>
              <option value="b2b">B2B Only (With GSTIN)</option>
              <option value="b2c">B2C Only (Consumers)</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-3.5">Invoice No</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">GSTIN</th>
                <th className="py-3 px-3 text-right">Taxable Turnover</th>
                <th className="py-3 px-3 text-right">CGST</th>
                <th className="py-3 px-3 text-right">SGST</th>
                <th className="py-3 px-3 text-right">Total Tax</th>
                <th className="py-3 px-3 text-right">Invoice Value</th>
                <th className="py-3 px-3 text-center">Slabs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedInvoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No tax records found for the selected filter.
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((inv) => (
                  <tr
                    key={inv.invoiceNumber}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDate(inv.date)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
                        {inv.customerName}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px]">
                      {inv.customerGstin ? (
                        <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold">
                          {inv.customerGstin}
                        </span>
                      ) : (
                        <span className="text-slate-400">B2C</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-medium">
                      {formatCurrency(inv.taxableAmount, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-500">
                      {formatCurrency(inv.cgstTotal, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-500">
                      {formatCurrency(inv.sgstTotal, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-blue-600 dark:text-blue-400">
                      {formatCurrency(inv.totalTax, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(inv.grandTotal, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {inv.gstSlabsIncluded.map((rate) => (
                          <span
                            key={rate}
                            className="inline-block px-1 py-0.5 rounded text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          >
                            {rate}%
                          </span>
                        ))}
                      </div>
                    </td>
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
              Page {currentPage} of {totalPages} ({filteredInvoices.length} records)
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
