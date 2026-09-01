import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Customer } from '../../types';

const customerSchema = z.object({
  name: z.string().min(2, 'Customer name is required (min 2 characters)').max(100),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')).nullable(),
  address: z.string().max(300).optional().nullable(),
  gstin: z.string().max(20).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

type CustomerFormData = z.infer<typeof customerSchema>;

export interface CustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CustomerFormData) => Promise<void>;
  customer?: Customer | null;
  isLoading?: boolean;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  customer,
  isLoading = false,
}) => {
  const isEditing = Boolean(customer);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      address: '',
      gstin: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (customer) {
        reset({
          name: customer.name,
          phone: customer.phone || '',
          email: customer.email || '',
          address: customer.address || '',
          gstin: customer.gstin || '',
          notes: customer.notes || '',
        });
      } else {
        reset({
          name: '',
          phone: '',
          email: '',
          address: '',
          gstin: '',
          notes: '',
        });
      }
    }
  }, [isOpen, customer, reset]);

  const onFormSubmit = async (data: CustomerFormData) => {
    await onSubmit(data);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Customer' : 'Add New Customer'}
      description={
        isEditing
          ? 'Update customer contact, billing address, and GSTIN.'
          : 'Save customer profile for billing, invoices, and credit tracking.'
      }
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit(onFormSubmit)} className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input
              label="Customer / Client Name *"
              placeholder="e.g., Anjali Sharma, Royal Enterprises"
              error={errors.name?.message}
              {...register('name')}
              autoFocus
            />
          </div>

          <Input
            label="Phone Number"
            placeholder="e.g., +91 98234 56789"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <Input
            label="Email Address"
            placeholder="e.g., customer@example.com"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="sm:col-span-2">
            <Input
              label="GSTIN / Tax ID (For B2B Billing)"
              placeholder="e.g., 27ABCDE1234F1Z5"
              error={errors.gstin?.message}
              {...register('gstin')}
              className="uppercase"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Billing / Shipping Address
            </label>
            <textarea
              {...register('address')}
              rows={2}
              placeholder="Delivery address, city, pin code..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Notes
            </label>
            <textarea
              {...register('notes')}
              rows={2}
              placeholder="Preferences, credit terms, discount notes..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" size="md" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" isLoading={isLoading}>
            {isEditing ? 'Save Changes' : 'Create Customer'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
