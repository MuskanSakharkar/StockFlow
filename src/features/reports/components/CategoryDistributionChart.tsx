import React from 'react';
import { CategoryPerformanceItem } from '../../../services/supabase/reportsService';
import { formatCurrency } from '../../../lib/utils';
import { Layers } from 'lucide-react';

interface CategoryDistributionChartProps {
  categories: CategoryPerformanceItem[];
  currencySymbol: string;
  totalRevenue: number;
}

export const CategoryDistributionChart: React.FC<CategoryDistributionChartProps> = ({
  categories,
  currencySymbol,
  totalRevenue,
}) => {
  const activeCategories = categories.filter((c) => c.totalRevenue > 0);

  if (activeCategories.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
        <p className="text-xs text-slate-400">No category sales data for this period.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Visual Stack Bar */}
      <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 flex overflow-hidden">
        {activeCategories.map((cat) => (
          <div
            key={cat.categoryId}
            style={{
              width: `${cat.revenuePercentage}%`,
              backgroundColor: cat.color || '#3b82f6',
            }}
            className="h-full transition-all hover:opacity-85 cursor-pointer"
            title={`${cat.categoryName}: ${cat.revenuePercentage.toFixed(1)}%`}
          />
        ))}
      </div>

      {/* Grid of category revenue cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {activeCategories.map((cat) => (
          <div
            key={cat.categoryId}
            className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color || '#3b82f6' }}
                />
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {cat.categoryName}
                </span>
              </div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                {cat.revenuePercentage.toFixed(1)}%
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
              <span className="text-[10px] text-slate-400">
                {cat.unitsSold} units sold
              </span>
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(cat.totalRevenue, currencySymbol)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
