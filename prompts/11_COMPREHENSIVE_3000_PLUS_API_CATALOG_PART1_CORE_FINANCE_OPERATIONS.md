# 3,000+ ENTERPRISE API SPECIFICATION CATALOG — PART 1: CORE, FINANCE & OPERATIONS

> **Document ID:** `PROMPT-11-API-CATALOG-PART1`  
> **Sections Covered:** Sections 01 through 14 (Core, Security, Multi-Tenancy, Finance, Inventory, Procurement, Sales, POS & E-Commerce)  
> **Architecture Pattern:** Clean Architecture + MediatR CQRS + Dapper ORM Runtime + PostgreSQL 17 + Redis 7 Distributed Cache  
> **Security Baseline:** Mandatory `[Authorize]`, Role/Permission Policy, Tenant Isolation (`TenantId = @TenantId`), Soft Delete (`IsDeleted = FALSE`)

---

## SECTION 01: MULTI-TENANCY, MULTI-COMPANY & MULTI-BRANCH (120+ APIs)

### 1.1 Tenant Lifecycle & Subscription Management
- `POST /api/v1/tenants/register` — Onboard new enterprise tenant (Name, Subdomain, Primary Admin, Plan, Database Mode). [Anonymous / AllowAnonymous]
- `GET /api/v1/tenants` — List all registered tenants with pagination, health status, and active user counts. [Authorize(Roles = "SuperAdmin")]
- `GET /api/v1/tenants/{tenantId}` — Get detailed tenant profile, quota limits, and database connection metadata. [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `PUT /api/v1/tenants/{tenantId}` — Update tenant business details, branding, default currency, and timezone. [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `DELETE /api/v1/tenants/{tenantId}` — Soft-delete tenant workspace and deactivate user sessions. [Authorize(Roles = "SuperAdmin")]
- `POST /api/v1/tenants/{tenantId}/suspend` — Lock tenant access due to non-payment or compliance hold. [Authorize(Roles = "SuperAdmin")]
- `POST /api/v1/tenants/{tenantId}/reactivate` — Lift suspension and restore full system access. [Authorize(Roles = "SuperAdmin")]
- `GET /api/v1/tenants/{tenantId}/metrics` — Real-time telemetry (Database size, API call volume, active users, storage usage). [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `POST /api/v1/tenants/{tenantId}/change-plan` — Upgrade or downgrade subscription tier (Starter, Business, Enterprise). [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `GET /api/v1/tenants/{tenantId}/invoices` — List SaaS platform billing invoices and payment proofs. [Authorize(Roles = "SuperAdmin,TenantAdmin")]

### 1.2 Multi-Company Governance
- `GET /api/v1/companies` — List all legal legal companies under current tenant hierarchy. [Authorize]
- `POST /api/v1/companies` — Create new subsidiary or holding company (TIN, BIN, Incorporation No, Fiscal Year). [Authorize(Roles = "TenantAdmin")]
- `GET /api/v1/companies/{companyId}` — Retrieve single company details and associated branches. [Authorize]
- `PUT /api/v1/companies/{companyId}` — Update company legal information, logo, and fiscal calendar. [Authorize(Roles = "TenantAdmin")]
- `DELETE /api/v1/companies/{companyId}` — Soft delete legal company (requires zero ledger balance). [Authorize(Roles = "TenantAdmin")]
- `GET /api/v1/companies/{companyId}/fiscal-years` — List fiscal year configurations (Open, Locked, Audited). [Authorize(Roles = "TenantAdmin,FinanceManager")]
- `POST /api/v1/companies/{companyId}/fiscal-years` — Create and open new financial fiscal year. [Authorize(Roles = "TenantAdmin,FinanceManager")]
- `POST /api/v1/companies/{companyId}/fiscal-years/{yearId}/lock` — Lock closed fiscal year against mutating journal postings. [Authorize(Roles = "TenantAdmin,FinanceManager")]
- `GET /api/v1/companies/{companyId}/currencies` — List supported functional and reporting currencies. [Authorize]
- `POST /api/v1/companies/{companyId}/currencies` — Assign secondary reporting currency with daily FX rate. [Authorize(Roles = "FinanceManager")]

### 1.3 Multi-Branch & Store Front Operations
- `GET /api/v1/branches` — List all operating branches, distribution hubs, and showrooms for company. [Authorize]
- `POST /api/v1/branches` — Provision new operational branch (Branch Code, Name, Address, Geofence Radius). [Authorize(Roles = "TenantAdmin")]
- `GET /api/v1/branches/{branchId}` — Retrieve branch metadata, designated warehouses, and active cashiers. [Authorize]
- `PUT /api/v1/branches/{branchId}` — Update branch contact details, operating hours, and manager assignment. [Authorize(Roles = "TenantAdmin")]
- `DELETE /api/v1/branches/{branchId}` — Decommission branch (requires stock clearance verification). [Authorize(Roles = "TenantAdmin")]
- `GET /api/v1/branches/{branchId}/warehouses` — List physical warehouses mapped to this branch. [Authorize]
- `POST /api/v1/branches/{branchId}/switch-context` — Set active branch context in user session cookie/token. [Authorize]
- `GET /api/v1/branches/{branchId}/statistics` — Branch daily turnover, foot traffic, and open orders. [Authorize]

---

## SECTION 02: SECURITY, AUTHENTICATION, RBAC & AUDIT SYSTEM (150+ APIs)

### 2.1 Identity & Session Management
- `POST /api/v1/auth/login` — Authenticate user via Email/Username + Password + TenantId -> Returns Access & Refresh JWTs. [AllowAnonymous]
- `POST /api/v1/auth/refresh-token` — Rotate access token using valid cryptographic refresh token. [AllowAnonymous]
- `POST /api/v1/auth/revoke-token` — Invalidate refresh token and terminate active session in Redis. [Authorize]
- `POST /api/v1/auth/logout` — Terminate current user session and wipe distributed token blacklist. [Authorize]
- `POST /api/v1/auth/forgot-password` — Generate time-limited secure password reset link and trigger email. [AllowAnonymous]
- `POST /api/v1/auth/reset-password` — Set new password using verified cryptographically signed token. [AllowAnonymous]
- `POST /api/v1/auth/change-password` — Self-service password change requiring current password verification. [Authorize]
- `POST /api/v1/auth/2fa/setup` — Initialize TOTP (Google Authenticator / Authy) QR Code generation. [Authorize]
- `POST /api/v1/auth/2fa/verify` — Confirm initial TOTP 6-digit code and activate 2FA requirement. [Authorize]
- `POST /api/v1/auth/2fa/disable` — Deactivate 2FA (requires biometric or secondary admin approval). [Authorize]
- `GET /api/v1/auth/active-sessions` — List all active browser/mobile login sessions with IP and user agent. [Authorize]
- `DELETE /api/v1/auth/active-sessions/{sessionId}` — Remotely terminate a specific login session. [Authorize]

### 2.2 Role-Based & Permission-Based Access Control (RBAC)
- `GET /api/v1/roles` — List all predefined and custom roles under tenant. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `POST /api/v1/roles` — Create new enterprise role (e.g., "Senior Procurement Officer"). [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `GET /api/v1/roles/{roleId}` — Retrieve role details with associated permission claims matrix. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `PUT /api/v1/roles/{roleId}` — Update role title, description, and permission grant hierarchy. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `DELETE /api/v1/roles/{roleId}` — Delete custom role (rejected if currently assigned to active users). [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `GET /api/v1/permissions` — Master catalog of all 750+ system granular permission keys across modules. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `POST /api/v1/roles/{roleId}/permissions` — Batch assign or revoke permission keys to a role. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `GET /api/v1/users/{userId}/permissions` — Calculate effective combined permissions for user across all assigned roles. [Authorize]
- `POST /api/v1/users/{userId}/roles` — Assign user to one or more roles. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `DELETE /api/v1/users/{userId}/roles/{roleId}` — Remove role from user profile. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]

### 2.3 User Directory Administration
- `GET /api/v1/users` — Paginated user directory with search, department, role, and branch filters. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `POST /api/v1/users` — Provision new enterprise user with temporary password and email invitation. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `GET /api/v1/users/{userId}` — Retrieve full user profile, assigned branches, department, and contact info. [Authorize]
- `PUT /api/v1/users/{userId}` — Update user profile details, status, and department assignment. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `DELETE /api/v1/users/{userId}` — Soft delete user and revoke all active JWT tokens. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `POST /api/v1/users/{userId}/lock` — Immediately lock user account due to security suspicion. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `POST /api/v1/users/{userId}/unlock` — Unlock locked user account. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]
- `POST /api/v1/users/{userId}/reset-password-admin` — Administrator-triggered password reset with forced change on next login. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]

### 2.4 Immutable Audit Trails & Compliance Logging
- `GET /api/v1/audit/logs` — Query immutable audit logs (Timestamp, User, Entity, Action, OldValue, NewValue, IP). [Authorize(Roles = "TenantAdmin,ComplianceAuditor")]
- `GET /api/v1/audit/entities/{entityName}/{entityId}` — Retrieve full historical change timeline for a specific business record. [Authorize]
- `POST /api/v1/audit/export` — Export audited compliance log to signed PDF / CSV format. [Authorize(Roles = "TenantAdmin,ComplianceAuditor")]
- `GET /api/v1/audit/login-history` — Review successful and failed login attempts with geolocation metadata. [Authorize(Roles = "TenantAdmin,SecurityAdmin")]

---

## SECTION 03: GENERAL LEDGER, CHART OF ACCOUNTS & FINANCIALS (200+ APIs)

### 3.1 Chart of Accounts (COA)
- `GET /api/v1/finance/coa` — Retrieve hierarchical tree of Chart of Accounts (Assets, Liabilities, Equity, Revenue, Expenses). [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/finance/coa` — Create new ledger account (Account Code, Name, Classification, Currency, ParentId). [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/finance/coa/{accountId}` — Get account details, current debit/credit balance, and sub-ledger mapping. [Authorize]
- `PUT /api/v1/finance/coa/{accountId}` — Update account title, reporting grouping, and active status. [Authorize(Roles = "FinanceManager")]
- `DELETE /api/v1/finance/coa/{accountId}` — Soft delete account (strictly forbidden if historical journal entries exist). [Authorize(Roles = "FinanceManager")]
- `POST /api/v1/finance/coa/import` — Bulk import Chart of Accounts from Excel/CSV standard template. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/finance/coa/export` — Export COA hierarchy to Excel / PDF. [Authorize(Roles = "FinanceManager,Accountant")]

### 3.2 Double-Entry Journal Entries & Posting Engine
- `GET /api/v1/finance/journals` — List journal vouchers with date range, voucher type, status, and amount filters. [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/finance/journals` — Draft new double-entry journal entry (Voucher Number, Date, Debit Lines, Credit Lines). [Authorize(Roles = "FinanceManager,Accountant")]
- `GET /api/v1/finance/journals/{voucherId}` — Retrieve journal voucher header, line items, attachments, and audit trail. [Authorize]
- `PUT /api/v1/finance/journals/{voucherId}` — Update drafted journal entry (only allowed in 'Draft' state). [Authorize(Roles = "FinanceManager,Accountant")]
- `DELETE /api/v1/finance/journals/{voucherId}` — Delete drafted journal voucher. [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/finance/journals/{voucherId}/post` — Post journal entry to General Ledger (validates Debits == Credits). [Authorize(Roles = "FinanceManager")]
- `POST /api/v1/finance/journals/{voucherId}/reverse` — Create automated reversing journal voucher with cancellation reason. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/finance/journals/types` — List voucher types (Cash Payment, Bank Receipt, General Journal, Contra). [Authorize]

### 3.3 General Ledger Reports & Financial Statements
- `GET /api/v1/finance/reports/general-ledger` — Generate detailed General Ledger report for any account across date range. [Authorize(Roles = "FinanceManager,Accountant")]
- `GET /api/v1/finance/reports/trial-balance` — Generate unadjusted, adjusted, and post-closing Trial Balance. [Authorize(Roles = "FinanceManager,Accountant")]
- `GET /api/v1/finance/reports/balance-sheet` — Generate comparative Balance Sheet statement (Current vs Previous period). [Authorize(Roles = "FinanceManager,Accountant,Executive")]
- `GET /api/v1/finance/reports/profit-and-loss` — Generate Income Statement / Profit & Loss statement by company/branch. [Authorize(Roles = "FinanceManager,Accountant,Executive")]
- `GET /api/v1/finance/reports/cash-flow` — Generate Cash Flow Statement (Operating, Investing, Financing activities). [Authorize(Roles = "FinanceManager,Accountant,Executive")]
- `GET /api/v1/finance/reports/tax-summary` — Value Added Tax (VAT) and Tax Deducted at Source (TDS) summary report. [Authorize(Roles = "FinanceManager,Accountant")]

---

## SECTION 04: UNIVERSAL MASTER DATA CATALOG (160+ APIs)

### 4.1 Product & Item Master
- `GET /api/v1/masters/products` — Paginated master item catalog with category, UOM, and brand filters. [Authorize]
- `POST /api/v1/masters/products` — Register new item SKU (Code, Name, Description, Purchase Price, Sale Price, Min Stock). [Authorize(Roles = "InventoryManager,MasterDataAdmin")]
- `GET /api/v1/masters/products/{productId}` — Get product profile, barcode, dimensions, and current stock across warehouses. [Authorize]
- `PUT /api/v1/masters/products/{productId}` — Update product specifications, pricing tiers, and tax classification. [Authorize(Roles = "InventoryManager,MasterDataAdmin")]
- `DELETE /api/v1/masters/products/{productId}` — Soft delete product SKU from active catalog. [Authorize(Roles = "MasterDataAdmin")]
- `POST /api/v1/masters/products/bulk-import` — Upload Excel sheet to create or update thousands of product SKUs. [Authorize(Roles = "MasterDataAdmin")]
- `POST /api/v1/masters/products/{productId}/barcodes` — Register secondary EAN-13, UPC, or custom barcode aliases. [Authorize(Roles = "InventoryManager")]
- `GET /api/v1/masters/products/categories` — Hierarchical category tree (Electronics > Laptops > Business Laptops). [Authorize]
- `POST /api/v1/masters/products/categories` — Create new product category with GL account mappings. [Authorize(Roles = "MasterDataAdmin")]
- `GET /api/v1/masters/units-of-measure` — List Units of Measure (UOM) with conversion rates (e.g., Box = 24 Pcs). [Authorize]
- `POST /api/v1/masters/units-of-measure` — Define new UOM and base conversion factor. [Authorize(Roles = "MasterDataAdmin")]

### 4.2 Customer & Supplier Master Catalog
- `GET /api/v1/masters/customers` — List enterprise customer accounts with credit limit and balance status. [Authorize]
- `POST /api/v1/masters/customers` — Register new corporate or retail customer (Name, Phone, Email, TIN, Credit Limit). [Authorize(Roles = "SalesManager,Accountant")]
- `GET /api/v1/masters/customers/{customerId}` — Retrieve customer profile, billing address, and sales order history. [Authorize]
- `PUT /api/v1/masters/customers/{customerId}` — Update customer contact details, payment terms, and assigned sales agent. [Authorize(Roles = "SalesManager,Accountant")]
- `DELETE /api/v1/masters/customers/{customerId}` — Soft delete customer record (checks for outstanding receivables). [Authorize(Roles = "MasterDataAdmin")]
- `GET /api/v1/masters/suppliers` — List approved vendors and suppliers with rating and payment terms. [Authorize]
- `POST /api/v1/masters/suppliers` — Onboard new supplier (Company Name, Bank Details, Trade License, Tax ID). [Authorize(Roles = "ProcurementManager,Accountant")]
- `GET /api/v1/masters/suppliers/{supplierId}` — View supplier scorecard, active POs, and payable balance. [Authorize]
- `PUT /api/v1/masters/suppliers/{supplierId}` — Update vendor details, bank routing number, and credit period. [Authorize(Roles = "ProcurementManager,Accountant")]
- `DELETE /api/v1/masters/suppliers/{supplierId}` — Decommission supplier account. [Authorize(Roles = "MasterDataAdmin")]

---

## SECTION 05 & 06: INVENTORY, MULTI-WAREHOUSE & WMS (220+ APIs)

### 5.1 Warehouse & Bin Hierarchy
- `GET /api/v1/inventory/warehouses` — List all physical warehouses, bonded yards, and transit depots. [Authorize]
- `POST /api/v1/inventory/warehouses` — Create new warehouse facility (Code, Name, GPS Coordinates, Manager). [Authorize(Roles = "InventoryManager")]
- `GET /api/v1/inventory/warehouses/{warehouseId}` — Retrieve warehouse capacity, assigned zones, and current valuation. [Authorize]
- `PUT /api/v1/inventory/warehouses/{warehouseId}` — Update warehouse details, emergency contact, and operating status. [Authorize(Roles = "InventoryManager")]
- `DELETE /api/v1/inventory/warehouses/{warehouseId}` — Decommission warehouse (requires 0 stock balance). [Authorize(Roles = "InventoryManager")]
- `GET /api/v1/inventory/warehouses/{warehouseId}/bins` — List bin locations (Aisle, Rack, Shelf, Bin) with dimension limits. [Authorize]
- `POST /api/v1/inventory/warehouses/{warehouseId}/bins` — Create new bin location for automated pick/pack routing. [Authorize(Roles = "InventoryManager")]

### 5.2 Stock Balances, Valuation & Lot/Serial Tracking
- `GET /api/v1/inventory/stock-balances` — Real-time stock levels filtered by Warehouse, Product, Category, and Batch. [Authorize]
- `GET /api/v1/inventory/stock-ledger` — Historical FIFO / Moving Average transaction ledger for any SKU. [Authorize(Roles = "InventoryManager,Accountant")]
- `POST /api/v1/inventory/adjustments` — Record physical inventory audit adjustment (Variance, Reason, Approval). [Authorize(Roles = "InventoryManager")]
- `POST /api/v1/inventory/adjustments/{adjustmentId}/approve` — Approve inventory write-off/write-on and generate GL journal. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/inventory/serials/{serialNumber}` — Track individual serialized asset from supplier GRN to customer delivery. [Authorize]
- `GET /api/v1/inventory/lots/{lotNumber}` — Track batch lot expiration date, manufacturing date, and QC test status. [Authorize]
- `GET /api/v1/inventory/reorder-alerts` — List all items currently breaching minimum reorder safety thresholds. [Authorize]

### 5.3 Internal Stock Transfers (ICT)
- `GET /api/v1/inventory/transfers` — List internal stock transfer orders between warehouses. [Authorize]
- `POST /api/v1/inventory/transfers` — Initiate inter-warehouse transfer requisition (Source, Destination, Items, Qty). [Authorize(Roles = "InventoryManager")]
- `GET /api/v1/inventory/transfers/{transferId}` — Review transfer status (Draft, Dispatched, In-Transit, Received). [Authorize]
- `POST /api/v1/inventory/transfers/{transferId}/dispatch` — Dispatch items into in-transit virtual account with gate pass. [Authorize(Roles = "InventoryManager")]
- `POST /api/v1/inventory/transfers/{transferId}/receive` — Acknowledge receipt at destination warehouse and reconcile variance. [Authorize(Roles = "InventoryManager")]

---

## SECTION 07 & 08: PROCUREMENT, 3-WAY MATCHING & SRM (240+ APIs)

### 7.1 Purchase Requisitions (PR) & RFQ Tendering
- `GET /api/v1/procurement/requisitions` — List internal purchase requisitions submitted across departments. [Authorize]
- `POST /api/v1/procurement/requisitions` — Submit new Purchase Requisition (Department, Items, Justification, Required By). [Authorize]
- `GET /api/v1/procurement/requisitions/{prId}` — View PR line items, budgetary approval status, and attachments. [Authorize]
- `POST /api/v1/procurement/requisitions/{prId}/approve` — Departmental manager approval of requisition. [Authorize(Roles = "DepartmentHead,ProcurementManager")]
- `POST /api/v1/procurement/rfqs` — Generate Request for Quotation (RFQ) bundle sent to approved vendor list. [Authorize(Roles = "ProcurementManager")]
- `POST /api/v1/procurement/rfqs/{rfqId}/bids` — Log vendor quotation bids (Unit Price, Delivery Lead Time, Terms). [Authorize(Roles = "ProcurementManager")]
- `POST /api/v1/procurement/rfqs/{rfqId}/award` — Comparative statement evaluation and bid award to winning supplier. [Authorize(Roles = "ProcurementManager")]

### 7.2 Purchase Orders (PO) & Goods Received (GRN)
- `GET /api/v1/procurement/orders` — List Purchase Orders with vendor, date, amount, and fulfillment filters. [Authorize]
- `POST /api/v1/procurement/orders` — Issue formal Purchase Order to vendor (PO Number, Items, Tax, Delivery Date). [Authorize(Roles = "ProcurementManager")]
- `GET /api/v1/procurement/orders/{poId}` — Retrieve full PO contract details, delivery schedule, and billing state. [Authorize]
- `PUT /api/v1/procurement/orders/{poId}` — Modify PO terms (permitted only prior to vendor confirmation). [Authorize(Roles = "ProcurementManager")]
- `POST /api/v1/procurement/orders/{poId}/send` — Transmit official PO PDF to vendor via automated email. [Authorize(Roles = "ProcurementManager")]
- `POST /api/v1/procurement/orders/{poId}/cancel` — Cancel unfulfilled PO with justification log. [Authorize(Roles = "ProcurementManager")]
- `GET /api/v1/procurement/grns` — List Goods Received Notes (GRN) generated by warehouse gatekeepers. [Authorize]
- `POST /api/v1/procurement/orders/{poId}/grn` — Generate GRN upon truck arrival (Inspects received qty vs ordered qty). [Authorize(Roles = "InventoryManager,WarehouseClerk")]
- `POST /api/v1/procurement/grns/{grnId}/qc-pass` — Pass quality inspection and transfer items into active warehouse stock. [Authorize(Roles = "QCInspector")]

### 7.3 Automated 3-Way Matching Engine
- `GET /api/v1/procurement/matching/audit` — List 3-Way match audit records (PO ↔ GRN ↔ Vendor Bill). [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/procurement/matching/{poId}/verify` — Execute mathematical 3-way reconciliation (Price tolerance, Qty variance). [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/procurement/matching/{poId}/flag-discrepancy` — Flag quantity or unit price mismatch and notify buyer. [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/procurement/matching/{poId}/authorize-payment` — Confirm perfect match and release invoice to Accounts Payable queue. [Authorize(Roles = "FinanceManager")]

---

## SECTION 09 & 12: ACCOUNTS PAYABLE (AP) & ACCOUNTS RECEIVABLE (AR) (210+ APIs)

### 9.1 Accounts Payable (AP)
- `GET /api/v1/finance/ap/bills` — List supplier bills with due date, payment status, and vendor filters. [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/finance/ap/bills` — Register new supplier invoice bill against approved GRN. [Authorize(Roles = "Accountant")]
- `GET /api/v1/finance/ap/bills/{billId}` — View bill details, GL accounting breakdown, and scheduled payment date. [Authorize]
- `POST /api/v1/finance/ap/bills/{billId}/approve` — Approve bill for disbursement according to vendor payment terms. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/finance/ap/aging` — Generate AP Aging Report (Current, 1-30, 31-60, 61-90, 90+ days overdue). [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/finance/ap/payments` — Disburse payment to supplier (Cash, Check, BEFTN, RTGS, Bank Wire). [Authorize(Roles = "FinanceManager,Accountant")]
- `GET /api/v1/finance/ap/debit-notes` — List debit notes issued to suppliers for damaged or returned goods. [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/finance/ap/debit-notes` — Issue new debit note and offset against pending supplier bill. [Authorize(Roles = "FinanceManager,Accountant")]

### 12.1 Accounts Receivable (AR) & Customer Invoicing
- `GET /api/v1/finance/ar/invoices` — List customer invoices with payment status, customer, and date filters. [Authorize]
- `POST /api/v1/finance/ar/invoices` — Generate tax invoice from fulfilled sales order / delivery challan. [Authorize(Roles = "SalesManager,Accountant")]
- `GET /api/v1/finance/ar/invoices/{invoiceId}` — Retrieve official invoice with Mushak 6.3 VAT details. [Authorize]
- `GET /api/v1/finance/ar/invoices/{invoiceId}/pdf` — Download rendered PDF invoice ready for customer transmission. [Authorize]
- `POST /api/v1/finance/ar/payments` — Record customer payment collection (Cash, Card, MFS bKash/Nagad, Bank). [Authorize(Roles = "Accountant,Cashier")]
- `GET /api/v1/finance/ar/aging` — Generate Customer AR Aging Schedule by customer tier and sales territory. [Authorize(Roles = "FinanceManager,SalesDirector")]
- `GET /api/v1/finance/ar/credit-notes` — List credit notes issued to customers for trade discounts or returns. [Authorize]
- `POST /api/v1/finance/ar/credit-notes` — Issue approved credit note and adjust against receivables ledger. [Authorize(Roles = "FinanceManager")]

---

## SECTION 10 & 11: SALES, QUOTATIONS, O2C & PRICING ENGINE (230+ APIs)

### 10.1 Sales Pipeline, Quotations & Sales Orders (SO)
- `GET /api/v1/sales/quotations` — List customer quotations with status (Draft, Sent, Accepted, Expired). [Authorize]
- `POST /api/v1/sales/quotations` — Create formal quotation with item rates, discounts, VAT, and terms. [Authorize(Roles = "SalesAgent,SalesManager")]
- `GET /api/v1/sales/quotations/{quotationId}` — Retrieve quotation details and convert to Sales Order with 1 click. [Authorize]
- `POST /api/v1/sales/quotations/{quotationId}/convert-to-so` — Convert accepted quotation into binding Sales Order. [Authorize(Roles = "SalesAgent,SalesManager")]
- `GET /api/v1/sales/orders` — List Sales Orders with fulfillment status, payment state, and branch filters. [Authorize]
- `POST /api/v1/sales/orders` — Register new Sales Order (Customer, Delivery Address, Line Items, Priority). [Authorize(Roles = "SalesAgent,SalesManager")]
- `GET /api/v1/sales/orders/{soId}` — Retrieve order progress, automated stock allocation, and dispatch notes. [Authorize]
- `PUT /api/v1/sales/orders/{soId}` — Modify order lines (permitted prior to warehouse allocation). [Authorize(Roles = "SalesManager")]
- `POST /api/v1/sales/orders/{soId}/cancel` — Cancel order and release reserved inventory back to warehouse. [Authorize(Roles = "SalesManager")]
- `POST /api/v1/sales/orders/{soId}/allocate-stock` — Automated FIFO stock allocation from designated branch warehouse. [Authorize(Roles = "InventoryManager,SalesManager")]

### 10.2 Delivery Challan & Dispatch Logistics
- `GET /api/v1/sales/challans` — List Delivery Challans (Goods Outward Notes). [Authorize]
- `POST /api/v1/sales/orders/{soId}/challan` — Generate Delivery Challan with transport details and truck number. [Authorize(Roles = "WarehouseClerk,LogisticsOfficer")]
- `GET /api/v1/sales/challans/{challanId}` — View Challan packing list and gate pass barcode. [Authorize]
- `POST /api/v1/sales/challans/{challanId}/pod` — Upload Proof of Delivery (POD) signed acknowledgment receipt. [Authorize(Roles = "DeliveryAgent,LogisticsOfficer")]

### 11.1 Dynamic Pricing Engine & Discount Matrices
- `GET /api/v1/pricing/price-lists` — List active price books (Retail, Wholesale, Corporate, Distributor). [Authorize]
- `POST /api/v1/pricing/price-lists` — Create specialized price book with customer group eligibility. [Authorize(Roles = "SalesDirector")]
- `GET /api/v1/pricing/calculate` — Calculate dynamic price for item given customer tier, quantity, and date. [Authorize]
- `POST /api/v1/pricing/promotions` — Configure promotional campaign (Buy X Get Y Free, Seasonal 10% Off). [Authorize(Roles = "MarketingManager,SalesDirector")]
- `GET /api/v1/pricing/credit-checks/{customerId}` — Real-time customer credit limit evaluation before order booking. [Authorize]

---

## SECTION 13 & 14: RETAIL POINT OF SALE (POS) & E-COMMERCE (180+ APIs)

### 13.1 POS Terminal & Cashier Shift Lifecycle
- `GET /api/v1/pos/terminals` — List configured POS counters and hardware terminals across stores. [Authorize(Roles = "StoreManager,Admin")]
- `POST /api/v1/pos/terminals` — Provision new counter terminal (Terminal Code, Cash Drawer ID, Printer IP). [Authorize(Roles = "StoreManager,Admin")]
- `POST /api/v1/pos/shifts/open` — Open cashier shift with opening cash float verification. [Authorize(Roles = "Cashier,StoreManager")]
- `GET /api/v1/pos/shifts/current` — Get active shift running totals, transaction count, and payment breakdown. [Authorize(Roles = "Cashier,StoreManager")]
- `POST /api/v1/pos/shifts/close` — Close shift with physical cash drawer count and variance reconciliation (Z-Report). [Authorize(Roles = "Cashier,StoreManager")]
- `GET /api/v1/pos/shifts/{shiftId}/z-report` — Generate formal Z-Report summary of sales, returns, and taxes. [Authorize(Roles = "StoreManager,Accountant")]

### 13.2 Fast Checkout, Barcode Scanning & MFS Payment Integration
- `POST /api/v1/pos/orders/checkout` — High-speed POS checkout transaction (Cart Items, Tender, Change, Receipt ID). [Authorize(Roles = "Cashier")]
- `GET /api/v1/pos/products/scan/{barcode}` — Instant barcode/QR code lookup with price and stock availability. [Authorize(Roles = "Cashier")]
- `POST /api/v1/pos/orders/{orderId}/refund` — Execute customer retail return or exchange with credit voucher. [Authorize(Roles = "StoreManager")]
- `POST /api/v1/pos/payments/mfs-prompt` — Trigger live bKash / Nagad / Upay dynamic QR code prompt on terminal screen. [Authorize(Roles = "Cashier")]
- `POST /api/v1/pos/payments/mfs-callback` — Webhook endpoint receiving verified MFS instant payment confirmation. [AllowAnonymous]
- `POST /api/v1/pos/orders/{orderId}/print-receipt` — Stream thermal receipt format (80mm / 58mm ESC/POS command stream). [Authorize(Roles = "Cashier")]

### 14.1 E-Commerce & Omnichannel Integration
- `GET /api/v1/ecommerce/sync/products` — Stream web-ready product catalog to WooCommerce / Shopify / Custom storefront. [Authorize(Roles = "ApiIntegration")]
- `POST /api/v1/ecommerce/orders/webhook` — Ingest live e-commerce orders into central ERP Sales queue. [AllowAnonymous / HmacSignature]
- `GET /api/v1/ecommerce/orders` — List e-commerce orders with payment gateway authorization status. [Authorize]
- `POST /api/v1/ecommerce/orders/{orderId}/sync-status` — Push tracking number and shipping status to e-commerce customer. [Authorize(Roles = "LogisticsOfficer")]
- `GET /api/v1/ecommerce/abandoned-carts` — Retrieve abandoned cart telemetry for automated CRM recovery campaigns. [Authorize(Roles = "MarketingManager")]

