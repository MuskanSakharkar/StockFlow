import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  FileText,
  RefreshCw,
  UserCheck,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { CustomerModal } from './CustomerModal';
import { ImportButton } from '../../components/import/ImportButton';
import { customersService } from '../../services/supabase/customersService';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Customer } from '../../types';

export const CustomersPage: React.FC = () => {
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadCustomers = useCallback(async () => {
    if (!currentShop?.id) return;
    setIsLoading(true);
    try {
      const data = await customersService.getCustomers(currentShop.id, searchQuery);
      setCustomers(data);
    } catch (err: any) {
      console.error('Failed to load customers:', err);
      addToast({
        type: 'error',
        title: 'Error loading customers',
        message: err.message || 'Could not fetch customers from database.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentShop?.id, searchQuery, addToast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleOpenAdd = () => {
    setSelectedCustomer(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cust: Customer) => {
    setSelectedCustomer(cust);
    setIsModalOpen(true);
  };

  const handleSubmitModal = async (data: any) => {
    if (!currentShop?.id) return;
    setIsSubmitting(true);
    try {
      if (selectedCustomer) {
        await customersService.updateCustomer(currentShop.id, selectedCustomer.id, data);
        addToast({
          type: 'success',
          title: 'Customer Updated',
          message: `Customer "${data.name}" has been updated.`,
        });
      } else {
        await customersService.createCustomer(currentShop.id, data);
        addToast({
          type: 'success',
          title: 'Customer Created',
          message: `Customer "${data.name}" has been added.`,
        });
      }
      setIsModalOpen(false);
      setSelectedCustomer(null);
      await loadCustomers();
    } catch (err: any) {
      console.error('Error saving customer:', err);
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.message || 'Failed to save customer in Supabase.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!currentShop?.id || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await customersService.deleteCustomer(currentShop.id, deleteTarget.id);
      addToast({
        type: 'success',
        title: 'Customer Deleted',
        message: `Customer "${deleteTarget.name}" was removed.`,
      });
      setDeleteTarget(null);
      await loadCustomers();
    } catch (err: any) {
      console.error('Error deleting customer:', err);
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Failed to delete customer.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCustomersExcel = () => {
    if (!currentShop) return;
    try {
      excelExporter.exportCustomersList(customers, currentShop);
      addToast({
        type: 'success',
        title: 'Excel Export Ready',
        message: `${customers.length} customers exported successfully.`,
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not export customers.',
      });
    }
  };

  const handleExportCustomersPdf = () => {
    if (!currentShop) return;
    try {
      reportPdfGenerator.generateCustomersPdf(customers, currentShop);
      addToast({
        type: 'success',
        title: 'PDF Export Ready',
        message: 'Customers list PDF has been generated.',
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not generate PDF.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Customers &amp; Clients
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Maintain customer directories, contact information, GSTINs, and purchase records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ImportButton
            entityType="customers"
            entityTitle="Customers"
            onSuccess={() => {
              addToast({
                type: 'success',
                title: 'Import Complete',
                message: 'Customers directory updated successfully.',
              });
              loadCustomers();
            }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCustomersExcel}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            className="text-xs"
          >
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCustomersPdf}
            leftIcon={<Download className="w-3.5 h-3.5 text-rose-600" />}
            className="text-xs"
          >
            PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadCustomers()}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-xs"
          >
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
            Add Customer
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Search customers by name, phone, email, GSTIN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="py-2"
          />
        </div>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="p-5 animate-pulse space-y-3">
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
              <div className="space-y-2 pt-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && customers.length === 0 && (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {searchQuery ? 'No customers matching search' : 'No customers added yet'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-6">
            {searchQuery
              ? 'Try modifying your search term or clear the filter.'
              : 'Add customer contact profiles for instant lookups during POS billing and invoice generation.'}
          </p>
          {searchQuery ? (
            <Button variant="outline" size="md" onClick={() => setSearchQuery('')}>
              Clear Search
            </Button>
          ) : (
            <Button size="md" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
              Add First Customer
            </Button>
          )}
        </Card>
      )}

      {/* Customers Grid */}
      {!isLoading && customers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((cust) => (
            <Card
              key={cust.id}
              hoverEffect
              className="p-5 flex flex-col justify-between group"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-sm shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {cust.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {cust.phone ? `Phone: ${cust.phone}` : 'No phone provided'}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(cust)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Edit Customer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(cust)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Delete Customer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 my-3">
                  {cust.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`tel:${cust.phone}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                      >
                        {cust.phone}
                      </a>
                    </div>
                  )}
                  {cust.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`mailto:${cust.email}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline truncate"
                      >
                        {cust.email}
                      </a>
                    </div>
                  )}
                  {cust.gstin && (
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>GSTIN: <span className="font-semibold text-slate-800 dark:text-slate-200">{cust.gstin}</span></span>
                    </div>
                  )}
                  {cust.address && (
                    <div className="flex items-start gap-2 pt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {cust.address}
                      </span>
                    </div>
                  )}
                </div>

                {cust.notes && (
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-2">
                    {cust.notes}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Customer Record</span>
                <span>Added {new Date(cust.created_at).toLocaleDateString()}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Customer Modal (Add / Edit) */}
      <CustomerModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedCustomer(null);
        }}
        onSubmit={handleSubmitModal}
        customer={selectedCustomer}
        isLoading={isSubmitting}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Customer?"
        message={`Are you sure you want to delete customer "${deleteTarget?.name}"? Previous invoices associated with this customer will keep their invoice records.`}
        confirmText="Delete Customer"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};
