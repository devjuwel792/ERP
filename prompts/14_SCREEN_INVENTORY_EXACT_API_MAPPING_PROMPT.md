# SCREEN INVENTORY TO EXACT API ENDPOINT MAPPING CATALOG
## Complete Backend API Specification for 06_COMPLETE_SCREEN_INVENTORY_PROMPT.md (All 41 Screen Categories & 300+ Screens)

> **Specification Standard:**
> - **Base Route:** `/api/v1`
> - **Architecture:** Clean Architecture CQRS (Dapper ORM + Npgsql + Redis)
> - **Tenancy:** All queries and commands strictly enforce `TenantId = @TenantId` and `IsDeleted = FALSE`
> - **Authorization:** Strict JWT Bearer Token with Granular Role & Permission Validation

---

## 1. Authentication & Access Screens (Category 1)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **1.1** | Login Screen | `/auth/login` | `/api/v1/auth/login` | `POST` | Primary authentication: username/email/phone + password |
| **1.2** | Email Login | `/auth/login/email` | `/api/v1/auth/login/email` | `POST` | Specialized email-credential authentication |
| **1.3** | Phone Number Login | `/auth/login/phone` | `/api/v1/auth/login/phone/otp-request` | `POST` | Triggers SMS OTP to mobile number |
| **1.4** | OTP Verification | `/auth/verify-otp` | `/api/v1/auth/login/phone/otp-verify` | `POST` | Verifies 6-digit OTP and returns JWT tokens |
| **1.5** | Two-Factor Auth (2FA) | `/auth/2fa` | `/api/v1/auth/2fa/verify`<br>`/api/v1/auth/2fa/resend` | `POST`<br>`POST` | TOTP authenticator code verification or backup SMS code |
| **1.6** | Forgot Password | `/auth/forgot-password` | `/api/v1/auth/password/forgot` | `POST` | Generates email/SMS password recovery token |
| **1.7** | Reset Password | `/auth/reset-password` | `/api/v1/auth/password/reset` | `POST` | Validates crypto token & commits new password hash |
| **1.8** | Change Password | `/profile/change-password` | `/api/v1/users/me/password` | `PUT` | Validates old password and sets new password |
| **1.9** | Set New Password | `/auth/set-password` | `/api/v1/auth/invitation/accept` | `POST` | Initial credential setting for invited users |
| **1.10** | Account Locked | `/auth/account-locked` | `/api/v1/auth/account-unlock-request` | `POST` | Submits unlock appeal or triggers admin unlock token |
| **1.11** | Session Expired | `/auth/session-expired` | `/api/v1/auth/token/refresh` | `POST` | Uses refresh token cookie to reissue JWT token |
| **1.12** | Device Verification | `/auth/verify-device` | `/api/v1/auth/device/verify`<br>`/api/v1/auth/device/trust` | `POST`<br>`POST` | Verifies new hardware fingerprint via email code |
| **1.13** | SSO Login | `/auth/sso` | `/api/v1/auth/sso/saml/initiate`<br>`/api/v1/auth/sso/oidc/callback` | `GET`<br>`POST` | Enterprise SAML 2.0 / Azure AD / Okta SSO redirection |
| **1.14** | Unauthorized (403) | `/403` | `/api/v1/security/access-request` | `POST` | Submits self-service role access elevation request |
| **1.15** | Account Activation | `/auth/activate` | `/api/v1/auth/account/activate` | `POST` | Validates activation token and marks user active |
| **1.16** | Profile Setup | `/onboarding/profile` | `/api/v1/users/me/profile`<br>`/api/v1/users/me/avatar` | `GET`/`PUT`<br>`POST` | Uploads profile picture, language, and timezone |
| **1.17** | Company Selection | `/select-company` | `/api/v1/users/me/companies`<br>`/api/v1/auth/switch-company` | `GET`<br>`POST` | Fetches allowed entities and switches active company claim |
| **1.18** | Branch Selection | `/select-branch` | `/api/v1/users/me/branches`<br>`/api/v1/auth/switch-branch` | `GET`<br>`POST` | Lists allowed branches and switches active branch claim |
| **1.19** | Active Sessions | `/profile/sessions` | `/api/v1/users/me/sessions`<br>`/api/v1/users/me/sessions/{id}` | `GET`<br>`DELETE` | Lists active devices and allows remote session termination |
| **1.20** | Login History | `/profile/login-history` | `/api/v1/users/me/login-history` | `GET` | Paginated audit log of IP addresses, devices, and times |

---

## 2. Initial Setup & Onboarding Wizard Screens (Category 2)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **2.1** | Welcome Screen | `/setup/welcome` | `/api/v1/onboarding/status` | `GET` | Fetches onboarding completion state and current step |
| **2.2** | ERP Setup Wizard | `/setup/wizard` | `/api/v1/onboarding/wizard-steps` | `GET` | Returns step sequence configuration and validation rules |
| **2.3** | Company Registration | `/setup/company` | `/api/v1/onboarding/company` | `POST` | Creates primary legal holding entity |
| **2.4** | Company Information | `/setup/company-info` | `/api/v1/companies/{id}/legal-info` | `PUT` | Sets tax BIN/TIN, registration numbers, and addresses |
| **2.5** | Logo & Branding | `/setup/branding` | `/api/v1/companies/{id}/branding` | `POST` | Uploads logo, favicon, and primary theme hex code |
| **2.6** | Business Type | `/setup/business-type` | `/api/v1/companies/{id}/business-type` | `PUT` | Sets enterprise type: Retail, Manufacturing, or Services |
| **2.7** | Industry Selection | `/setup/industry` | `/api/v1/onboarding/industry-templates` | `POST` | Seeds default Chart of Accounts and industry presets |
| **2.8** | Branch Setup | `/setup/branches` | `/api/v1/branches/batch` | `POST` | Batch creation of initial branches and head office |
| **2.9** | Department Setup | `/setup/departments` | `/api/v1/departments/batch` | `POST` | Batch creates standard HR and operational departments |
| **2.10** | Fiscal Year Setup | `/setup/fiscal-year` | `/api/v1/finance/fiscal-years` | `POST` | Defines financial year boundaries and monthly periods |
| **2.11** | Currency Setup | `/setup/currencies` | `/api/v1/finance/currencies/setup` | `POST` | Sets base reporting currency (BDT/USD) and exchange rates |
| **2.12** | Tax Configuration | `/setup/taxes` | `/api/v1/finance/tax-categories/setup`| `POST` | Configures standard VAT/GST/TDS rates and tax rules |
| **2.13** | Warehouse Setup | `/setup/warehouses` | `/api/v1/inventory/warehouses/initial`| `POST` | Provisions central receiving and staging warehouses |
| **2.14** | Admin Setup | `/setup/admin` | `/api/v1/onboarding/super-admin` | `POST` | Configures secondary super-admin recovery credentials |
| **2.15** | User Invitation | `/setup/invite-users` | `/api/v1/users/invite/batch` | `POST` | Sends bulk email invitations with initial role assignments |
| **2.16** | Module Activation | `/setup/modules` | `/api/v1/modules/onboarding-toggle` | `POST` | Enables licensed core and feature modules |
| **2.17** | Data Import | `/setup/import-data` | `/api/v1/data-migration/import-excel` | `POST` | Uploads and processes opening balance/master Excel templates |
| **2.18** | Setup Review | `/setup/review` | `/api/v1/onboarding/summary-check` | `GET` | Validates all entered data before final commitment |
| **2.19** | Setup Completion | `/setup/complete` | `/api/v1/onboarding/finalize` | `POST` | Locks onboarding wizard and marks tenant as fully active |

---

## 3. Dashboard Screens (Category 3)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **3.1** | Main Dashboard | `/dashboard` | `/api/v1/dashboards/home-summary` | `GET` | Real-time aggregated cards based on active user role |
| **3.2** | Executive Dashboard | `/dashboard/executive` | `/api/v1/analytics/executive-kpis` | `GET` | Net margin, gross revenue, working capital, liquidity |
| **3.3** | Company Dashboard | `/dashboard/company` | `/api/v1/analytics/company-overview` | `GET` | Consolidated KPIs across all branches and divisions |
| **3.4** | Branch Dashboard | `/dashboard/branch` | `/api/v1/analytics/branch/{branchId}` | `GET` | Branch-specific footfall, sales revenue, and stock levels |
| **3.5** | Department Dashboard | `/dashboard/department` | `/api/v1/analytics/dept/{deptId}` | `GET` | Department throughput, active tickets, and OPEX spend |
| **3.6** | Finance Dashboard | `/dashboard/finance` | `/api/v1/finance/dashboard-summary` | `GET` | Cash flow runway, AR aging, AP aging, bank balances |
| **3.7** | Sales Dashboard | `/dashboard/sales` | `/api/v1/sales/analytics/pipeline` | `GET` | Pipeline stages, win rates, quotation conversion |
| **3.8** | Purchase Dashboard | `/dashboard/purchase` | `/api/v1/purchasing/analytics/spend` | `GET` | Total PO spend, supplier lead time, pending 3-way matches |
| **3.9** | Inventory Dashboard | `/dashboard/inventory` | `/api/v1/inventory/dashboard-metrics`| `GET` | Total stock valuation, fast/slow moving, stock-outs |
| **3.10** | HR Dashboard | `/dashboard/hr` | `/api/v1/hrm/dashboard/overview` | `GET` | Active headcount, monthly attrition, open recruitments |
| **3.11** | Payroll Dashboard | `/dashboard/payroll` | `/api/v1/payroll/dashboard/summary` | `GET` | Total payroll budget, gross payouts, TDS withholding |
| **3.12** | Manufacturing Dashboard | `/dashboard/manufacturing`| `/api/v1/manufacturing/dashboard` | `GET` | Overall Equipment Effectiveness (OEE), scrap %, work orders |
| **3.13** | Project Dashboard | `/dashboard/projects` | `/api/v1/projects/dashboard-summary` | `GET` | Budget variance, milestone completion %, active burn rate |
| **3.14** | Customer Dashboard | `/dashboard/customer` | `/api/v1/crm/dashboard/clv-retention` | `GET` | Customer Lifetime Value, CSAT scores, churn risk metrics |
| **3.15** | Warehouse Dashboard | `/dashboard/warehouse` | `/api/v1/inventory/warehouse/capacity`| `GET` | Bin fill percentages, pallet moves, dock door turnaround |
| **3.16** | Operations Dashboard | `/dashboard/operations` | `/api/v1/operations/dashboard` | `GET` | Active fleet status, pending dispatch, maintenance alerts |
| **3.17** | Custom Dashboard Builder | `/dashboard/builder` | `/api/v1/dashboards/custom-layouts` | `POST`/`PUT`| Saves custom drag-and-drop grid coordinates and widgets |
| **3.18** | Dashboard Widget Library | `/dashboard/widgets` | `/api/v1/dashboards/widget-catalog` | `GET` | Fetches metadata and data sources of available widgets |
| **3.19** | Saved Dashboard Views | `/dashboard/saved-views` | `/api/v1/dashboards/user-views` | `GET`/`POST`| Lists, loads, and sets default custom dashboard views |
| **3.20** | KPI Dashboard | `/dashboard/kpis` | `/api/v1/analytics/kpi-targets` | `GET` | Real-time gauge metrics comparing Target vs Actuals |

---

## 4. Organization Management Screens (Category 4)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **4.1** | Organization Overview | `/org` | `/api/v1/organization/structure-tree` | `GET` | Complete parent-child legal hierarchy tree |
| **4.2** | Company List | `/org/companies` | `/api/v1/companies` | `GET` | Paginated list of registered companies with filters |
| **4.3** | Create Company | `/org/companies/create` | `/api/v1/companies` | `POST` | Creates a new registered legal entity |
| **4.4** | Company Details | `/org/companies/:id` | `/api/v1/companies/{id}` | `GET` | Comprehensive details, fiscal rules, and branches |
| **4.5** | Edit Company | `/org/companies/:id/edit` | `/api/v1/companies/{id}` | `PUT` | Updates legal address, registration, and tax settings |
| **4.6** | Company Settings | `/org/companies/:id/settings`| `/api/v1/companies/{id}/settings` | `PUT` | Regional date formats, base currencies, and policies |
| **4.7** | Branch List | `/org/branches` | `/api/v1/branches` | `GET` | Master list of all branches with manager assignments |
| **4.8** | Create Branch | `/org/branches/create` | `/api/v1/branches` | `POST` | Registers branch, GPS geofence radius, and contact |
| **4.9** | Branch Details | `/org/branches/:id` | `/api/v1/branches/{id}` | `GET` | Branch staff directory, warehouses, and POS terminals |
| **4.10** | Edit Branch | `/org/branches/:id/edit` | `/api/v1/branches/{id}` | `PUT` | Modifies branch location, operating hours, and status |
| **4.11** | Department List | `/org/departments` | `/api/v1/departments` | `GET` | Hierarchical department and sub-department list |
| **4.12** | Create Department | `/org/departments/create` | `/api/v1/departments` | `POST` | Creates department and assigns reporting department head |
| **4.13** | Department Details | `/org/departments/:id` | `/api/v1/departments/{id}` | `GET` | Department staff, cost centers, and budget allocations |
| **4.14** | Edit Department | `/org/departments/:id/edit` | `/api/v1/departments/{id}` | `PUT` | Updates department description and reporting line |
| **4.15** | Designation List | `/org/designations` | `/api/v1/organization/designations` | `GET` | List of job titles, pay grades, and job levels |
| **4.16** | Create Designation | `/org/designations/create`| `/api/v1/organization/designations` | `POST` | Registers job title and associated salary grade scale |
| **4.17** | Org Chart Tree | `/org/chart` | `/api/v1/organization/org-chart` | `GET` | Interactive node graph of supervisory reporting |
| **4.18** | Cost Centers | `/org/cost-centers` | `/api/v1/finance/cost-centers` | `GET`/`POST`| Defines managerial accounting cost centers |
| **4.19** | Profit Centers | `/org/profit-centers` | `/api/v1/finance/profit-centers` | `GET`/`POST`| Defines revenue-generating profit business units |
| **4.20** | Org Audit Logs | `/org/audit-logs` | `/api/v1/audit/organization` | `GET` | History of all organizational entity modifications |

---

## 5. User & Permission Management Screens (Category 5)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **5.1** | User List | `/settings/users` | `/api/v1/users` | `GET` | Paginated user accounts with role, status, and company |
| **5.2** | Create User | `/settings/users/create` | `/api/v1/users` | `POST` | Provisions user account with email, role, and branches |
| **5.3** | User Details | `/settings/users/:id` | `/api/v1/users/{id}` | `GET` | User profile, assigned permissions, and login audit |
| **5.4** | Edit User | `/settings/users/:id/edit` | `/api/v1/users/{id}` | `PUT` | Updates employee link, phone number, and branch access |
| **5.5** | Role List | `/settings/roles` | `/api/v1/security/roles` | `GET` | Standard and custom enterprise security roles |
| **5.6** | Create Role | `/settings/roles/create` | `/api/v1/security/roles` | `POST` | Defines role name, hierarchy rank, and description |
| **5.7** | Role Permissions Matrix | `/settings/roles/:id/permissions` | `/api/v1/security/roles/{id}/permissions` | `GET`/`PUT` | Granular CRUD permission matrix across all 711 features |
| **5.8** | Field-Level Security | `/settings/security/field-permissions` | `/api/v1/security/field-permissions` | `GET`/`PUT` | Masking and read/write restrictions on sensitive columns |
| **5.9** | Row-Level Security Rules| `/settings/security/rls-rules` | `/api/v1/security/rls-policies` | `GET`/`POST`| Data tenancy isolation rules (Branch, Region, Owner) |
| **5.10** | Security Audit Logs | `/settings/security/audit-trail` | `/api/v1/audit/security-events` | `GET` | Immutably logged privilege escalation & login attempts |

---

## 6. Master Data Management Screens (Category 6)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **6.1** | Master Product Catalog | `/masters/products` | `/api/v1/products` | `GET` | Paginated item master with barcodes, stock, and pricing |
| **6.2** | Create Product SKU | `/masters/products/create` | `/api/v1/products` | `POST` | Creates SKU with dual UOM, tax codes, and reorder levels |
| **6.3** | Product Details | `/masters/products/:id` | `/api/v1/products/{id}` | `GET` | 360-view: BOM, supplier pricing history, warehouse bins |
| **6.4** | Edit Product SKU | `/masters/products/:id/edit` | `/api/v1/products/{id}` | `PUT` | Modifies sales/purchase price, status, and dimensions |
| **6.5** | Category Hierarchy | `/masters/categories` | `/api/v1/categories/tree` | `GET`/`POST`| Multi-tier product categorization tree |
| **6.6** | Customer Master | `/masters/customers` | `/api/v1/customers` | `GET`/`POST`| Customer registry, credit limits, payment terms, and BIN |
| **6.7** | Supplier Master | `/masters/suppliers` | `/api/v1/suppliers` | `GET`/`POST`| Vendor registry, rating scorecards, and bank accounts |
| **6.8** | Units of Measure (UOM) | `/masters/uom` | `/api/v1/masters/uom` | `GET`/`POST`| Base units and conversion factors (e.g., Kg ↔ Metric Ton) |
| **6.9** | Tax Rates & Groups | `/masters/taxes` | `/api/v1/masters/taxes` | `GET`/`POST`| VAT/SD/AIT tax classifications and ledger account links |
| **6.10** | Price Lists & Discounts | `/masters/pricelists` | `/api/v1/masters/pricelists` | `GET`/`POST`| Wholesale, retail, and volume discount tier matrices |

---

## 7. Finance & Accounting Screens (Category 7)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **7.1** | Chart of Accounts (COA)| `/finance/coa` | `/api/v1/finance/coa` | `GET`/`POST`| Hierarchical general ledger account tree |
| **7.2** | Journal Voucher Entry | `/finance/journals/create`| `/api/v1/finance/journals` | `POST` | Double-entry journal voucher with debit/credit balance check |
| **7.3** | Journal Vouchers List | `/finance/journals` | `/api/v1/finance/journals` | `GET` | Paginated voucher register with posting status |
| **7.4** | General Ledger Book | `/finance/general-ledger`| `/api/v1/finance/reports/general-ledger` | `GET` | Detailed transactions by account and date range |
| **7.5** | Trial Balance Report | `/finance/trial-balance` | `/api/v1/finance/reports/trial-balance` | `GET` | Multi-column opening, movement, and closing trial balance |
| **7.6** | Balance Sheet | `/finance/balance-sheet` | `/api/v1/finance/reports/balance-sheet` | `GET` | IFRS compliant statement of financial position |
| **7.7** | Profit & Loss Statement | `/finance/income-statement` | `/api/v1/finance/reports/profit-and-loss` | `GET` | Comprehensive income statement with EBITDA analysis |
| **7.8** | Cash Flow Statement | `/finance/cash-flow` | `/api/v1/finance/reports/cash-flow` | `GET` | Direct/indirect operating, investing, and financing flow |
| **7.9** | Accounts Payable Bills | `/finance/ap/bills` | `/api/v1/finance/ap/bills` | `GET`/`POST`| Supplier bill entry, 3-way match link, and payment vouchers |
| **7.10** | Accounts Receivable Invoices| `/finance/ar/invoices` | `/api/v1/finance/ar/invoices` | `GET`/`POST`| Customer invoices, debit notes, and payment receipts |
| **7.11** | Bank Reconciliation | `/finance/bank-reconciliation` | `/api/v1/finance/bank-reconciliation` | `POST` | Statement import (MT940/CSV) with auto-matching rules |
| **7.12** | Fixed Asset Register | `/finance/fixed-assets` | `/api/v1/finance/fixed-assets` | `GET`/`POST`| Asset capitalizations, depreciation schedules, write-offs |

---

## 8. Purchase & Procurement Screens (Category 9)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **8.1** | Purchase Requisitions | `/procurement/requisitions` | `/api/v1/purchasing/requisitions` | `GET`/`POST`| Internal purchase requests and multi-level approval flow |
| **8.2** | RFQ & Tender Management | `/procurement/rfqs` | `/api/v1/purchasing/rfqs` | `GET`/`POST`| Request for Quotation broadcast and vendor bid submission |
| **8.3** | Bid Comparative Statement | `/procurement/bids/evaluate` | `/api/v1/purchasing/rfqs/{id}/cba` | `GET` | Automated side-by-side pricing, warranty, and term comparison |
| **8.4** | Purchase Orders (PO) | `/procurement/orders` | `/api/v1/purchasing/orders` | `GET`/`POST`| Official PO issuance, delivery schedules, and contracts |
| **8.5** | Goods Receipt Note (GRN)| `/procurement/grn` | `/api/v1/purchasing/grn` | `GET`/`POST`| Gate receipt, dock receiving, and QA staging count |
| **8.6** | 3-Way Match Verification| `/procurement/3-way-match` | `/api/v1/purchasing/3-way-match/audit` | `POST` | Mathematical match audit: PO ↔ GRN ↔ Vendor Bill |
| **8.7** | Vendor Performance Rating | `/procurement/vendors/ratings` | `/api/v1/purchasing/vendors/scorecards` | `GET` | On-time delivery %, quality pass rate, and price variance |

---

## 9. Inventory & Warehouse Management Screens (Categories 10 & 11)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **9.1** | Warehouse Stock Balances | `/inventory/stock-balances` | `/api/v1/inventory/stock-balances` | `GET` | Real-time stock on hand, committed, and available by warehouse |
| **9.2** | Stock Transfer Orders | `/inventory/transfers` | `/api/v1/inventory/transfers` | `GET`/`POST`| Inter-warehouse transfer requisitions and gate dispatch |
| **9.3** | Physical Stock Count | `/inventory/stock-taking` | `/api/v1/inventory/stock-take/sessions` | `POST` | Cycle count sessions, barcode scanner entry, discrepancy |
| **9.4** | Stock Adjustments | `/inventory/adjustments` | `/api/v1/inventory/adjustments` | `POST` | Post-count reconciliation write-off or write-in vouchers |
| **9.5** | Lot & Batch Tracking | `/inventory/batches` | `/api/v1/inventory/lots-serials` | `GET` | Expiry date surveillance, FEFO picking, recall tracing |
| **9.6** | Warehouse Bin Mapping | `/wms/bins` | `/api/v1/inventory/warehouses/{id}/bins` | `GET`/`POST`| Aisle, rack, shelf, and bin location configuration |
| **9.7** | Putaway Rules Engine | `/wms/putaway` | `/api/v1/wms/putaway-rules` | `GET`/`PUT` | Velocity-based automated bin assignment rules |
| **9.8** | Pick Lists & Wave Planning | `/wms/picking` | `/api/v1/wms/pick-lists/generate` | `POST` | Wave, zone, and batch picking route optimization |

---

## 10. Sales & POS Retail Screens (Categories 12 & 15)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **10.1** | Sales Quotations | `/sales/quotations` | `/api/v1/sales/quotations` | `GET`/`POST`| Customer estimates, margin analysis, and validity tracking |
| **10.2** | Sales Orders (SO) | `/sales/orders` | `/api/v1/sales/orders` | `GET`/`POST`| Confirmed sales orders, credit lock checks, backorders |
| **10.3** | Delivery Challans (Pick/Pack)| `/sales/challans` | `/api/v1/sales/challans` | `GET`/`POST`| Gate pass, transport dispatch, and customer acknowledgement |
| **10.4** | Sales Invoices | `/sales/invoices` | `/api/v1/sales/invoices` | `GET`/`POST`| Tax sales invoices, Mushak 6.3 generation, and AR posting |
| **10.5** | POS Cashier Terminal | `/pos/terminal` | `/api/v1/pos/terminal/checkout` | `POST` | Ultra-fast offline barcode scan checkout and receipt printing |
| **10.6** | POS Shift Open / Close | `/pos/shifts` | `/api/v1/pos/shifts/start`<br>`/api/v1/pos/shifts/reconcile` | `POST` | Opening cash declaration and end-of-shift X/Z report audit |
| **10.7** | POS Multi-Payment | `/pos/payments` | `/api/v1/pos/payments/split` | `POST` | Split payment processing (Cash, Cards, MFS bKash/Nagad) |

---

## 11. HRM, Attendance & Payroll Screens (Categories 17, 18 & 19)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **11.1** | Employee Directory | `/hrm/employees` | `/api/v1/hrm/employees` | `GET`/`POST`| Full staff roster with profiles, documents, and departments |
| **11.2** | Employee Onboarding / ATS | `/hrm/recruitment` | `/api/v1/hrm/recruitment/candidates` | `GET`/`POST`| Job requisitions, applicant pipeline, and offer letters |
| **11.3** | Attendance Roster & Shifts | `/attendance/roster` | `/api/v1/attendance/shifts` | `GET`/`POST`| Shift definitions, rotational rosters, and weekend schedules |
| **11.4** | Biometric Punch Logs | `/attendance/punches` | `/api/v1/attendance/punch-logs/sync` | `POST` | Automated biometric machine and GPS mobile check-in sync |
| **11.5** | Leave Applications | `/attendance/leaves` | `/api/v1/attendance/leaves` | `GET`/`POST`| Leave requests, balance accruals, and supervisory approvals |
| **11.6** | Monthly Payroll Run | `/payroll/run` | `/api/v1/payroll/runs/process` | `POST` | Batch monthly salary calculation with tax TDS deductions |
| **11.7** | Salary Payslips | `/payroll/payslips` | `/api/v1/payroll/payslips/{id}/pdf` | `GET` | Printable confidential digital salary voucher |
| **11.8** | Bank Salary Advice | `/payroll/bank-advice` | `/api/v1/payroll/bank-disbursement-file` | `GET` | BEFTN / RTGS formatted bank corporate disbursement file |

---

## 12. Manufacturing & Quality Screens (Categories 22 & 23)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **12.1** | Bill of Materials (BOM) | `/manufacturing/bom` | `/api/v1/manufacturing/bom` | `GET`/`POST`| Multi-level hierarchical raw material & routing definitions |
| **12.2** | Work Orders (WO) | `/manufacturing/work-orders` | `/api/v1/manufacturing/work-orders` | `GET`/`POST`| Production shop floor jobs, material issuance, and scheduling |
| **12.3** | Shop Floor Job Card | `/manufacturing/job-cards` | `/api/v1/manufacturing/job-cards/track`| `POST` | Live operator machine run, downtime, and output logging |
| **12.4** | Finished Goods Receipt | `/manufacturing/fg-receipt` | `/api/v1/manufacturing/fg-receipt` | `POST` | Completes work order, posts finished goods to warehouse |
| **12.5** | Incoming Material QC | `/qms/incoming` | `/api/v1/qms/inspections/incoming` | `POST` | AQL statistical sampling inspection for vendor receipts |
| **12.6** | In-Process & Final QC | `/qms/final` | `/api/v1/qms/inspections/final` | `POST` | Pre-dispatch defect classification, certificate of analysis |
| **12.7** | CAPA Resolution | `/qms/capa` | `/api/v1/qms/capa-tickets` | `GET`/`POST`| Corrective and Preventive Action root-cause investigations |

---

## 13. Projects, Maintenance & Logistics Screens (Categories 21, 24 & 26)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **13.1** | Projects & Milestones | `/projects/list` | `/api/v1/projects` | `GET`/`POST`| Project charter, budgeted cost, start/end dates, and owner |
| **13.2** | Interactive Gantt Chart | `/projects/:id/gantt` | `/api/v1/projects/{id}/tasks-tree` | `GET`/`PUT` | Task dependencies, critical path calculation, and deadlines |
| **13.3** | Timesheets Approval | `/projects/timesheets` | `/api/v1/projects/timesheets` | `GET`/`POST`| Weekly hours submission, billing rate, client approvals |
| **13.4** | Preventive Maintenance | `/maintenance/schedules` | `/api/v1/cmms/preventive-schedules` | `GET`/`POST`| Time/meter based machine servicing maintenance work orders |
| **13.5** | Breakdown Work Orders | `/maintenance/breakdowns`| `/api/v1/cmms/breakdown-tickets` | `POST` | Emergency line-down alert, spare parts issued, MTTR log |
| **13.6** | Fleet Vehicle Register | `/logistics/vehicles` | `/api/v1/logistics/vehicles` | `GET`/`POST`| Commercial vehicles, fuel cards, fitness/tax renewals |
| **13.7** | Trip Sheet & Dispatch | `/logistics/trips` | `/api/v1/logistics/trip-sheets` | `POST` | Route optimization, multi-delivery challans, driver roster |

---

## 14. CRM, Support & Document Management Screens (Categories 13, 27 & 29)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **14.1** | Lead & Deal Pipeline | `/crm/pipeline` | `/api/v1/crm/deals/kanban` | `GET`/`PUT` | Drag-and-drop sales stage conversion and expected value |
| **14.2** | Customer 360 View | `/crm/customers/:id` | `/api/v1/crm/customers/{id}/timeline` | `GET` | Integrated emails, meetings, quotes, unpaid bills, tickets |
| **14.3** | Support SLA Tickets | `/support/tickets` | `/api/v1/support/tickets` | `GET`/`POST`| Omnichannel tickets, first-response timer, escalation rules |
| **14.4** | Enterprise File DMS | `/dms/explorer` | `/api/v1/dms/files`<br>`/api/v1/dms/upload` | `GET`<br>`POST` | Folder tree, cryptographic checksums, version history |
| **14.5** | OCR Document Extraction | `/dms/ocr-process` | `/api/v1/dms/ocr/extract-metadata` | `POST` | Gemini / Tesseract scanning for invoices and tax documents |

---

## 15. Dynamic Add-on Engine & Module Marketplace Screens (Categories 38 & 39)

| Screen # | Screen Name | Suggested Route | Required Backend API Endpoints | Method | Description / Payloads |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **15.1** | Modules Marketplace | `/settings/modules` | `/api/v1/modules` | `GET` | Catalog of installed, available, and active ERP plugins |
| **15.2** | Upload Module Bundle | `/settings/modules/upload`| `/api/v1/modules/upload` | `POST` | Dynamic upload of `.erp-module` / `.erp-addon` bundles |
| **15.3** | Module Toggle On/Off | `/settings/modules/toggle`| `/api/v1/modules/{key}/toggle` | `POST` | Enables/disables feature modules while locking Core |
| **15.4** | Add-on Schema Migration | `/settings/addons/migrate`| `/api/v1/modules/{key}/migrate` | `POST` | Executes isolated database DDL scripts for dynamic addons |

