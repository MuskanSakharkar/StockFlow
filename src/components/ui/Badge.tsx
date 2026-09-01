import React from 'react';
import { cn } from '../../lib/utils';
import { StockStatus, ExpiryStatus, PaymentStatus } from '../../types';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    success: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
    warning: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    danger: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
    info: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/60',
    purple: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/60',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-semibold rounded-full border whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export const StockStatusBadge: React.FC<{ status: StockStatus; count?: number }> = ({ status, count }) => {
  switch (status) {
    case 'in_stock':
      return (
        <Badge variant="success">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          In Stock {count !== undefined && `(${count})`}
        </Badge>
      );
    case 'low_stock':
      return (
        <Badge variant="warning">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          Low Stock {count !== undefined && `(${count})`}
        </Badge>
      );
    case 'out_of_stock':
      return (
        <Badge variant="danger">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
          Out of Stock
        </Badge>
      );
  }
};

export const ExpiryStatusBadge: React.FC<{ status: ExpiryStatus; dateText?: string }> = ({
  status,
  dateText,
}) => {
  switch (status) {
    case 'safe':
      return (
        <Badge variant="success" size="sm">
          Safe {dateText ? `• ${dateText}` : ''}
        </Badge>
      );
    case 'expiring_soon':
      return (
        <Badge variant="warning" size="sm">
          Expiring Soon {dateText ? `• ${dateText}` : ''}
        </Badge>
      );
    case 'expired':
      return (
        <Badge variant="danger" size="sm">
          Expired {dateText ? `• ${dateText}` : ''}
        </Badge>
      );
  }
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus }> = ({ status }) => {
  switch (status) {
    case 'paid':
      return <Badge variant="success">Paid</Badge>;
    case 'partially_paid':
      return <Badge variant="warning">Partially Paid</Badge>;
    case 'due':
      return <Badge variant="danger">Due / Credit</Badge>;
  }
};
