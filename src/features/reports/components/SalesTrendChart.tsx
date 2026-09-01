import React, { useState } from 'react';
import { DailySalesDataPoint } from '../../../services/supabase/reportsService';
import { formatCurrency } from '../../../lib/utils';

interface SalesTrendChartProps {
  data: DailySalesDataPoint[];
  currencySymbol: string;
}

export const SalesTrendChart: React.FC<SalesTrendChartProps> = ({ data, currencySymbol }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          No sales recorded in the selected period.
        </p>
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.totalSales), 100);
  const chartHeight = 160;
  const paddingX = 20;

  return (
    <div className="space-y-3">
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block"></span>
            Total Revenue
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block"></span>
            Cash
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-500 inline-block"></span>
            UPI
          </div>
        </div>

        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
            {data[hoveredIdx].displayDate}: {formatCurrency(data[hoveredIdx].totalSales, currencySymbol)} ({data[hoveredIdx].billCount} {data[hoveredIdx].billCount === 1 ? 'bill' : 'bills'})
          </div>
        )}
      </div>

      {/* SVG / Bar Visualizer */}
      <div className="relative pt-4 pb-2">
        <div className="h-44 flex items-end gap-1.5 sm:gap-3 px-2 border-b border-slate-200 dark:border-slate-800">
          {data.map((item, idx) => {
            const heightPercent = Math.max((item.totalSales / maxVal) * 100, item.totalSales > 0 ? 6 : 2);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={item.date}
                className="flex-1 flex flex-col items-center justify-end h-full group relative cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Floating tooltip on hover */}
                {isHovered && (
                  <div className="absolute -top-12 z-20 whitespace-nowrap bg-slate-900 text-white text-[11px] font-medium py-1 px-2 rounded shadow-lg pointer-events-none">
                    <div>{item.displayDate}</div>
                    <div className="text-emerald-400 font-bold">{formatCurrency(item.totalSales, currencySymbol)}</div>
                  </div>
                )}

                {/* Stacked / Proportional Bar */}
                <div
                  className={`w-full max-w-[36px] rounded-t-md transition-all duration-200 relative overflow-hidden ${
                    isHovered ? 'ring-2 ring-blue-400 ring-offset-1 dark:ring-offset-slate-900' : ''
                  }`}
                  style={{
                    height: `${heightPercent}%`,
                    backgroundColor: item.totalSales > 0 ? '#2563eb' : '#e2e8f0',
                  }}
                >
                  {item.totalSales > 0 && (
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-emerald-500/80"
                      style={{
                        height: `${(item.cashAmount / item.totalSales) * 100}%`,
                      }}
                    />
                  )}
                </div>

                {/* Date Label */}
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-2 truncate max-w-full">
                  {item.displayDate}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
