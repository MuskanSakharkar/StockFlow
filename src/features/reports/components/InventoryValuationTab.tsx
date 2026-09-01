import React, { useState, useMemo } from 'react';
import {
  Boxes,
  BadgeAlert,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  DollarSign,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { InventoryValuationData } from '../../../services/supabase/reportsService';
import { Product } from '../../../types';
import { formatCurrency, formatDate } from '../../../lib/utils';

interface InventoryValuationTabProps {
  data: InventoryValuationData;
  currencySymbol: string;
}

export const InventoryValuationTab: React.FC<InventoryValuationTabProps> = ({
  data,
  currencySymbol,
}) => {
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState<'all' | 'healthy' | 'low' | 'out' | 'expired'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const filteredProducts = useMemo(() => {
    let result = [...data.allProducts];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.category?.name && p.category.name.toLowerCase().includes(q))
      );
    }

    if (healthFilter === 'out') {
      result = result.filter((p) => p.stock_quantity === 0);
    } else if (healthFilter === 'low') {
      result = result.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= p.min_stock_level);
    } else if (healthFilter === 'healthy') {
      result = result.filter((p) => p.stock_quantity > p.min_stock_level);
    } else if (healthFilter === 'expired') {
      const now = new Date();
      result = result.filter((p) => p.expiry_date && new Date(p.expiry_date) < now);
    }

    return result;
  }, [data.allProducts, search, healthFilter]);

  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* Financial Valuation KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-blue-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Stock Units
            </span>
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.summary.totalUnitsInStock}{' '}
            <span className="text-xs font-semibold text-slate-500">units</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Across {data.summary.totalProductsCount} unique SKUs
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-amber-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-amber-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Cost Valuation
            </span>
            <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalCostValue, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Total capital tied in inventory
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-emerald-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Retail Valuation
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalRetailValue, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Expected gross revenue on liquidation
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-purple-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Potential Profit
            </span>
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.potentialGrossProfit, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {data.summary.potentialGrossMarginPercent.toFixed(1)}% unrealized markup
          </p>
        </Card>
      </div>

      {/* Stock Health Status Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setHealthFilter('healthy')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            healthFilter === 'healthy'
              ? 'ring-2 ring-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Healthy Stock
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">
            {data.summary.healthyStockCount}
          </p>
          <p className="text-[10px] text-slate-400">Above minimum threshold</p>
        </div>

        <div
          onClick={() => setHealthFilter('low')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            healthFilter === 'low'
              ? 'ring-2 ring-amber-500 bg-amber-50/70 dark:bg-amber-950/40 border-amber-300'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Low Stock Alerts
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            {data.summary.lowStockCount}
          </p>
          <p className="text-[10px] text-slate-400">Reorder required soon</p>
        </div>

        <div
          onClick={() => setHealthFilter('out')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            healthFilter === 'out'
              ? 'ring-2 ring-rose-500 bg-rose-50/70 dark:bg-rose-950/40 border-rose-300'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Out of Stock
            </span>
            <BadgeAlert className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400 mt-1">
            {data.summary.outOfStockCount}
          </p>
          <p className="text-[10px] text-slate-400">Immediate restock needed</p>
        </div>

        <div
          onClick={() => setHealthFilter('expired')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            healthFilter === 'expired'
              ? 'ring-2 ring-purple-500 bg-purple-50/70 dark:bg-purple-950/40 border-purple-300'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Expired Items
            </span>
            <Calendar className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-lg font-extrabold text-purple-600 dark:text-purple-400 mt-1">
            {data.summary.expiredCount}
          </p>
          <p className="text-[10px] text-slate-400">
            {data.summary.expiringSoonCount} expiring in 30 days
          </p>
        </div>
      </div>

      {/* Valuation Table */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Inventory Asset Valuation Register
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live valuation of {filteredProducts.length} items currently in store inventory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-48">
              <Input
                placeholder="Search product..."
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
              value={healthFilter}
              onChange={(e) => {
                setHealthFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="text-xs h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
            >
              <option value="all">All Health States</option>
              <option value="healthy">Healthy Stock Only</option>
              <option value="low">Low Stock Alerts</option>
              <option value="out">Out of Stock</option>
              <option value="expired">Expired Products</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-3.5">Product Name</th>
                <th className="py-3 px-3">SKU</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-center">Stock</th>
                <th className="py-3 px-3 text-right">Cost Price</th>
                <th className="py-3 px-3 text-right">Sell Price</th>
                <th className="py-3 px-3 text-right">Cost Value</th>
                <th className="py-3 px-3 text-right">Retail Value</th>
                <th className="py-3 px-3 text-center">Expiry</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No inventory records match the selected criteria.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => {
                  const isOut = p.stock_quantity === 0;
                  const isLow = !isOut && p.stock_quantity <= p.min_stock_level;
                  const isExpired = p.expiry_date && new Date(p.expiry_date) < new Date();

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                        {p.name}
                      </td>
                      <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">
                        {p.sku || '-'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {p.category?.name || 'General'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-900 dark:text-white">
                        {p.stock_quantity} <span className="text-[10px] text-slate-400">{p.unit}</span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {formatCurrency(p.purchase_price, currencySymbol)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {formatCurrency(p.selling_price, currencySymbol)}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700 dark:text-slate-300">
                        {formatCurrency(p.stock_quantity * p.purchase_price, currencySymbol)}
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(p.stock_quantity * p.selling_price, currencySymbol)}
                      </td>
                      <td className="py-3 px-3 text-center text-slate-500 whitespace-nowrap">
                        {p.expiry_date ? formatDate(p.expiry_date) : '-'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isExpired
                              ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400'
                              : isOut
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                              : isLow
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          }`}
                        >
                          {isExpired
                            ? 'EXPIRED'
                            : isOut
                            ? 'OUT OF STOCK'
                            : isLow
                            ? 'LOW STOCK'
                            : 'HEALTHY'}
                        </span>
                      </td>
                    </tr>
                  );
                })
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
