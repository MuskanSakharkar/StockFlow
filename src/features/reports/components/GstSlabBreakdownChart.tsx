import React from 'react';
import { GstSlabSummaryItem } from '../../../services/supabase/reportsService';
import { formatCurrency } from '../../../lib/utils';
import { Percent } from 'lucide-react';

interface GstSlabBreakdownChartProps {
  slabs: GstSlabSummaryItem[];
  currencySymbol: string;
  totalTaxLiability: number;
}

export const GstSlabBreakdownChart: React.FC<GstSlabBreakdownChartProps> = ({
  slabs,
  currencySymbol,
  totalTaxLiability,
}) => {
  if (!slabs || slabs.length === 0 || totalTaxLiability === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
        <p className="text-xs text-slate-400">No GST tax liability calculated in this period.</p>
      </div>
    );
  }

  const getSlabColor = (rate: number) => {
    switch (rate) {
      case 0:
        return '#64748b'; // slate-500
      case 5:
        return '#10b981'; // emerald-500
      case 12:
        return '#3b82f6'; // blue-500
      case 18:
        return '#8b5cf6'; // purple-500
      case 28:
        return '#ef4444'; // red-500
      default:
        return '#0284c7';
    }
  };

  return (
    <div className="space-y-4">
      {/* Slabs cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {slabs.map((slab) => {
          const shareOfTax = totalTaxLiability > 0 ? (slab.totalTax / totalTaxLiability) * 100 : 0;
          return (
            <div
              key={slab.gstRate}
              className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800"
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className="px-1.5 py-0.5 rounded text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: getSlabColor(slab.gstRate) }}
                >
                  GST {slab.gstRate}%
                </span>
                <span className="text-[10px] text-slate-400">{slab.billCount} bills</span>
              </div>

              <div className="mt-2 space-y-0.5">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Taxable</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {formatCurrency(slab.taxableAmount, currencySymbol)}
                </p>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60 flex items-baseline justify-between">
                <span className="text-[10px] text-slate-500">Tax:</span>
                <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                  {formatCurrency(slab.totalTax, currencySymbol)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
