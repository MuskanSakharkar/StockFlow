import * as XLSX from 'xlsx';
import { ImportEntityType, ENTITY_FIELD_DEFINITIONS } from './importTypes';

interface TemplateSampleRow {
  headers: string[];
  rows: (string | number)[][];
  fileName: string;
}

const TEMPLATE_CONFIGS: Record<ImportEntityType, TemplateSampleRow> = {
  products: {
    fileName: 'StockFlow_Products_Template',
    headers: [
      'Product Name',
      'Brand',
      'Category Name',
      'Supplier Name',
      'SKU',
      'Barcode',
      'HSN Code',
      'Purchase Price',
      'Selling Price',
      'MRP',
      'GST %',
      'Stock Quantity',
      'Min Stock Level',
      'Unit',
      'Expiry Date',
      'Batch Number',
      'Shelf Location',
      'Description',
    ],
    rows: [
      [
        'Tata Premium Tea 500g',
        'Tata Tea',
        'Beverages',
        'National FMCG Distributors',
        'SKU-TEA-001',
        '8901030383821',
        '09024020',
        220,
        260,
        280,
        5,
        45,
        10,
        'packet',
        '2026-12-31',
        'BAT-2024-T1',
        'Aisle 2 - Rack B',
        'Rich aroma blended black tea',
      ],
      [
        'Aashirvaad Shudh Chakki Atta 5kg',
        'ITC Aashirvaad',
        'Groceries & Staples',
        'Apex Food Suppliers',
        'SKU-ATT-005',
        '8901030383899',
        '11010000',
        210,
        245,
        260,
        0,
        30,
        8,
        'packet',
        '2026-10-15',
        'BAT-2024-A5',
        'Staples Bay 1',
        '100% whole wheat flour',
      ],
      [
        'Amul Butter 500g',
        'Amul',
        'Dairy Products',
        'Gujarat Dairy Network',
        'SKU-AMU-500',
        '8901262010053',
        '04051000',
        240,
        275,
        285,
        12,
        25,
        5,
        'box',
        '2026-06-30',
        'BAT-2024-M3',
        'Cold Storage Rack 1',
        'Pasteurized salted table butter',
      ],
      [
        'Parle-G Gold Biscuits 1kg',
        'Parle',
        'Snacks & Confectionery',
        'National FMCG Distributors',
        'SKU-PAR-001',
        '8901719101012',
        '19053100',
        110,
        130,
        140,
        18,
        60,
        15,
        'packet',
        '2026-08-20',
        'BAT-2024-P9',
        'Aisle 1 - Shelf 4',
        'Glucose biscuits family pack',
      ],
    ],
  },

  categories: {
    fileName: 'StockFlow_Categories_Template',
    headers: ['Category Name', 'Description', 'Color Hex', 'Icon Identifier'],
    rows: [
      ['Beverages', 'Hot tea, coffee, cold drinks, juices, energy drinks', '#3B82F6', 'coffee'],
      ['Groceries & Staples', 'Rice, flour, grains, lentils, edible oils, spices', '#10B981', 'shopping-bag'],
      ['Dairy Products', 'Milk, butter, paneer, curd, cheese, fresh cream', '#F59E0B', 'milk'],
      ['Snacks & Confectionery', 'Biscuits, chips, chocolates, sweets, dry fruits', '#EC4899', 'cookie'],
      ['Personal Care & Hygiene', 'Soaps, shampoos, detergents, toothpaste, deodorants', '#8B5CF6', 'sparkles'],
    ],
  },

  suppliers: {
    fileName: 'StockFlow_Suppliers_Template',
    headers: [
      'Supplier Name',
      'Contact Person',
      'Phone',
      'Email',
      'GSTIN',
      'Address',
      'Notes',
    ],
    rows: [
      [
        'National FMCG Distributors',
        'Vikram Malhotra',
        '9822012345',
        'sales@nationalfmcg.com',
        '27AABCN1234F1Z1',
        'Plot 14, MIDC Industrial Area, Pune 411019',
        'Authorized distributor for Tata, HUL, ITC. Net 30 payment terms.',
      ],
      [
        'Apex Food Suppliers',
        'Suresh Gupta',
        '9876543210',
        'orders@apexfoods.in',
        '27AABCA5678Q1Z4',
        'Shop 5, Wholesale Grain Market, Navi Mumbai 400705',
        'Staples & grains supplier. Weekly Thursday delivery.',
      ],
      [
        'Gujarat Dairy Network',
        'Nilesh Patel',
        '9811223344',
        'support@gujaratdairy.com',
        '24AABCG9012R1Z8',
        'Express Highway Depot, Ahmedabad 380001',
        'Daily morning refrigerated supply for butter, curd, paneer.',
      ],
    ],
  },

  customers: {
    fileName: 'StockFlow_Customers_Template',
    headers: [
      'Customer Name',
      'Phone',
      'Email',
      'GSTIN',
      'Address',
      'Notes',
    ],
    rows: [
      [
        'Rahul Sharma',
        '9890123456',
        'rahul.sharma@example.com',
        '',
        'Flat 302, Palm Heights, Baner, Pune 411045',
        'Regular retail customer, family grocery monthly account',
      ],
      [
        'Kiran Supermarket (B2B)',
        '9876512340',
        'kiran.supermarket@gmail.com',
        '27AABCK9988P1Z3',
        'Main Road, Kothrud, Pune 411038',
        'B2B Wholesale client, gets 5% wholesale trade discount',
      ],
      [
        'Ananya Iyer',
        '9823456789',
        'ananya.iyer@outlook.com',
        '',
        'B-10, Green Meadows, Viman Nagar, Pune',
        'Prefers digital invoices via WhatsApp',
      ],
    ],
  },
};

export const templateGenerator = {
  /**
   * Generates and triggers browser download of an Excel (.xlsx) template.
   */
  downloadExcelTemplate(entityType: ImportEntityType): void {
    const config = TEMPLATE_CONFIGS[entityType];
    if (!config) return;

    const data = [config.headers, ...config.rows];
    const ws = XLSX.utils.aoa_to_sheet(data);

    // Auto-calculate column widths
    const colWidths = config.headers.map((h, i) => {
      let maxLen = h.length;
      config.rows.forEach((row) => {
        const valStr = String(row[i] || '');
        if (valStr.length > maxLen) maxLen = valStr.length;
      });
      return { wch: Math.min(Math.max(maxLen + 3, 14), 40) };
    });
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');

    const fileName = `${config.fileName}.xlsx`;
    XLSX.writeFile(wb, fileName);
  },

  /**
   * Generates and triggers browser download of a CSV (.csv) template.
   */
  downloadCsvTemplate(entityType: ImportEntityType): void {
    const config = TEMPLATE_CONFIGS[entityType];
    if (!config) return;

    const data = [config.headers, ...config.rows];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const csvContent = XLSX.utils.sheet_to_csv(ws);

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${config.fileName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
