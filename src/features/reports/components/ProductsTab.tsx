import React, { useState, useMemo } from 'react';
import {
  Package,
  TrendingUp,
  Award,
  DollarSign,
  Percent,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Flame,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { ProductReportData, ProductPerformanceItem } from '../../../services/supabase/reportsService';
import { formatCurrency } from '../../../lib/utils';

interface ProductsTabProps {
  data: ProductReportData;
  currencySymbol: string;
}

export const ProductsTab: React.FC<ProductsTabProps> = ({ data, currencySymbol }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [rankingTab, setRankingTab] = useState<'revenue' | 'quantity' | 'profit' | 'slow'>('revenue');
  const [sortBy, setSortBy] = useState<keyof ProductPerformanceItem>('totalRevenue');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const categories = useMemo(() => {
    const set = new Set<string>();
    data.products.forEach((p) => {
      if (p.categoryName) set.add(p.categoryName);
    });
    return Array.from(set).sort();
  }, [data.products]);

  const filteredProducts = useMemo(() => {
    let result = [...data.products];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.productName.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.categoryName === categoryFilter);
    }

    result.sort((a, b) => {
      const valA = a[sortBy] ?? 0;
      const valB = b[sortBy] ?? 0;
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [data.products, search, categoryFilter, sortBy, sortOrder]);

  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  const toggleSort = (col: keyof ProductPerformanceItem) => {
    if (sortBy === col) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-blue-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Products Sold
            </span>
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.summary.totalProductsSold}{' '}
            <span className="text-xs font-semibold text-slate-500">items</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {data.summary.totalUnitsSold} total units moved
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-emerald-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Product Sales Revenue
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalRevenue, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            COGS: {formatCurrency(data.summary.totalCostOfGoodsSold, currencySymbol)}
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-purple-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Gross Profit
            </span>
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalGrossProfit, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Net value after purchase cost
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-amber-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-amber-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Overall Margin
            </span>
            <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.summary.overallProfitMargin.toFixed(1)}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Store product profitability
          </p>
        </Card>
      </div>

      {/* Top Rankings Widget */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Product Performance Rankings
            </h3>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setRankingTab('revenue')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                rankingTab === 'revenue'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Top Revenue
            </button>
            <button
              onClick={() => setRankingTab('quantity')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                rankingTab === 'quantity'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Top Volume
            </button>
            <button
              onClick={() => setRankingTab('profit')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                rankingTab === 'profit'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Top Profit
            </button>
            <button
              onClick={() => setRankingTab('slow')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                rankingTab === 'slow'
                  ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Slow Moving
            </button>
          </div>
        </div>

        {/* Ranking List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {(rankingTab === 'revenue'
            ? data.topByRevenue
            : rankingTab === 'quantity'
            ? data.topByQuantity
            : rankingTab === 'profit'
            ? data.topByProfit
            : data.slowMoving
          ).length === 0 ? (
            <div className="col-span-3 py-6 text-center text-xs text-slate-400">
              No products found in this category.
            </div>
          ) : (
            (rankingTab === 'revenue'
              ? data.topByRevenue
              : rankingTab === 'quantity'
              ? data.topByQuantity
              : rankingTab === 'profit'
              ? data.topByProfit
              : data.slowMoving
            ).slice(0, 6).map((item, idx) => (
              <div
                key={item.productId}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                        : idx === 1
                        ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        : idx === 2
                        ? 'bg-amber-700/20 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.productName}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {item.categoryName} • {item.unitsSold} units sold
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    {rankingTab === 'quantity'
                      ? `${item.unitsSold} pcs`
                      : rankingTab === 'profit'
                      ? formatCurrency(item.grossProfit, currencySymbol)
                      : rankingTab === 'slow'
                      ? `${item.currentStock} in stock`
                      : formatCurrency(item.totalRevenue, currencySymbol)}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {item.profitMarginPercent > 0 ? `${item.profitMarginPercent.toFixed(1)}% margin` : ''}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Comprehensive Product Table */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Product Performance &amp; Margin Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredProducts.length} catalog items. COGS and Gross Profits are calculated from bill snapshot purchase prices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-48">
              <Input
                placeholder="Search product or SKU..."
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
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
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
                  onClick={() => toggleSort('productName')}
                >
                  <div className="flex items-center gap-1">
                    Product Name
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-3 px-3">SKU</th>
                <th className="py-3 px-3">Category</th>
                <th
                  className="py-3 px-3 text-center cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('currentStock')}
                >
                  <div className="flex items-center justify-center gap-1">
                    Stock
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th className="py-3 px-3 text-right">Cost Price</th>
                <th className="py-3 px-3 text-right">Sell Price</th>
                <th
                  className="py-3 px-3 text-center cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('unitsSold')}
                >
                  <div className="flex items-center justify-center gap-1">
                    Units Sold
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  className="py-3 px-3 text-right cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('totalRevenue')}
                >
                  <div className="flex items-center justify-end gap-1">
                    Revenue
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  className="py-3 px-3 text-right cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('grossProfit')}
                >
                  <div className="flex items-center justify-end gap-1">
                    Gross Profit
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
                <th
                  className="py-3 px-3 text-center cursor-pointer hover:text-blue-600 select-none"
                  onClick={() => toggleSort('profitMarginPercent')}
                >
                  <div className="flex items-center justify-center gap-1">
                    Margin %
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No products found matching your filters.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => (
                  <tr
                    key={p.productId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                      {p.productName}
                    </td>
                    <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">
                      {p.sku || '-'}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {p.categoryName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-800 dark:text-slate-200">
                      {p.currentStock}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(p.purchasePrice, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(p.sellingPrice, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center font-extrabold text-blue-600 dark:text-blue-400">
                      {p.unitsSold}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(p.totalRevenue, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(p.grossProfit, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.profitMarginPercent >= 25
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : p.profitMarginPercent > 0
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {p.totalRevenue > 0 ? `${p.profitMarginPercent.toFixed(1)}%` : '-'}
                      </span>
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
              Page {currentPage} of {totalPages} ({filteredProducts.length} items)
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
