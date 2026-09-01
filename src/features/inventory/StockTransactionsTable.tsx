import React, { useState, useEffect, useCallback } from 'react';
import {
  History,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Search,
  Calendar,
  Filter,
  FileSpreadsheet,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  inventoryTransactionsService,
  PaginatedTransactionsResponse,
} from '../../services/supabase/inventoryTransactionsService';
import { useAuthStore } from '../../stores/authStore';
import { InventoryTransaction, InventoryTransactionType } from '../../types';

export interface StockTransactionsTableProps {
  productId?: string;
}

export const StockTransactionsTable: React.FC<StockTransactionsTableProps> = ({ productId }) => {
  const { currentShop } = useAuthStore();

  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(15);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<InventoryTransactionType | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadTransactions = useCallback(async () => {
    if (!currentShop?.id) return;
    setIsLoading(true);
    try {
      const res: PaginatedTransactionsResponse = await inventoryTransactionsService.getTransactions(
        currentShop.id,
        {
          productId,
          transactionType: typeFilter,
          search,
          page: currentPage,
          pageSize,
          sortBy: 'created_at',
          sortOrder: 'desc',
        }
      );
      setTransactions(res.data);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
    } catch (err) {
      console.error('Failed to load transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentShop?.id, productId, typeFilter, search, currentPage, pageSize]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const renderTypeBadge = (type: InventoryTransactionType) => {
    switch (type) {
      case 'stock_added':
      case 'import':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            <ArrowUpRight className="w-3 h-3 text-emerald-600" />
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
            <ArrowDownRight className="w-3 h-3 text-blue-600" />
            POS Sale
          </span>
        );
      case 'return':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
            <ArrowUpRight className="w-3 h-3 text-purple-600" />
            Customer Return
          </span>
        );
      case 'manual_adjustment':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            <RefreshCw className="w-3 h-3 text-slate-500" />
            Adjustment
          </span>
        );
    }
  };

  return (
    <Card className="overflow-hidden">
      {/* Table Toolbar */}
      <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto flex-1">
          <Input
            placeholder="Search transactions by product or reason..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            leftIcon={<Search className="w-4 h-4" />}
            className="py-1.5 text-xs w-full sm:max-w-xs"
          />

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-full sm:w-auto"
          >
            <option value="all">All Types</option>
            <option value="stock_added">Stock Added</option>
            <option value="stock_removed">Stock Removed</option>
            <option value="sale">Sale</option>
            <option value="manual_adjustment">Manual Adjustment</option>
            <option value="return">Return</option>
            <option value="damage">Damaged</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto text-xs"
            onClick={() => loadTransactions()}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Logs
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4">Date &amp; Time</th>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-center">Previous</th>
              <th className="py-3 px-4 text-center">Change</th>
              <th className="py-3 px-4 text-center">New Stock</th>
              <th className="py-3 px-4">Reason / Notes</th>
              <th className="py-3 px-4">Reference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                  Loading inventory transactions...
                </td>
              </tr>
            )}

            {!isLoading && transactions.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No inventory transactions recorded yet.
                </td>
              </tr>
            )}

            {!isLoading &&
              transactions.map((tx) => {
                const change = Number(tx.quantity_change) || 0;
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(tx.created_at).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {tx.product_name || 'Item'}
                    </td>
                    <td className="py-3 px-4">{renderTypeBadge(tx.transaction_type)}</td>
                    <td className="py-3 px-4 text-center text-slate-500">
                      {tx.previous_quantity ?? '-'}
                    </td>
                    <td className="py-3 px-4 text-center font-bold">
                      <span
                        className={
                          change > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : change < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                        }
                      >
                        {change > 0 ? `+${change}` : change}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                      {tx.new_quantity ?? '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {tx.reason || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {tx.reference_id || '-'}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!isLoading && totalPages > 1 && (
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, totalCount)} of {totalCount} transactions
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="px-3 py-1 font-bold text-slate-700 dark:text-slate-300">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};
