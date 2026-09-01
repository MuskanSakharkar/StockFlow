import React, { useState, useEffect, useCallback } from 'react';
import { Tags, Plus, Search, Edit2, Trash2, Package, RefreshCw, ExternalLink, FileSpreadsheet, Download } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { CategoryModal } from './CategoryModal';
import { CategoryProductsModal } from './CategoryProductsModal';
import { ImportButton } from '../../components/import/ImportButton';
import { categoriesService, CategoryWithCount } from '../../services/supabase/categoriesService';
import { excelExporter } from '../../services/export/excelExporter';
import { reportPdfGenerator } from '../../services/export/reportPdfGenerator';
import { reportsService } from '../../services/supabase/reportsService';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Category } from '../../types';

export const CategoriesPage: React.FC = () => {
  const { currentShop } = useAuthStore();
  const { addToast } = useUIStore();

  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  // Category products inspection modal
  const [viewingCategory, setViewingCategory] = useState<Category | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<CategoryWithCount | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    if (!currentShop?.id) return;
    setIsLoading(true);
    try {
      const data = await categoriesService.getCategories(currentShop.id, searchQuery);
      setCategories(data);
    } catch (err: any) {
      console.error('Failed to load categories:', err);
      addToast({
        type: 'error',
        title: 'Error loading categories',
        message: err.message || 'Could not fetch categories from database.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentShop?.id, searchQuery, addToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleOpenAdd = () => {
    setSelectedCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setSelectedCategory(cat);
    setIsModalOpen(true);
  };

  const handleSubmitModal = async (data: { name: string; description?: string | null; color?: string; icon?: string | null }) => {
    if (!currentShop?.id) return;
    setIsSubmitting(true);
    try {
      if (selectedCategory) {
        await categoriesService.updateCategory(currentShop.id, selectedCategory.id, data);
        addToast({
          type: 'success',
          title: 'Category Updated',
          message: `Category "${data.name}" has been saved.`,
        });
      } else {
        await categoriesService.createCategory(currentShop.id, data);
        addToast({
          type: 'success',
          title: 'Category Created',
          message: `Category "${data.name}" has been created.`,
        });
      }
      setIsModalOpen(false);
      setSelectedCategory(null);
      await loadCategories();
    } catch (err: any) {
      console.error('Error saving category:', err);
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.message || 'Failed to save category in Supabase.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!currentShop?.id || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await categoriesService.deleteCategory(currentShop.id, deleteTarget.id);
      addToast({
        type: 'success',
        title: 'Category Deleted',
        message: `Category "${deleteTarget.name}" was removed.`,
      });
      setDeleteTarget(null);
      await loadCategories();
    } catch (err: any) {
      console.error('Error deleting category:', err);
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Failed to delete category.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCategoriesExcel = () => {
    if (!currentShop) return;
    try {
      excelExporter.exportCategoriesList(categories, currentShop);
      addToast({
        type: 'success',
        title: 'Excel Export Ready',
        message: `${categories.length} categories exported successfully.`,
      });
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: e.message || 'Could not export categories.',
      });
    }
  };

  const handleExportCategoriesPdf = async () => {
    if (!currentShop) return;
    try {
      const catReport = await reportsService.getCategorySalesReport(currentShop.id);
      reportPdfGenerator.generateCategoryReportPdf(catReport, currentShop, 'All Categories');
      addToast({
        type: 'success',
        title: 'PDF Export Ready',
        message: 'Category report PDF has been downloaded.',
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
            Product Categories
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Organize products into custom categories, assign color badges, and streamline stock management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ImportButton
            entityType="categories"
            entityTitle="Categories"
            onSuccess={() => {
              addToast({
                type: 'success',
                title: 'Import Complete',
                message: 'Categories updated successfully.',
              });
              loadCategories();
            }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCategoriesExcel}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
            className="text-xs"
          >
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCategoriesPdf}
            leftIcon={<Download className="w-3.5 h-3.5 text-rose-600" />}
            className="text-xs"
          >
            PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadCategories()}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-xs"
          >
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
            Add Category
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="max-w-md">
          <Input
            placeholder="Search categories by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="py-2"
          />
        </div>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Card key={n} className="p-5 animate-pulse space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="w-16 h-6 rounded-md bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && categories.length === 0 && (
        <Card className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
            <Tags className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {searchQuery ? 'No categories matching search' : 'No categories created yet'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-6">
            {searchQuery
              ? 'Try modifying your search term or clear the filter.'
              : 'Create categories like Groceries, Dairy, Beverages, Electronics, or Medicines to organize your inventory.'}
          </p>
          {searchQuery ? (
            <Button variant="outline" size="md" onClick={() => setSearchQuery('')}>
              Clear Search
            </Button>
          ) : (
            <Button size="md" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
              Create First Category
            </Button>
          )}
        </Card>
      )}

      {/* Categories Grid */}
      {!isLoading && categories.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Card
              key={cat.id}
              hoverEffect
              className="p-5 flex flex-col justify-between relative overflow-hidden group"
            >
              {/* Top Accent Strip */}
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: cat.color || '#2563EB' }}
              />

              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs font-bold text-sm shrink-0"
                      style={{ backgroundColor: cat.color || '#2563EB' }}
                    >
                      {cat.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {cat.name}
                      </h3>
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <Package className="w-3 h-3" />
                        <span>
                          {cat.product_count || 0} product{(cat.product_count || 0) === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(cat)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Edit Category"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(cat)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Description */}
                {cat.description ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                    No description provided
                  </p>
                )}

                {/* View Category Products Action */}
                <div className="mt-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewingCategory(cat)}
                    className="w-full flex items-center justify-between text-xs font-semibold px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors border border-slate-200/60 dark:border-slate-700/60"
                  >
                    <span className="flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-blue-500" />
                      View Assigned Products ({cat.product_count || 0})
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </button>
                </div>
              </div>

              {/* Footer info */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Color: <span className="font-mono uppercase text-slate-500 dark:text-slate-300">{cat.color}</span></span>
                <span>Created {new Date(cat.created_at).toLocaleDateString()}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Category Modal (Add / Edit) */}
      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedCategory(null);
        }}
        onSubmit={handleSubmitModal}
        category={selectedCategory}
        isLoading={isSubmitting}
      />

      {/* Category Products Inspection Modal */}
      <CategoryProductsModal
        isOpen={Boolean(viewingCategory)}
        onClose={() => setViewingCategory(null)}
        category={viewingCategory}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Category?"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Products linked to this category will have their category unassigned.`}
        confirmText="Delete Category"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};
