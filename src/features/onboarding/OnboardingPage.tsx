import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Store, User, Phone, MapPin, FileText, CheckCircle2, ArrowRight, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { BusinessType } from '../../types';
import { isSupabaseConfigured, supabase, getFriendlyErrorMessage } from '../../services/supabase/client';

const onboardingSchema = z.object({
  shopName: z.string().min(2, 'Shop name must be at least 2 characters'),
  businessType: z.enum([
    'grocery',
    'supermarket',
    'medical',
    'hardware',
    'stationery',
    'cosmetics',
    'electronics',
    'clothing',
    'general_retail',
    'other',
  ]),
  ownerName: z.string().min(2, 'Owner name is required'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number'),
  email: z.string().email('Valid email is required'),
  address: z.string().min(3, 'Address is required'),
  gstin: z.string().optional(),
  currency: z.string(),
  currencySymbol: z.string(),
  defaultGstPercent: z.number().min(0).max(100),
  invoicePrefix: z.string().min(1).max(6),
});

type OnboardingFormData = z.infer<typeof onboardingSchema>;

const businessTypeOptions: { value: BusinessType; label: string }[] = [
  { value: 'grocery', label: 'Grocery Store' },
  { value: 'supermarket', label: 'Supermarket' },
  { value: 'medical', label: 'Medical / Pharmacy' },
  { value: 'hardware', label: 'Hardware Store' },
  { value: 'stationery', label: 'Stationery & Books' },
  { value: 'cosmetics', label: 'Cosmetics & Beauty' },
  { value: 'electronics', label: 'Electronics & Mobiles' },
  { value: 'clothing', label: 'Clothing & Apparel' },
  { value: 'general_retail', label: 'General Retail' },
  { value: 'other', label: 'Other Business' },
];

export const OnboardingPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, profile, setProfile, setCurrentShop, setShops } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema) as any,
    defaultValues: {
      shopName: '',
      businessType: 'supermarket',
      ownerName: profile?.full_name || '',
      phone: profile?.phone || '',
      email: user?.email || '',
      address: '',
      gstin: '',
      currency: 'INR',
      currencySymbol: '₹',
      defaultGstPercent: 18,
      invoicePrefix: 'SF',
    },
  });

  const onSubmit = async (data: OnboardingFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      if (!isSupabaseConfigured) {
        // Fallback demo shop setup
        const mockUserId = user?.id || 'demo-user-1';
        const newShop = {
          id: `shop-${Date.now()}`,
          owner_id: mockUserId,
          name: data.shopName,
          business_type: data.businessType,
          owner_name: data.ownerName,
          phone: data.phone,
          email: data.email,
          address: data.address,
          gstin: data.gstin || null,
          logo_url: null,
          currency: data.currency,
          currency_symbol: data.currencySymbol,
          default_gst_percent: data.defaultGstPercent,
          invoice_prefix: data.invoicePrefix.toUpperCase(),
          invoice_terms: 'Thank you for your business! Goods once sold are subject to store return & warranty policies.',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        setCurrentShop(newShop as any);
        setShops([newShop as any]);
        addToast({
          type: 'success',
          title: 'Shop Configured!',
          message: `Welcome to StockFlow, ${data.shopName}!`,
        });
        navigate('/dashboard', { replace: true });
        return;
      }

      // Supabase Active Session Verification
      let activeUserId = user?.id;
      if (!activeUserId) {
        const { data: authUserRes } = await supabase.auth.getUser();
        activeUserId = authUserRes.user?.id;
      }

      if (!activeUserId) {
        throw new Error('User session not found. Please log in again.');
      }

      // 1. Update/Upsert User Profile
      await supabase.from('profiles').upsert({
        id: activeUserId,
        email: user?.email || data.email,
        full_name: data.ownerName,
        phone: data.phone,
        updated_at: new Date().toISOString(),
      });

      // 2. Insert Shop Record
      const { data: createdShop, error: shopError } = await supabase
        .from('shops')
        .insert({
          owner_id: activeUserId,
          name: data.shopName.trim(),
          business_type: data.businessType,
          owner_name: data.ownerName.trim(),
          phone: data.phone.trim(),
          email: data.email?.trim() || user?.email || null,
          address: data.address.trim(),
          gstin: data.gstin ? data.gstin.trim().toUpperCase() : null,
          currency: data.currency,
          currency_symbol: data.currencySymbol,
          default_gst_percent: data.defaultGstPercent,
          invoice_prefix: data.invoicePrefix.trim().toUpperCase(),
          invoice_terms: 'Thank you for your business! Goods once sold are subject to store return & warranty policies.',
        })
        .select()
        .single();

      if (shopError) throw shopError;

      if (createdShop) {
        setCurrentShop(createdShop);
        setShops([createdShop]);
        
        // Update current_shop_id on profile
        await supabase
          .from('profiles')
          .update({ current_shop_id: createdShop.id, updated_at: new Date().toISOString() })
          .eq('id', activeUserId);
      }

      addToast({
        type: 'success',
        title: 'Shop Setup Complete!',
        message: 'Your store is ready. Welcome to your StockFlow dashboard.',
      });
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      console.error('Shop onboarding error:', err);
      setError(getFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Set Up Your Shop"
      subtitle="Configure your store details, GST rates, and billing preferences"
      showBackButton={true}
      backTo="/signup"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        <Input
          label="Shop / Business Name *"
          placeholder="e.g. Royal Supermarket, Metro Medicals"
          leftIcon={<Store className="w-4 h-4" />}
          error={errors.shopName?.message}
          {...register('shopName')}
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Business Category *
          </label>
          <select
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            {...register('businessType')}
          >
            {businessTypeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.businessType && (
            <p className="mt-1 text-xs text-rose-500 font-medium">
              {errors.businessType.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Owner / Manager Name *"
            placeholder="e.g. Rajesh Kumar"
            leftIcon={<User className="w-4 h-4" />}
            error={errors.ownerName?.message}
            {...register('ownerName')}
          />
          <Input
            label="Contact Phone *"
            placeholder="+91 98765 43210"
            leftIcon={<Phone className="w-4 h-4" />}
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <Input
          label="Shop Address *"
          placeholder="Street, Area, City, Pin Code"
          leftIcon={<MapPin className="w-4 h-4" />}
          error={errors.address?.message}
          {...register('address')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="GSTIN (Optional)"
            placeholder="e.g. 29ABCDE1234F1Z5"
            leftIcon={<FileText className="w-4 h-4" />}
            error={errors.gstin?.message}
            {...register('gstin')}
          />
          <Input
            label="Invoice Prefix"
            placeholder="e.g. SF, INV"
            helperText="Prefix for invoice numbering"
            error={errors.invoicePrefix?.message}
            {...register('invoicePrefix')}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Default GST %
            </label>
            <select
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              {...register('defaultGstPercent', { valueAsNumber: true })}
            >
              <option value={0}>0% (Exempt)</option>
              <option value={5}>5% (Basic Essentials)</option>
              <option value={12}>12% (Standard I)</option>
              <option value={18}>18% (Standard II)</option>
              <option value={28}>28% (Luxury)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Currency
            </label>
            <select
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3.5 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              {...register('currency')}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="AED">AED (د.إ)</option>
            </select>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full mt-4"
          size="lg"
          isLoading={isLoading}
          rightIcon={<CheckCircle2 className="w-4 h-4 ml-1" />}
        >
          Complete Setup &amp; Launch POS
        </Button>
      </form>
    </AuthLayout>
  );
};
