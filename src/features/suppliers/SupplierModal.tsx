import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Supplier } from '../../types';

const supplierSchema = z.object({
  name: z.string().min(2, 'Supplier name is required (min 2 characters)').max(100),
  contact_person: z.string().max(100).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')).nullable(),
  gstin: z.string().max(20).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

type SupplierFormData = z.infer<typeof supplierSchema>;

export interface SupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: SupplierFormData) => Promise<void>;
  supplier?: Supplier | null;
  isLoading?: boolean;
}

export const SupplierModal: React.FC<SupplierModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  supplier,
  isLoading = false,
}) => {
  const isEditing = Boolean(supplier);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupplierFormData>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      contact_person: '',
      phone: '',
      email: '',
      gstin: '',
      address: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (supplier) {
        reset({
          name: supplier.name,
          contact_person: supplier.contact_person || '',
          phone: supplier.phone || '',
          email: supplier.email || '',
          gstin: supplier.gstin || '',
          address: supplier.address || '',
          notes: supplier.notes || '',
        });
      } else {
        reset({
          name: '',
          contact_person: '',
          phone: '',
          email: '',
          gstin: '',
          address: '',
          notes: '',
        });
      }
    }
  }, [isOpen, supplier, reset]);

  const onFormSubmit = async (data: SupplierFormData) => {
    await onSubmit(data);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Supplier' : 'Add New Supplier'}
      description={
        isEditing
          ? 'Update supplier contact details, GSTIN, and business address.'
          : 'Record vendor profile to track product shipments and purchase history.'
      }
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit(onFormSubmit)} className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input
              label="Supplier / Business Name *"
              placeholder="e.g., Metro Wholesale Distributors, Apex Traders"
              error={errors.name?.message}
              {...register('name')}
              autoFocus
            />
          </div>

          <Input
            label="Contact Person"
            placeholder="e.g., Rajesh Kumar"
            error={errors.contact_person?.message}
            {...register('contact_person')}
          />

          <Input
            label="Phone Number"
            placeholder="e.g., +91 98765 43210"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <Input
            label="Email Address"
            placeholder="e.g., contact@supplier.com"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="GSTIN / Tax ID"
            placeholder="e.g., 27AAAAA0000A1Z5"
            error={errors.gstin?.message}
            {...register('gstin')}
            className="uppercase"
          />

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Address
            </label>
            <textarea
              {...register('address')}
              rows={2}
              placeholder="Warehouse / billing address..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Additional Notes / Terms
            </label>
            <textarea
              {...register('notes')}
              rows={2}
              placeholder="Credit period, delivery terms, bank details..."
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
            {isEditing ? 'Save Changes' : 'Create Supplier'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
