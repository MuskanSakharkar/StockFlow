import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpRight, ArrowDownRight, RefreshCw, Package } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Product, InventoryTransactionType } from '../../types';

const stockAdjustSchema = z.object({
  mode: z.enum(['add', 'remove', 'set']),
  amount: z.number().min(0.001, 'Adjustment amount must be greater than 0'),
  reason: z.string().min(2, 'Reason is required for audit trail').max(200),
  reference_id: z.string().max(50).optional().nullable(),
});

type StockAdjustFormData = z.infer<typeof stockAdjustSchema>;

export interface StockAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: {
    quantityChange: number;
    transactionType: InventoryTransactionType;
    reason: string;
    referenceId?: string;
  }) => Promise<void>;
  product: Product | null;
  isLoading?: boolean;
}

export const StockAdjustModal: React.FC<StockAdjustModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  product,
  isLoading = false,
}) => {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<StockAdjustFormData>({
    resolver: zodResolver(stockAdjustSchema),
    defaultValues: {
      mode: 'add',
      amount: 1,
      reason: 'Restock / Shipment arrival',
      reference_id: '',
    },
  });

  const mode = watch('mode');
  const amount = watch('amount') || 0;
  const currentStock = Number(product?.stock_quantity) || 0;

  let newStockCalculated = currentStock;
  if (mode === 'add') {
    newStockCalculated = currentStock + amount;
  } else if (mode === 'remove') {
    newStockCalculated = Math.max(0, currentStock - amount);
  } else if (mode === 'set') {
    newStockCalculated = Math.max(0, amount);
  }

  useEffect(() => {
    if (isOpen) {
      reset({
        mode: 'add',
        amount: 1,
        reason: 'Restock / Shipment arrival',
        reference_id: '',
      });
    }
  }, [isOpen, reset]);

  const onFormSubmit = async (data: StockAdjustFormData) => {
    let qtyChange = 0;
    let txType: InventoryTransactionType = 'manual_adjustment';

    if (data.mode === 'add') {
      qtyChange = data.amount;
      txType = 'stock_added';
    } else if (data.mode === 'remove') {
      qtyChange = -data.amount;
      txType = 'stock_removed';
    } else if (data.mode === 'set') {
      qtyChange = data.amount - currentStock;
      txType = 'manual_adjustment';
    }

    await onSubmit({
      quantityChange: qtyChange,
      transactionType: txType,
      reason: data.reason,
      referenceId: data.reference_id || undefined,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Adjust Product Stock"
      description={`Update live inventory for "${product?.name}" and log an audit transaction.`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit(onFormSubmit)} className="p-4 sm:p-6 space-y-4">
        {/* Current vs New Quantity Stat Box */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-around text-center">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Current Stock
            </div>
            <div className="text-lg font-black text-slate-800 dark:text-white mt-0.5">
              {currentStock} <span className="text-xs font-normal">{product?.unit}</span>
            </div>
          </div>

          <div className="text-slate-300 dark:text-slate-600 font-bold text-xl">➔</div>

          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Projected Stock
            </div>
            <div
              className={`text-lg font-black mt-0.5 ${
                newStockCalculated <= (product?.min_stock_level || 5)
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {newStockCalculated} <span className="text-xs font-normal">{product?.unit}</span>
            </div>
          </div>
        </div>

        {/* Action Type Toggle (Add / Remove / Set) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Adjustment Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setValue('mode', 'add');
                setValue('reason', 'Restock / Shipment arrival');
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'add'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
              Add (+)
            </button>

            <button
              type="button"
              onClick={() => {
                setValue('mode', 'remove');
                setValue('reason', 'Damaged / Expired stock removal');
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'remove'
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
              Remove (-)
            </button>

            <button
              type="button"
              onClick={() => {
                setValue('mode', 'set');
                setValue('reason', 'Physical inventory count reconciliation');
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'set'
                  ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-500" />
              Set Exact
            </button>
          </div>
        </div>

        {/* Amount Input */}
        <Input
          label={
            mode === 'set'
              ? `New Total Stock Count (${product?.unit}) *`
              : `Quantity to ${mode === 'add' ? 'Add' : 'Remove'} (${product?.unit}) *`
          }
          type="number"
          step="0.001"
          min="0.001"
          placeholder="e.g. 10"
          error={errors.amount?.message}
          {...register('amount', { valueAsNumber: true })}
          autoFocus
        />

        {/* Reason */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Audit Reason / Note *
          </label>
          <Input
            placeholder="e.g., Weekly restocking, Damaged in transit, Physical count audit"
            error={errors.reason?.message}
            {...register('reason')}
          />
        </div>

        {/* Reference ID */}
        <Input
          label="Challan / Invoice / PO Reference (Optional)"
          placeholder="e.g., INV-2026-0819, PO-991"
          error={errors.reference_id?.message}
          {...register('reference_id')}
        />

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" size="md" className="w-full sm:w-auto text-xs" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto text-xs font-bold" isLoading={isLoading}>
            Confirm Stock Adjustment
          </Button>
        </div>
      </form>
    </Modal>
  );
};
