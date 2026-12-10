# StockFlow — Business OS & POS

StockFlow is an all-in-one business management and Point of Sale (POS) application designed for retail and wholesale operations. It unifies inventory control, high-speed billing, GST-compliant invoicing, barcode scanning, customer/supplier ledgers, dynamic UPI payments, and financial reporting into a single platform. Built with React 19, TypeScript, and Supabase, StockFlow serves both responsive web browsers and native Android devices from a single shared codebase via Capacitor.

---

## Badges

![React](https://img.shields.io/badge/React-19.0.1-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.2.3-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1.14-38B2AC?logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8.5.0-119EFF?logo=capacitor&logoColor=white)

---

## Key Features

- **Authentication & Multi-Tenant Onboarding**: Email/password authentication, password recovery, session persistence, and tenant isolation per shop.
- **Dashboard**: Real-time business KPIs (revenue, bill count, inventory valuation, low-stock counts), sales charts, and notification drawers.
- **Inventory Management**: Product catalog with SKU, barcode, HSN codes, category tags, batch tracking, expiry dates, supplier links, and stock audit ledgers (`inventory_transactions`).
- **Point of Sale (POS) & Billing**: Fast SKU/barcode search, real-time cart adjustments, percentage discounts, customer linking, and automatic stock deduction upon checkout.
- **Barcode & QR Scanning**: Unified scanner modal supporting device cameras, USB HID barcode guns, Bluetooth handheld scanners, and manual entry.
- **GST & Invoicing**: Automatic calculation of CGST, SGST, IGST across standard tax slabs (0%, 5%, 12%, 18%, 28%), round-off calculations, and PDF invoice generation with thermal/A4 printing and WhatsApp sharing.
- **Dynamic UPI QR Payments**: Generates standard `upi://pay` QR codes dynamically with merchant VPA, bill amount, and invoice reference for direct customer payment.
- **Customers & Suppliers**: Contact management, transaction history, customer ledger balance tracking, and vendor profiles.
- **Reports & Analytics**: Tabular reports and visual charts for Sales & Revenue, Product Profitability, Category Distribution, GST Tax Liability, Inventory Valuation, and Stock Movement.
- **Data Import & Export**: Bulk import for products, categories, suppliers, and customers with pre-flight sanitization, and export to `.xlsx` (Excel) and PDF.
- **Notifications & Alerts**: In-app alert drawer and native Android background notifications for low-stock thresholds and expiring batches.
- **Store Branding**: Custom store logo, business details, GSTIN, invoice prefix, custom terms, and digital authorized signature stamps.
- **Android Capabilities**: Native status bar styling, safe-area window insets, camera hardware bridge, haptic feedback, and local notification channels.

---

## Demo



> **Live Demo**: [https://stockfloww-app.vercel.app/](https://stockfloww-app.vercel.app/)

---

## Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| **React** | `^19.0.1` | Declarative UI framework |
| **TypeScript** | `~5.8.2` | Static type safety |
| **Vite** | `^6.2.3` | Build tool and development server |
| **Tailwind CSS** | `^4.1.14` | Utility-first styling |
| **React Router** | `^7.18.2` | Client-side routing and navigation guards |
| **Zustand** | `^5.0.15` | Global state management (Auth, Cart, UI, Notifications) |
| **React Hook Form** | `^7.86.0` | Form handling and validation |
| **Zod** | `^4.4.3` | Schema validation |
| **Supabase JS** | `^2.112.4` | Client SDK for Supabase Auth, PostgreSQL, and Storage |
| **PostgreSQL** | `15+` | Relational database with Row Level Security (RLS) |
| **Capacitor** | `^8.5.0` | Native runtime bridge for Android |
| **jspdf / jspdf-autotable** | `^4.2.1` / `^5.0.8` | Client-side PDF tax invoice generation |
| **qrcode** | `^1.5.4` | Dynamic UPI and barcode QR rendering |
| **xlsx (SheetJS)** | `^0.18.5` | Spreadsheet parser and `.xlsx` export engine |
| **Lucide React** | `^0.546.0` | Iconography |

---

## Architecture

```
React 19 + TypeScript
        ↓
Web Browser / Capacitor Android
        ↓
Supabase Cloud
 ┌──────┼─────────┐
 ↓      ↓         ↓
Auth PostgreSQL Storage
 (JWT)   (RLS)   (Assets)
```

---

## Project Structure

```
stockflow/
├── android/              # Native Android project configuration (Capacitor)
├── public/               # Static assets (icons, favicon, splash screen)
├── scripts/              # Asset generation and icon helper scripts
├── src/
│   ├── app/              # Router configuration and navigation guards
│   ├── components/       # Reusable components (Barcode, Auth, Layout, UI)
│   ├── features/         # Domain feature modules (Billing, Inventory, Reports, etc.)
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Utility helpers and formatters
│   ├── services/         # External service integrations (Supabase, PDF, Scanner, UPI)
│   ├── stores/           # Zustand global stores (auth, cart, ui, notifications)
│   ├── types/            # TypeScript interfaces and entity types
│   ├── App.tsx           # Application entry and platform lifecycle listener
│   └── main.tsx          # React DOM mounting
├── supabase/
│   ├── migrations/       # Versioned SQL migrations
│   └── schema.sql        # Core DDL schema, tables, indexes, and RLS policies
├── capacitor.config.ts   # Capacitor Android runtime configuration
├── package.json          # Dependencies and scripts
└── vite.config.ts        # Vite build configuration
```

---

## Getting Started

### Prerequisites
- **Node.js**: `v18.0.0` or higher (`v20.x LTS` recommended)
- **npm**: `v9.0.0` or higher
- **Git**: `2.30+`
- **Supabase Account**: A project configured on [supabase.com](https://supabase.com)
- **Android Studio** *(optional, for Android development)*: Android SDK API 34+ and JDK 17/21

### 1. Clone the Repository
```bash
git clone <repository-url>
cd stockflow
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to create your local `.env` file:
```bash
cp .env.example .env
```
Fill in your Supabase project credentials in `.env`:
```env
VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
```

### 4. Database Setup
1. In your Supabase project dashboard, navigate to the **SQL Editor**.
2. Run the SQL script located in `supabase/schema.sql`.
3. Create the required public storage buckets under **Storage**:
   - `shop-assets`
   - `product-images`

### 5. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project API URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anonymous public API key |
| `APP_URL` | Optional | Application base URL for production references |

> **Security**: Never commit `.env` or expose service-role keys. The `.gitignore` file excludes `.env*` files by default.

---

## Database & Supabase Setup

StockFlow uses PostgreSQL hosted on Supabase with Row Level Security (RLS) ensuring strict multi-tenant isolation:

- **Entities**: `profiles`, `shops`, `categories`, `products`, `customers`, `suppliers`, `bills`, `bill_items`, `inventory_transactions`, and `notifications`.
- **Tenant Isolation**: Every authenticated profile links to a `current_shop_id`. RLS policies restrict all table operations to users who own the respective shop (`shops.owner_id = auth.uid()`).
- **Storage**: Public buckets `shop-assets` (store logos and signatures) and `product-images` (product photos).
- **Schema Execution**: The complete schema, relational foreign keys, indexes, and RLS policies are maintained in `supabase/schema.sql`.

---

## Web Deployment

StockFlow can be deployed to static hosting providers such as Vercel, Netlify, or Cloudflare Pages.

### Deploying to Vercel
1. Push your repository to GitHub / GitLab / Bitbucket.
2. Import the repository into [Vercel](https://vercel.com).
3. Set the build configuration:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add the required environment variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).
5. Deploy the project.
6. In **Supabase Dashboard > Authentication > URL Configuration**, add your production domain to the **Redirect URLs** list.

---

## Android Development

StockFlow includes a native Android project powered by Capacitor.

### Workflow
```bash
# 1. Build the production web bundle
npm run build

# 2. Sync web assets and plugins to the Android project
npx cap sync android

# 3. Open the Android project in Android Studio
npx cap open android
```

### Building APKs in Android Studio
- **Debug APK**: Go to **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Output is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
- **Signed Release APK / AAB**: Go to **Build > Generate Signed Bundle / APK**, configure your keystore and release credentials, and select **Release**.

---

## Development Workflow

When developing or modifying features:

1. Edit files in `src/`.
2. Run `npm run dev` to preview changes in the browser with fast reload.
3. If testing on Android, rebuild and sync:
   ```bash
   npm run build && npx cap sync android
   ```
4. Capacitor sync is required whenever web code, static assets, or Capacitor plugins are added or modified.

---

## Testing & Verification

StockFlow uses TypeScript for static type verification and Vite for production compilation:

```bash
# Type check the codebase without emitting output
npm run lint

# Compile production build
npm run build

# Preview production build locally
npm run preview
```

---

## Security

- **Environment Secrets**: Only public anonymous keys (`VITE_SUPABASE_ANON_KEY`) are exposed to the client. Service-role keys are never included in frontend code.
- **Row Level Security (RLS)**: Enforced directly at the PostgreSQL layer for every table to prevent unauthorized cross-tenant data access.
- **Authentication**: Secure token storage, protected routes, and session validation using Supabase Auth.
- **Input Validation**: All forms and bulk import datasets are validated using Zod schemas before database execution.

---

## Project Status

StockFlow is actively developed and functional for core business operations including product management, barcode scanning, POS checkout, invoice printing, customer/supplier ledgers, and financial reporting.
