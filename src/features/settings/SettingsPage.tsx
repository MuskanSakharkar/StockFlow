import React, { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Settings,
  Store,
  Receipt,
  Sliders,
  Shield,
  Moon,
  Sun,
  Monitor,
  CheckCircle2,
  Upload,
  Trash2,
  Image as ImageIcon,
  Loader2,
  FileCheck,
  Sparkles,
  AlertCircle,
  QrCode,
  Smartphone,
  Bell,
  Database,
  ArrowRight,
  Volume2,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { signatureService } from '../../services/supabase/signatureService';
import { storageService } from '../../services/supabase/storageService';
import { upiPaymentService } from '../../services/payment/upiPaymentService';
import { notificationService } from '../../services/notifications/notificationService';
import { DynamicUpiPaymentQr } from '../../components/payment/DynamicUpiPaymentQr';
import { formatCurrency } from '../../lib/utils';

type SettingsTab = 'profile' | 'upi' | 'invoice' | 'notifications' | 'appearance' | 'data';

export const SettingsPage: React.FC = () => {
  const { currentShop, updateCurrentShop } = useAuthStore();
  const { theme, setTheme, addToast } = useUIStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // Shop Profile State
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [businessType, setBusinessType] = useState('retail_general');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // UPI State
  const [upiId, setUpiId] = useState('');
  const [upiMerchantName, setUpiMerchantName] = useState('');
  const [staticQrUrl, setStaticQrUrl] = useState<string | null>(null);
  const [upiTestAmount, setUpiTestAmount] = useState<number>(100);

  // Invoice & Signature State
  const [invoicePrefix, setInvoicePrefix] = useState('SF');
  const [defaultGstPercent, setDefaultGstPercent] = useState<number>(0);
  const [invoiceTerms, setInvoiceTerms] = useState('');
  const [invoiceThankYou, setInvoiceThankYou] = useState('');
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);

  // Notification Preferences State
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(5);
  const [expiryAlertDays, setExpiryAlertDays] = useState<number>(30);
  const [lowStockAlertsEnabled, setLowStockAlertsEnabled] = useState(true);
  const [expiryAlertsEnabled, setExpiryAlertsEnabled] = useState(true);
  const [dailySalesAlertsEnabled, setDailySalesAlertsEnabled] = useState(true);

  // Loading States
  const [isSavingShop, setIsSavingShop] = useState(false);
  const [isSavingUpi, setIsSavingUpi] = useState(false);
  const [isSavingInvoice, setIsSavingInvoice] = useState(false);
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);
  const [isUploadingStaticQr, setIsUploadingStaticQr] = useState(false);

  // File Input Refs
  const logoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const staticQrInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentShop) {
      setShopName(currentShop.name || '');
      setOwnerName(currentShop.owner_name || '');
      setBusinessType(currentShop.business_type || 'retail_general');
      setPhone(currentShop.phone || '');
      setEmail(currentShop.email || '');
      setAddress(currentShop.address || '');
      setGstin(currentShop.gstin || '');
      setCurrencySymbol(currentShop.currency_symbol || '₹');
      setLogoUrl(currentShop.logo_url || null);

      setUpiId(currentShop.upi_id || '');
      setUpiMerchantName(currentShop.upi_merchant_name || currentShop.name || '');
      setStaticQrUrl(currentShop.static_qr_url || null);

      setInvoicePrefix(currentShop.invoice_prefix || 'SF');
      setDefaultGstPercent(currentShop.default_gst_percent || 0);
      setInvoiceTerms(currentShop.invoice_terms || '');
      setInvoiceThankYou(currentShop.invoice_thank_you || '');

      const currentSig = signatureService.getShopSignature(currentShop.id, currentShop.signature_url);
      setSignatureUrl(currentSig);

      setLowStockThreshold(currentShop.low_stock_threshold ?? 5);
      setExpiryAlertDays(currentShop.expiry_alert_days ?? 30);
      setLowStockAlertsEnabled(currentShop.low_stock_alerts_enabled ?? true);
      setExpiryAlertsEnabled(currentShop.expiry_alerts_enabled ?? true);
      setDailySalesAlertsEnabled(currentShop.daily_sales_alerts_enabled ?? true);
    }
  }, [currentShop]);

  // UPI Validation Status
  const upiValidation = upiPaymentService.validateUpiId(upiId);

  // 1. Save Shop Profile
  const handleSaveShopDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingShop(true);

    const success = await updateCurrentShop({
      name: shopName.trim(),
      owner_name: ownerName.trim(),
      business_type: businessType as any,
      phone: phone.trim(),
      email: email.trim() || null,
      address: address.trim() || null,
      gstin: gstin.trim().toUpperCase() || null,
      currency_symbol: currencySymbol.trim() || '₹',
      logo_url: logoUrl,
    });

    setIsSavingShop(false);
    if (success) {
      addToast({
        type: 'success',
        title: 'Shop Profile Saved',
        message: 'Your store profile and contact details have been updated.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not update shop details. Please verify your connection.',
      });
    }
  };

  // 2. Save UPI Configuration
  const handleSaveUpiConfig = async (e: React.FormEvent) => {
    e.preventDefault();

    if (upiId.trim() && !upiValidation.isValid) {
      addToast({
        type: 'error',
        title: 'Invalid UPI ID',
        message: upiValidation.error || 'Please enter a valid UPI VPA ID (e.g. yourname@upi).',
      });
      return;
    }

    setIsSavingUpi(true);
    const success = await updateCurrentShop({
      upi_id: upiId.trim() || null,
      upi_merchant_name: upiMerchantName.trim() || null,
      static_qr_url: staticQrUrl,
    });

    setIsSavingUpi(false);
    if (success) {
      addToast({
        type: 'success',
        title: 'UPI Payment Settings Saved',
        message: 'Dynamic amount-based UPI payment QR is now active for billing and A4 tax invoices.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not save UPI configuration.',
      });
    }
  };

  // 3. Save Invoice & Terms
  const handleSaveInvoiceSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingInvoice(true);

    const success = await updateCurrentShop({
      invoice_prefix: invoicePrefix.trim().toUpperCase() || 'SF',
      default_gst_percent: defaultGstPercent,
      invoice_terms: invoiceTerms.trim() || null,
      invoice_thank_you: invoiceThankYou.trim() || null,
      signature_url: signatureUrl,
    });

    setIsSavingInvoice(false);
    if (success) {
      addToast({
        type: 'success',
        title: 'Invoice Settings Saved',
        message: 'Invoice prefix, GST rates, terms, and policies updated successfully.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not update invoice settings.',
      });
    }
  };

  // 4. Save Notifications Preferences
  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingNotifications(true);

    const success = await updateCurrentShop({
      low_stock_threshold: lowStockThreshold,
      expiry_alert_days: expiryAlertDays,
      low_stock_alerts_enabled: lowStockAlertsEnabled,
      expiry_alerts_enabled: expiryAlertsEnabled,
      daily_sales_alerts_enabled: dailySalesAlertsEnabled,
    });

    setIsSavingNotifications(false);
    if (success) {
      addToast({
        type: 'success',
        title: 'Notification Preferences Saved',
        message: 'Alert thresholds and store notification settings updated.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Could not update notification settings.',
      });
    }
  };

  // Upload Logo
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentShop?.id) return;
    e.target.value = '';

    setIsUploadingLogo(true);
    const result = await storageService.processAndUploadAsset(file, {
      shopId: currentShop.id,
      category: 'shop_logo',
      maxSizeBytes: 2 * 1024 * 1024,
      maxWidthOrHeight: 400,
    });

    setIsUploadingLogo(false);
    if (result.success && result.url) {
      setLogoUrl(result.url);
      await updateCurrentShop({ logo_url: result.url });
      addToast({
        type: 'success',
        title: 'Store Logo Uploaded',
        message: 'Logo updated successfully and saved to store profile.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Logo Upload Error',
        message: result.error || 'Failed to upload shop logo.',
      });
    }
  };

  // Upload Static QR
  const handleStaticQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentShop?.id) return;
    e.target.value = '';

    setIsUploadingStaticQr(true);
    const result = await storageService.processAndUploadAsset(file, {
      shopId: currentShop.id,
      category: 'static_qr',
      maxSizeBytes: 3 * 1024 * 1024,
      maxWidthOrHeight: 800,
    });

    setIsUploadingStaticQr(false);
    if (result.success && result.url) {
      setStaticQrUrl(result.url);
      await updateCurrentShop({ static_qr_url: result.url });
      addToast({
        type: 'success',
        title: 'Static QR Uploaded',
        message: 'Shop payment standee QR code uploaded successfully.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'QR Upload Error',
        message: result.error || 'Failed to upload static QR image.',
      });
    }
  };

  // Upload Signature
  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentShop?.id) return;
    e.target.value = '';

    setIsUploadingSignature(true);
    const result = await signatureService.processAndUploadSignature(currentShop.id, file);

    setIsUploadingSignature(false);
    if (result.success && result.signatureUrl) {
      setSignatureUrl(result.signatureUrl);
      await updateCurrentShop({ signature_url: result.signatureUrl });
      addToast({
        type: 'success',
        title: 'Signature Uploaded',
        message: 'Authorized business signature updated for A4 tax invoices.',
      });
    } else {
      addToast({
        type: 'error',
        title: 'Upload Error',
        message: result.error || 'Failed to upload signature.',
      });
    }
  };

  const handleRequestBrowserPermission = async () => {
    const perm = await notificationService.requestBrowserNotificationPermission();
    if (perm === 'granted') {
      addToast({
        type: 'success',
        title: 'Browser Notifications Enabled',
        message: 'You will receive desktop alerts for low stock and sales.',
      });
    } else {
      addToast({
        type: 'info',
        title: 'Notification Permission',
        message: `Browser notification status: ${perm}`,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Store &amp; System Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your business profile, dynamic UPI payments, invoice policies, alerts, and storage.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700/60 overflow-x-auto">
        {[
          { id: 'profile', label: 'Shop Profile', icon: Store },
          { id: 'upi', label: 'UPI Payments & QR', icon: QrCode },
          { id: 'invoice', label: 'Invoice & Signature', icon: Receipt },
          { id: 'notifications', label: 'Alerts & Notifications', icon: Bell },
          { id: 'appearance', label: 'Appearance & System', icon: Sliders },
          { id: 'data', label: 'Data Management Hub', icon: Database },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as SettingsTab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHOP PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store className="w-5 h-5 text-blue-600" />
                  Business Information &amp; GST Details
                </CardTitle>
              </CardHeader>

              <form onSubmit={handleSaveShopDetails} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Shop / Business Name *"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Apex Supermarket"
                    required
                  />
                  <Input
                    label="Owner / Contact Person"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. John Doe"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Business Type
                    </label>
                    <select
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="retail_general">General Retail &amp; Grocery</option>
                      <option value="clothing_apparel">Clothing &amp; Apparel</option>
                      <option value="electronics">Electronics &amp; Hardware</option>
                      <option value="pharmacy_healthcare">Pharmacy &amp; Healthcare</option>
                      <option value="restaurant_cafe">Restaurant, Bakery &amp; Cafe</option>
                      <option value="wholesale_distribution">Wholesale &amp; Distribution</option>
                      <option value="services">Services &amp; Repairs</option>
                    </select>
                  </div>

                  <Input
                    label="Primary Currency Symbol"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    placeholder="₹ or $ or €"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Contact Phone *"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    required
                  />
                  <Input
                    label="Business Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@apexstore.com"
                  />
                </div>

                <Input
                  label="Store Address (Printed on Invoices)"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot 42, Main Commercial Market, New Delhi 110001"
                />

                <Input
                  label="GSTIN / Tax Identification Number"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="07AAAAA0000A1Z5"
                />

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    size="md"
                    isLoading={isSavingShop}
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Save Business Profile
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          {/* Shop Logo & Storage Card */}
          <div className="space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-indigo-600" />
                  Store Brand Logo
                </CardTitle>
              </CardHeader>
              <p className="text-xs text-slate-500 mb-4">
                Your brand logo appears on the top navigation bar and receipts.
              </p>

              <input
                type="file"
                ref={logoInputRef}
                onChange={handleLogoUpload}
                accept="image/png, image/jpeg, image/webp, image/svg+xml"
                className="hidden"
              />

              {logoUrl ? (
                <div className="space-y-4 text-center">
                  <div className="w-28 h-28 mx-auto rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-center shadow-xs">
                    <img src={logoUrl} alt="Shop Logo" className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={isUploadingLogo}
                    >
                      {isUploadingLogo ? 'Uploading...' : 'Replace Logo'}
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        setLogoUrl(null);
                        await updateCurrentShop({ logo_url: null });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => logoInputRef.current?.click()}
                  className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer text-center space-y-2 bg-slate-50/50 dark:bg-slate-800/30 transition-colors"
                >
                  {isUploadingLogo ? (
                    <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Upload Shop Logo</p>
                      <p className="text-[11px] text-slate-400">PNG, JPG, or SVG up to 2MB</p>
                    </>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: UPI PAYMENTS & DYNAMIC QR */}
      {activeTab === 'upi' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-emerald-600" />
                  UPI Payment Configuration (NPCI Standard)
                </CardTitle>
              </CardHeader>
              <p className="text-xs text-slate-500 mb-4">
                Configuring your UPI ID (VPA) enables dynamic amount-based QR code generation during POS billing and on A4 PDF tax invoices.
              </p>

              <form onSubmit={handleSaveUpiConfig} className="space-y-4">
                <div className="space-y-1">
                  <Input
                    label="Merchant UPI ID (VPA) *"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. yourbusiness@okhdfcbank or 9876543210@paytm"
                    leftIcon={<QrCode className="w-4 h-4" />}
                  />
                  {upiId.trim() && (
                    <div className="pt-1">
                      {upiValidation.isValid ? (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          <span>Valid UPI VPA format</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{upiValidation.error}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Input
                  label="Merchant / Display Name (Shown in Customer's UPI App)"
                  value={upiMerchantName}
                  onChange={(e) => setUpiMerchantName(e.target.value)}
                  placeholder="e.g. Apex Supermarket Pvt Ltd"
                />

                <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/60 space-y-1.5 text-xs">
                  <div className="font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>How Dynamic UPI Works in StockFlow:</span>
                  </div>
                  <ul className="list-disc list-inside text-[11px] text-blue-800 dark:text-blue-300 space-y-0.5">
                    <li>A live QR code is auto-generated with the exact invoice grand total.</li>
                    <li>When the cashier edits items or discounts, the QR code updates in real time.</li>
                    <li>The customer scans the QR code using GPay, PhonePe, Paytm, BHIM, or any UPI app with the exact amount pre-filled.</li>
                    <li>A vector QR code is also printed on the commercial A4 tax invoice for pending balances.</li>
                  </ul>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    size="md"
                    isLoading={isSavingUpi}
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Save UPI Settings
                  </Button>
                </div>
              </form>
            </Card>

            {/* Static Standee QR Upload Option */}
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-indigo-600" />
                  Optional: Physical Counter Standee QR
                </CardTitle>
              </CardHeader>
              <p className="text-xs text-slate-500 mb-4">
                If you have an official physical standee QR code from your bank, you can upload its image here as an optional fallback.
              </p>

              <input
                type="file"
                ref={staticQrInputRef}
                onChange={handleStaticQrUpload}
                accept="image/png, image/jpeg, image/webp"
                className="hidden"
              />

              {staticQrUrl ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 flex items-center justify-center">
                      <img src={staticQrUrl} alt="Static QR" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">Static QR Active</h4>
                      <p className="text-[11px] text-slate-400">Available as a secondary view on checkout</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => staticQrInputRef.current?.click()}
                      disabled={isUploadingStaticQr}
                    >
                      Replace
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        setStaticQrUrl(null);
                        await updateCurrentShop({ static_qr_url: null });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => staticQrInputRef.current?.click()}
                  className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer text-center space-y-2 bg-slate-50/50 dark:bg-slate-800/30 transition-colors"
                >
                  {isUploadingStaticQr ? (
                    <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Upload Counter Standee QR</p>
                      <p className="text-[11px] text-slate-400">PNG or JPG photo of your shop's standee</p>
                    </>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: Live Dynamic QR Test Generator */}
          <div className="space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  Live Dynamic QR Preview
                </CardTitle>
              </CardHeader>
              <p className="text-xs text-slate-500 mb-3">
                Test your dynamic amount QR with any UPI app on your phone.
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Test Amount:
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={upiTestAmount}
                    onChange={(e) => setUpiTestAmount(parseFloat(e.target.value) || 0)}
                    className="w-24 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-2.5 py-1 text-slate-800 dark:text-slate-200 font-bold"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {[10, 50, 100, 250, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setUpiTestAmount(amt)}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        upiTestAmount === amt
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                <DynamicUpiPaymentQr
                  shop={{
                    ...currentShop,
                    upi_id: upiId || currentShop?.upi_id,
                    upi_merchant_name: upiMerchantName || currentShop?.upi_merchant_name || currentShop?.name,
                    static_qr_url: staticQrUrl || currentShop?.static_qr_url,
                  } as any}
                  amount={upiTestAmount}
                  size="md"
                  showDetails={true}
                />
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: INVOICE & SIGNATURE */}
      {activeTab === 'invoice' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  Tax Invoice Formatting &amp; Defaults
                </CardTitle>
              </CardHeader>

              <form onSubmit={handleSaveInvoiceSettings} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Invoice Serial Prefix"
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value)}
                    placeholder="SF (e.g. SF-0001)"
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Default Store GST Rate (%)
                    </label>
                    <select
                      value={defaultGstPercent}
                      onChange={(e) => setDefaultGstPercent(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value={0}>0% (Exempt / Nil Rated)</option>
                      <option value={5}>5% (Basic Essentials)</option>
                      <option value={12}>12% (Standard Goods)</option>
                      <option value={18}>18% (General Commercial)</option>
                      <option value={28}>28% (Luxury / Specified)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Default Invoice Terms &amp; Policy
                  </label>
                  <textarea
                    rows={3}
                    value={invoiceTerms}
                    onChange={(e) => setInvoiceTerms(e.target.value)}
                    placeholder="Goods once sold are subject to store return policy. Invoices must be produced for exchange within 7 days."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-3 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <Input
                  label="Invoice Footer Thank You Note"
                  value={invoiceThankYou}
                  onChange={(e) => setInvoiceThankYou(e.target.value)}
                  placeholder="Thank you for shopping with us! Please visit again."
                />

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    size="md"
                    isLoading={isSavingInvoice}
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Save Invoice Settings
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          {/* Authorized Signature Box */}
          <div className="space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-indigo-600" />
                  Authorized Signature
                </CardTitle>
              </CardHeader>
              <p className="text-xs text-slate-500 mb-4">
                Embedded cleanly at the bottom right of all commercial A4 tax invoices.
              </p>

              <input
                type="file"
                ref={signatureInputRef}
                onChange={handleSignatureUpload}
                accept="image/png, image/jpeg, image/webp"
                className="hidden"
              />

              {signatureUrl ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                    <div className="w-44 h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 flex items-center justify-center shadow-xs mb-2">
                      <img src={signatureUrl} alt="Signature Preview" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Signature Active</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => signatureInputRef.current?.click()}
                      disabled={isUploadingSignature}
                    >
                      {isUploadingSignature ? 'Uploading...' : 'Replace'}
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        if (currentShop?.id) {
                          await signatureService.removeShopSignature(currentShop.id);
                          setSignatureUrl(null);
                        }
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => signatureInputRef.current?.click()}
                  className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer text-center space-y-2 bg-slate-50/50 dark:bg-slate-800/30 transition-colors"
                >
                  {isUploadingSignature ? (
                    <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Upload Signature</p>
                      <p className="text-[11px] text-slate-400">Transparent PNG recommended</p>
                    </>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 4: NOTIFICATIONS & ALERTS */}
      {activeTab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-blue-600" />
                  Store Alerts &amp; Threshold Configuration
                </CardTitle>
              </CardHeader>

              <form onSubmit={handleSaveNotifications} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Low Stock Threshold (Units)"
                    type="number"
                    min="1"
                    max="1000"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(parseInt(e.target.value) || 5)}
                    placeholder="5"
                  />
                  <Input
                    label="Expiry Warning Window (Days in advance)"
                    type="number"
                    min="1"
                    max="365"
                    value={expiryAlertDays}
                    onChange={(e) => setExpiryAlertDays(parseInt(e.target.value) || 30)}
                    placeholder="30"
                  />
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Active Alert Types</h4>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Low Stock &amp; Out of Stock Alerts</p>
                      <p className="text-[11px] text-slate-500">Alerts when inventory falls at or below threshold</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={lowStockAlertsEnabled}
                      onChange={(e) => setLowStockAlertsEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Batch Expiry Warnings</p>
                      <p className="text-[11px] text-slate-500">Warns before items reach their expiry date</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={expiryAlertsEnabled}
                      onChange={(e) => setExpiryAlertsEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Daily Sales &amp; Revenue Summaries</p>
                      <p className="text-[11px] text-slate-500">Provides daily summary of completed invoices and totals</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={dailySalesAlertsEnabled}
                      onChange={(e) => setDailySalesAlertsEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    size="md"
                    isLoading={isSavingNotifications}
                    leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Save Alert Preferences
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-indigo-600" />
                  Desktop Notifications
                </CardTitle>
              </CardHeader>
              <p className="text-xs text-slate-500 mb-4">
                Receive browser popups when critical stock limits or batch expirations occur even when working on other tabs.
              </p>

              <Button
                type="button"
                variant="outline"
                size="md"
                className="w-full"
                onClick={handleRequestBrowserPermission}
                leftIcon={<Bell className="w-4 h-4 text-blue-600" />}
              >
                Enable Desktop Alerts
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 5: APPEARANCE & SYSTEM */}
      {activeTab === 'appearance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-150">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    Theme &amp; Visual Appearance
                  </CardTitle>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Choose your preferred display mode or sync seamlessly with your system preferences.
                  </p>
                </div>
              </CardHeader>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {/* Light Mode Card */}
                <button
                  type="button"
                  id="theme-btn-light"
                  onClick={() => setTheme('light')}
                  className={`flex flex-col items-start p-4 rounded-xl border text-left transition-all relative cursor-pointer ${
                    theme === 'light'
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                    <Sun className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between w-full">
                    <span>Light Mode</span>
                    {theme === 'light' && (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Crisp, clean high-contrast light surfaces for day environments.
                  </p>
                </button>

                {/* Dark Mode Card */}
                <button
                  type="button"
                  id="theme-btn-dark"
                  onClick={() => setTheme('dark')}
                  className={`flex flex-col items-start p-4 rounded-xl border text-left transition-all relative cursor-pointer ${
                    theme === 'dark'
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between w-full">
                    <span>Dark Mode</span>
                    {theme === 'dark' && (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Deep navy &amp; slate surfaces designed for low-light comfort.
                  </p>
                </button>

                {/* System Mode Card */}
                <button
                  type="button"
                  id="theme-btn-system"
                  onClick={() => setTheme('system')}
                  className={`flex flex-col items-start p-4 rounded-xl border text-left transition-all relative cursor-pointer ${
                    theme === 'system'
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 ring-2 ring-blue-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center mb-3">
                    <Monitor className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between w-full">
                    <span>System Sync</span>
                    {theme === 'system' && (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Automatically adapts to your device or browser's color scheme.
                  </p>
                </button>
              </div>

              {/* Status Note */}
              <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    Active Preference:{' '}
                    <strong className="capitalize text-slate-900 dark:text-white font-bold">
                      {theme}
                    </strong>
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  Applied instantly &amp; persisted across all sessions
                </span>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-slate-600" />
                  System Engine &amp; Architecture Information
                </CardTitle>
              </CardHeader>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span>StockFlow Version</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">v1.0.0 Pro</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span>Dynamic QR Payment Engine</span>
                  <span className="font-medium text-blue-600 dark:text-blue-400">NPCI Standard upi://pay URI</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span>PDF Generation Architecture</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">A4 TrueType Unicode jsPDF</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span>Realtime Synchronization</span>
                  <span className="font-medium text-indigo-600 dark:text-indigo-400">Supabase Realtime PostgreSQL</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Storage Engine</span>
                  <span>Supabase Secure Asset Buckets</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 6: DATA MANAGEMENT & BACKUP HUB */}
      {activeTab === 'data' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <Card className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  <span>Data Export, Import &amp; Backup Hub</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xl">
                  Export complete tabular backups of your inventory, categories, customers, suppliers, and sales records in standard Excel (.xlsx) and CSV formats.
                </p>
              </div>

              <NavLink to="/import-export">
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Open Full Import/Export Hub
                </Button>
              </NavLink>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">Excel/CSV Products Export</div>
                <p className="text-[11px] text-slate-500">Download complete inventory records with stock levels, cost, and selling prices.</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">Bulk Data Importer</div>
                <p className="text-[11px] text-slate-500">Import thousands of products and categories with smart column matching and error validation.</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">Sales &amp; Tax Reports</div>
                <p className="text-[11px] text-slate-500">Export GST tax summaries and daily sales logs for accounting and audits.</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
