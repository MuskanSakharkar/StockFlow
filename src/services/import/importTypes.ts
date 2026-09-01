import { ProductUnit } from '../../types';

export type ImportEntityType = 'products' | 'categories' | 'suppliers' | 'customers';

export interface FieldDefinition {
  key: string;
  label: string;
  required: boolean;
  type: 'string' | 'number' | 'date' | 'email' | 'unit' | 'boolean';
  aliases: string[];
  description?: string;
  example?: string;
}

export type ColumnMapping = Record<string, string>; // { [fieldKey]: fileHeaderName }

export interface ParsedFileContent {
  fileName: string;
  fileSize: number;
  fileType: 'xlsx' | 'xls' | 'csv';
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rawRows: Record<string, any>[];
  totalRawRows: number;
}

export interface ValidatedRow {
  rowNumber: number;
  status: 'valid' | 'update' | 'error' | 'warning';
  isUpdate: boolean;
  existingId?: string;
  identifierKey?: string;
  identifierValue?: string;
  sanitizedData: Record<string, any>;
  rawRow: Record<string, any>;
  errors: string[];
  warnings: string[];
}

export interface ValidationReport {
  entityType: ImportEntityType;
  totalRows: number;
  validCount: number;
  updateCount: number;
  createCount: number;
  errorCount: number;
  warningCount: number;
  rows: ValidatedRow[];
}

export interface ImportExecutionSummary {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  failedCount: number;
  skippedCount: number;
  warningsCount: number;
  errors: Array<{
    rowNumber: number;
    itemName?: string;
    error: string;
  }>;
  warnings: Array<{
    rowNumber: number;
    itemName?: string;
    warning: string;
  }>;
}

export const ENTITY_FIELD_DEFINITIONS: Record<ImportEntityType, FieldDefinition[]> = {
  products: [
    {
      key: 'name',
      label: 'Product Name',
      required: true,
      type: 'string',
      aliases: ['product name', 'item name', 'name', 'product', 'item', 'title', 'product_name', 'item_name'],
      example: 'Tata Salt 1kg',
    },
    {
      key: 'brand',
      label: 'Brand / Manufacturer',
      required: false,
      type: 'string',
      aliases: ['brand', 'brand name', 'company', 'make', 'manufacturer', 'mfr'],
      example: 'Tata',
    },
    {
      key: 'category',
      label: 'Category Name or ID',
      required: false,
      type: 'string',
      aliases: ['category', 'category name', 'cat', 'group', 'department', 'category_name', 'category_id'],
      example: 'Groceries',
    },
    {
      key: 'supplier',
      label: 'Supplier Name or GSTIN',
      required: false,
      type: 'string',
      aliases: ['supplier', 'supplier name', 'vendor', 'vendor name', 'distributor', 'supplier_name', 'supplier_id'],
      example: 'National Traders',
    },
    {
      key: 'sku',
      label: 'SKU / Item Code',
      required: false,
      type: 'string',
      aliases: ['sku', 'item code', 'product code', 'item no', 'sku code', 'code', 'product_code'],
      example: 'SKU-TAT-001',
    },
    {
      key: 'barcode',
      label: 'Barcode / UPC / EAN',
      required: false,
      type: 'string',
      aliases: ['barcode', 'upc', 'ean', 'gtin', 'bar code', 'qr code', 'scan code'],
      example: '8901030383821',
    },
    {
      key: 'hsn_code',
      label: 'HSN / SAC Code',
      required: false,
      type: 'string',
      aliases: ['hsn', 'hsn code', 'hsn/sac', 'sac', 'hsn_code', 'tariff code'],
      example: '250100',
    },
    {
      key: 'purchase_price',
      label: 'Purchase Price (Cost)',
      required: false,
      type: 'number',
      aliases: ['purchase price', 'cost price', 'buy price', 'cost', 'purchase rate', 'buying price', 'purchase_price', 'cp'],
      example: '22.00',
    },
    {
      key: 'selling_price',
      label: 'Selling Price (Rate)',
      required: true,
      type: 'number',
      aliases: ['selling price', 'sale price', 'retail price', 'price', 'rate', 'mrp rate', 'selling_price', 'sp'],
      example: '28.00',
    },
    {
      key: 'mrp',
      label: 'MRP (Max Retail Price)',
      required: false,
      type: 'number',
      aliases: ['mrp', 'max retail price', 'maximum retail price', 'printed price', 'list price'],
      example: '30.00',
    },
    {
      key: 'gst_percent',
      label: 'GST Rate (%)',
      required: false,
      type: 'number',
      aliases: ['gst', 'gst %', 'gst percent', 'gst rate', 'tax', 'tax %', 'tax rate', 'vat', 'gst_percent'],
      example: '5',
    },
    {
      key: 'stock_quantity',
      label: 'Opening / Current Stock',
      required: false,
      type: 'number',
      aliases: ['stock', 'quantity', 'qty', 'stock quantity', 'opening stock', 'current stock', 'units in stock', 'stock_quantity'],
      example: '50',
    },
    {
      key: 'min_stock_level',
      label: 'Low Stock Alert Level',
      required: false,
      type: 'number',
      aliases: ['min stock', 'min stock level', 'reorder level', 'alert quantity', 'low stock threshold', 'min_stock_level'],
      example: '10',
    },
    {
      key: 'unit',
      label: 'Unit of Measure',
      required: false,
      type: 'unit',
      aliases: ['unit', 'uom', 'unit of measure', 'measurement unit', 'pack unit'],
      example: 'packet',
    },
    {
      key: 'weight',
      label: 'Weight (Numerical)',
      required: false,
      type: 'number',
      aliases: ['weight', 'net weight', 'wt'],
      example: '1',
    },
    {
      key: 'volume',
      label: 'Volume (Numerical)',
      required: false,
      type: 'number',
      aliases: ['volume', 'net volume', 'vol'],
      example: '1000',
    },
    {
      key: 'expiry_date',
      label: 'Expiry Date (YYYY-MM-DD)',
      required: false,
      type: 'date',
      aliases: ['expiry', 'expiry date', 'exp date', 'best before', 'use by', 'expiration date', 'expiry_date'],
      example: '2026-12-31',
    },
    {
      key: 'batch_number',
      label: 'Batch / Lot Number',
      required: false,
      type: 'string',
      aliases: ['batch', 'batch number', 'batch no', 'lot number', 'lot no', 'batch_number'],
      example: 'BAT-2024-X1',
    },
    {
      key: 'shelf_location',
      label: 'Shelf / Rack Location',
      required: false,
      type: 'string',
      aliases: ['shelf', 'rack', 'location', 'shelf location', 'aisle', 'bin', 'shelf_location'],
      example: 'Aisle 3 - Rack B',
    },
    {
      key: 'description',
      label: 'Description / Notes',
      required: false,
      type: 'string',
      aliases: ['description', 'notes', 'remarks', 'details', 'item description'],
      example: 'Vacuum evaporated iodized salt',
    },
  ],

  categories: [
    {
      key: 'name',
      label: 'Category Name',
      required: true,
      type: 'string',
      aliases: ['category name', 'name', 'category', 'group name', 'department', 'title'],
      example: 'Beverages & Soft Drinks',
    },
    {
      key: 'description',
      label: 'Description',
      required: false,
      type: 'string',
      aliases: ['description', 'notes', 'details', 'remarks'],
      example: 'Juices, energy drinks, mineral water, and sodas',
    },
    {
      key: 'color',
      label: 'Badge Color (Hex)',
      required: false,
      type: 'string',
      aliases: ['color', 'hex', 'badge color', 'theme color'],
      example: '#3B82F6',
    },
    {
      key: 'icon',
      label: 'Icon Identifier',
      required: false,
      type: 'string',
      aliases: ['icon', 'icon name', 'symbol'],
      example: 'coffee',
    },
  ],

  suppliers: [
    {
      key: 'name',
      label: 'Supplier / Vendor Name',
      required: true,
      type: 'string',
      aliases: ['supplier name', 'vendor name', 'company name', 'name', 'supplier', 'vendor'],
      example: 'Apex FMCG Distributors',
    },
    {
      key: 'contact_person',
      label: 'Contact Person',
      required: false,
      type: 'string',
      aliases: ['contact person', 'contact name', 'person', 'manager', 'sales rep', 'contact_person'],
      example: 'Vikram Sharma',
    },
    {
      key: 'phone',
      label: 'Phone / Mobile',
      required: false,
      type: 'string',
      aliases: ['phone', 'mobile', 'telephone', 'contact number', 'phone number', 'cell'],
      example: '9876543210',
    },
    {
      key: 'email',
      label: 'Email Address',
      required: false,
      type: 'email',
      aliases: ['email', 'email address', 'mail'],
      example: 'sales@apexfmcg.com',
    },
    {
      key: 'gstin',
      label: 'GSTIN / Tax ID',
      required: false,
      type: 'string',
      aliases: ['gstin', 'gst number', 'tax id', 'gst no', 'gstin number'],
      example: '27AABCA1234F1Z5',
    },
    {
      key: 'address',
      label: 'Billing / Warehouse Address',
      required: false,
      type: 'string',
      aliases: ['address', 'location', 'street', 'city', 'warehouse address'],
      example: '42 Industrial Area, Sector 5, Pune',
    },
    {
      key: 'notes',
      label: 'Internal Notes',
      required: false,
      type: 'string',
      aliases: ['notes', 'remarks', 'terms', 'payment terms'],
      example: 'Net 30 days payment credit cycle',
    },
  ],

  customers: [
    {
      key: 'name',
      label: 'Customer Name',
      required: true,
      type: 'string',
      aliases: ['customer name', 'name', 'client name', 'customer', 'client', 'buyer'],
      example: 'Rahul Verma',
    },
    {
      key: 'phone',
      label: 'Phone / Mobile',
      required: false,
      type: 'string',
      aliases: ['phone', 'mobile', 'telephone', 'mobile number', 'contact number', 'whatsapp'],
      example: '9822012345',
    },
    {
      key: 'email',
      label: 'Email Address',
      required: false,
      type: 'email',
      aliases: ['email', 'email address', 'mail'],
      example: 'rahul.verma@example.com',
    },
    {
      key: 'gstin',
      label: 'GSTIN (If B2B Customer)',
      required: false,
      type: 'string',
      aliases: ['gstin', 'gst number', 'b2b gstin', 'tax id'],
      example: '27AABCV5678Q1Z2',
    },
    {
      key: 'address',
      label: 'Shipping / Billing Address',
      required: false,
      type: 'string',
      aliases: ['address', 'street', 'delivery address', 'city'],
      example: 'Flat 402, Green Meadows, Mumbai',
    },
    {
      key: 'notes',
      label: 'Notes / Preferences',
      required: false,
      type: 'string',
      aliases: ['notes', 'remarks', 'preferences'],
      example: 'Regular wholesale buyer, prefers evening delivery',
    },
  ],
};
