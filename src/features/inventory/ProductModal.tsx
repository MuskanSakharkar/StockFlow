import React, { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Sparkles,
  Hash,
  QrCode,
  Tag,
  DollarSign,
  Package,
  Calendar,
  MapPin,
  Layers,
  UploadCloud,
  Image as ImageIcon,
  Trash2,
  RefreshCw,
  Link,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Product, ProductUnit, Category, Supplier } from '../../types';
import {
  calculatePricingMetrics,
  generateRandomSku,
  generateRandomBarcode,
} from '../../utils/inventoryUtils';
import { normalizeBarcode } from '../../lib/utils';
import { useAuthStore } from '../../stores/authStore';
import { categoriesService } from '../../services/supabase/categoriesService';
import { suppliersService } from '../../services/supabase/suppliersService';
import { productsService } from '../../services/supabase/productsService';
import { storageService } from '../../services/supabase/storageService';

const productSchema = z.object({
  name: z.string().min(2, 'Product name is required (min 2 characters)').max(150),
  brand: z.string().max(100).optional().nullable(),
  category_id: z.string().optional().nullable(),
  sku: z.string().max(50).optional().nullable(),
  barcode: z.string().max(50).optional().nullable(),
  qr_code: z.string().max(100).optional().nullable(),
  hsn_code: z.string().max(20).optional().nullable(),
  gst_percent: z.number().min(0).max(100),
  purchase_price: z.number().min(0, 'Purchase price cannot be negative'),
  selling_price: z.number().min(0, 'Selling price cannot be negative'),
  mrp: z.number().min(0, 'MRP cannot be negative'),
  stock_quantity: z.number().min(0, 'Stock quantity cannot be negative'),
  min_stock_level: z.number().min(0, 'Min stock level cannot be negative'),
  unit: z.enum([
    'piece',
    'kg',
    'g',
    'litre',
    'ml',
    'box',
    'packet',
    'dozen',
    'bottle',
    'unit',
    'other',
  ]),
  weight: z.number().optional().nullable(),
  volume: z.number().optional().nullable(),
  supplier_id: z.string().optional().nullable(),
  manufacturer: z.string().max(100).optional().nullable(),
  expiry_date: z.string().optional().nullable(),
  batch_number: z.string().max(50).optional().nullable(),
  shelf_location: z.string().max(50).optional().nullable(),
  image_url: z.string().optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  is_favorite: z.boolean(),
  is_archived: z.boolean(),
});

export type ProductFormData = z.infer<typeof productSchema>;

export interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: ProductFormData) => Promise<void>;
  onSuccess?: (product: Product) => void;
  product?: Product | null;
  initialData?: Partial<ProductFormData> | Partial<Product> | null;
  categories?: Category[];
  suppliers?: Supplier[];
  currencySymbol?: string;
  defaultGstPercent?: number;
  isLoading?: boolean;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onSuccess,
  product,
  initialData,
  categories = [],
  suppliers = [],
  currencySymbol = '₹',
  defaultGstPercent = 18,
  isLoading = false,
}) => {
  const { currentShop, user } = useAuthStore();
  const isEditing = Boolean(product);
  const [activeTab, setActiveTab] = useState<'basic' | 'pricing' | 'inventory' | 'batch'>('basic');
  const [internalCategories, setInternalCategories] = useState<Category[]>(categories || []);
  const [internalSuppliers, setInternalSuppliers] = useState<Supplier[]>(suppliers || []);
  const [internalLoading, setInternalLoading] = useState(false);
  const [imageInputMode, setImageInputMode] = useState<'upload' | 'url'>('upload');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Self-heal and fetch categories and suppliers if not provided or empty
  useEffect(() => {
    if (categories && categories.length > 0) {
      setInternalCategories(categories);
    } else if (isOpen && currentShop?.id) {
      categoriesService
        .getCategories(currentShop.id)
        .then((cats) => setInternalCategories(cats || []))
        .catch((err) => console.error('Error fetching categories in ProductModal:', err));
    }
  }, [isOpen, categories, currentShop?.id]);

  useEffect(() => {
    if (suppliers && suppliers.length > 0) {
      setInternalSuppliers(suppliers);
    } else if (isOpen && currentShop?.id) {
      suppliersService
        .getSuppliers(currentShop.id)
        .then((sups) => setInternalSuppliers(sups || []))
        .catch((err) => console.error('Error fetching suppliers in ProductModal:', err));
    }
  }, [isOpen, suppliers, currentShop?.id]);

  const effectiveCategories = (categories && categories.length > 0) ? categories : internalCategories;
  const effectiveSuppliers = (suppliers && suppliers.length > 0) ? suppliers : internalSuppliers;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      brand: '',
      category_id: '',
      sku: '',
      barcode: '',
      qr_code: '',
      hsn_code: '',
      gst_percent: defaultGstPercent,
      purchase_price: 0,
      selling_price: 0,
      mrp: 0,
      stock_quantity: 0,
      min_stock_level: 5,
      unit: 'piece',
      weight: null,
      volume: null,
      supplier_id: '',
      manufacturer: '',
      expiry_date: '',
      batch_number: '',
      shelf_location: '',
      image_url: '',
      description: '',
      is_favorite: false,
      is_archived: false,
    },
  });

  const productName = watch('name');
  const purchasePrice = Number(watch('purchase_price')) || 0;
  const sellingPrice = Number(watch('selling_price')) || 0;

  const { profit, profitMarginPercent, markupPercent } = calculatePricingMetrics(
    purchasePrice,
    sellingPrice
  );

  useEffect(() => {
    if (isOpen) {
      if (product) {
        reset({
          name: product.name || '',
          brand: product.brand || '',
          category_id: product.category_id || '',
          sku: product.sku || '',
          barcode: product.barcode || '',
          qr_code: product.qr_code || '',
          hsn_code: product.hsn_code || '',
          gst_percent: product.gst_percent ?? defaultGstPercent,
          purchase_price: Number(product.purchase_price) || 0,
          selling_price: Number(product.selling_price) || 0,
          mrp: Number(product.mrp) || 0,
          stock_quantity: Number(product.stock_quantity) || 0,
          min_stock_level: Number(product.min_stock_level) || 5,
          unit: product.unit || 'piece',
          weight: product.weight !== null && product.weight !== undefined ? Number(product.weight) : null,
          volume: product.volume !== null && product.volume !== undefined ? Number(product.volume) : null,
          supplier_id: product.supplier_id || '',
          manufacturer: product.manufacturer || '',
          expiry_date: product.expiry_date || '',
          batch_number: product.batch_number || '',
          shelf_location: product.shelf_location || '',
          image_url: product.image_url || '',
          description: product.description || '',
          is_favorite: Boolean(product.is_favorite),
          is_archived: Boolean(product.is_archived),
        });
      } else {
        const defaultCatId =
          initialData?.category_id ||
          (effectiveCategories && effectiveCategories.length > 0 ? effectiveCategories[0].id : '');

        reset({
          name: initialData?.name || '',
          brand: initialData?.brand || '',
          category_id: defaultCatId || '',
          sku: initialData?.sku || generateRandomSku(initialData?.name || 'SF'),
          barcode: initialData?.barcode || generateRandomBarcode(),
          qr_code: initialData?.qr_code || '',
          hsn_code: initialData?.hsn_code || '',
          gst_percent: initialData?.gst_percent ?? defaultGstPercent,
          purchase_price: Number(initialData?.purchase_price) || 0,
          selling_price: Number(initialData?.selling_price) || 0,
          mrp: Number(initialData?.mrp) || 0,
          stock_quantity: initialData?.stock_quantity !== undefined ? Number(initialData.stock_quantity) : 10,
          min_stock_level: initialData?.min_stock_level !== undefined ? Number(initialData.min_stock_level) : 5,
          unit: (initialData?.unit as ProductUnit) || 'piece',
          weight: initialData?.weight !== null && initialData?.weight !== undefined ? Number(initialData.weight) : null,
          volume: initialData?.volume !== null && initialData?.volume !== undefined ? Number(initialData.volume) : null,
          supplier_id: initialData?.supplier_id || '',
          manufacturer: initialData?.manufacturer || '',
          expiry_date: initialData?.expiry_date || '',
          batch_number: initialData?.batch_number || '',
          shelf_location: initialData?.shelf_location || '',
          image_url: initialData?.image_url || '',
          description: initialData?.description || '',
          is_favorite: Boolean(initialData?.is_favorite),
          is_archived: Boolean(initialData?.is_archived),
        });
      }
      setActiveTab('basic');
    }
  }, [isOpen, product, initialData, defaultGstPercent, effectiveCategories, reset]);

  const handleGenerateSku = () => {
    setValue('sku', generateRandomSku(productName || 'SF'), { shouldValidate: true });
  };

  const handleGenerateBarcode = () => {
    setValue('barcode', generateRandomBarcode(), { shouldValidate: true });
  };

  const currentImageUrl = watch('image_url');

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploadingImage(true);

    try {
      const result = await storageService.processAndUploadAsset(file, {
        shopId: currentShop?.id || 'default',
        category: 'product_image',
        maxSizeBytes: 4 * 1024 * 1024,
        maxWidthOrHeight: 900,
      });

      if (result.success && result.url) {
        setValue('image_url', result.url, { shouldValidate: true, shouldDirty: true });
      } else {
        setUploadError(result.error || 'Failed to process image upload.');
      }
    } catch (err: any) {
      setUploadError(err.message || 'Image upload encountered an error.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    setValue('image_url', '', { shouldValidate: true, shouldDirty: true });
    setUploadError(null);
  };

  const onFormSubmit = async (data: ProductFormData) => {
    const formattedPayload: ProductFormData = {
      ...data,
      category_id: data.category_id ? data.category_id : null,
      supplier_id: data.supplier_id ? data.supplier_id : null,
      expiry_date: data.expiry_date ? data.expiry_date : null,
      brand: data.brand ? data.brand.trim() : null,
      sku: data.sku ? data.sku.trim() : null,
      barcode: data.barcode ? normalizeBarcode(data.barcode) : null,
      qr_code: data.qr_code ? data.qr_code.trim() : null,
      hsn_code: data.hsn_code ? data.hsn_code.trim() : null,
      manufacturer: data.manufacturer ? data.manufacturer.trim() : null,
      batch_number: data.batch_number ? data.batch_number.trim() : null,
      shelf_location: data.shelf_location ? data.shelf_location.trim() : null,
      image_url: data.image_url ? data.image_url.trim() : null,
      description: data.description ? data.description.trim() : null,
    };

    if (onSubmit) {
      await onSubmit(formattedPayload);
      return;
    }

    // Direct autonomous persistence when onSubmit is not passed (e.g., POS Quick Add, Barcode Scanner)
    if (!currentShop?.id) return;
    setInternalLoading(true);
    try {
      let resultProduct: Product;
      if (isEditing && product?.id) {
        resultProduct = await productsService.updateProduct(
          currentShop.id,
          product.id,
          formattedPayload,
          user?.id
        );
      } else {
        resultProduct = await productsService.createProduct(
          currentShop.id,
          formattedPayload,
          user?.id
        );
      }
      onSuccess?.(resultProduct);
      onClose();
    } catch (err) {
      console.error('Error saving product in ProductModal:', err);
      throw err;
    } finally {
      setInternalLoading(false);
    }
  };

  const isBusy = isLoading || internalLoading;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Product: ${product?.name}` : 'Add New Product'}
      description={
        isEditing
          ? 'Update product details, pricing, barcodes, and inventory thresholds.'
          : 'Create a new catalog item with pricing, barcode, GST, and stock levels.'
      }
      maxWidth="3xl"
    >
      {/* Form Navigation Tabs */}
      <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-4 sm:px-6 pt-2 gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('basic')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
            activeTab === 'basic'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          Basic Info
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pricing')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
            activeTab === 'pricing'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          Pricing &amp; GST
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
            activeTab === 'inventory'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Stock &amp; Barcode
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('batch')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
            activeTab === 'batch'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Expiry &amp; Batch
        </button>
      </div>

      <form onSubmit={handleSubmit(onFormSubmit)} className="p-4 sm:p-6 space-y-5">
        {/* TAB 1: BASIC INFO */}
        {activeTab === 'basic' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Product Name *"
                  placeholder="e.g., Amul Taaza Milk 500ml, Parle-G Biscuits 250g"
                  error={errors.name?.message}
                  {...register('name')}
                  autoFocus
                />
              </div>

              <Input
                label="Brand / Manufacturer"
                placeholder="e.g., Amul, Nestle, Britannia, ITC"
                error={errors.brand?.message}
                {...register('brand')}
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  {...register('category_id')}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="">-- No Category --</option>
                  {(effectiveCategories || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Primary Unit *
                </label>
                <select
                  {...register('unit')}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="piece">Piece (Pcs)</option>
                  <option value="packet">Packet (Pkt)</option>
                  <option value="box">Box</option>
                  <option value="bottle">Bottle</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="g">Gram (g)</option>
                  <option value="litre">Litre (L)</option>
                  <option value="ml">Millilitre (ml)</option>
                  <option value="dozen">Dozen</option>
                  <option value="unit">Unit</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <Input
                label="HSN / SAC Code"
                placeholder="e.g., 0401, 1905, 8471"
                error={errors.hsn_code?.message}
                {...register('hsn_code')}
              />

              {/* PRODUCT IMAGE SECTION: Upload or URL */}
              <div className="sm:col-span-2 space-y-2 p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    Product Image (Optional)
                  </label>

                  {/* Mode Switcher */}
                  <div className="flex items-center bg-white dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setImageInputMode('upload');
                        setUploadError(null);
                      }}
                      className={`px-2.5 py-1 rounded-md font-medium text-[11px] transition-colors flex items-center gap-1 ${
                        imageInputMode === 'upload'
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                      }`}
                    >
                      <UploadCloud className="w-3 h-3" />
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageInputMode('url');
                        setUploadError(null);
                      }}
                      className={`px-2.5 py-1 rounded-md font-medium text-[11px] transition-colors flex items-center gap-1 ${
                        imageInputMode === 'url'
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                      }`}
                    >
                      <Link className="w-3 h-3" />
                      Image URL
                    </button>
                  </div>
                </div>

                {/* Current Image Preview Banner if Image Exists */}
                {currentImageUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-emerald-200 dark:border-emerald-800/60 shadow-xs">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
                      <img
                        src={currentImageUrl}
                        alt="Product Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Image Attached
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono">
                        {currentImageUrl.startsWith('data:')
                          ? 'Optimized Local Asset (Stored)'
                          : currentImageUrl}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {imageInputMode === 'upload' && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploadingImage}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                          title="Replace Image"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isUploadingImage ? 'animate-spin' : ''}`} />
                          <span className="hidden sm:inline">Replace</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center gap-1"
                        title="Remove Image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Upload Mode UI */}
                {imageInputMode === 'upload' && !currentImageUrl && (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 bg-white dark:bg-slate-800/50 rounded-xl p-4 sm:p-5 text-center cursor-pointer transition-colors group"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={handleImageFileChange}
                    />

                    {isUploadingImage ? (
                      <div className="flex flex-col items-center justify-center gap-2 py-2">
                        <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Uploading &amp; Optimizing Product Image...
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Click or drag photo to upload
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Supports PNG, JPG, WebP up to 4MB (auto-compressed)
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* URL Mode UI */}
                {imageInputMode === 'url' && (
                  <div>
                    <Input
                      placeholder="https://images.unsplash.com/... or hosted CDN image URL"
                      error={errors.image_url?.message}
                      {...register('image_url')}
                      className="text-xs font-mono"
                    />
                  </div>
                )}

                {/* Upload Error Banner */}
                {uploadError && (
                  <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-lg border border-rose-200 dark:border-rose-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Description / Specification
                </label>
                <textarea
                  {...register('description')}
                  rows={2}
                  placeholder="Ingredients, size specs, usage details..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRICING & GST */}
        {activeTab === 'pricing' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label={`Purchase / Cost Price (${currencySymbol}) *`}
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                error={errors.purchase_price?.message}
                {...register('purchase_price', {
                  setValueAs: (v) => (v === '' || isNaN(Number(v)) ? 0 : Number(v)),
                })}
              />

              <Input
                label={`Selling Price (${currencySymbol}) *`}
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                error={errors.selling_price?.message}
                {...register('selling_price', {
                  setValueAs: (v) => (v === '' || isNaN(Number(v)) ? 0 : Number(v)),
                })}
              />

              <Input
                label={`MRP (Max Retail Price - ${currencySymbol})`}
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                error={errors.mrp?.message}
                {...register('mrp', {
                  setValueAs: (v) => (v === '' || isNaN(Number(v)) ? 0 : Number(v)),
                })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  GST Rate Slab
                </label>
                <select
                  {...register('gst_percent', {
                    setValueAs: (v) => (v === '' || isNaN(Number(v)) ? 0 : Number(v)),
                  })}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="0">0% (Nil / Exempt)</option>
                  <option value="5">5% (Essential Goods)</option>
                  <option value="12">12% (Standard Goods)</option>
                  <option value="18">18% (General Retail)</option>
                  <option value="28">28% (Luxury / Aerated)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Assigned Supplier
                </label>
                <select
                  {...register('supplier_id')}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="">-- No Supplier Assigned --</option>
                  {(effectiveSuppliers || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.contact_person ? `(${s.contact_person})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Profit Margin & Metrics Calculator Banner */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Gross Profit / Unit
                </div>
                <div
                  className={`text-sm sm:text-base font-extrabold mt-0.5 ${
                    profit >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {currencySymbol}
                  {profit.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Profit Margin
                </div>
                <div
                  className={`text-sm sm:text-base font-extrabold mt-0.5 ${
                    profitMarginPercent >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {profitMarginPercent}%
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Markup on Cost
                </div>
                <div className="text-sm sm:text-base font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                  {markupPercent}%
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INVENTORY & CODES */}
        {activeTab === 'inventory' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Current Stock Quantity *"
                type="number"
                step="0.001"
                min="0"
                placeholder="0"
                error={errors.stock_quantity?.message}
                {...register('stock_quantity', {
                  setValueAs: (v) => (v === '' || isNaN(Number(v)) ? 0 : Number(v)),
                })}
              />

              <Input
                label="Minimum Stock Alert Threshold *"
                type="number"
                step="0.001"
                min="0"
                placeholder="5"
                helperText="Triggers Low Stock warning when inventory drops to or below this level"
                error={errors.min_stock_level?.message}
                {...register('min_stock_level', {
                  setValueAs: (v) => (v === '' || isNaN(Number(v)) ? 0 : Number(v)),
                })}
              />

              {/* SKU */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    SKU (Stock Keeping Unit)
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSku}
                    className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Auto-Generate
                  </button>
                </div>
                <Input
                  placeholder="e.g., SF-MILK-102938"
                  error={errors.sku?.message}
                  {...register('sku')}
                  className="font-mono text-xs uppercase"
                />
              </div>

              {/* Barcode */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Barcode (EAN / UPC / Code128)
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateBarcode}
                    className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Auto-Generate
                  </button>
                </div>
                <Input
                  placeholder="e.g., 8901234567890"
                  error={errors.barcode?.message}
                  {...register('barcode')}
                  className="font-mono text-xs"
                />
              </div>

              <Input
                label="Shelf / Aisle Location"
                placeholder="e.g., Aisle 3 - Shelf B, Rack 12"
                error={errors.shelf_location?.message}
                {...register('shelf_location')}
              />

              <Input
                label="Weight (kg / grams)"
                type="number"
                step="0.001"
                placeholder="e.g., 0.500"
                error={errors.weight?.message}
                {...register('weight', {
                  setValueAs: (v) => (v === '' || isNaN(Number(v)) ? null : Number(v)),
                })}
              />
            </div>
          </div>
        )}

        {/* TAB 4: BATCH & EXPIRY */}
        {activeTab === 'batch' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Batch / Lot Number"
                placeholder="e.g., BATCH-2026-AUG-01"
                error={errors.batch_number?.message}
                {...register('batch_number')}
                className="font-mono uppercase text-xs"
              />

              <Input
                label="Expiry Date"
                type="date"
                error={errors.expiry_date?.message}
                {...register('expiry_date')}
              />

              <div className="sm:col-span-2">
                <Input
                  label="Manufacturer Name / Factory"
                  placeholder="e.g., Gujarat Co-operative Milk Marketing Federation"
                  error={errors.manufacturer?.message}
                  {...register('manufacturer')}
                />
              </div>
            </div>

            {/* Quick Status Flags */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-3 pt-3">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_favorite')}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Mark as Favorite / Fast Moving Product
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_archived')}
                  className="w-4 h-4 rounded text-slate-600 focus:ring-slate-500"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Archive this product (Hide from active billing and inventory catalog)
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Modal Footer Controls */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 justify-between sm:justify-start">
            {activeTab !== 'basic' && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex-1 sm:flex-initial text-xs"
                onClick={() => {
                  if (activeTab === 'pricing') setActiveTab('basic');
                  if (activeTab === 'inventory') setActiveTab('pricing');
                  if (activeTab === 'batch') setActiveTab('inventory');
                }}
              >
                Previous Step
              </Button>
            )}
            {activeTab !== 'batch' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1 sm:flex-initial text-xs"
                onClick={() => {
                  if (activeTab === 'basic') setActiveTab('pricing');
                  if (activeTab === 'pricing') setActiveTab('inventory');
                  if (activeTab === 'inventory') setActiveTab('batch');
                }}
              >
                Next Step
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5 justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              className="flex-1 sm:flex-initial text-xs"
              onClick={onClose}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="flex-1 sm:flex-initial text-xs font-bold"
              isLoading={isBusy}
            >
              {isEditing ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
