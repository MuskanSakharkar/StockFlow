# StockFlow — User Stories & Acceptance Criteria

## Product Overview

StockFlow is a business management and Point of Sale (POS) application for retail and wholesale businesses. It brings inventory management, billing, GST invoicing, barcode scanning, customer and supplier records, UPI payments, notifications, and business reporting into one platform.

## Primary User

**Shop owner or authorised shop user**

The user stories below focus on the day-to-day tasks involved in managing a retail or wholesale business.

## User Stories

### Epic A: Account Access and Shop Setup

#### US-01 — Access a shop account

**As a** shop owner,  
**I want** to sign in securely and access my shop workspace,  
**so that** I can manage my business information and operations.

**Acceptance criteria**
- Users can sign in using an email address and password.
- Users can recover a forgotten password.
- User sessions can persist between visits.
- Each shop's data is isolated from other shops.

#### US-02 — Set up shop details

**As a** shop owner,  
**I want** to add my business details and store branding,  
**so that** the correct information appears in the application and on invoices.

**Acceptance criteria**
- The shop profile supports business details and GSTIN.
- The shop owner can add a store logo.
- The shop owner can set an invoice prefix and invoice terms.
- The shop profile supports an authorised digital signature.

### Epic B: Product and Inventory Management

#### US-03 — Manage the product catalogue

**As a** shop owner,  
**I want** to add and maintain product information,  
**so that** I can organise and identify the products in my inventory.

**Acceptance criteria**
- Product records support product names, SKU, and barcode details.
- Product records support HSN codes and categories.
- Products can be linked to suppliers.
- Product records support batch and expiry-date details.

#### US-04 — Monitor inventory levels

**As a** shop owner,  
**I want** to view available stock and stock movement,  
**so that** I can keep track of inventory changes.

**Acceptance criteria**
- The inventory view displays product stock information.
- Stock movements are recorded in the inventory transaction ledger.
- The dashboard displays the number of low-stock products.
- Low-stock conditions can generate alerts.

#### US-05 — Track product expiry dates

**As a** shop owner,  
**I want** to track batches and their expiry dates,  
**so that** I can identify products that are nearing expiry.

**Acceptance criteria**
- Product batches can have expiry dates.
- The application can generate in-app alerts for expiring batches.
- Android users can receive native notifications for expiring batches.

#### US-06 — Find products by barcode or SKU

**As a** shop user,  
**I want** to find a product using its barcode or SKU,  
**so that** I can locate products quickly during billing and inventory tasks.

**Acceptance criteria**
- Products can be searched using SKU or barcode.
- The application supports barcode scanning through a device camera.
- USB HID and Bluetooth barcode scanners are supported.
- Users can enter a barcode or SKU manually.

### Epic C: Point of Sale and Billing

#### US-07 — Prepare a customer bill

**As a** shop user,  
**I want** to add products to a billing cart and adjust quantities,  
**so that** I can prepare a customer's bill at checkout.

**Acceptance criteria**
- Products can be searched and added to the cart.
- Cart quantities can be adjusted.
- Percentage discounts can be applied.
- A customer can be linked to the bill.

#### US-08 — Calculate GST

**As a** shop user,  
**I want** GST to be calculated automatically on a bill,  
**so that** the invoice reflects the applicable tax.

**Acceptance criteria**
- The billing flow supports CGST, SGST, and IGST calculations.
- GST calculations support the 0%, 5%, 12%, 18%, and 28% slabs.
- Bill totals include round-off calculations.

#### US-09 — Update stock after checkout

**As a** shop owner,  
**I want** sold quantities to be deducted from inventory after checkout,  
**so that** stock levels reflect completed sales.

**Acceptance criteria**
- Completing checkout creates the bill.
- The quantities sold are deducted from inventory.
- The stock movement is recorded in the inventory transaction ledger.

#### US-10 — Generate and share invoices

**As a** shop user,  
**I want** to generate, print, and share an invoice,  
**so that** customers can receive a record of their purchase.

**Acceptance criteria**
- The application generates invoices in PDF format.
- Invoices support thermal and A4 printing.
- Invoices can be shared through WhatsApp.
- Store branding and business details can appear on invoices.

#### US-11 — Generate a UPI payment QR code

**As a** shop user,  
**I want** to display a UPI QR code for the bill,  
**so that** customers can scan it to make a payment.

**Acceptance criteria**
- The application generates a UPI payment QR code for a bill.
- The QR code includes the merchant VPA, bill amount, and invoice reference.
- The QR code uses the `upi://pay` format.

### Epic D: Customer and Supplier Management

#### US-12 — Maintain customer records

**As a** shop owner,  
**I want** to maintain customer details and transaction history,  
**so that** I can refer to customer information and previous transactions.

**Acceptance criteria**
- Customer contact information can be stored and maintained.
- Customer transaction history is available.
- Customer ledger balances can be tracked.

#### US-13 — Maintain supplier records

**As a** shop owner,  
**I want** to maintain supplier profiles and contact details,  
**so that** I can keep supplier information organised.

**Acceptance criteria**
- Supplier profiles can be created and maintained.
- Supplier contact information can be stored.
- Products can be linked to their suppliers.

### Epic E: Dashboard, Reports, and Alerts

#### US-14 — View business information on the dashboard

**As a** shop owner,  
**I want** to view key business information on a dashboard,  
**so that** I can get a quick overview of my shop's operations.

**Acceptance criteria**
- The dashboard displays revenue and bill count.
- The dashboard displays inventory valuation and low-stock counts.
- Sales charts are available.
- Notifications can be accessed from the notification drawer.

#### US-15 — Review business reports

**As a** shop owner,  
**I want** to review sales, revenue, product, GST, and inventory reports,  
**so that** I can understand business performance and make informed decisions.

**Acceptance criteria**
- Reports include sales and revenue.
- Reports include product profitability and category distribution.
- Reports include GST tax liability.
- Reports include inventory valuation and stock movement.
- Reports are available in tabular and visual formats.

#### US-16 — Receive inventory alerts

**As a** shop owner,  
**I want** to receive alerts about low stock and expiring batches,  
**so that** I can take action when inventory needs attention.

**Acceptance criteria**
- In-app alerts are available.
- Android notifications support low-stock thresholds and expiring batches.
- Users can access notification information from the notification interface.

### Epic F: Data Import, Export, and Platform Access

#### US-17 — Import business records in bulk

**As a** shop owner,  
**I want** to import products, categories, suppliers, and customers in bulk,  
**so that** I can add existing business records without entering each one individually.

**Acceptance criteria**
- Bulk import supports products, categories, suppliers, and customers.
- Imported data is checked and sanitised before processing.
- The import process validates data before it is added to the application.

#### US-18 — Export business data

**As a** shop owner,  
**I want** to export business information to Excel or PDF,  
**so that** I can review and keep copies of my records outside the application.

**Acceptance criteria**
- The application supports `.xlsx` export.
- The application supports PDF export.
- Supported business records can be exported in the available formats.

#### US-19 — Access StockFlow across devices

**As a** shop owner,  
**I want** to use StockFlow through a web browser or Android application,  
**so that** I can access business management features across supported devices.

**Acceptance criteria**
- StockFlow is available through responsive web browsers.
- StockFlow supports an Android application built with Capacitor.
- Android integrations support device capabilities such as camera access and native notifications.
