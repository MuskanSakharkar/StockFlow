import React, { useState } from 'react';
import {
  Tags,
  Layers,
  TrendingUp,
  Package,
  ChevronRight,
  Eye,
  Search,
  ExternalLink,
  ArrowUpDown,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { CategoryReportData, CategoryPerformanceItem } from '../../../services/supabase/reportsService';
import { formatCurrency } from '../../../lib/utils';
import { CategoryDistributionChart } from './CategoryDistributionChart';

interface CategoriesTabProps {
  data: CategoryReportData;
  currencySymbol: string;
}

export const CategoriesTab: React.FC<CategoriesTabProps> = ({ data, currencySymbol }) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryPerformanceItem | null>(null);
  const [search, setSearch] = useState('');

  const filteredCategories = data.categories.filter((c) =>
    c.categoryName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-blue-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Categories
            </span>
            <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <Tags className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.summary.totalCategories}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {data.summary.activeCategoriesWithSales} active with sales
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-emerald-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Category Revenue
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {formatCurrency(data.summary.totalRevenue, currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Total sales generated
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-purple-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Volume Moved
            </span>
            <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {data.summary.totalUnitsSold}{' '}
            <span className="text-xs font-semibold text-slate-500">units</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Across all catalog groups
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-amber-50/50 to-white dark:from-slate-900 dark:to-slate-800/80 border-amber-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Top Category
            </span>
            <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-2 truncate">
            {data.categories[0]?.categoryName || 'None'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {data.categories[0] ? `${data.categories[0].revenuePercentage.toFixed(1)}% of total store sales` : '-'}
          </p>
        </Card>
      </div>

      {/* Visual Share Chart */}
      <Card className="p-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
          Category Revenue Share &amp; Distribution
        </h3>
        <CategoryDistributionChart
          categories={data.categories}
          currencySymbol={currencySymbol}
          totalRevenue={data.summary.totalRevenue}
        />
      </Card>

      {/* Category Performance Table */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Category Breakdown Table
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any category row or "View Products" to inspect items in that department.
            </p>
          </div>

          <div className="w-full sm:w-56">
            <input
              type="text"
              placeholder="Search category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-3.5">Category</th>
                <th className="py-3 px-3 text-center">Products</th>
                <th className="py-3 px-3 text-center">Stock Units</th>
                <th className="py-3 px-3 text-right">Inventory Cost</th>
                <th className="py-3 px-3 text-right">Inventory Retail</th>
                <th className="py-3 px-3 text-center">Units Sold</th>
                <th className="py-3 px-3 text-right">Sales Revenue</th>
                <th className="py-3 px-3 text-right">Gross Profit</th>
                <th className="py-3 px-3 text-center">Share %</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No categories found.
                  </td>
                </tr>
              ) : (
                filteredCategories.map((cat) => (
                  <tr
                    key={cat.categoryId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    onClick={() => setSelectedCategory(cat)}
                  >
                    <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        {cat.categoryName}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-medium">
                      {cat.totalProductsCount}
                    </td>
                    <td className="py-3 px-3 text-center font-medium">
                      {cat.currentStockUnits}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(cat.inventoryCostValue, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(cat.inventoryRetailValue, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-blue-600 dark:text-blue-400">
                      {cat.unitsSold}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(cat.totalRevenue, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(cat.totalGrossProfit, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center font-bold">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-300">
                        {cat.revenuePercentage.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCategory(cat);
                        }}
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Category Products Inspection Modal */}
      {selectedCategory && (
        <Modal
          isOpen={!!selectedCategory}
          onClose={() => setSelectedCategory(null)}
          title={`Category: ${selectedCategory.categoryName}`}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Products</p>
                <p className="text-base font-black text-slate-900 dark:text-white">
                  {selectedCategory.products.length} items
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Current Stock</p>
                <p className="text-base font-black text-slate-900 dark:text-white">
                  {selectedCategory.currentStockUnits} units
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">Period Revenue</p>
                <p className="text-base font-black text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(selectedCategory.totalRevenue, currencySymbol)}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">Product Name</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3 text-center">Stock</th>
                    <th className="py-2.5 px-3 text-center">Units Sold</th>
                    <th className="py-2.5 px-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {selectedCategory.products.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No products assigned to this category.
                      </td>
                    </tr>
                  ) : (
                    selectedCategory.products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                          {p.name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                          {p.sku || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium">
                          {p.currentStock}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-blue-600 dark:text-blue-400">
                          {p.unitsSold}
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                          {formatCurrency(p.revenue, currencySymbol)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedCategory(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
