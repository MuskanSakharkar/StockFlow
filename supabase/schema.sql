-- ==============================================================================
-- StockFlow - Production Multi-Tenant Schema & Row Level Security (RLS)
-- Master DDL for Supabase PostgreSQL
-- ==============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Clean/Drop existing triggers if reloading
-- (Optional in fresh project)

-- ==============================================================================
-- PROFILES TABLE (Linked to auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  current_shop_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Profiles RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- ==============================================================================
-- SHOPS TABLE (Multi-Tenant Core)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  business_type TEXT NOT NULL DEFAULT 'supermarket',
  owner_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  gstin TEXT,
  logo_url TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  default_gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
  invoice_prefix TEXT NOT NULL DEFAULT 'SF',
  invoice_terms TEXT DEFAULT 'Payment due upon delivery. Goods once sold are subject to store exchange policies.',
  signature_url TEXT,
  invoice_thank_you TEXT DEFAULT 'Thank you for shopping with us! Please visit again.',
  upi_id TEXT,
  upi_merchant_name TEXT,
  static_qr_url TEXT,
  low_stock_threshold INTEGER DEFAULT 5,
  expiry_alert_days INTEGER DEFAULT 30,
  low_stock_alerts_enabled BOOLEAN DEFAULT true,
  expiry_alerts_enabled BOOLEAN DEFAULT true,
  daily_sales_alerts_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Shops RLS
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shop owners can view their shops"
  ON public.shops FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Users can create shops"
  ON public.shops FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Shop owners can update their shops"
  ON public.shops FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Shop owners can delete their shops"
  ON public.shops FOR DELETE
  USING (auth.uid() = owner_id);

-- Foreign key update on profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_profiles_current_shop'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT fk_profiles_current_shop
      FOREIGN KEY (current_shop_id) REFERENCES public.shops(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ==============================================================================
-- CATEGORIES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT NOT NULL DEFAULT '#2563EB',
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view categories of their shops"
  ON public.categories FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = categories.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert categories into their shops"
  ON public.categories FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = categories.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update categories in their shops"
  ON public.categories FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = categories.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete categories in their shops"
  ON public.categories FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = categories.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- SUPPLIERS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  gstin TEXT,
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view suppliers of their shops"
  ON public.suppliers FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = suppliers.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert suppliers into their shops"
  ON public.suppliers FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = suppliers.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update suppliers in their shops"
  ON public.suppliers FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = suppliers.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete suppliers in their shops"
  ON public.suppliers FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = suppliers.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- CUSTOMERS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  gstin TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view customers of their shops"
  ON public.customers FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = customers.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert customers into their shops"
  ON public.customers FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = customers.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update customers in their shops"
  ON public.customers FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = customers.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete customers in their shops"
  ON public.customers FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = customers.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- PRODUCTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  sku TEXT,
  barcode TEXT,
  qr_code TEXT,
  hsn_code TEXT,
  gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  selling_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  mrp NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  stock_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  min_stock_level NUMERIC(12, 3) NOT NULL DEFAULT 5.000,
  unit TEXT NOT NULL DEFAULT 'piece',
  weight NUMERIC(10, 3),
  volume NUMERIC(10, 3),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  manufacturer TEXT,
  expiry_date DATE,
  batch_number TEXT,
  shelf_location TEXT,
  image_url TEXT,
  description TEXT,
  is_favorite BOOLEAN NOT NULL DEFAULT false,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view products of their shops"
  ON public.products FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert products into their shops"
  ON public.products FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update products in their shops"
  ON public.products FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete products in their shops"
  ON public.products FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- BILLS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.bills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name TEXT,
  customer_phone TEXT,
  customer_address TEXT,
  customer_gstin TEXT,
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  total_discount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  taxable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  cgst_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  sgst_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  igst_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  total_gst NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  round_off NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
  grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  total_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  balance_due NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  payment_status TEXT NOT NULL DEFAULT 'paid',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view bills of their shops"
  ON public.bills FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = bills.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert bills into their shops"
  ON public.bills FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = bills.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update bills in their shops"
  ON public.bills FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = bills.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete bills in their shops"
  ON public.bills FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = bills.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- BILL ITEMS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.bill_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bill_id UUID NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT,
  hsn_code TEXT,
  unit TEXT NOT NULL DEFAULT 'piece',
  weight_volume TEXT,
  quantity NUMERIC(12, 3) NOT NULL DEFAULT 1.000,
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  gst_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  taxable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  cgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  sgst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  igst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view items of bills in their shops"
  ON public.bill_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.bills
    JOIN public.shops ON shops.id = bills.shop_id
    WHERE bills.id = bill_items.bill_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert bill items"
  ON public.bill_items FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.bills
    JOIN public.shops ON shops.id = bills.shop_id
    WHERE bills.id = bill_items.bill_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update bill items"
  ON public.bill_items FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.bills
    JOIN public.shops ON shops.id = bills.shop_id
    WHERE bills.id = bill_items.bill_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can delete bill items"
  ON public.bill_items FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.bills
    JOIN public.shops ON shops.id = bills.shop_id
    WHERE bills.id = bill_items.bill_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- INVENTORY TRANSACTIONS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.inventory_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  quantity_change NUMERIC(12, 3) NOT NULL,
  previous_quantity NUMERIC(12, 3) NOT NULL,
  new_quantity NUMERIC(12, 3) NOT NULL,
  reference_id TEXT,
  reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view inventory transactions in their shops"
  ON public.inventory_transactions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = inventory_transactions.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can insert inventory transactions"
  ON public.inventory_transactions FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = inventory_transactions.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- NOTIFICATIONS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  category TEXT NOT NULL DEFAULT 'system',
  is_read BOOLEAN NOT NULL DEFAULT false,
  action_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view notifications for their shops"
  ON public.notifications FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = notifications.shop_id AND shops.owner_id = auth.uid()
  ));

CREATE POLICY "Users can update notifications in their shops"
  ON public.notifications FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shops WHERE shops.id = notifications.shop_id AND shops.owner_id = auth.uid()
  ));

-- ==============================================================================
-- INDEXES FOR FAST POS, SEARCH & INVENTORY QUERIES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_shop_id ON public.products(shop_id);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON public.products(shop_id, barcode);
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(shop_id, sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(shop_id, category_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier ON public.products(shop_id, supplier_id);
CREATE INDEX IF NOT EXISTS idx_bills_shop_id ON public.bills(shop_id);
CREATE INDEX IF NOT EXISTS idx_bills_invoice_number ON public.bills(shop_id, invoice_number);
CREATE INDEX IF NOT EXISTS idx_bills_created_at ON public.bills(shop_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id ON public.bill_items(bill_id);
CREATE INDEX IF NOT EXISTS idx_inv_tx_shop_product ON public.inventory_transactions(shop_id, product_id);
CREATE INDEX IF NOT EXISTS idx_notifications_shop_unread ON public.notifications(shop_id, is_read);

-- ==============================================================================
-- AUTOMATIC PROFILE CREATION TRIGGER (AUTH HOOK)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    timezone('utc'::text, now()),
    timezone('utc'::text, now())
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
