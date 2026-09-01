-- ==============================================================================
-- StockFlow Phase 10 Migration: Add Missing Shop Settings, UPI, Signature & Alerts Columns
-- ==============================================================================

-- 1. Add missing Phase 10 columns to public.shops
ALTER TABLE public.shops
  ADD COLUMN IF NOT EXISTS signature_url TEXT,
  ADD COLUMN IF NOT EXISTS invoice_thank_you TEXT DEFAULT 'Thank you for shopping with us! Please visit again.',
  ADD COLUMN IF NOT EXISTS upi_id TEXT,
  ADD COLUMN IF NOT EXISTS upi_merchant_name TEXT,
  ADD COLUMN IF NOT EXISTS static_qr_url TEXT,
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 5,
  ADD COLUMN IF NOT EXISTS expiry_alert_days INTEGER DEFAULT 30,
  ADD COLUMN IF NOT EXISTS low_stock_alerts_enabled BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS expiry_alerts_enabled BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS daily_sales_alerts_enabled BOOLEAN DEFAULT false;

-- 2. Add comments for schema documentation
COMMENT ON COLUMN public.shops.signature_url IS 'Base64 data URL or storage URL of the store owner / authorized signatory signature image';
COMMENT ON COLUMN public.shops.invoice_thank_you IS 'Custom thank you and closing greeting printed on tax invoices';
COMMENT ON COLUMN public.shops.upi_id IS 'Merchant UPI Virtual Payment Address (VPA) ID (e.g., storename@upi)';
COMMENT ON COLUMN public.shops.upi_merchant_name IS 'Payee display name used in UPI payment intents';
COMMENT ON COLUMN public.shops.static_qr_url IS 'Uploaded static UPI QR code image URL or data URL';
COMMENT ON COLUMN public.shops.low_stock_threshold IS 'Product stock quantity threshold below which low stock alerts trigger';
COMMENT ON COLUMN public.shops.expiry_alert_days IS 'Number of days before product expiration to trigger expiry warnings';
COMMENT ON COLUMN public.shops.low_stock_alerts_enabled IS 'Flag to enable/disable low stock notifications in the dashboard';
COMMENT ON COLUMN public.shops.expiry_alerts_enabled IS 'Flag to enable/disable product expiration notifications';
COMMENT ON COLUMN public.shops.daily_sales_alerts_enabled IS 'Flag to enable/disable end-of-day sales summary notifications';

-- 3. Notify PostgREST to reload schema cache immediately
NOTIFY pgrst, 'reload schema';
