import React, { useState, useEffect, useCallback } from 'react';
import {
  Truck,
  Plus,
  Search,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  FileText,
  Package,
  RefreshCw,
  Building,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { SupplierModal } from './SupplierModal';
import { ImportButton } from '../../components/import/ImportButton';
import { suppliersService, SupplierWithCount } from '../../services/supabase/suppliersService';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Supplier } from '../../types';

export const SuppliersPage: React.FC = () => {
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();

  const [suppliers, setSuppliers] = useState<SupplierWithCount[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<SupplierWithCount | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadSuppliers = useCallback(async () => {
    if (!currentShop?.id) return;
    setIsLoading(true);
    try {
      const data = await suppliersService.getSuppliers(currentShop.id, searchQuery);
      setSuppliers(data);
    } catch (err: any) {
      console.error('Failed to load suppliers:', err);
      addToast({
        type: 'error',
        title: 'Error loading suppliers',
        message: err.message || 'Could not fetch suppliers from database.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentShop?.id, searchQuery, addToast]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleOpenAdd = () => {
    setSelectedSupplier(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsModalOpen(true);
  };

  const handleSubmitModal = async (data: any) => {
    if (!currentShop?.id) return;
    setIsSubmitting(true);
    try {
      if (selectedSupplier) {
        await suppliersService.updateSupplier(currentShop.id, selectedSupplier.id, data);
        addToast({
          type: 'success',
          title: 'Supplier Updated',
          message: `Supplier "${data.name}" details have been saved.`,
        });
      } else {
        await suppliersService.createSupplier(currentShop.id, data);
        addToast({
          type: 'success',
          title: 'Supplier Created',
          message: `Supplier "${data.name}" was successfully added.`,
        });
      }
      setIsModalOpen(false);
      setSelectedSupplier(null);
      await loadSuppliers();
    } catch (err: any) {
      console.error('Error saving supplier:', err);
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.message || 'Failed to save supplier in Supabase.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!currentShop?.id || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await suppliersService.deleteSupplier(currentShop.id, deleteTarget.id);
      addToast({
        type: 'success',
        title: 'Supplier Deleted',
        message: `Supplier "${deleteTarget.name}" was removed.`,
      });
      setDeleteTarget(null);
      await loadSuppliers();
    } catch (err: any) {
      console.error('Error deleting supplier:', err);
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Failed to delete supplier.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportSuppliersExcel = () => {
    if (!currentShop) return;
    try {
      excelExporter.exportSuppliersList(suppliers, currentShop);
      addToast({
        type: 'success',
        title: 'Excel Export Ready',
        message: `${suppliers.length} suppliers exported successfully.`,
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not export suppliers.',
      });
    }
  };

  const handleExportSuppliersPdf = () => {
    if (!currentShop) return;
    try {
      reportPdfGenerator.generateSuppliersPdf(suppliers, currentShop);
      addToast({
        type: 'success',
        title: 'PDF Export Ready',
        message: 'Suppliers directory PDF has been generated.',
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
            Suppliers &amp; Vendors
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage distributor contacts, GSTIN numbers, addresses, and product supply chains.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ImportButton
            entityType="suppliers"
            entityTitle="Suppliers"
            onSuccess={() => {
              addToast({
                type: 'success',
                title: 'Import Complete',
                message: 'Suppliers directory updated successfully.',
              });
              loadSuppliers();
            }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportSuppliersExcel}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            className="text-xs"
          >
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportSuppliersPdf}
            leftIcon={<Download className="w-3.5 h-3.5 text-rose-600" />}
            className="text-xs"
          >
            PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadSuppliers()}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-xs"
          >
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
            Add Supplier
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Search suppliers by name, contact, phone, GSTIN..."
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
      {!isLoading && suppliers.length === 0 && (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
            <Truck className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {searchQuery ? 'No suppliers matching search' : 'No suppliers recorded yet'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-6">
            {searchQuery
              ? 'Try modifying your search term or clear the filter.'
              : 'Add vendor details, contact persons, and GSTIN to track incoming purchase batches and assign products.'}
          </p>
          {searchQuery ? (
            <Button variant="outline" size="md" onClick={() => setSearchQuery('')}>
              Clear Search
            </Button>
          ) : (
            <Button size="md" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
              Add First Supplier
            </Button>
          )}
        </Card>
      )}

      {/* Suppliers Grid */}
      {!isLoading && suppliers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map((sup) => (
            <Card
              key={sup.id}
              hoverEffect
              className="p-5 flex flex-col justify-between group"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm shrink-0">
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {sup.name}
                      </h3>
                      {sup.contact_person && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Contact: {sup.contact_person}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(sup)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Edit Supplier"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(sup)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Delete Supplier"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Details List */}
                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 my-3">
                  {sup.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`tel:${sup.phone}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                      >
                        {sup.phone}
                      </a>
                    </div>
                  )}
                  {sup.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a
                        href={`mailto:${sup.email}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline truncate"
                      >
                        {sup.email}
                      </a>
                    </div>
                  )}
                  {sup.gstin && (
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>GSTIN: <span className="font-semibold text-slate-800 dark:text-slate-200">{sup.gstin}</span></span>
                    </div>
                  )}
                  {sup.address && (
                    <div className="flex items-start gap-2 pt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {sup.address}
                      </span>
                    </div>
                  )}
                </div>

                {sup.notes && (
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-2">
                    {sup.notes}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Package className="w-3 h-3 text-slate-400" />
                  {sup.product_count || 0} assigned product{(sup.product_count || 0) === 1 ? '' : 's'}
                </span>
                <span>Added {new Date(sup.created_at).toLocaleDateString()}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Supplier Modal (Add / Edit) */}
      <SupplierModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedSupplier(null);
        }}
        onSubmit={handleSubmitModal}
        supplier={selectedSupplier}
        isLoading={isSubmitting}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Supplier?"
        message={`Are you sure you want to delete supplier "${deleteTarget?.name}"? Linked products will retain their data with the supplier unlinked.`}
        confirmText="Delete Supplier"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};
