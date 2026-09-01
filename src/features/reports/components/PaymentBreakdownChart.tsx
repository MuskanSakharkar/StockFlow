import React from 'react';
import { PaymentMethodBreakdown } from '../../../services/supabase/reportsService';
import { formatCurrency } from '../../../lib/utils';
import { Banknote, QrCode, CreditCard } from 'lucide-react';

interface PaymentBreakdownChartProps {
  data: PaymentMethodBreakdown[];
  currencySymbol: string;
  totalSales: number;
}

export const PaymentBreakdownChart: React.FC<PaymentBreakdownChartProps> = ({
  data,
  currencySymbol,
  totalSales,
}) => {
  const getIcon = (method: string) => {
    switch (method) {
      case 'cash':
        return <Banknote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'upi':
        return <QrCode className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      default:
        return <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    }
  };

  const getColorClass = (method: string) => {
    switch (method) {
      case 'cash':
        return 'bg-emerald-500';
      case 'upi':
        return 'bg-purple-500';
      default:
        return 'bg-blue-500';
    }
  };

  if (!data || data.length === 0 || totalSales === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
        <p className="text-xs text-slate-400">No payment data for this period.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Progress Bar Distribution */}
      <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 flex overflow-hidden">
        {data.map((item) => (
          <div
            key={item.method}
            style={{ width: `${item.percentage}%` }}
            className={`h-full ${getColorClass(item.method)} transition-all`}
            title={`${item.label}: ${item.percentage.toFixed(1)}%`}
          />
        ))}
      </div>

      {/* Itemized Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {data.map((item) => (
          <div
            key={item.method}
            className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-md bg-white dark:bg-slate-700 shadow-xs">
                {getIcon(item.method)}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {item.count} {item.count === 1 ? 'transaction' : 'transactions'} ({item.percentage.toFixed(1)}%)
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(item.totalAmount, currencySymbol)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
