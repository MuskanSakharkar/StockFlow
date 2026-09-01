export type UserRole = 'owner' | 'manager' | 'cashier' | 'staff';

export type BusinessType =
  | 'grocery'
  | 'supermarket'
  | 'medical'
  | 'hardware'
  | 'stationery'
  | 'cosmetics'
  | 'electronics'
  | 'clothing'
  | 'general_retail'
  | 'other';

export type ProductUnit =
  | 'piece'
  | 'kg'
  | 'g'
  | 'litre'
  | 'ml'
  | 'box'
  | 'packet'
  | 'dozen'
  | 'bottle'
  | 'unit'
  | 'other';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type ExpiryStatus = 'safe' | 'expiring_soon' | 'expired';

export type PaymentMethod =
  | 'cash'
  | 'upi'
  | 'card'
  | 'bank_transfer'
  | 'credit'
  | 'other';

export type PaymentStatus = 'paid' | 'partially_paid' | 'due';

export type InventoryTransactionType =
  | 'stock_added'
  | 'stock_removed'
  | 'sale'
  | 'manual_adjustment'
  | 'return'
  | 'import'
  | 'damage';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  current_shop_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Shop {
  id: string;
  owner_id: string;
  name: string;
  business_type: BusinessType;
  owner_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  gstin: string | null;
  logo_url: string | null;
  currency: string;
  currency_symbol: string;
  default_gst_percent: number;
  invoice_prefix: string;
  invoice_terms: string | null;
  signature_url?: string | null;
  invoice_thank_you?: string | null;
  upi_id?: string | null;
  upi_merchant_name?: string | null;
  static_qr_url?: string | null;
  low_stock_threshold?: number;
  expiry_alert_days?: number;
  low_stock_alerts_enabled?: boolean;
  expiry_alerts_enabled?: boolean;
  daily_sales_alerts_enabled?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  shop_id: string;
  name: string;
  description: string | null;
  color: string;
  icon: string | null;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  shop_id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  gstin: string | null;
  notes: string | null;
  total_spent?: number;
  total_bills?: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  brand: string | null;
  category_id: string | null;
  category?: Category;
  sku: string | null;
  barcode: string | null;
  qr_code: string | null;
  hsn_code: string | null;
  gst_percent: number;
  purchase_price: number;
  selling_price: number;
  mrp: number;
  stock_quantity: number;
  min_stock_level: number;
  unit: ProductUnit;
  weight: number | null;
  volume: number | null;
  supplier_id: string | null;
  supplier?: Supplier;
  manufacturer: string | null;
  expiry_date: string | null;
  batch_number: string | null;
  shelf_location: string | null;
  image_url: string | null;
  description: string | null;
  is_favorite: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface BillItem {
  id: string;
  bill_id: string;
  product_id: string | null;
  product_name: string;
  sku: string | null;
  hsn_code: string | null;
  unit: ProductUnit;
  weight_volume: string | null;
  quantity: number;
  unit_price: number;
  purchase_price: number;
  gst_percent: number;
  discount_percent: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
  created_at: string;
}

export interface Bill {
  id: string;
  shop_id: string;
  invoice_number: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_address: string | null;
  customer_gstin: string | null;
  subtotal: number;
  total_discount: number;
  taxable_amount: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  total_gst: number;
  round_off: number;
  grand_total: number;
  total_quantity: number;
  payment_method: PaymentMethod;
  amount_paid: number;
  balance_due: number;
  payment_status: PaymentStatus;
  notes: string | null;
  created_by: string;
  created_at: string;
  items?: BillItem[];
}

export interface InventoryTransaction {
  id: string;
  shop_id: string;
  product_id: string;
  product_name: string;
  transaction_type: InventoryTransactionType;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reference_id: string | null;
  reason: string | null;
  created_by: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  shop_id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  category: 'low_stock' | 'out_of_stock' | 'expiry' | 'sales' | 'system';
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  discount_amount: number;
  gst_percent: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
}
