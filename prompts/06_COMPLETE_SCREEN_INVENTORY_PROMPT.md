# COMPLETE MASTER SCREEN INVENTORY IMPLEMENTATION PROMPT

> **Role & Instruction:**  
> You are the Principal Frontend Architect and Lead UI/UX Systems Designer. You must construct the complete web, mobile, desktop, and SaaS super-admin screen inventory for the Enterprise ERP. Below is the exhaustive catalog of **all 43 screen inventory categories and 300+ exact screens**. Every screen must be registered in the routing table, backed by appropriate RTK Query endpoints, permission-guarded, and styled with consistent design system components.

---

## 1. Authentication & Access Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Login Screen | `/auth/login` | Central entry screen for username/email/phone login |
| 2 | Email Login | `/auth/login/email` | Specialized email-credential authentication |
| 3 | Phone Number Login | `/auth/login/phone` | Mobile number credential input with OTP trigger |
| 4 | OTP Verification | `/auth/verify-otp` | Time-limited 6-digit OTP verification screen |
| 5 | Two-Factor Authentication (2FA) | `/auth/2fa` | TOTP Authenticator code verification |
| 6 | Forgot Password | `/auth/forgot-password` | Account email/phone recovery submission |
| 7 | Reset Password | `/auth/reset-password` | Cryptographic token-based password reset screen |
| 8 | Change Password | `/profile/change-password` | In-app password update with current password validation |
| 9 | Set New Password | `/auth/set-password` | Initial password creation for invited users |
| 10 | Account Locked | `/auth/account-locked` | Security notice with support unlock instructions |
| 11 | Session Expired | `/auth/session-expired` | Re-authentication prompt preserving unsaved state |
| 12 | Device Verification | `/auth/verify-device` | Authorization flow for unrecognized hardware/browser |
| 13 | SSO Login | `/auth/sso` | SAML 2.0 / OpenID Connect identity provider redirect |
| 14 | Unauthorized Access (403) | `/403` | Access denied notice with role request button |
| 15 | Account Activation | `/auth/activate` | Email verification link landing screen |
| 16 | Profile Setup | `/onboarding/profile` | Initial user profile and language preference wizard |
| 17 | Company Selection | `/select-company` | Multi-company switcher modal/screen |
| 18 | Branch Selection | `/select-branch` | Branch context selection screen |
| 19 | Active Sessions | `/profile/sessions` | Current active device/browser session viewer |
| 20 | Login History | `/profile/login-history` | Personal audit log of past login locations and IPs |

---

## 2. Initial Setup & Onboarding Wizard Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Welcome Screen | `/setup/welcome` | Onboarding introduction and setup roadmap |
| 2 | ERP Setup Wizard | `/setup/wizard` | Step-by-step organizational configuration wizard |
| 3 | Company Registration | `/setup/company` | Legal entity registration form |
| 4 | Company Information | `/setup/company-info` | Address, contact, and registration numbers input |
| 5 | Company Logo & Branding | `/setup/branding` | Logo upload, primary color, and brand styling |
| 6 | Business Type Selection | `/setup/business-type` | Enterprise, Retail, Manufacturing, or Services selector |
| 7 | Industry Selection | `/setup/industry` | Selection of optional vertical industry packs |
| 8 | Branch Setup | `/setup/branches` | Initial head office and primary branch creation |
| 9 | Department Setup | `/setup/departments` | Default organizational departments configuration |
| 10 | Financial Year Setup | `/setup/fiscal-year` | Start/end dates of accounting year and periods |
| 11 | Currency Setup | `/setup/currencies` | Base reporting currency and exchange rates |
| 12 | Tax Configuration | `/setup/taxes` | Regional VAT/GST rates and tax category setup |
| 13 | Warehouse Setup | `/setup/warehouses` | Initial central inventory storage location setup |
| 14 | Admin Account Setup | `/setup/admin` | Primary administrative credentials and security setup |
| 15 | Initial User Invitation | `/setup/invite-users` | Batch invitation of core department managers |
| 16 | Module Activation | `/setup/modules` | Toggle licensed modules on/off |
| 17 | Initial Data Import | `/setup/import-data` | CSV/Excel opening data migration wizard |
| 18 | Setup Review | `/setup/review` | Summary review of all onboarding parameters |
| 19 | Setup Completion | `/setup/complete` | Finalization screen and launch button to dashboard |

---

## 3. Dashboard Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Main Dashboard | `/dashboard` | Adaptive home dashboard matching user role |
| 2 | Executive Dashboard | `/dashboard/executive` | C-level KPI cards, revenue, profit, working capital |
| 3 | Company Dashboard | `/dashboard/company` | Consolidated metrics across all company branches |
| 4 | Branch Dashboard | `/dashboard/branch` | Dedicated branch sales, stock, and staff metrics |
| 5 | Department Dashboard | `/dashboard/department` | Departmental task throughput and resource tracking |
| 6 | Finance Dashboard | `/dashboard/finance` | Cash flow, AR/AP aging, liquidity, journal trends |
| 7 | Sales Dashboard | `/dashboard/sales` | Pipeline health, closed deals, rep leaderboards |
| 8 | Purchase Dashboard | `/dashboard/purchase` | Spend by category, pending POs, supplier on-time rate |
| 9 | Inventory Dashboard | `/dashboard/inventory` | Total valuation, fast/slow moving, stock-out alerts |
| 10 | HR Dashboard | `/dashboard/hr` | Headcount, attrition, leave calendar, active recruitments |
| 11 | Payroll Dashboard | `/dashboard/payroll` | Monthly payroll cost, deductions, upcoming run status |
| 12 | Manufacturing Dashboard | `/dashboard/manufacturing`| OEE, active work orders, scrap rates, machine capacity |
| 13 | Project Dashboard | `/dashboard/projects` | Project milestone progress, budget burn, timesheets |
| 14 | Customer Dashboard | `/dashboard/customer` | Customer growth, NPS, CLV, churn risk metrics |
| 15 | Warehouse Dashboard | `/dashboard/warehouse` | Inbound/outbound throughput, bin capacity heatmaps |
| 16 | Operations Dashboard | `/dashboard/operations` | Fleet tracking, maintenance tickets, compliance |
| 17 | Custom Dashboard Builder | `/dashboard/builder` | Drag-and-drop custom widget layout designer |
| 18 | Dashboard Widget Library | `/dashboard/widgets` | Catalog of available visual analytical widgets |
| 19 | Saved Dashboard Views | `/dashboard/saved-views` | List and selector of user-saved dashboard presets |
| 20 | KPI Dashboard | `/dashboard/kpis` | Real-time gauge and target vs actual metrics board |

---

## 4. Organization Management Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Organization Overview | `/org` | High-level corporate structure summary |
| 2 | Company List | `/org/companies` | Paginated list of registered group entities |
| 3 | Create Company | `/org/companies/create` | Full registration form for a new legal entity |
| 4 | Company Details | `/org/companies/:id` | 360-degree view of company legal and tax details |
| 5 | Edit Company | `/org/companies/:id/edit` | Modification form for company settings |
| 6 | Company Settings | `/org/companies/:id/settings`| Regional formats, accounting rules, and policies |
| 7 | Branch List | `/org/branches` | Master table of all company branches and offices |
| 8 | Create Branch | `/org/branches/create` | Form to create a branch with geo-location |
| 9 | Branch Details | `/org/branches/:id` | Branch managers, warehouses, and staff directory |
| 10 | Edit Branch | `/org/branches/:id/edit` | Modification form for branch details |
| 11 | Department List | `/org/departments` | Hierarchical department and sub-department list |
| 12 | Create Department | `/org/departments/create` | Form to define department and reporting head |
| 13 | Department Details | `/org/departments/:id` | Staff list, budget allocation, and active projects |
| 14 | Division Management | `/org/divisions` | Operating business divisions manager |
| 15 | Business Unit Management | `/org/business-units` | Strategic Business Units (SBUs) administration |
| 16 | Team Management | `/org/teams` | Cross-functional project and operational teams |
| 17 | Cost Center Management | `/org/cost-centers` | Cost centers setup for overhead expense allocation |
| 18 | Profit Center Management | `/org/profit-centers` | Profit centers setup for autonomous unit tracking |
| 19 | Organization Chart | `/org/chart` | Interactive visual hierarchy organizational tree |
| 20 | Reporting Hierarchy | `/org/reporting-lines` | Supervision tree configuration and approval paths |

---

## 5. User & Permission Management Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | User List | `/admin/users` | Paginated user directory with role and status pills |
| 2 | Create User | `/admin/users/create` | User creation form with role and branch assignment |
| 3 | User Details | `/admin/users/:id` | Detailed profile, activity timeline, and permissions |
| 4 | Edit User | `/admin/users/:id/edit` | User profile, department, and status editor |
| 5 | User Profile | `/profile` | Current logged-in user profile management |
| 6 | User Activity | `/admin/users/:id/activity`| Filterable audit trail of user actions |
| 7 | User Login History | `/admin/users/:id/logins` | Detailed history of user IPs, browsers, and timestamps |
| 8 | Active Sessions | `/admin/users/:id/sessions`| Session inspection and remote force-logout |
| 9 | Device Management | `/admin/devices` | Registered mobile and desktop hardware tokens |
| 10 | Role List | `/admin/roles` | Catalog of system and custom security roles |
| 11 | Create Role | `/admin/roles/create` | New security role definition form |
| 12 | Edit Role | `/admin/roles/:id/edit` | Role name, description, and base tier editor |
| 13 | Role Details | `/admin/roles/:id` | Complete view of permissions bundled in a role |
| 14 | Permission Matrix | `/admin/permissions/matrix`| Interactive grid of modules vs actions (CRUD+A) |
| 15 | Module Permission Settings | `/admin/permissions/modules`| Toggle entire business domains per role |
| 16 | Menu Permission Settings | `/admin/permissions/menus` | Configure sidebar navigation items per role |
| 17 | Page Permission Settings | `/admin/permissions/pages` | Route-level authorization overrides |
| 18 | Field-level Permission | `/admin/permissions/fields`| Configure read/write/hidden fields for sensitive data |
| 19 | Custom Role Builder | `/admin/roles/builder` | Visual builder for bespoke permission sets |
| 20 | Role Assignment | `/admin/roles/assign` | Bulk user-to-role assignment interface |
| 21 | User Invitation | `/admin/users/invite` | Batch email invitation sender |
| 22 | Access Request | `/access/request` | Employee self-service request for elevated rights |
| 23 | Access Approval | `/access/approvals` | Manager review board for pending access requests |
| 24 | Permission Audit Log | `/admin/permissions/audit` | Tamper-evident log of who granted what rights |

---

## 6. Master Data Management Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Master Data Dashboard | `/master-data` | Master records overview, record counts, health |
| 2 | Product List | `/master-data/products` | Dynamic catalog of all goods, services, consumables |
| 3 | Create Product | `/master-data/products/create`| Comprehensive multi-tab product creation form |
| 4 | Product Details | `/master-data/products/:id`| 360-degree view: specs, inventory, suppliers, BOM |
| 5 | Edit Product | `/master-data/products/:id/edit`| Product attributes, pricing, and tax editor |
| 6 | Product Categories | `/master-data/categories` | Hierarchical category and classification tree |
| 7 | Subcategories | `/master-data/subcategories` | Fine-grained subcategory manager |
| 8 | Brand List | `/master-data/brands` | Product brand directory and manufacturer links |
| 9 | Manufacturer List | `/master-data/manufacturers`| OEM and manufacturer registry |
| 10 | Product Variants | `/master-data/variants` | Size, color, material variant generator |
| 11 | Product Attributes | `/master-data/attributes` | Custom attribute specifications builder |
| 12 | Unit of Measurement (UOM)| `/master-data/uom` | Physical units (kg, ton, liter, box, piece) |
| 13 | Unit Conversion | `/master-data/uom-conversions`| Mathematical conversion rules between UOMs |
| 14 | Barcode Management | `/master-data/barcodes` | Barcode/QR generator, assignment, and batch printing |
| 15 | Customer Master | `/master-data/customers` | Customer directory, credit rules, contact persons |
| 16 | Supplier Master | `/master-data/suppliers` | Supplier registry, AVL status, banking, tax details |
| 17 | Business Partner Details| `/master-data/partners/:id`| Unified 360-degree partner profile and ledger |
| 18 | Customer Groups | `/master-data/customer-groups`| Grouping for pricing tiers and discount policies |
| 19 | Supplier Groups | `/master-data/supplier-groups`| Supplier classifications for spend analytics |
| 20 | Payment Terms | `/master-data/payment-terms` | Terms definitions (Net 30, COD, 50% Advance) |
| 21 | Payment Methods | `/master-data/payment-methods`| Supported payment channels (Cash, Bank, Card, MFS)|
| 22 | Tax Categories | `/master-data/taxes` | VAT/Tax category slabs, rates, and exemptions |
| 23 | Currency Management | `/master-data/currencies` | Global currency codes, symbols, decimal precision |
| 24 | Exchange Rate | `/master-data/exchange-rates`| Daily exchange rate board and historical table |
| 25 | Country & Location | `/master-data/locations` | Country, State, District, City, and Postal master |
| 26 | Document Types | `/master-data/document-types`| Document templates, lifecycles, and attachments |
| 27 | Custom Field Management| `/master-data/custom-fields` | Runtime entity attribute extension manager |
| 28 | Number Sequence | `/master-data/sequences` | Document code formatters (Prefix, Padding, Suffix)|

---

## 7. Finance & Accounting Screens

### 7.1 General Accounting Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Accounting Dashboard | `/finance` | Financial ratios, cash position, AR/AP summary |
| 2 | Chart of Accounts (COA) | `/finance/coa` | Hierarchical 5-tier financial account tree |
| 3 | Create Account | `/finance/coa/create` | Form to create a GL posting or parent account |
| 4 | Account Details | `/finance/coa/:id` | Running balance, account properties, sub-ledger |
| 5 | Edit Account | `/finance/coa/:id/edit` | Modify account name, code, or restrictions |
| 6 | Account Groups | `/finance/account-groups` | Groupings for custom financial reporting lines |
| 7 | Journal Entry List | `/finance/journals` | Paginated journal voucher list with status filter |
| 8 | Create Journal Entry | `/finance/journals/create` | Multi-line debit/credit balanced journal voucher |
| 9 | Journal Details | `/finance/journals/:id` | Complete voucher view with supporting attachments |
| 10 | Journal Approval | `/finance/journals/approvals`| Manager verification queue before ledger posting |
| 11 | General Ledger | `/finance/general-ledger` | Comprehensive master ledger with date filter |
| 12 | Account Ledger | `/finance/account-ledger` | Subsidiary ledger statement for a selected account |
| 13 | Trial Balance | `/finance/trial-balance` | Periodic trial balance verification report |
| 14 | Opening Balance | `/finance/opening-balance` | Initial fiscal year opening entry manager |
| 15 | Closing Balance | `/finance/closing-balance` | Year-end closing balance reconciliation |
| 16 | Accounting Periods | `/finance/periods` | 12-month fiscal period status board |
| 17 | Financial Year Management| `/finance/fiscal-years` | Create, lock, and archive fiscal years |
| 18 | Period Closing | `/finance/periods/close` | Formal period-end lock workflow |
| 19 | Period Reopening | `/finance/periods/reopen` | Controlled period unlock with audit justification |
| 20 | Journal Reversal | `/finance/journals/:id/reverse`| Generate exact offsetting reversing journal |

### 7.2 Accounts Receivable (AR) Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | AR Dashboard | `/finance/ar` | Customer outstanding, collection velocity, aging |
| 2 | Customer Invoice List | `/finance/ar/invoices` | Paginated sales invoices table with payment status |
| 3 | Create Customer Invoice | `/finance/ar/invoices/create`| Sales invoice creation with automatic tax/discount |
| 4 | Invoice Details | `/finance/ar/invoices/:id` | High-fidelity invoice view, PDF print, payment logs|
| 5 | Edit Invoice | `/finance/ar/invoices/:id/edit`| Unposted draft invoice editor |
| 6 | Recurring Invoice | `/finance/ar/recurring` | Subscription and retainer billing schedules |
| 7 | Customer Payments | `/finance/ar/payments` | Master list of all money received from customers |
| 8 | Receive Payment | `/finance/ar/payments/create`| Payment receipt entry against outstanding invoices |
| 9 | Payment Allocation | `/finance/ar/payments/allocate`| Multi-invoice settlement allocation grid |
| 10 | Credit Note | `/finance/ar/credit-notes` | Credit notes for sales returns and billing rebates |
| 11 | Debit Note | `/finance/ar/debit-notes` | Supplementary debit notes for penalties/adjustments|
| 12 | Customer Outstanding | `/finance/ar/outstanding` | Real-time list of unpaid customer balances |
| 13 | Overdue Invoices | `/finance/ar/overdue` | Prioritized collection list of expired payment dates|
| 14 | Customer Aging | `/finance/ar/aging` | Aging matrix (Current, 30, 60, 90, 90+ days) |
| 15 | Customer Statement | `/finance/ar/statements` | Formal statement of account for customer dispatch |
| 16 | Bad Debt & Write-off | `/finance/ar/bad-debt` | Bad debt provisioning and formal write-off flow |
| 17 | Customer Ledger | `/finance/ar/customer-ledger`| Complete financial history per customer account |

### 7.3 Accounts Payable (AP) Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | AP Dashboard | `/finance/ap` | Outstanding supplier debt, payment schedule |
| 2 | Supplier Bills | `/finance/ap/bills` | Master list of purchase invoices from suppliers |
| 3 | Create Supplier Bill | `/finance/ap/bills/create` | Record vendor invoice against PO/GRN |
| 4 | Supplier Bill Details | `/finance/ap/bills/:id` | 3-way matching view (PO vs GRN vs Bill) |
| 5 | Supplier Payments | `/finance/ap/payments` | Master list of outgoing vendor disbursements |
| 6 | Make Supplier Payment | `/finance/ap/payments/create`| Payment voucher creation and bank check/MFS issue |
| 7 | Payment Scheduling | `/finance/ap/schedule` | Automated payment queue based on supplier terms |
| 8 | Supplier Advance | `/finance/ap/advances` | Advance deposit payment tracking |
| 9 | Supplier Credit Note | `/finance/ap/credit-notes` | Vendor credit notes for purchase returns |
| 10 | Supplier Debit Note | `/finance/ap/debit-notes` | Claims issued to vendor for shortages/damages |
| 11 | Outstanding Payables | `/finance/ap/outstanding` | Current unpaid vendor obligations |
| 12 | Overdue Payables | `/finance/ap/overdue` | Prioritized list of past-due supplier bills |
| 13 | Supplier Aging | `/finance/ap/aging` | Supplier aging report (0-30, 31-60, 61-90, 90+ days) |
| 14 | Supplier Statement | `/finance/ap/statements` | Supplier balance reconciliation statement |
| 15 | Supplier Ledger | `/finance/ap/supplier-ledger`| Subsidiary ledger history per supplier |

### 7.4 Cash & Bank Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Cash & Bank Dashboard | `/finance/cash-bank` | Daily liquidity, bank balances, uncleared checks |
| 2 | Cash Account List | `/finance/cash-accounts` | Physical cash registers, vaults, petty cash floats |
| 3 | Bank Account List | `/finance/bank-accounts` | Corporate checking, savings, and FX accounts |
| 4 | Create Bank Account | `/finance/bank-accounts/create`| Bank profile, account number, branch, IBAN/SWIFT |
| 5 | Cash Receipt | `/finance/cash-receipts` | Cash collection entry into cash register |
| 6 | Cash Payment | `/finance/cash-payments` | Cash disbursement entry from cash register |
| 7 | Bank Deposit | `/finance/bank-deposits` | Funds deposited from cash desk to bank |
| 8 | Bank Withdrawal | `/finance/bank-withdrawals` | Cash withdrawn from bank account |
| 9 | Fund Transfer | `/finance/fund-transfers` | Inter-account and inter-company transfers |
| 10 | Bank Reconciliation | `/finance/bank-reconciliation`| Electronic statement matching workspace |
| 11 | Bank Statement Import | `/finance/bank-statements/import`| Upload OFX/QIF/CSV statements |
| 12 | Cheque Management | `/finance/cheques` | Cheque book tracker, issued/received status |
| 13 | Cheque Issue | `/finance/cheques/issue` | Outgoing cheque writing voucher |
| 14 | Cheque Receive | `/finance/cheques/receive` | Incoming customer cheque logging |
| 15 | Cheque Clearance | `/finance/cheques/clearance` | Clearance or dishonor/bounce recording |
| 16 | Petty Cash | `/finance/petty-cash` | Petty cash vouchers and float replenishment |
| 17 | Cash Reconciliation | `/finance/cash-reconciliation`| Physical cash count vs system balance audit |
| 18 | Daily Cash Position | `/finance/daily-cash` | Consolidated daily opening, inflows, outflows, closing|

### 7.5 Tax & Fixed Assets Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Tax Dashboard | `/finance/tax` | Net tax liability, input vs output VAT summary |
| 2 | Tax Configuration | `/finance/tax/settings` | Tax authority registration, filing frequencies |
| 3 | VAT Configuration | `/finance/tax/vat` | Standard VAT rates, withholding (VDS) slabs |
| 4 | Tax Rates | `/finance/tax/rates` | Active tax percentage master with validity dates |
| 5 | Tax Transaction List | `/finance/tax/transactions` | Filterable list of all taxable sales and purchases |
| 6 | VAT Return Summary | `/finance/tax/vat-return` | Formal periodic VAT filing report (e.g., Mushak-9.1)|
| 7 | Tax Deduction Records | `/finance/tax/withholding` | TDS/VDS certificates issued and received |
| 8 | Tax Reports | `/finance/tax/reports` | Sales tax, purchase tax, and tax adjustment summaries|
| 9 | Asset Dashboard | `/finance/assets` | Fixed asset gross book value, accumulated depreciation|
| 10 | Fixed Asset List | `/finance/assets/list` | Master register of all capitalized assets |
| 11 | Create Fixed Asset | `/finance/assets/create` | Asset acquisition and capitalization form |
| 12 | Asset Details | `/finance/assets/:id` | Asset valuation, depreciation schedule, history |
| 13 | Asset Categories | `/finance/assets/categories`| Asset classes and default depreciation methods |
| 14 | Asset Assignment | `/finance/assets/assignment`| Assign asset custodian employee and location |
| 15 | Depreciation Schedule | `/finance/assets/depreciation-schedule`| Full-term projected depreciation tables |
| 16 | Depreciation Processing| `/finance/assets/run-depreciation`| Monthly automated depreciation run and GL post |
| 17 | Asset Revaluation | `/finance/assets/revalue` | Asset appraisal, revaluation reserve adjustment |
| 18 | Asset Transfer | `/finance/assets/transfer` | Relocate asset between branches or departments |
| 19 | Asset Disposal | `/finance/assets/disposal` | Sale, write-off, or scrapping with Gain/Loss GL post |
| 20 | Asset Register | `/finance/assets/register` | Statutory physical asset register report |

### 7.6 Financial Reports Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Profit & Loss (P&L) | `/reports/finance/pnl` | Income statement with period comparisons |
| 2 | Balance Sheet | `/reports/finance/balance-sheet`| Financial position statement (Assets = Liab + Equity)|
| 3 | Cash Flow Statement | `/reports/finance/cash-flow` | Direct/indirect operational, investing, financing flows|
| 4 | Trial Balance Report | `/reports/finance/trial-balance`| Periodic debit and credit trial balance |
| 5 | General Ledger Report | `/reports/finance/gl` | Master ledger summary and account detail sheets |
| 6 | AR Report | `/reports/finance/ar` | Customer outstanding, credit limit usage, collection |
| 7 | AP Report | `/reports/finance/ap` | Supplier liabilities, payment commitments |
| 8 | Tax Report | `/reports/finance/tax` | Statutory input/output VAT and TDS audit reports |
| 9 | Expense Report | `/reports/finance/expenses` | Detailed breakdown of OPEX by cost center |
| 10 | Income Report | `/reports/finance/income` | Revenue breakdowns by stream, product, and branch |
| 11 | Financial Ratio Report | `/reports/finance/ratios` | Liquidity, solvency, profitability, and activity ratios |
| 12 | Consolidated Report | `/reports/finance/consolidated`| Group multi-company financial consolidation |

---

## 8. Budget & Cost Management Screens
- `Budget Dashboard` (`/budget`): Enterprise budget performance, spending variance, alerts.
- `Budget List` (`/budget/list`): Master list of annual, quarterly, and project budgets.
- `Create Budget` (`/budget/create`): Multi-dimension budget builder (Company, Branch, Dept, Cost Center).
- `Budget Details` (`/budget/:id`): Line item allocations, actuals spent, remaining balance.
- `Budget Edit` (`/budget/:id/edit`): Budget revision and line reallocation editor.
- `Annual Budget` (`/budget/annual`): 12-month corporate financial plan.
- `Monthly Budget` (`/budget/monthly`): Monthly operating expenditure limits.
- `Quarterly Budget` (`/budget/quarterly`): Quarterly review and milestone budget.
- `Department Budget` (`/budget/department`): Department-specific OPEX limits.
- `Branch Budget` (`/budget/branch`): Branch operational and petty cash allocations.
- `Project Budget` (`/budget/project`): Dedicated project expenditure budgets.
- `Cost Center Budget` (`/budget/cost-center`): Cost center overhead allowances.
- `Budget Approval` (`/budget/approvals`): Board and management budget sign-off queue.
- `Budget Revision` (`/budget/revisions`): Formal budget amendment requests with audit logs.
- `Budget Allocation` (`/budget/allocate`): Sub-allocating funds to child departments.
- `Budget vs Actual` (`/budget/vs-actual`): Real-time comparison table with visual progress bars.
- `Budget Variance Report` (`/reports/budget/variance`): Percentage and absolute financial variance.
- `Cash Flow Forecast` (`/budget/cash-forecast`): Projected liquidity requirements over time.
- `Expense Planning` (`/budget/expense-planning`): Departmental operational expense projections.
- `Cost Allocation` (`/budget/cost-allocation`): Overhead cost distribution rules.
- `Product Costing` (`/budget/product-costing`): Direct, indirect, and overhead cost per product.
- `Job Costing` (`/budget/job-costing`): Real-time cost accumulation on client jobs.
- `Profitability Analysis` (`/budget/profitability`): Contribution margins by product, client, unit.

---

## 9. Purchase & Procurement Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Purchase Dashboard | `/purchase` | Purchase volume, pending orders, supplier ratings |
| 2 | Purchase Requisition List | `/purchase/requisitions` | Departmental material requests table |
| 3 | Create Purchase Requisition| `/purchase/requisitions/create`| Employee/dept material requisition form |
| 4 | Requisition Details | `/purchase/requisitions/:id` | Item specs, estimated costs, approval trail |
| 5 | Requisition Approval | `/purchase/requisitions/approvals`| Manager sign-off queue for purchase requests |
| 6 | RFQ List | `/purchase/rfq` | Requests for Quotation sent to suppliers |
| 7 | Create RFQ | `/purchase/rfq/create` | Broadcast RFQ to multiple approved vendors |
| 8 | RFQ Details | `/purchase/rfq/:id` | Bidding status, invited suppliers, submission timer |
| 9 | Supplier Quotation List | `/purchase/quotations` | Vendor bids received |
| 10 | Add Supplier Quotation | `/purchase/quotations/create`| Record submitted vendor pricing and lead times |
| 11 | Quotation Comparison | `/purchase/quotations/compare`| Side-by-side comparison matrix of vendor offers |
| 12 | Supplier Selection | `/purchase/quotations/select` | Final vendor award selection with justification |
| 13 | Purchase Order (PO) List | `/purchase/orders` | Master table of all generated purchase orders |
| 14 | Create Purchase Order | `/purchase/orders/create` | Formal PO creation with terms, schedule, items |
| 15 | Purchase Order Details | `/purchase/orders/:id` | Full PO document view, delivery status, invoice links|
| 16 | Purchase Order Approval | `/purchase/orders/approvals` | Management approval queue based on spend limits |
| 17 | Purchase Order Revision | `/purchase/orders/:id/revise`| PO amendment workflow with version tracking |
| 18 | Purchase Contract | `/purchase/contracts` | Blanket purchase agreements and long-term contracts |
| 19 | Delivery Schedule | `/purchase/delivery-schedules`| Timeline of expected vendor shipments |
| 20 | Goods Received Notes (GRN)| `/purchase/grn` | List of warehouse delivery inspection documents |
| 21 | Create GRN | `/purchase/grn/create` | Record physical receipt against an open PO |
| 22 | GRN Details | `/purchase/grn/:id` | Received quantities, batch numbers, storage bins |
| 23 | Goods Inspection | `/purchase/grn/:id/inspect` | Quality inspection check: accepted vs rejected |
| 24 | Purchase Invoice List | `/purchase/invoices` | Vendor bills submitted for payment |
| 25 | Create Purchase Invoice | `/purchase/invoices/create` | Record supplier bill referencing GRN |
| 26 | Invoice Matching | `/purchase/invoices/match` | 3-way matching interface (PO vs GRN vs Bill) |
| 27 | Supplier Return | `/purchase/returns` | Goods return notes for rejected/damaged stock |
| 28 | Purchase Payment | `/purchase/payments` | Vendor disbursement requests and voucher records |
| 29 | Pending Deliveries | `/purchase/pending-deliveries`| Track overdue vendor shipments |
| 30 | Purchase Reports | `/reports/purchase` | Spend by vendor, PPV, supplier scorecard |

---

## 10. Inventory Management Screens
- `Inventory Dashboard` (`/inventory`): Total stock value, low-stock warnings, turnover rate.
- `Stock Overview` (`/inventory/overview`): Real-time stock levels across all branches and warehouses.
- `Product Stock List` (`/inventory/stock`): Paginated table of on-hand, reserved, and available stock.
- `Product Stock Details` (`/inventory/stock/:id`): Bin locations, batch/serial breakdown, valuation.
- `Opening Stock` (`/inventory/opening-stock`): Initial inventory load and reconciliation.
- `Stock In` (`/inventory/stock-in`): Manual or purchase-derived stock receipts.
- `Stock Out` (`/inventory/stock-out`): Manual or delivery-derived stock removals.
- `Stock Adjustment` (`/inventory/adjustments`): Quantity and valuation write-ups/write-downs.
- `Stock Adjustment Approval` (`/inventory/adjustments/approvals`): Manager sign-off on inventory diffs.
- `Stock Transfer List` (`/inventory/transfers`): Inter-branch and inter-warehouse transfer records.
- `Create Stock Transfer` (`/inventory/transfers/create`): Dispatch transfer order between facilities.
- `Transfer Details` (`/inventory/transfers/:id`): Shipped, in-transit, and received quantity reconciliation.
- `Transfer Approval` (`/inventory/transfers/approvals`): Receiving warehouse sign-off.
- `Internal Stock Request` (`/inventory/requests`): Departmental material requests from store.
- `Stock Reservation` (`/inventory/reservations`): Inventory locked for confirmed sales or work orders.
- `Stock Allocation` (`/inventory/allocations`): Allocating reserved stock to specific order lines.
- `Stock Release` (`/inventory/releases`): Unlocking cancelled reservations back to available stock.
- `Stock Count` (`/inventory/counts`): Physical stock counting orders and sheets.
- `Physical Stock Verification` (`/inventory/verification`): Barcode scan input of actual stock.
- `Stock Reconciliation` (`/inventory/reconcile`): System stock vs physical count variance resolution.
- `Batch Management` (`/inventory/batches`): Batch/lot directory with manufacturing and expiry dates.
- `Serial Number Management` (`/inventory/serials`): Serialized item tracking from purchase to sale.
- `Lot Tracking` (`/inventory/lots`): Traceability of raw material lots into finished products.
- `Expiry Management` (`/inventory/expiry`): Advance warning alerts for items nearing shelf-life expiry.
- `Damaged Stock` (`/inventory/damaged`): Quarantine store for broken or compromised goods.
- `Expired Stock` (`/inventory/expired`): Quarantine store for past-expiry inventory.
- `Stock Write-off` (`/inventory/write-off`): Formal scrapping of damaged/lost inventory with GL loss post.
- `Reorder Management` (`/inventory/reorders`): Items reaching reorder thresholds.
- `Reorder Suggestions` (`/inventory/reorder-suggestions`): Automated replenishment PO recommendations.
- `Stock Valuation` (`/reports/inventory/valuation`): Valuation report based on FIFO, FEFO, or WAC.
- `Inventory Aging` (`/reports/inventory/aging`): Holding duration report (0-30, 31-60, 61-90, 90+ days).
- `Dead Stock Report` (`/reports/inventory/dead-stock`): Inventory with zero movement over 180+ days.
- `Stock Movement Report` (`/reports/inventory/movement`): Full historical audit of all ins, outs, transfers.
- `Inventory Ledger` (`/reports/inventory/ledger`): Formal stock card per item with running balances.

---

## 11. Warehouse Management Screens (WMS)
- `Warehouse Dashboard` (`/wms`): Spatial capacity utilization, dock activity, picking queue.
- `Warehouse List` (`/wms/warehouses`): Master table of physical and virtual warehouses.
- `Create Warehouse` (`/wms/warehouses/create`): Define warehouse code, address, capacity specs.
- `Warehouse Details` (`/wms/warehouses/:id`): Zones, aisles, racks, bins, and staff overview.
- `Warehouse Edit` (`/wms/warehouses/:id/edit`): Facility settings and operating hours editor.
- `Warehouse Zone Management` (`/wms/zones`): Cold storage, bulk storage, fast-pick, quarantine zones.
- `Aisle Management` (`/wms/aisles`): Aisle layout configuration.
- `Rack Management` (`/wms/racks`): Storage rack structural mapping.
- `Shelf Management` (`/wms/shelves`): Shelf level setup.
- `Bin Management` (`/wms/bins`): Master grid of individual storage bins with coordinate codes.
- `Bin Location Details` (`/wms/bins/:id`): Bin dimensions, weight limits, and current contents.
- `Storage Capacity` (`/wms/capacity`): Volumetric and weight utilization heatmaps.
- `Inbound Management` (`/wms/inbound`): Receiving dock scheduling and advance shipping notices (ASN).
- `Receiving Management` (`/wms/receiving`): Dockside unloading and physical parcel verification.
- `Put-away Tasks` (`/wms/put-away`): System-directed tasks routing received goods to optimal empty bins.
- `Put-away Assignment` (`/wms/put-away/assign`): Assigning put-away tasks to warehouse operators.
- `Picking Tasks` (`/wms/picking`): Outbound picking queue generated from sales orders.
- `Batch Picking` (`/wms/batch-picking`): Aggregated picking across multiple customer orders.
- `Wave Picking` (`/wms/wave-picking`): Synchronized picking waves by shipping route or departure time.
- `Zone Picking` (`/wms/zone-picking`): Pick-and-pass operations across distinct warehouse zones.
- `Packing Station` (`/wms/packing`): Packing bench interface: carton selection, parcel weight check.
- `Packing Verification` (`/wms/packing/verify`): Scan-to-verify all items before carton sealing.
- `Dispatch Management` (`/wms/dispatch`): Staging packed cartons at outbound shipping bays.
- `Loading Management` (`/wms/loading`): Vehicle loading verification and manifests.
- `Shipment Confirmation` (`/wms/shipment-confirm`): Handover of sealed parcels to logistics carrier.
- `Internal Warehouse Movement` (`/wms/internal-moves`): Relocating goods from bulk to pick bins.
- `Cycle Count` (`/wms/cycle-count`): Daily/weekly automated bin auditing tasks for floor workers.
- `Return Receiving` (`/wms/returns`): Processing customer or failed delivery returns into quarantine.
- `Warehouse Worker Assignment` (`/wms/workers`): Shift and sector allocation for warehouse personnel.
- `Warehouse Productivity Reports` (`/reports/wms/productivity`): Picks per hour, put-away accuracy.

---

## 12. Sales & Order Management Screens
- `Sales Dashboard` (`/sales`): Daily sales volume, pipeline conversion, top sales performers.
- `Sales Lead List` (`/sales/leads`): Inbound inquiries and qualified prospect directory.
- `Sales Enquiry` (`/sales/enquiries`): Customer RFQs and specifications logging.
- `Customer Quotation List` (`/sales/quotations`): Master table of sales proposals sent to clients.
- `Create Quotation` (`/sales/quotations/create`): Sales quote builder with pricing rules, tax, discounts.
- `Quotation Details` (`/sales/quotations/:id`): Client quotation view, PDF download, email dispatcher.
- `Quotation Approval` (`/sales/quotations/approvals`): Manager approval for non-standard pricing.
- `Quotation Revision` (`/sales/quotations/:id/revise`): Quotation amendment and version comparison.
- `Sales Order (SO) List` (`/sales/orders`): Confirmed customer orders table.
- `Create Sales Order` (`/sales/orders/create`): SO generation referencing approved quotation.
- `Sales Order Details` (`/sales/orders/:id`): Order fulfillment status, delivery lines, invoice links.
- `Sales Order Approval` (`/sales/orders/approvals`): Credit limit and stock validation sign-off.
- `Sales Order Amendment` (`/sales/orders/:id/amend`): Order modification workflow with customer audit.
- `Sales Order Reservation` (`/sales/orders/:id/reserve`): Hard-reserve warehouse stock for confirmed SO.
- `Backorder Management` (`/sales/backorders`): Tracking open order lines awaiting replenishment.
- `Delivery Order (DO) List` (`/sales/delivery-orders`): Approved delivery instructions for warehouse.
- `Create Delivery Order` (`/sales/delivery-orders/create`): Schedule partial or full order shipment.
- `Delivery Details` (`/sales/delivery-orders/:id`): Delivery note, carrier info, dispatched line items.
- `Picking List` (`/sales/picking-lists`): Printable / scanner picking sheets for order lines.
- `Packing List` (`/sales/packing-lists`): Parcel contents document affixed to shipment.
- `Dispatch Management` (`/sales/dispatch`): Dispatch staging and courier handover.
- `Shipment Tracking` (`/sales/tracking`): Real-time transit milestones and carrier tracking links.
- `Proof of Delivery (POD)` (`/sales/pod`): Electronic signature and recipient photo capture.
- `Sales Invoice List` (`/sales/invoices`): Master sales invoices ledger.
- `Create Sales Invoice` (`/sales/invoices/create`): Formal billing generation against delivery note.
- `Invoice Details` (`/sales/invoices/:id`): Commercial tax invoice view, payment history, PDF print.
- `Sales Return` (`/sales/returns`): Customer RMA and goods return processing.
- `Sales Refund` (`/sales/refunds`): Refund authorization and bank/credit note disbursement.
- `Credit Note` (`/sales/credit-notes`): Price adjustment and return credit vouchers.
- `Debit Note` (`/sales/debit-notes`): Supplementary charges issued to customers.
- `Sales Collection` (`/sales/collections`): Customer payment collection receipts.
- `Customer Due List` (`/sales/dues`): Aging debtor list with sales rep follow-up assignment.
- `Sales Commission` (`/sales/commissions`): Sales agent and employee incentive calculations.
- `Sales Target` (`/sales/targets`): Monthly and quarterly sales quotas configuration.
- `Sales Forecast` (`/sales/forecast`): Projected revenue pipeline by probability weighting.
- `Sales Reports` (`/reports/sales`): Channel breakdown, product margin, regional sales maps.

---

## 13. CRM Screens
- `CRM Dashboard` (`/crm`): Lead velocity, deal conversion rates, activity completion.
- `Customer List` (`/crm/customers`): Central client directory with segment tags.
- `Create Customer` (`/crm/customers/create`): New client onboarding form.
- `Customer Details` (`/crm/customers/:id`): 360-degree timeline: communications, deals, tickets.
- `Edit Customer` (`/crm/customers/:id/edit`): Client contact and preference editor.
- `Customer Profile` (`/crm/customers/:id/profile`): Corporate profile, financial rating, parent org.
- `Customer Timeline` (`/crm/customers/:id/timeline`): Unified chronological stream of all interactions.
- `Customer Segmentation` (`/crm/segments`): Dynamic rules for segmenting customer base.
- `Customer Groups` (`/crm/groups`): Static and dynamic account groups.
- `Lead List` (`/crm/leads`): Inbound prospects directory.
- `Create Lead` (`/crm/leads/create`): New lead capture form with source attribution.
- `Lead Details` (`/crm/leads/:id`): Lead score, contact info, interest category.
- `Lead Assignment` (`/crm/leads/assign`): Round-robin or territory assignment to sales reps.
- `Lead Scoring` (`/crm/leads/scoring`): Configure automated scoring rules based on engagement.
- `Lead Qualification` (`/crm/leads/qualify`): Qualification checklist (BANT criteria).
- `Lead Conversion` (`/crm/leads/:id/convert`): 1-click conversion to Account, Contact, Deal.
- `Opportunity List` (`/crm/opportunities`): Active sales deals table.
- `Create Opportunity` (`/crm/opportunities/create`): New deal creation with estimated value and close date.
- `Sales Pipeline` (`/crm/pipeline`): Visual drag-and-drop Kanban board across deal stages.
- `Deal Details` (`/crm/opportunities/:id`): Deal velocity, competitors, products quoted, notes.
- `Lost Deal Management` (`/crm/deals/lost`): Post-mortem analysis and loss reason taxonomy.
- `Follow-up Management` (`/crm/follow-ups`): Pending customer follow-up actions.
- `Activity Management` (`/crm/activities`): Scheduled calls, emails, and meetings.
- `Meeting Management` (`/crm/meetings`): Meeting minutes, participant list, action items.
- `Call Log` (`/crm/calls`): Inbound/outbound call notes and telephony logs.
- `Customer Communication` (`/crm/communications`): Omnichannel email, SMS, WhatsApp history.
- `Customer Complaint` (`/crm/complaints`): Escalated client issues and investigation logs.
- `Customer Feedback` (`/crm/feedback`): CSAT and NPS survey responses.
- `Loyalty Programme` (`/crm/loyalty`): Loyalty reward point rules and tiers.
- `Loyalty Points` (`/crm/loyalty/points`): Individual customer point balance and ledger.
- `Membership Management` (`/crm/memberships`): VIP/Club membership cards and renewal dates.
- `Coupon Management` (`/crm/coupons`): Promotional coupon generator and redemption tracking.
- `Referral Programme` (`/crm/referrals`): Client referral tracking and bonus payouts.
- `Customer Retention Report` (`/reports/crm/retention`): Cohort retention, repeat buy rates, churn.

---

## 14. Marketing Screens
- `Marketing Dashboard` (`/marketing`): Campaign ROI, lead attribution, email open rates.
- `Campaign List` (`/marketing/campaigns`): Master table of all promotional marketing campaigns.
- `Create Campaign` (`/marketing/campaigns/create`): Multi-channel campaign builder with budget.
- `Campaign Details` (`/marketing/campaigns/:id`): Performance metrics, audience segments, creative assets.
- `Campaign Calendar` (`/marketing/calendar`): Marketing launch schedules and publication calendar.
- `Audience Management` (`/marketing/audiences`): Target subscriber and customer lists.
- `Customer Segments` (`/marketing/segments`): Dynamic behavioral and demographic segments.
- `Email Campaign` (`/marketing/email`): Broadcast email composer and sender.
- `SMS Campaign` (`/marketing/sms`): Bulk SMS campaign scheduler with telecom routing.
- `WhatsApp Campaign` (`/marketing/whatsapp`): Official WhatsApp Cloud API broadcast campaigns.
- `Push Notification Campaign` (`/marketing/push`): Web and mobile app push notification triggers.
- `Social Media Campaign` (`/marketing/social`): Campaign UTM tracking and social ad integrations.
- `Landing Page Management` (`/marketing/landing-pages`): Lead capture landing pages.
- `Campaign Templates` (`/marketing/templates`): Reusable responsive HTML email templates.
- `Coupon Campaign` (`/marketing/coupons`): Targeted promotional coupon distributions.
- `Referral Campaign` (`/marketing/referrals`): Customer-get-customer campaign incentives.
- `A/B Testing` (`/marketing/ab-testing`): Split-test email subject lines and marketing creatives.
- `Campaign Budget` (`/marketing/budgets`): Marketing spend allocation vs actual expenditure.
- `Campaign Analytics` (`/marketing/analytics`): Clicks, impressions, conversions, bounce rates.
- `Marketing ROI Report` (`/reports/marketing/roi`): Revenue attributed to specific marketing spend.

---

## 15. POS & Retail Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | POS Dashboard | `/pos` | Counter sales summary, cashier performance, cash float|
| 2 | POS Terminal | `/pos/terminal` | Fullscreen ultra-fast cashier checkout interface |
| 3 | Register Opening | `/pos/register/open` | Record opening cash float before shift start |
| 4 | Register Closing | `/pos/register/close` | Count cash in drawer, compare to system, close shift |
| 5 | Counter Selection | `/pos/select-counter` | Choose assigned physical counter or register |
| 6 | Cashier Login | `/pos/login` | Fast PIN or RFID card cashier switch |
| 7 | Product Search | `/pos/search` | Instant keyword, SKU, or category touch search |
| 8 | Barcode Scanner | `/pos/scan` | Barcode input listener with audio feedback |
| 9 | Sales Cart | `/pos/cart` | Active items, quantities, prices, line discounts |
| 10 | Customer Selection | `/pos/customer` | Walk-in customer or search existing loyalty member |
| 11 | Discount Screen | `/pos/discount` | Apply line discount or bill-level promotional rebate |
| 12 | Coupon Selection | `/pos/coupons` | Scan or enter promotional coupon code |
| 13 | Payment Screen | `/pos/payment` | Select tender: Cash, Card, MFS, Gift Card |
| 14 | Split Payment | `/pos/payment/split` | Divide bill across multiple payment methods |
| 15 | Payment Confirmation | `/pos/payment/confirm` | Change due calculation and transaction commitment |
| 16 | Receipt Preview | `/pos/receipt/preview` | On-screen preview of receipt layout |
| 17 | Receipt Printing | `/pos/receipt/print` | ESC/POS thermal command stream to local printer |
| 18 | Hold Sale | `/pos/hold` | Park active cart to serve next customer |
| 19 | Suspended Sales | `/pos/suspended` | Table of all parked/held transactions |
| 20 | Resume Sale | `/pos/resume/:id` | Restore parked transaction to active cart |
| 21 | Refund Screen | `/pos/refund` | Return processing and cash/card refund voucher |
| 22 | Product Exchange | `/pos/exchange` | Return item and swap for alternative goods |
| 23 | Sales Return | `/pos/returns` | Process damaged/unwanted goods return |
| 24 | Cash In / Out | `/pos/cash-movement` | Record petty cash payouts or additional cash drops |
| 25 | Cash Drawer Management | `/pos/drawer` | Manual cash drawer kick trigger with audit log |
| 26 | Daily Cash Summary | `/pos/daily-summary` | End-of-Day (EOD) Z-Report showing totals |
| 27 | POS Shift Management | `/pos/shifts` | Shift logs, active cashiers, handover records |
| 28 | POS Transaction History| `/pos/transactions` | Filterable list of all completed counter sales |
| 29 | Cashier Performance | `/pos/cashier-reports`| Sales volume, transaction velocity, voids per cashier|
| 30 | POS Settings | `/pos/settings` | Printer config, barcode prefixes, tax defaults |

---

## 16. E-commerce Screens
- `Online Store Dashboard` (`/ecommerce`): Online orders, conversion funnel, revenue trends.
- `Store Settings` (`/ecommerce/settings`): Store currency, payment gateways, checkout rules.
- `Website Configuration` (`/ecommerce/config`): Domain mapping, SEO metadata, branding.
- `Product Catalogue` (`/ecommerce/catalog`): Digital storefront product catalog.
- `Product Listing` (`/ecommerce/products`): Web publish toggles, web-exclusive pricing.
- `Product Details` (`/ecommerce/products/:id`): Rich description, image carousel, web SEO.
- `Category Management` (`/ecommerce/categories`): Web navigation hierarchy and banner images.
- `Banner Management` (`/ecommerce/banners`): Homepage promotional hero sliders.
- `Homepage Builder` (`/ecommerce/homepage`): Visual block editor for storefront layout.
- `Shopping Cart` (`/ecommerce/cart`): Active customer shopping carts monitoring.
- `Checkout Management` (`/ecommerce/checkout`): Guest checkout settings, field requirements.
- `Online Order List` (`/ecommerce/orders`): Aggregated web and marketplace order table.
- `Order Details` (`/ecommerce/orders/:id`): Customer delivery address, payment status, items.
- `Order Fulfillment` (`/ecommerce/fulfillment`): Pick, pack, and courier booking pipeline.
- `Shipping Management` (`/ecommerce/shipping`): Shipping method rules (Express, Standard).
- `Delivery Zone` (`/ecommerce/zones`): Geographic shipping coverage areas.
- `Delivery Charges` (`/ecommerce/delivery-charges`): Weight-based and zone-based freight rules.
- `Payment Gateway Settings` (`/ecommerce/payment-gateways`): API credentials for Stripe, bKash, PayPal.
- `Online Payment Verification` (`/ecommerce/payments/verify`): Manual verification queue for bank transfers.
- `Return & Refund` (`/ecommerce/returns`): Customer return requests and refund approvals.
- `Customer Reviews` (`/ecommerce/reviews`): Review moderation and rating publishing.
- `Abandoned Cart` (`/ecommerce/abandoned-carts`): Unfinished checkouts and recovery email dispatcher.
- `Marketplace Integration` (`/ecommerce/marketplaces`): Connection status for Daraz, Amazon, Shopify.
- `Channel-wise Pricing` (`/ecommerce/channel-pricing`): Price overrides per marketplace channel.
- `E-commerce Reports` (`/reports/ecommerce`): Conversion rate, average order value (AOV), traffic.

---

## 17. HRM Screens
### 17.1 Employee Management Screens
- `HR Dashboard` (`/hrm`): Headcount, gender ratio, upcoming probation reviews, open jobs.
- `Employee List` (`/hrm/employees`): Filterable directory of all permanent, contract, intern staff.
- `Add Employee` (`/hrm/employees/create`): Comprehensive multi-step employee onboarding form.
- `Employee Details` (`/hrm/employees/:id`): Complete profile, job history, assets, documents.
- `Edit Employee` (`/hrm/employees/:id/edit`): Profile and employment information editor.
- `Employee Profile` (`/hrm/employees/:id/profile`): Personal, academic, and family information.
- `Personal Information` (`/hrm/employees/:id/personal`): DOB, national ID, passport, blood group.
- `Contact Information` (`/hrm/employees/:id/contact`): Addresses, phone numbers, emergency contacts.
- `Family Information` (`/hrm/employees/:id/family`): Spouse, children, and nominee declarations.
- `Educational Information` (`/hrm/employees/:id/education`): Academic degrees and certifications.
- `Work Experience` (`/hrm/employees/:id/experience`): Previous employment history and references.
- `Skills & Certifications` (`/hrm/employees/:id/skills`): Professional competencies matrix.
- `Employee Documents` (`/hrm/employees/:id/documents`): Secure document vault (PDF contracts, NID).
- `Employee Contract` (`/hrm/employees/:id/contract`): Active service contract and terms.
- `Employee Timeline` (`/hrm/employees/:id/timeline`): Promotions, transfers, warnings, increments.
- `Employee Transfer` (`/hrm/employees/transfer`): Inter-branch and department transfer workflow.
- `Promotion` (`/hrm/employees/promotions`): Grade upgrade and designation promotion record.
- `Resignation` (`/hrm/employees/resignations`): Resignation logging and notice period tracker.
- `Termination` (`/hrm/employees/terminations`): Disciplinary termination record and severance.
- `Employee Exit` (`/hrm/employees/exit`): Final clearance checklist (HR, IT, Admin, Finance).
- `Final Clearance` (`/hrm/employees/clearance`): Inter-departmental sign-off and dues clearance.
- `Organization Chart` (`/hrm/org-chart`): Visual employee hierarchy and reporting lines.

### 17.2 Recruitment & ATS Screens
- `Recruitment Dashboard` (`/hrm/recruitment`): Open requisitions, applicant funnel, time-to-hire.
- `Manpower Requisition` (`/hrm/recruitment/requisitions`): Departmental hiring requests.
- `Job Position List` (`/hrm/recruitment/positions`): Active job openings table.
- `Create Job Position` (`/hrm/recruitment/positions/create`): Job title, JD, requirements, salary band.
- `Job Details` (`/hrm/recruitment/positions/:id`): Publishing status, applicant counter, hiring team.
- `Job Posting` (`/hrm/recruitment/posting`): Publish to careers page, LinkedIn, job boards.
- `Applicant List` (`/hrm/recruitment/applicants`): All candidate resumes received.
- `Candidate Profile` (`/hrm/recruitment/applicants/:id`): Parsed resume, contact info, ratings.
- `Resume Viewer` (`/hrm/recruitment/applicants/:id/resume`): In-browser CV reader with annotations.
- `Candidate Screening` (`/hrm/recruitment/screening`): Shortlist, hold, or reject candidate workflow.
- `Interview Schedule` (`/hrm/recruitment/interviews`): Calendar scheduling with panel members.
- `Interview Panel` (`/hrm/recruitment/interview-panels`): Form evaluation panel and assign weights.
- `Interview Evaluation` (`/hrm/recruitment/evaluation`): Structured scorecards for interviewers.
- `Candidate Shortlisting` (`/hrm/recruitment/shortlist`): Final candidate selection for offer.
- `Offer Letter` (`/hrm/recruitment/offers`): Offer letter generator with compensation template.
- `Candidate Selection` (`/hrm/recruitment/hire`): Convert accepted candidate to new employee record.
- `Recruitment Reports` (`/reports/hrm/recruitment`): Sourcing channel effectiveness, conversion rates.

### 17.3 Onboarding & Offboarding Screens
- `Onboarding Dashboard` (`/hrm/onboarding`): New hire arrival checklist and progress bars.
- `Onboarding Checklist` (`/hrm/onboarding/checklists`): Standardized task lists for new joiners.
- `New Employee Onboarding` (`/hrm/onboarding/new`): Orientation and welcome schedule.
- `Document Collection` (`/hrm/onboarding/documents`): Tracking submission of mandatory certificates.
- `Asset Assignment` (`/hrm/onboarding/assets`): Requesting laptop, SIM, desk from IT/Admin.
- `Training Assignment` (`/hrm/onboarding/training`): Assigning initial compliance courses.
- `Probation Management` (`/hrm/probation`): Tracking employees under evaluation period.
- `Probation Review` (`/hrm/probation/review`): Formal review at 30, 60, 90 days for confirmation.
- `Offboarding Checklist` (`/hrm/offboarding/checklist`): Exit task list for departing employees.
- `Exit Interview` (`/hrm/offboarding/interview`): Exit questionnaire capturing departure feedback.

---

## 18. Attendance & Leave Screens
- `Attendance Dashboard` (`/attendance`): Today's attendance percentage, late arrivals, absentees.
- `Daily Attendance` (`/attendance/daily`): Date-filtered table of all employee check-in/out times.
- `Monthly Attendance` (`/attendance/monthly`): Monthly attendance calendar grid per employee.
- `Attendance Calendar` (`/attendance/calendar`): Departmental shift and attendance view.
- `Attendance Details` (`/attendance/details/:id`): All biometric punch timestamps for a day.
- `Check-in/Check-out Logs` (`/attendance/punches`): Raw punch log stream from all devices.
- `Manual Attendance` (`/attendance/manual`): Administrator entry for missed punches.
- `Attendance Correction` (`/attendance/corrections`): Regularization requests submitted by staff.
- `Attendance Approval` (`/attendance/approvals`): Supervisor approval for regularization requests.
- `Late Attendance` (`/attendance/late`): Filtered list of arrivals past the grace period.
- `Early Exit` (`/attendance/early-exit`): Departures before official shift conclusion.
- `Absent Employee` (`/attendance/absent`): Unannounced absenteeism tracking.
- `Overtime List` (`/attendance/overtime`): Extra hours logged eligible for compensation.
- `Overtime Approval` (`/attendance/overtime/approvals`): Manager verification of overtime hours.
- `Shift List` (`/attendance/shifts`): Master catalog of defined work shifts.
- `Create Shift` (`/attendance/shifts/create`): Set start time, end time, grace period, break times.
- `Shift Details` (`/attendance/shifts/:id`): Working hours specifications and rules.
- `Shift Assignment` (`/attendance/shifts/assign`): Assign shift rules to departments or employees.
- `Shift Roster` (`/attendance/rosters`): Monthly employee shift scheduling table.
- `Shift Calendar` (`/attendance/shift-calendar`): Visual roster calendar with shift colors.
- `Shift Swap Request` (`/attendance/shift-swap`): Peer-to-peer shift exchange request and approval.
- `Employee Leave List` (`/leave/records`): Master list of all submitted leave applications.
- `Leave Application` (`/leave/apply`): Form for employees to request time off with reason.
- `Apply for Leave` (`/leave/my-applications`): Personal leave application history.
- `Leave Approval` (`/leave/approvals`): Multi-tier manager approval queue.
- `Leave Balance` (`/leave/balances`): Current entitlement, taken, and remaining days per employee.
- `Leave Policy` (`/leave/policies`): Accrual rules, carry-over limits, encashment policies.
- `Leave Type Management` (`/leave/types`): Annual, Casual, Sick, Maternity, Compensatory types.
- `Holiday Calendar` (`/leave/holidays`): Public and corporate paid holiday schedule.
- `Geofence Configuration` (`/attendance/geofence`): Coordinate boundaries and radius for mobile punches.
- `Attendance Location` (`/attendance/locations`): Authorized offices and client sites.
- `Attendance Device Management` (`/attendance/devices`): Registered biometric terminals and IP sync.
- `Biometric Synchronization` (`/attendance/sync`): Manual sync trigger and device health status.
- `Employee GPS Attendance Map` (`/attendance/gps-map`): Geographic plot of mobile field punches.
- `Attendance Reports` (`/reports/attendance`): Monthly summaries formatted for payroll ingestion.

---

## 19. Payroll Screens
- `Payroll Dashboard` (`/payroll`): Total monthly payroll, tax deducted, disbursement status.
- `Salary Structure List` (`/payroll/structures`): Defined compensation models (Executive, Staff).
- `Create Salary Structure` (`/payroll/structures/create`): Configure earnings, allowances, deductions.
- `Employee Salary Assignment` (`/payroll/assign`): Assign compensation structure to an employee.
- `Salary Revision` (`/payroll/revisions`): Increment and salary adjustment history.
- `Salary Components` (`/payroll/components`): Master catalog of allowances and deductions.
- `Allowance Management` (`/payroll/allowances`): House rent, medical, conveyance, food allowances.
- `Deduction Management` (`/payroll/deductions`): Tax, PF, insurance, loan deduction formulas.
- `Bonus Management` (`/payroll/bonuses`): Performance bonuses and festival bonus calculations.
- `Overtime Calculation` (`/payroll/overtime`): Automated overtime payout calculation.
- `Payroll Period` (`/payroll/periods`): Monthly payroll processing cycles.
- `Payroll Preparation` (`/payroll/prepare`): Ingest attendance, leaves, and overtime data.
- `Payroll Calculation` (`/payroll/calculate`): Batch calculation of gross to net pay.
- `Payroll Preview` (`/payroll/preview`): Review calculated salary sheets before locking.
- `Payroll Approval` (`/payroll/approvals`): Finance and HR director sign-off workflow.
- `Payroll Processing` (`/payroll/process`): Final commitment of payroll and period locking.
- `Salary Disbursement` (`/payroll/disburse`): Bank and MFS disbursement dispatch.
- `Payment Batch` (`/payroll/batches`): Grouped disbursement batches for bank upload.
- `Payslip List` (`/payroll/payslips`): Master table of generated payslips.
- `Payslip Details` (`/payroll/payslips/:id`): High-fidelity payslip view and PDF print.
- `Employee Salary History` (`/payroll/history`): Historical compensation record per employee.
- `Advance Salary` (`/payroll/advances`): Salary advance requests and installment repayment schedules.
- `Employee Loan` (`/payroll/loans`): Corporate loans, interest rates, and monthly deductions.
- `Loan Installment` (`/payroll/loan-installments`): Repayment ledger and outstanding balances.
- `Provident Fund (PF)` (`/payroll/pf`): Employer and employee contribution tracking.
- `Gratuity Management` (`/payroll/gratuity`): Gratuity liability calculations and vesting rules.
- `Tax Deduction` (`/payroll/tax`): Employee income tax TDS calculations and certificates.
- `Final Salary Settlement` (`/payroll/settlement`): Exit dues, leave encashment, notice pay calculation.
- `Payroll Reports` (`/reports/payroll`): Bank advice report, tax statement, department salary cost.
- `Payroll Journal` (`/payroll/journal`): Automated double-entry GL journal for salary expenses.

---

## 20. Performance & Training Screens
### 20.1 Performance Management Screens
- `Performance Dashboard` (`/performance`): Review completion rates, top performers, score curves.
- `KPI List` (`/performance/kpis`): Master catalog of Key Performance Indicators.
- `Create KPI` (`/performance/kpis/create`): Define metric, target unit, measurement formula.
- `KRA Management` (`/performance/kra`): Key Result Areas assigned to job roles.
- `OKR Management` (`/performance/okrs`): Objectives and Key Results tracker.
- `Goal Management` (`/performance/goals`): Cascading corporate, team, and individual goals.
- `Employee Target` (`/performance/targets`): Periodic targets set for employees.
- `Appraisal Cycle` (`/performance/cycles`): Annual or quarterly review cycle configuration.
- `Self Assessment` (`/performance/self-assessment`): Employee self-evaluation form.
- `Manager Assessment` (`/performance/manager-assessment`): Supervisor evaluation and rating form.
- `Peer Review` (`/performance/peer-review`): 360-degree feedback from colleagues.
- `360-Degree Feedback` (`/performance/360-feedback`): Consolidated multi-rater feedback matrix.
- `Performance Review` (`/performance/reviews`): Master table of all active employee appraisals.
- `Performance Score` (`/performance/scores`): Calculated final weighted performance score.
- `Promotion Recommendation` (`/performance/promotions`): Candidates recommended for advancement.
- `Improvement Plan (PIP)` (`/performance/pip`): Performance Improvement Plans for struggling staff.
- `Employee Recognition` (`/performance/recognition`): Peer spot awards and company accolades.

### 20.2 Training & LMS Screens
- `Training Dashboard` (`/training`): Active training programs, attendance, budget utilization.
- `Training Course List` (`/training/courses`): Catalog of available internal and external courses.
- `Create Course` (`/training/courses/create`): Course syllabus, modules, learning objectives.
- `Training Calendar` (`/training/calendar`): Upcoming workshops and classroom sessions.
- `Trainer Management` (`/training/trainers`): Internal instructors and external training vendors.
- `Training Assignment` (`/training/assignments`): Enroll employees or departments into courses.
- `Learning Materials` (`/training/materials`): Upload video lessons, slide decks, and reading PDFs.
- `Online Quiz` (`/training/quizzes`): Knowledge check quizzes after learning modules.
- `Examination` (`/training/exams`): Formal certification assessments.
- `Training Assessment` (`/training/assessments`): Grading and scoring of participant submissions.
- `Certificates` (`/training/certificates`): Issued training completion certificates archive.
- `Training Feedback` (`/training/feedback`): Participant course evaluation and trainer rating.
- `Training Reports` (`/reports/training`): Skill progression, compliance training completion rates.

---

## 21. Project & Task Management Screens
- `Project Dashboard` (`/projects`): Active projects, milestone health, budget burn, resource workload.
- `Project List` (`/projects/list`): Master table of all internal and client projects.
- `Create Project` (`/projects/create`): Project initialization form (Code, Client, Budget, PM).
- `Project Details` (`/projects/:id`): Overview, milestone timeline, team members, budget status.
- `Edit Project` (`/projects/:id/edit`): Modify project scope, timeline, and allocation.
- `Project Overview` (`/projects/:id/overview`): Executive progress metrics and burndown charts.
- `Project Team` (`/projects/:id/team`): Member roles, assigned task counts, billing rates.
- `Project Milestones` (`/projects/:id/milestones`): Major deliverables, target dates, sign-offs.
- `Project Timeline` (`/projects/:id/timeline`): Visual chronological timeline of milestones.
- `Gantt Chart` (`/projects/:id/gantt`): Interactive Gantt chart showing task dependencies.
- `Kanban Board` (`/projects/:id/kanban`): Drag-and-drop task workflow board (To-Do, Doing, Review, Done).
- `Task List` (`/projects/:id/tasks`): Paginated table of all project tasks and subtasks.
- `Create Task` (`/projects/:id/tasks/create`): Task creation with estimated hours, priority, assignee.
- `Task Details` (`/projects/tasks/:taskId`): Task checklist, file attachments, comment thread.
- `Subtask Management` (`/projects/tasks/:taskId/subtasks`): Granular subtasks checklist.
- `Task Assignment` (`/projects/tasks/assign`): Workload allocation interface.
- `Task Calendar` (`/projects/calendar`): Calendar view of task deadlines.
- `Task Comments` (`/projects/tasks/:taskId/comments`): Discussion thread with @mentions.
- `Task Attachments` (`/projects/tasks/:taskId/attachments`): Design specs and deliverables repository.
- `Task Dependencies` (`/projects/tasks/dependencies`): Finish-to-Start and Start-to-Start relationships.
- `Sprint Management` (`/projects/:id/sprints`): Agile sprint planning, backlogs, velocity charts.
- `Workload Management` (`/projects/workload`): Resource capacity and allocation heatmaps.
- `Resource Allocation` (`/projects/resources`): Assigning staff across multiple concurrent projects.
- `Timesheet Management` (`/projects/timesheets`): Master log of employee hours logged on tasks.
- `Time Tracking` (`/projects/time-tracking`): Employee daily timesheet entry or live stopwatch.
- `Project Budget` (`/projects/:id/budget`): Allocated financial budget vs actual expenses.
- `Project Expenses` (`/projects/:id/expenses`): Direct costs logged against the project.
- `Project Billing` (`/projects/:id/billing`): Milestone invoices and Time & Materials billing runs.
- `Project Progress Report` (`/reports/projects/progress`): Milestone completion percentage, slip days.
- `Project Profitability` (`/reports/projects/profitability`): Revenue recognized vs labor/expense cost.

---

## 22. Manufacturing & Production Screens
- `Manufacturing Dashboard` (`/manufacturing`): Active work orders, OEE, downtime, scrap rates.
- `Product Engineering` (`/manufacturing/engineering`): Engineering specs and technical drawings.
- `Product Specification` (`/manufacturing/specs`): Tolerances, dimensions, material requirements.
- `Engineering Documents` (`/manufacturing/drawings`): CAD files, schematics, ECO revision history.
- `BOM List` (`/manufacturing/bom`): Master table of all active Bills of Materials.
- `Create BOM` (`/manufacturing/bom/create`): Multi-tier BOM builder with scrap percentages.
- `BOM Details` (`/manufacturing/bom/:id`): Raw material components, sub-assemblies, operations.
- `BOM Version Management` (`/manufacturing/bom/versions`): Revision history and version comparison.
- `Multi-level BOM` (`/manufacturing/bom/multi-level`): Tree view of complex nested assemblies.
- `Work Center List` (`/manufacturing/work-centers`): Factory floor production cells and work centers.
- `Machine Management` (`/manufacturing/machines`): Machinery master, operating specs, capacity.
- `Production Calendar` (`/manufacturing/calendar`): Factory operating shifts and planned maintenance.
- `Production Planning` (`/manufacturing/planning`): Master planning workspace.
- `Demand Forecast` (`/manufacturing/forecast`): Ingesting sales orders and historical demand.
- `Master Production Schedule (MPS)` (`/manufacturing/mps`): High-level finished goods manufacturing schedule.
- `MRP Calculation` (`/manufacturing/mrp`): Material Requirements Planning execution engine.
- `Material Requirement Report` (`/manufacturing/mrp/report`): Gross vs net raw material deficit.
- `Material Availability` (`/manufacturing/material-check`): Real-time store availability check before release.
- `Capacity Planning` (`/manufacturing/capacity`): Work center hours required vs available capacity.
- `Production Scheduling` (`/manufacturing/scheduling`): Finite capacity machine line scheduler.
- `Production Order List` (`/manufacturing/orders`): Master table of authorized production orders.
- `Create Production Order` (`/manufacturing/orders/create`): Order creation with target quantity and due date.
- `Production Order Details` (`/manufacturing/orders/:id`): Work order progress, materials issued, scrap.
- `Work Order` (`/manufacturing/work-orders`): Individual manufacturing work orders.
- `Job Card` (`/manufacturing/job-cards`): Shop floor routing cards for operators.
- `Job Assignment` (`/manufacturing/job-cards/assign`): Assigning jobs to specific machines and workers.
- `Raw Material Issue` (`/manufacturing/material-issue`): Store dispatch of raw materials to floor.
- `Material Consumption` (`/manufacturing/material-consumption`): Actual consumption logged vs standard BOM.
- `Production Reporting` (`/manufacturing/reporting`): Shift-end production completion logging.
- `WIP Management` (`/manufacturing/wip`): Work-in-Progress inventory tracking across operations.
- `Finished Goods Receipt` (`/manufacturing/fg-receipt`): Handover of completed goods to warehouse.
- `Scrap Recording` (`/manufacturing/scrap`): Scrap quantity, reason categorization, and cost write-off.
- `Rework Management` (`/manufacturing/rework`): Corrective rework job cards and material re-issue.
- `Machine Downtime` (`/manufacturing/downtime`): Breakdown, changeover, and idle time logging.
- `Production Costing` (`/manufacturing/costing`): Material, labor, machine, overhead absorption.
- `Manufacturing Variance` (`/reports/manufacturing/variance`): Standard vs actual production variance.
- `Production Reports` (`/reports/manufacturing`): Machine efficiency (OEE), labor productivity.

---

## 23. Quality Management Screens (QMS)
- `Quality Dashboard` (`/qms`): Inspection pass rates, open NCRs, CAPA closure velocity.
- `Quality Standards` (`/qms/standards`): Regulatory and corporate quality benchmarks.
- `Inspection Plan` (`/qms/plans`): Quality parameters, acceptable tolerances, checklists.
- `Quality Checklist` (`/qms/checklists`): Parameter checklists for inspectors.
- `Incoming Inspection` (`/qms/incoming`): Material inspection at goods receiving (GRN).
- `In-process Inspection` (`/qms/in-process`): Quality checks at shop floor work centers.
- `Final Inspection` (`/qms/final`): Pre-dispatch and finished goods quality verification.
- `Inspection Schedule` (`/qms/schedules`): Routine quality audit and sampling schedule.
- `Sampling Plan` (`/qms/sampling`): AQL-based statistical sampling rules.
- `Inspection Results` (`/qms/results`): Log of measured parameters vs specifications.
- `Defect Management` (`/qms/defects`): Master table of recorded non-conformances.
- `Defect Details` (`/qms/defects/:id`): Defect photographs, severity tier, source batch.
- `Non-conformance Report (NCR)` (`/qms/ncr`): Formal NCR documentation with quarantine hold.
- `NCR Approval` (`/qms/ncr/approvals`): Quality manager disposition (Rework, Scrap, Concession).
- `Root Cause Analysis` (`/qms/rca`): 5-Whys and Fishbone root cause documentation.
- `Corrective Action` (`/qms/corrective`): Corrective action plan and target deadline.
- `Preventive Action` (`/qms/preventive`): Systemic preventative modifications.
- `CAPA Management` (`/qms/capa`): Unified CAPA tracking board through verification.
- `Quality Audit` (`/qms/audits`): Internal quality audits and findings tracking.
- `Quality Documents` (`/qms/documents`): Standard Operating Procedures (SOPs) repository.
- `Quality Certificates` (`/qms/certificates`): Certificate of Analysis (COA) generation.
- `Product Recall` (`/qms/recalls`): Controlled product recall workflow tracing affected lots.
- `Quality Analytics` (`/qms/analytics`): Pareto defect analysis and defect trends over time.
- `Quality Reports` (`/reports/qms`): Supplier quality rating, first-pass yield reports.

---

## 24. Maintenance & Facility Screens
- `Maintenance Dashboard` (`/maintenance`): Equipment uptime, open work orders, PM compliance rate.
- `Equipment List` (`/maintenance/equipment`): Master machinery and asset registry.
- `Equipment Details` (`/maintenance/equipment/:id`): Specs, maintenance logs, runtime hours, parts.
- `Equipment Registration` (`/maintenance/equipment/create`): Add new machinery to maintenance system.
- `Maintenance Schedule` (`/maintenance/schedules`): Preventive maintenance calendar.
- `Preventive Maintenance` (`/maintenance/preventive`): Time-based and runtime-based PM rules.
- `Corrective Maintenance` (`/maintenance/corrective`): Repairs triggered by operator defect reports.
- `Predictive Maintenance` (`/maintenance/predictive`): Sensor thresholds (vibration, heat) triggers.
- `Maintenance Request` (`/maintenance/requests`): Floor operator breakdown ticket submission.
- `Maintenance Approval` (`/maintenance/approvals`): Manager authorization for major repairs.
- `Work Order List` (`/maintenance/work-orders`): Active maintenance jobs table.
- `Create Maintenance Work Order` (`/maintenance/work-orders/create`): Work order assignment.
- `Technician Assignment` (`/maintenance/work-orders/assign`): Assign work orders to technicians.
- `Spare Parts Request` (`/maintenance/spare-parts/request`): Requisition spare parts from inventory.
- `Maintenance Checklist` (`/maintenance/checklists`): Service steps and safety procedures.
- `Equipment Inspection` (`/maintenance/inspections`): Post-service inspection and operational sign-off.
- `Breakdown History` (`/maintenance/breakdowns`): Historical log of all machinery failures.
- `Downtime Tracking` (`/maintenance/downtime`): MTBF, MTTR, and total hours lost.
- `Maintenance Cost` (`/maintenance/costs`): Spare parts expenditure and technician labor cost.
- `Service Contract` (`/maintenance/contracts`): External vendor AMC contracts and warranties.
- `Facility Management` (`/facility`): Office buildings, warehouses, and grounds directory.
- `Building Management` (`/facility/buildings`): Building profiles and structural maintenance.
- `Floor Management` (`/facility/floors`): Floor plans and department zone mapping.
- `Room Management` (`/facility/rooms`): Meeting rooms and specialized facility allocations.
- `Utility Management` (`/facility/utilities`): Electricity, water, generator fuel tracking.
- `Facility Complaint` (`/facility/complaints`): Janitorial and facility repair request desk.
- `Facility Reports` (`/reports/facility`): Utility consumption costs, space utilization.

---

## 25. Asset & IT Asset Screens
- `Asset Dashboard` (`/assets`): Total asset value, allocation breakdown, expiring warranties.
- `Asset List` (`/assets/list`): Master directory of physical and IT assets.
- `Create Asset` (`/assets/create`): Asset registration form with tag and specs.
- `Asset Details` (`/assets/:id`): Location, current custodian, maintenance history, value.
- `Asset Categories` (`/assets/categories`): Hardware, vehicles, furniture, IT equipment.
- `Asset Tag Management` (`/assets/tags`): Barcode and QR code asset label printing.
- `Asset Barcode/QR` (`/assets/scanner`): Handheld scan to view instant asset card.
- `Asset Allocation` (`/assets/allocations`): Assigning assets to staff or departments.
- `Employee Asset Assignment` (`/assets/employee-assets`): View all assets held by an employee.
- `Asset Return` (`/assets/returns`): Formal return processing and condition inspection.
- `Asset Transfer` (`/assets/transfers`): Relocating assets between offices.
- `Asset Audit` (`/assets/audits`): Physical verification and missing asset reconciliation.
- `Asset Condition` (`/assets/condition`): Condition ratings (New, Good, Fair, Damaged).
- `Asset Warranty` (`/assets/warranties`): Warranty registration and claim history.
- `Asset Maintenance History` (`/assets/:id/maintenance`): Complete servicing and repair history.
- `IT Equipment Management` (`/assets/it`): Specialized IT hardware registry.
- `Computer & Laptop Management` (`/assets/it/computers`): Hardware specs, RAM, CPU, OS details.
- `Printer Management` (`/assets/it/printers`): Network printers, toner usage, IP addresses.
- `Network Device Management` (`/assets/it/network`): Routers, switches, access points, firewalls.
- `Software License Management` (`/assets/it/licenses`): Seats, license keys, renewal dates.
- `License Expiry` (`/assets/it/license-expiry`): Advance warning alerts for software renewals.
- `Asset Disposal` (`/assets/disposal`): Scrapping, selling, or donating obsolete equipment.
- `Asset Depreciation` (`/assets/depreciation`): Depreciation value curves and salvage values.
- `Asset Reports` (`/reports/assets`): Asset register, lost assets report, allocation audit.

---

## 26. Logistics & Fleet Management Screens
- `Logistics Dashboard` (`/logistics`): Active trips, delivery fulfillment rates, fleet fuel cost.
- `Transport Request` (`/logistics/requests`): Internal requisition for cargo movement.
- `Shipment List` (`/logistics/shipments`): Consolidated shipments table.
- `Create Shipment` (`/logistics/shipments/create`): Assign delivery orders to vehicle route.
- `Shipment Details` (`/logistics/shipments/:id`): Route map, cargo list, assigned driver.
- `Transporter List` (`/logistics/transporters`): 3PL shipping vendors directory.
- `Carrier Management` (`/logistics/carriers`): Freight rates and service contract terms.
- `Route Management` (`/logistics/routes`): Standard shipping routes, stops, transit times.
- `Vehicle List` (`/logistics/vehicles`): Master fleet register (Trucks, Vans, Bikes).
- `Vehicle Details` (`/logistics/vehicles/:id`): Capacity, mileage, maintenance status, documents.
- `Vehicle Registration` (`/logistics/vehicles/create`): Add new vehicle with plate and engine number.
- `Driver List` (`/logistics/drivers`): Driver profiles, licensing, contact info.
- `Driver Details` (`/logistics/drivers/:id`): License category, expiration dates, safety history.
- `Driver Assignment` (`/logistics/drivers/assign`): Assigning driver to vehicle and delivery route.
- `Trip Management` (`/logistics/trips`): Active and historical transit journeys.
- `Trip Details` (`/logistics/trips/:id`): Departure time, arrival time, delivery checkpoints.
- `GPS Tracking Map` (`/logistics/tracking`): Live map plotting real-time vehicle coordinates.
- `Delivery Scheduling` (`/logistics/schedules`): Outbound delivery departure calendar.
- `Delivery Tracking` (`/logistics/delivery-tracking`): Order-level delivery progress for customer care.
- `Proof of Delivery (POD)` (`/logistics/pod`): Signature and parcel drop-off verification.
- `Fuel Management` (`/logistics/fuel`): Fuel purchases, card logs, and km/liter efficiency.
- `Vehicle Maintenance` (`/logistics/maintenance`): Servicing, oil change, and tire replacements.
- `Insurance Management` (`/logistics/insurance`): Vehicle insurance policies and renewal alerts.
- `License Expiry` (`/logistics/license-expiry`): Driver license and vehicle fitness expiration.
- `Accident/Incident Records` (`/logistics/incidents`): Collision, fine, and breakdown incident reports.
- `Fleet Expense` (`/logistics/expenses`): Tolls, fuel, driver allowances, maintenance totals.
- `Fleet Performance Reports` (`/reports/logistics`): Cost per kilometer, on-time delivery rate.

---

## 27. Customer Support & Service Screens
- `Support Dashboard` (`/support`): Open tickets, SLA compliance rate, average resolution time.
- `Ticket List` (`/support/tickets`): Master table of customer help desk tickets.
- `Create Ticket` (`/support/tickets/create`): New ticket creation on behalf of customer.
- `Ticket Details` (`/support/tickets/:id`): Customer timeline, message thread, internal notes.
- `Ticket Assignment` (`/support/tickets/assign`): Routing tickets to agents or departments.
- `Ticket Priority` (`/support/tickets/priority`): Severity configuration (Low, Normal, High, Urgent).
- `Ticket Escalation` (`/support/tickets/escalations`): Escalation rules for breached SLA deadlines.
- `Ticket SLA` (`/support/sla`): SLA definitions for response and resolution times.
- `Ticket Resolution` (`/support/tickets/:id/resolve`): Record resolution summary and close ticket.
- `Customer Support Portal` (`/portal/support`): Customer-facing ticket submission and tracking.
- `Live Chat` (`/support/chat`): Real-time chat console for customer service reps.
- `FAQ Management` (`/support/faq`): Public and internal Frequently Asked Questions editor.
- `Knowledge Base` (`/support/kb`): Troubleshooting articles and customer guides.
- `Customer Complaint` (`/support/complaints`): Formal grievance logging and escalation.
- `Service Request` (`/support/service-requests`): Post-sales maintenance or service calls.
- `Warranty Claim` (`/support/warranty-claims`): Validating warranty coverage against serials.
- `Repair Request` (`/support/repairs`): Workshop repair job cards for customer products.
- `Field Service Jobs` (`/support/field-service`): On-site customer dispatch queue.
- `Technician Schedule` (`/support/technicians`): Visual calendar of field technician appointments.
- `Service Work Order` (`/support/work-orders`): Field job details, tasks, customer sign-off.
- `Spare Parts Usage` (`/support/spare-parts`): Spare parts consumed during field repair.
- `Service Contract` (`/support/contracts`): Customer Annual Maintenance Contracts (AMC).
- `Service Invoice` (`/support/invoices`): Billing customer for out-of-warranty labor and parts.
- `Customer Satisfaction` (`/support/csat`): Post-ticket CSAT and survey ratings.
- `Support Reports` (`/reports/support`): Ticket volume by category, first-contact resolution rate.

---

## 28. Contract & Legal Management Screens
- `Contract Dashboard` (`/contracts`): Active contracts, financial values, upcoming renewals.
- `Contract List` (`/contracts/list`): Master register of legal agreements.
- `Create Contract` (`/contracts/create`): Contract creation form with party details and values.
- `Contract Details` (`/contracts/:id`): Milestones, obligations, PDF documents, signatures.
- `Edit Contract` (`/contracts/:id/edit`): Modify draft contract terms and milestones.
- `Contract Template` (`/contracts/templates`): Standard legal clause and agreement templates.
- `Contract Category` (`/contracts/categories`): Customer, Vendor, Employee, Lease agreements.
- `Customer Contracts` (`/contracts/customers`): Sales agreements and service SLAs.
- `Supplier Contracts` (`/contracts/suppliers`): Procurement contracts, rate cards, and NDAs.
- `Employee Contracts` (`/contracts/employees`): Employment contracts and non-compete agreements.
- `Service Contracts` (`/contracts/services`): Maintenance and third-party service agreements.
- `Rental Agreements` (`/contracts/rentals`): Office and warehouse lease contracts.
- `Contract Approval` (`/contracts/approvals`): Legal counsel and management sign-off queue.
- `Contract Version History` (`/contracts/:id/versions`): Redline revisions and version comparison.
- `E-signature` (`/contracts/:id/sign`): Integrated digital signature signing console.
- `Contract Obligation` (`/contracts/obligations`): Tracking contractual deliverables and penalties.
- `Contract Renewal` (`/contracts/renewals`): Managing renewals and renegotiations.
- `Contract Expiry` (`/contracts/expiry`): Advance warning alerts for contracts nearing expiration.
- `Legal Case List` (`/contracts/litigation`): Corporate lawsuits and regulatory legal disputes.
- `Legal Case Details` (`/contracts/litigation/:id`): External counsel, hearing dates, case files.
- `Legal Documents` (`/contracts/documents`): Central archive of statutory deeds and trade licenses.
- `Legal Reports` (`/reports/contracts`): Contract commitments, expiry schedule, legal spend.

---

## 29. Document Management Screens (DMS)
- `Document Dashboard` (`/dms`): Total storage used, recent uploads, pending approvals.
- `Document Library` (`/dms/library`): Central enterprise folder and document browser.
- `Folder List` (`/dms/folders`): Hierarchical directory structure navigation.
- `Create Folder` (`/dms/folders/create`): New folder creation with access permissions.
- `Upload Document` (`/dms/upload`): Multi-file drag-and-drop upload with metadata tagging.
- `Document Preview` (`/dms/preview/:id`): In-browser preview of PDF, DOCX, XLSX, and images.
- `Document Details` (`/dms/documents/:id`): Metadata, access rights, version history, tags.
- `Document Edit` (`/dms/documents/:id/edit`): Update file title, category, and metadata.
- `Document Version History` (`/dms/documents/:id/versions`): View and restore past file revisions.
- `Document Approval` (`/dms/approvals`): Document publication review workflow.
- `Document Sharing` (`/dms/share`): Generate internal and secure expiring external share links.
- `Shared Documents` (`/dms/shared-with-me`): Documents shared across departments.
- `Document Access Control` (`/dms/permissions`): Granular read, write, download, print permissions.
- `Document Search` (`/dms/search`): Full-text and OCR search across document contents.
- `Document Classification` (`/dms/categories`): Confidentiality classification (Public, Secret).
- `Document Tag Management` (`/dms/tags`): Manage taxonomy and document search tags.
- `Document Archive` (`/dms/archive`): Historical and archived document vault.
- `Document Retention` (`/dms/retention`): Compliance-driven retention schedules and purge rules.
- `Document Expiry` (`/dms/expiry`): Alerts for expiring agreements and licenses.
- `Document Audit History` (`/dms/audit`): Complete audit of who viewed, printed, downloaded files.

---

## 30. Reports & Business Intelligence Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Reports Dashboard | `/reports` | Central directory of all analytical reports |
| 2 | All Reports | `/reports/all` | Searchable catalog of standard and custom reports |
| 3 | Financial Reports | `/reports/finance` | Income statement, balance sheet, trial balance |
| 4 | Sales Reports | `/reports/sales` | Revenue trends, sales by customer, margin reports |
| 5 | Purchase Reports | `/reports/purchase` | Spend analysis, vendor performance, PPV |
| 6 | Inventory Reports | `/reports/inventory` | Stock ledger, valuation, aging, dead stock |
| 7 | Warehouse Reports | `/reports/warehouse` | Inbound/outbound throughput, picking efficiency |
| 8 | CRM Reports | `/reports/crm` | Lead conversion rates, pipeline velocity, CLV |
| 9 | Marketing Reports | `/reports/marketing` | Campaign ROI, acquisition costs, conversion |
| 10 | HR Reports | `/reports/hr` | Headcount demographics, attrition, recruitment |
| 11 | Attendance Reports | `/reports/attendance` | Monthly attendance summaries, overtime audits |
| 12 | Payroll Reports | `/reports/payroll` | Salary register, tax statements, bank transfer files |
| 13 | Production Reports | `/reports/production` | OEE, machine utilization, scrap and yield |
| 14 | Quality Reports | `/reports/quality` | First-pass yield, defect Pareto charts, CAPA status |
| 15 | Maintenance Reports | `/reports/maintenance` | MTBF, MTTR, machinery downtime, spare parts cost |
| 16 | Project Reports | `/reports/projects` | Milestone progress, budget burn, timesheets |
| 17 | Customer Reports | `/reports/customers` | Top accounts, credit utilization, payment history |
| 18 | Supplier Reports | `/reports/suppliers` | On-time delivery rates, quality compliance |
| 19 | Branch Reports | `/reports/branches` | Inter-branch comparative performance and P&L |
| 20 | Department Reports | `/reports/departments` | Departmental budget vs actuals expenditure |
| 21 | Employee Performance | `/reports/employees` | Appraisal scores, KPI achievements, productivity |
| 22 | Custom Report Builder | `/reports/builder` | Visual wizard to build custom SQL/entity reports |
| 23 | Report Designer | `/reports/designer` | Layout designer for printable and PDF reports |
| 24 | Pivot Table Builder | `/reports/pivot` | Interactive multi-dimensional pivot table explorer |
| 25 | Analytics Explorer | `/reports/explorer` | Ad-hoc slice-and-dice data query interface |
| 26 | KPI Management | `/reports/kpis` | Define enterprise KPI formulas and target bounds |
| 27 | Forecasting Dashboard | `/reports/forecasting` | Statistical predictions for sales, demand, cash |
| 28 | Saved Reports | `/reports/saved` | User-saved custom report configurations |
| 29 | Scheduled Reports | `/reports/scheduled` | Automated email dispatch configurations |
| 30 | Report Export History | `/reports/exports` | Audit log of exported PDF and Excel files |

---

## 31. Workflow & Approval Screens
- `Workflow Dashboard` (`/workflows`): Active workflows, pending approvals, bottlenecks.
- `Workflow List` (`/workflows/list`): Master table of configured business workflows.
- `Create Workflow` (`/workflows/create`): Initialize a new automated workflow definition.
- `Workflow Builder` (`/workflows/builder`): Visual drag-and-drop canvas for nodes and logic.
- `Workflow Details` (`/workflows/:id`): Version, triggers, steps, and active execution count.
- `Workflow Edit` (`/workflows/:id/edit`): Modify nodes, transitions, and approver pools.
- `Workflow Templates` (`/workflows/templates`): Pre-built workflow patterns library.
- `Workflow Conditions` (`/workflows/conditions`): Rule builder for IF/ELSE and AND/OR branches.
- `Workflow Triggers` (`/workflows/triggers`): Event listeners triggering automation.
- `Approval Matrix` (`/workflows/matrix`): Multi-tier authorization matrix by spend/dept.
- `Approval Rules` (`/workflows/rules`): Delegation, auto-approval, and timeout thresholds.
- `Pending Approvals` (`/approvals/pending`): Actionable queue of requests awaiting user approval.
- `My Approvals` (`/approvals/my-requests`): Status of requests submitted by current user.
- `Assigned Approvals` (`/approvals/assigned`): Requests assigned to current user's role pool.
- `Approved Requests` (`/approvals/approved`): Historical log of approved items.
- `Rejected Requests` (`/approvals/rejected`): Historical log of rejected items with reasons.
- `Returned Requests` (`/approvals/returned`): Requests sent back for revision.
- `Approval Details` (`/approvals/:id`): Voucher details, document diff, approve/reject buttons.
- `Delegated Approvals` (`/approvals/delegation`): Temporary out-of-office approver reassignment.
- `Escalation Management` (`/workflows/escalations`): SLA breach escalation routing.
- `Workflow History` (`/workflows/history`): Audit trail of step transitions on an entity.
- `Workflow Execution Logs` (`/workflows/logs`): Technical execution telemetry and debug traces.
- `Automation Rules` (`/automation/rules`): Simple event-action business rules.
- `Automation Builder` (`/automation/builder`): Quick rule builder (When X happens, do Y).
- `Scheduled Automation` (`/automation/scheduled`): Cron-scheduled background tasks.
- `Failed Automation Jobs` (`/automation/failed`): Error queue with manual retry triggers.

---

## 32. Communication & Collaboration Screens
- `Communication Dashboard` (`/chat`): Overview of conversations, announcements, meetings.
- `Internal Chat` (`/chat/messages`): Unified chat application interface.
- `One-to-One Chat` (`/chat/direct`): Direct messaging with colleagues.
- `Group Chat` (`/chat/groups`): Team and project messaging channels.
- `Department Channels` (`/chat/departments`): Department-wide broadcast and discussion rooms.
- `Branch Channels` (`/chat/branches`): Location-specific communication channels.
- `Project Channels` (`/chat/projects`): Dedicated project discussion and file feeds.
- `Employee Directory` (`/chat/directory`): Searchable corporate employee contact list.
- `User Profile` (`/chat/users/:id`): Presence status, contact info, job title.
- `Announcements` (`/communications/announcements`): Official company-wide broadcasts.
- `Notice Board` (`/communications/notices`): Digital notice board with acknowledgement tracking.
- `Company News` (`/communications/news`): Corporate blog and milestone articles.
- `Discussion Forum` (`/communications/forums`): Knowledge sharing and Q&A boards.
- `Meeting List` (`/meetings`): Scheduled video and conference room meetings.
- `Create Meeting` (`/meetings/create`): Schedule meeting, invite participants, set room.
- `Meeting Details` (`/meetings/:id`): Agenda, video join button, participant status.
- `Meeting Calendar` (`/meetings/calendar`): Visual calendar of corporate meetings.
- `Meeting Minutes` (`/meetings/:id/minutes`): Record official discussion notes and action items.
- `Activity Feed` (`/communications/feed`): Real-time social feed of corporate milestones.
- `Shared Files` (`/communications/files`): Media and documents exchanged in chat.
- `Team Collaboration` (`/communications/teams`): Workspaces for cross-functional initiatives.
- `Message Search` (`/chat/search`): Full-text search across all messages and shared files.

---

## 33. Notification Screens
- `Notification Center` (`/notifications`): Central inbox for all system notifications.
- `All Notifications` (`/notifications/all`): Paginated table of historical alerts.
- `Unread Notifications` (`/notifications/unread`): Filtered queue of pending unread items.
- `Notification Details` (`/notifications/:id`): Detailed alert message with direct action link.
- `Notification Preferences` (`/notifications/preferences`): Toggle channels (Email, SMS, Push, In-app).
- `Notification Templates` (`/notifications/templates`): Message templates with dynamic placeholders.
- `Email Notifications` (`/notifications/email-logs`): History of transactional emails dispatched.
- `SMS Notifications` (`/notifications/sms-logs`): History of SMS alerts sent with delivery status.
- `Push Notifications` (`/notifications/push-logs`): Mobile and web push notification telemetry.
- `In-app Notification Settings` (`/notifications/settings`): Alert sounds, popup durations.
- `Notification Logs` (`/notifications/logs`): Complete delivery audit trail.
- `Failed Notification Logs` (`/notifications/failed`): Delivery failures with retry options.
- `Notification Scheduling` (`/notifications/scheduled`): Timed future broadcast notices.
- `Notification Rules` (`/notifications/rules`): Event-driven alert subscription rules.
- `Alert Management` (`/notifications/alerts`): Critical system and security broadcast alerts.

---

## 34. Calendar & Scheduling Screens
- `Calendar Dashboard` (`/calendar`): Consolidated multi-layer corporate calendar.
- `Company Calendar` (`/calendar/company`): Corporate events, board meetings, general holidays.
- `Branch Calendar` (`/calendar/branch`): Local office events and maintenance closures.
- `Department Calendar` (`/calendar/department`): Department meetings, deliverables, reviews.
- `Employee Calendar` (`/calendar/personal`): Personal tasks, scheduled shifts, approved leaves.
- `Task Calendar` (`/calendar/tasks`): Deadlines and milestones plotted on calendar.
- `Project Calendar` (`/calendar/projects`): Multi-project delivery roadmap calendar.
- `Leave Calendar` (`/calendar/leave`): Team absence calendar preventing understaffing.
- `Shift Calendar` (`/calendar/shifts`): Shift rosters and rotation schedules.
- `Holiday Calendar` (`/calendar/holidays`): Official paid public holidays master.
- `Meeting Calendar` (`/calendar/meetings`): Video conferences and client meetings schedule.
- `Event Calendar` (`/calendar/events`): Corporate seminars, town halls, training sessions.
- `Resource Booking` (`/calendar/resources`): Reserve conference rooms, vehicles, projectors.
- `Room Booking` (`/calendar/rooms`): Conference and meeting room reservation interface.
- `Vehicle Booking` (`/calendar/vehicles`): Pool vehicle reservations for company errands.
- `Event Creation` (`/calendar/events/create`): New event form with recurring options.
- `Recurring Events` (`/calendar/recurring`): Daily, weekly, monthly event rules.
- `Calendar Settings` (`/calendar/settings`): Default view, start of week, external iCal sync.

---

## 35. Risk, Audit & Compliance Screens
- `Risk Dashboard` (`/governance/risk`): Risk heatmap, top threat scores, mitigation progress.
- `Risk Register` (`/governance/risk/register`): Master catalog of identified enterprise risks.
- `Create Risk` (`/governance/risk/create`): Record risk event, probability, impact score.
- `Risk Details` (`/governance/risk/:id`): Risk evaluation, assigned risk owner, history.
- `Risk Assessment` (`/governance/risk/assessment`): Periodic re-evaluation of likelihood and impact.
- `Risk Matrix` (`/governance/risk/matrix`): 5x5 visual probability vs impact matrix.
- `Mitigation Plan` (`/governance/risk/mitigation`): Action plans to reduce risk exposure.
- `Incident Management` (`/governance/incidents`): Operational, physical, and security incidents.
- `Incident Reporting` (`/governance/incidents/create`): Log security breach, accident, or fraud.
- `Incident Investigation` (`/governance/incidents/:id/investigate`): Root cause findings and evidence.
- `Audit Dashboard` (`/governance/audit`): System activity volume, sensitive data access trends.
- `Audit Logs` (`/governance/audit/logs`): Master searchable database of all entity mutations.
- `User Activity Logs` (`/governance/audit/users`): Navigation, view, and login activity trail.
- `Transaction Audit` (`/governance/audit/transactions`): Traceability of financial and operational entries.
- `Financial Audit` (`/governance/audit/finance`): Journal entries, adjustments, and reversal history.
- `Data Change History` (`/governance/audit/diffs`): Side-by-side Before/After JSON diff inspector.
- `Compliance Dashboard` (`/governance/compliance`): Framework compliance scores (ISO, GDPR, SOC 2).
- `Compliance Requirements` (`/governance/compliance/requirements`): Legal and regulatory clauses.
- `Compliance Checklist` (`/governance/compliance/checklist`): Periodic operational compliance checklist.
- `Compliance Calendar` (`/governance/compliance/calendar`): Mandatory statutory filing deadlines.
- `Policy Management` (`/governance/policies`): Corporate policies with employee sign-off logs.
- `Internal Audit` (`/governance/audits/internal`): Internal department audits and findings.
- `External Audit Records` (`/governance/audits/external`): Auditor evidence bundles and sign-offs.
- `Non-compliance Tracking` (`/governance/non-compliance`): Breaches, remedial tasks, target dates.
- `Audit Reports` (`/reports/audit`): Formal audit evidence packages for external regulators.

---

## 36. Integration & API Screens
- `Integration Dashboard` (`/integrations`): API throughput, error rates, webhook delivery health.
- `Integration Marketplace` (`/integrations/marketplace`): Catalog of pre-built connectors.
- `Connected Applications` (`/integrations/connected`): Active external software links.
- `Available Integrations` (`/integrations/available`): Connectors ready for configuration.
- `Add Integration` (`/integrations/add`): Setup wizard for third-party connector.
- `Integration Details` (`/integrations/:id`): Connection status, sync frequency, auth credentials.
- `Integration Settings` (`/integrations/:id/settings`): Field mappings and sync directions.
- `API Dashboard` (`/integrations/api`): Request volume, latency percentiles, status codes.
- `API Key Management` (`/integrations/api/keys`): Issue and revoke scoped developer API keys.
- `Create API Key` (`/integrations/api/keys/create`): Set key name, allowed scopes, expiration.
- `API Permissions` (`/integrations/api/permissions`): Granular endpoint scopes per API key.
- `OAuth Applications` (`/integrations/oauth`): Registered client apps using OAuth 2.0 flows.
- `API Documentation` (`/integrations/docs`): Interactive Swagger/OpenAPI documentation.
- `API Logs` (`/integrations/api/logs`): Request and response payload logs with latency.
- `API Usage Analytics` (`/integrations/api/analytics`): Consumption by client, endpoint, and tier.
- `Webhook List` (`/integrations/webhooks`): Registered outbound webhook subscribers.
- `Create Webhook` (`/integrations/webhooks/create`): Register endpoint URL and subscribe to events.
- `Webhook Details` (`/integrations/webhooks/:id`): Delivery history, signing secret, failure rate.
- `Webhook Events` (`/integrations/webhooks/events`): Catalog of available domain events.
- `Webhook Delivery Logs` (`/integrations/webhooks/logs`): Delivery attempts, response codes, retries.
- `Failed Integration Jobs` (`/integrations/failed`): Stuck sync transactions with replay button.
- `Integration Sync History` (`/integrations/sync-history`): Chronological log of external sync runs.
- `Data Import` (`/integrations/import`): Central CSV/Excel bulk data import center.
- `Data Export` (`/integrations/export`): Central bulk data export center.
- `Import Mapping` (`/integrations/import/map`): Column mapping interface for spreadsheets.
- `Import Validation` (`/integrations/import/validate`): Pre-commit error scanning and feedback.
- `Import Error Report` (`/integrations/import/errors`): Downloadable report of failed rows.
- `Migration History` (`/integrations/migration-history`): Audit of historical data migration jobs.

---

## 37. AI Assistant Screens
- `AI Dashboard` (`/ai`): AI query volume, document OCR throughput, token usage.
- `AI Chat Assistant` (`/ai/chat`): Conversational natural-language ERP assistant.
- `Business Query Assistant` (`/ai/query`): Natural-language questions translated to safe DB queries.
- `Report Summary` (`/ai/summaries`): AI-generated bullet summaries of complex reports.
- `Business Insights` (`/ai/insights`): Automated recommendations for margin and cost efficiency.
- `Predictive Analytics` (`/ai/predictions`): Machine-learning projections for business KPIs.
- `Sales Forecasting` (`/ai/forecast/sales`): Predictive sales trajectory models.
- `Inventory Forecasting` (`/ai/forecast/inventory`): Stock depletion curves and reorder points.
- `Demand Prediction` (`/ai/forecast/demand`): Seasonal demand spike predictions.
- `Cash Flow Prediction` (`/ai/forecast/cash`): Projected cash balances based on open AR/AP.
- `Document AI / OCR` (`/ai/ocr`): Intelligent data extraction from uploaded scans.
- `Invoice Extraction` (`/ai/ocr/invoices`): Scan vendor bill and map line items to PO.
- `Expense Receipt Extraction` (`/ai/ocr/receipts`): Mobile receipt scan for expense claim.
- `Anomaly Detection` (`/ai/anomalies`): Unusual transactions, duplicate invoices, price spikes.
- `AI Provider Settings` (`/ai/settings`): Configure OpenAI, Anthropic, Gemini, or local LLM.
- `API Key Settings` (`/ai/settings/keys`): Encrypted LLM provider API credentials.
- `AI Model Configuration` (`/ai/settings/models`): Temperature, max tokens, context window.
- `Prompt Management` (`/ai/prompts`): System prompts and fine-tuned instruction templates.
- `AI Usage Analytics` (`/ai/analytics`): Token consumption by department and model.
- `AI Cost Monitoring` (`/ai/costs`): Monetary cost tracking against monthly AI budget.
- `AI Audit Logs` (`/ai/audit`): Log of all user prompts, AI responses, and human approvals.
- `AI Permissions` (`/ai/permissions`): Restrict sensitive financial fields from AI queries.

---

## 38. System Settings Screens
- `General Settings` (`/settings/general`): App name, default timezone, date format.
- `Company Settings` (`/settings/company`): Corporate profiles, fiscal periods, legal entities.
- `Branch Settings` (`/settings/branches`): Location settings, local currency, tax overrides.
- `User Settings` (`/settings/users`): Account preferences, notification defaults.
- `Role Settings` (`/settings/roles`): Role creation and permission matrix management.
- `Permission Settings` (`/settings/permissions`): System capability definitions and policies.
- `Language Settings` (`/settings/languages`): Active language packs (English, Bangla, Arabic).
- `Localization Settings` (`/settings/localization`): Number formats, currency symbols, addresses.
- `Currency Settings` (`/settings/currencies`): Base currency, multi-currency exchange rates.
- `Time Zone Settings` (`/settings/timezones`): Regional timezone mappings.
- `Date & Time Settings` (`/settings/datetime`): Standard formatting tokens across UI and reports.
- `Theme Settings` (`/settings/theme`): Light/dark mode defaults, primary palette tokens.
- `Branding Settings` (`/settings/branding`): Logos, favicon, email header graphics.
- `Email Configuration` (`/settings/email`): SMTP credentials, MailKit pool, test email tool.
- `SMS Configuration` (`/settings/sms`): SMS gateway API credentials and sender ID.
- `Push Notification Settings` (`/settings/push`): Firebase Cloud Messaging (FCM) credentials.
- `Payment Gateway Settings` (`/settings/payments`): Stripe, bKash, SSLCommerz keys.
- `Tax Settings` (`/settings/tax`): Tax rules, VAT rates, withholding slabs.
- `Accounting Settings` (`/settings/accounting`): Default GL posting accounts, cost method.
- `Numbering Settings` (`/settings/numbering`): Document sequence prefixes, padding, next values.
- `Document Settings` (`/settings/documents`): Header/footer text, print layout templates.
- `Custom Field Builder` (`/settings/custom-fields`): Add dynamic fields to entities.
- `Form Builder` (`/settings/forms`): Form layout editor and required field toggles.
- `Menu Builder` (`/settings/menus`): Sidebar navigation item order and visibility.
- `Module Settings` (`/settings/modules`): Enable/disable functional modules per company (Required Core vs Optional Features).
- `Add-on Marketplace` (`/marketplace/addons`): Browse, install, and configure Industry Add-ons (Restaurant, School, Healthcare, Garments, Real Estate).
- `Upload Add-on Package` (`/marketplace/upload`): Upload and install custom `.zip` / `.erp-addon` bundles with manifest validation and dynamic schema execution.
- `Add-on Migration & Health` (`/marketplace/status`): View isolated schema versions, hook registrations, and DLL runtime status.
- `Feature Toggle` (`/settings/features`): Granular feature flags for beta testing.
- `Backup Settings` (`/settings/backup`): Automated pgBackRest backup schedule and retention.
- `Restore Settings` (`/settings/restore`): Point-in-time recovery testing interface.
- `Storage Settings` (`/settings/storage`): S3, GCS, Azure Blob, or local disk configuration.
- `Security Settings` (`/settings/security`): Password policies, MFA rules, lockout thresholds.
- `Session Settings` (`/settings/sessions`): Session timeout duration, concurrent login limits.
- `Password Policy` (`/settings/password-policy`): Length, character sets, expiration frequency.
- `Login Policy` (`/settings/login-policy`): IP allowlists, trusted devices, CAPTCHA thresholds.
- `System Logs` (`/settings/logs`): Application execution logs streaming from Serilog.
- `Error Logs` (`/settings/errors`): Unhandled exception captures from Sentry.
- `Job Monitoring` (`/settings/jobs`): Hangfire / Quartz dashboard for background queues.
- `System Health` (`/settings/health`): Server CPU, RAM, disk, database connection pools.
- `Database Monitoring` (`/settings/database`): Active connections, slow query logs, table sizes.
- `System Maintenance` (`/settings/maintenance`): Toggle maintenance mode with custom notice.
- `Version Information` (`/settings/version`): Release version, Git commit hash, build timestamp.

---

## 39. SaaS Super Admin Screens
Dedicated administration portal for the multi-tenant platform owner.

| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Super Admin Dashboard | `/saas` | Global platform metrics: total tenants, MRR, ARR |
| 2 | Tenant Dashboard | `/saas/tenants/dashboard`| Tenant growth velocity, active users, storage |
| 3 | Tenant List | `/saas/tenants` | Master directory of all customer tenant accounts |
| 4 | Create Tenant | `/saas/tenants/create` | Manual tenant provisioning wizard |
| 5 | Tenant Details | `/saas/tenants/:id` | Subscription status, domain, quotas, activity |
| 6 | Tenant Edit | `/saas/tenants/:id/edit`| Modify tenant parameters and custom domains |
| 7 | Tenant Activation | `/saas/tenants/:id/activate`| Approve and activate newly registered tenant |
| 8 | Tenant Suspension | `/saas/tenants/:id/suspend` | Suspend tenant access for non-payment or breach |
| 9 | Tenant Usage Monitoring | `/saas/tenants/:id/usage` | Inspect storage, user count, and API call volumes |
| 10 | Tenant Database Management| `/saas/tenants/:id/database`| Inspect schema, run migrations, check DB health |
| 11 | Tenant Backup | `/saas/tenants/:id/backup` | Trigger isolated snapshot of tenant database |
| 12 | Tenant Restore | `/saas/tenants/:id/restore`| Restore tenant data from backup snapshot |
| 13 | Subscription Dashboard | `/saas/subscriptions` | Active plans, MRR breakdown, upcoming renewals |
| 14 | Subscription Plans | `/saas/plans` | Catalog of commercial subscription packages |
| 15 | Create Subscription Plan| `/saas/plans/create` | Define plan tiers (Starter, Pro, Enterprise) |
| 16 | Plan Details | `/saas/plans/:id` | Pricing, billing cycles, included quotas |
| 17 | Plan Features | `/saas/plans/:id/features`| Feature flag assignments bundled in a plan |
| 18 | Module Pricing | `/saas/module-pricing` | Per-module add-on pricing rules |
| 19 | Add-on Management | `/saas/addons` | Specialized industry pack add-ons marketplace |
| 20 | Subscription List | `/saas/subscriptions/list`| Table of all active tenant subscriptions |
| 21 | Subscription Details | `/saas/subscriptions/:id`| Next billing date, payment method, invoice history |
| 22 | Subscription Upgrade | `/saas/subscriptions/:id/upgrade`| Process plan upgrade with prorated charges |
| 23 | Subscription Downgrade | `/saas/subscriptions/:id/downgrade`| Process plan downgrade with quota validation |
| 24 | Trial Management | `/saas/trials` | Active 14/30-day trials and conversion tracking |
| 25 | Subscription Renewal | `/saas/renewals` | Automated recurring renewal monitor |
| 26 | Subscription Cancellation| `/saas/cancellations` | Cancelled accounts, churn reasons, exit surveys |
| 27 | Billing Dashboard | `/saas/billing` | Total revenue billed, collected, outstanding |
| 28 | Subscription Invoices | `/saas/invoices` | Platform billing invoices issued to tenants |
| 29 | Payment History | `/saas/payments` | Stripe and gateway transaction success/failure logs |
| 30 | Refund Management | `/saas/refunds` | Process subscription refund requests |
| 31 | SaaS Revenue Analytics | `/saas/analytics/revenue`| Detailed MRR, ARR, expansion revenue, ARPU |
| 32 | MRR & ARR Dashboard | `/saas/analytics/mrr` | Churn rates, Net Retention Rate (NRR) |
| 33 | Tenant Support Tickets | `/saas/tickets` | Platform-level technical support tickets |
| 34 | Platform Notifications | `/saas/notifications` | Broadcast maintenance alerts to all tenants |
| 35 | Platform Settings | `/saas/settings` | Super-admin credentials, platform email/SMS keys |
| 36 | Global Feature Management| `/saas/features` | Roll out beta features globally or to test cohorts |
| 37 | Platform Audit Logs | `/saas/audit` | Super-admin action history and security logs |
| 38 | Platform System Health | `/saas/health` | Clustered infrastructure telemetry (API, DB, Redis)|

---

## 40. Mobile Application Screens
### 40.1 Executive Management Mobile App
1. `Splash Screen`: Brand loading and auth state initialization.
2. `Login`: Biometric (Face ID / Fingerprint) and PIN authentication.
3. `Company Selection`: Quick switcher for multi-company tenants.
4. `Dashboard`: High-level revenue cards, cash in bank, pending orders.
5. `KPI Overview`: Sparkline charts for revenue, margins, and payroll cost.
6. `Revenue Overview`: Daily, monthly, and yearly sales velocity.
7. `Branch Performance`: Branch-by-branch sales ranking.
8. `Reports`: Mobile-optimized P&L, stock value, and cash flow summaries.
9. `Pending Approvals`: Urgent queue of purchase orders, expenses, and leaves.
10. `Approval Details`: Document view with 1-click Approve / Reject buttons.
11. `Notifications`: Push notification inbox with priority filtering.
12. `Profile`: User contact details and security preferences.
13. `Settings`: Biometric lock toggle, theme switcher, language selection.

### 40.2 Employee Mobile App
1. `Login`: Biometric and credentials login.
2. `Employee Dashboard`: Work shift info, attendance status, announcements.
3. `My Profile`: Personal details, contact, reporting manager.
4. `Attendance Check-in`: Timestamped check-in with GPS coordinate capture.
5. `Attendance Check-out`: Timestamped check-out with daily hours summary.
6. `GPS Attendance`: Map showing authorized geofenced office perimeter.
7. `Attendance History`: Personal monthly attendance punch card.
8. `Leave Application`: Submit time-off request with date picker and reason.
9. `Leave History`: Real-time leave balance and manager approval status.
10. `Shift Schedule`: Personal upcoming shift calendar.
11. `Holiday Calendar`: Corporate holiday list.
12. `Payslip`: View and download monthly PDF payslips.
13. `Salary History`: Historical earnings and deduction statements.
14. `Expense Claim`: Submit travel/expense claim with camera receipt upload.
15. `Loan Request`: Submit employee advance or emergency loan request.
16. `Task List`: Tasks assigned to the employee with due dates.
17. `Task Details`: Checklist, task status toggle, and comments.
18. `Company Notice`: Official company announcements with read receipts.
19. `Documents`: Download employment letters and company policies.
20. `HR Support`: Submit internal grievance or HR query ticket.
21. `Notifications`: In-app push notification center.
22. `Settings`: App theme, push notification preferences, password update.

### 40.3 Sales Representative Mobile App
1. `Sales Dashboard`: Daily sales achievement vs monthly quota.
2. `Customer List`: Client directory with phone numbers and map pins.
3. `Customer Details`: Outstanding balance, credit limit, order history.
4. `Create Customer`: Onboard new retail or wholesale client on the road.
5. `Lead List`: Active leads assigned for field visits.
6. `Lead Details`: Prospect requirements, contact info, interest level.
7. `Sales Visit`: Check-in at customer physical premises with GPS verification.
8. `Visit History`: Past visit notes, discussion points, follow-up dates.
9. `Create Quotation`: Generate quotation on mobile and email to client.
10. `Sales Order`: Book confirmed sales order directly into ERP inventory.
11. `Order Details`: Tracking status of client orders through delivery.
12. `Collection Entry`: Record customer payment receipt (Cash, Check, MFS).
13. `Customer Due`: Prioritized list of overdue accounts to collect.
14. `Follow-up`: Scheduled call and meeting reminders.
15. `Sales Reports`: Personal sales volume and earned commission tracker.

### 40.4 Warehouse Scanner Mobile App
1. `Warehouse Dashboard`: Active pick orders, goods waiting at receiving dock.
2. `Warehouse Selection`: Select active operating warehouse and zone.
3. `Barcode Scanner`: Integrated camera / laser scanner listener.
4. `QR Scanner`: QR code decoding for parcel and bin labels.
5. `Stock Search`: Scan item to view on-hand stock and exact bin locations.
6. `Product Details`: Product image, base UOM, batch/serial attributes.
7. `Stock Receive`: Scan incoming vendor packages against PO line items.
8. `Goods Inspection`: Flag damaged cartons and enter accepted quantity.
9. `Put-away`: Scan item, scan recommended bin barcode to confirm storage.
10. `Picking`: Walk sequence directing worker from bin to bin for order items.
11. `Packing`: Scan picked items into shipping carton; verify count.
12. `Stock Transfer`: Scan items moving between warehouse aisles or facilities.
13. `Stock Count`: Perform physical cycle counts by scanning bin barcodes.
14. `Stock Adjustment Request`: Submit damaged or missing stock for write-off.
15. `Dispatch`: Scan sealed parcels onto outgoing delivery truck.
16. `Return Receiving`: Scan customer return parcel into quarantine area.
17. `Task List`: Queue of warehouse tasks assigned to the worker.
18. `Scan History`: Local offline cache of completed scans with sync status.

### 40.5 Field Service Technician Mobile App
1. `Service Dashboard`: Assigned customer service jobs for today.
2. `Assigned Jobs`: List of service appointments with priority tags.
3. `Job Details`: Customer address, reported fault, machine model.
4. `Customer Details`: Contact name, direct phone dialer, location map.
5. `GPS Navigation`: 1-click turn-by-turn navigation to customer site.
6. `Check-in at Customer Site`: Time and GPS stamped arrival confirmation.
7. `Work Order`: Interactive repair tasks and safety inspection checklist.
8. `Inspection Checklist`: Quality and diagnostic parameter checklist.
9. `Spare Parts Request`: Issue parts from service van inventory to repair job.
10. `Work Completion`: Log labor hours and diagnostic resolution summary.
11. `Upload Photos`: Capture before-and-after photographs of repaired equipment.
12. `Customer Signature`: Digital signature capture on mobile touch screen.
13. `Job History`: Past service records and maintenance contracts on asset.

---

## 41. Global & Common Reusable Screens
| # | Screen Name | Suggested Route | Primary Purpose |
| :- | :--- | :--- | :--- |
| 1 | Global Search | `/search` | Universal search across all entities and modules |
| 2 | Advanced Search | `/search/advanced` | Multi-field query builder with Boolean operators |
| 3 | Search Results | `/search/results` | Categorized search result cards with direct links |
| 4 | My Profile | `/profile` | Current user profile details and avatar upload |
| 5 | Edit Profile | `/profile/edit` | Contact info, language, and display name editor |
| 6 | Personal Settings | `/profile/settings` | Notification channels, theme, date/time format |
| 7 | Notification Center | `/notifications` | Omnichannel notification inbox with unread counts |
| 8 | My Tasks | `/tasks/my-tasks` | Aggregated tasks assigned to the user across projects |
| 9 | My Approvals | `/approvals/my-approvals`| Queue of documents requiring user sign-off |
| 10 | My Activities | `/activities/my-log` | Chronological personal audit log of recent actions |
| 11 | Recent Records | `/recent` | Quick-access list of last 20 records opened by user |
| 12 | Favorites | `/favorites` | Bookmarked records, reports, and dashboards |
| 13 | Saved Filters | `/filters/saved` | Reusable filter presets across all data tables |
| 14 | Import Center | `/import` | Universal data import wizard with templates |
| 15 | Export Center | `/export` | Background export job queue and download links |
| 16 | File Manager | `/files` | Shared file explorer and attachment browser |
| 17 | Attachment Viewer | `/files/viewer` | In-browser document, image, and PDF viewer modal |
| 18 | Activity Timeline | `/activity/timeline` | Interactive visual chronological audit stream |
| 19 | Audit History | `/audit/history` | Before/After JSON diff inspection modal |
| 20 | Document Preview | `/document/preview` | Clean document view prior to printing or dispatch |
| 21 | Print Preview | `/print/preview` | Formatted print preview with letterhead toggles |
| 22 | Help Center | `/help` | Searchable documentation and user manuals |
| 23 | Knowledge Base | `/help/kb` | Step-by-step operational SOPs and guides |
| 24 | Contact Support | `/help/support` | Direct ticket submission to technical support |
| 25 | Feedback | `/help/feedback` | User satisfaction feedback and bug reports |
| 26 | Keyboard Shortcuts | `/shortcuts` | Keyboard shortcuts cheat sheet (`?` key trigger) |
| 27 | What's New | `/whats-new` | Release notes and newly launched features popup |
| 28 | System Status | `/status` | Real-time health status of ERP platform services |
| 29 | Maintenance Screen | `/maintenance` | User-friendly downtime announcement page |
| 30 | 403 Access Denied | `/403` | Unauthorized action notice with permission request |
| 31 | 404 Not Found | `/404` | Missing page notice with home navigation button |
| 32 | 500 Server Error | `/500` | Unhandled error screen with incident tracking token |
| 33 | Offline Screen | `/offline` | Network disconnection banner with sync queue status |
| 34 | Loading Screen | `/loading` | Full-screen and skeleton component loading states |
| 35 | Empty State | `/empty` | Contextual empty state with call-to-action button |

---

## 42. Standard Page Template Architecture
To maintain absolute UI/UX consistency across all business domains, every business entity (e.g., Customer, Product, Invoice, Employee) must adhere to the standardized 10-screen layout template:
1. `List Screen`: Paginated TanStack table with search, status filters, column picker, and bulk actions.
2. `Create Screen`: Form with react-hook-form + Zod validation, draft auto-save, and input masking.
3. `Details Screen`: Clean overview card with status pill, primary metadata, and related line items.
4. `Edit Screen`: Form with dirty-checking, optimistic updates, and change confirmation modal.
5. `Approval Screen`: Specific reviewer interface showing document diff, comments, and sign-off buttons.
6. `Activity / History Screen`: Chronological timeline showing actor, timestamp, and field changes.
7. `Attachment Screen`: Multi-file upload dropzone with thumbnail previews and download counters.
8. `Related Records Screen`: Sub-tables linking related vouchers (e.g., Invoices linked to an Order).
9. `Report Screen`: Pre-filtered analytical report showing trends, totals, and export options.
10. `Module Settings Screen`: Configuration parameters specific to that domain (prefixes, thresholds).

---

## 43. Screen Architecture Layering Model
```
┌────────────────────────────────────────────────────────┐
│                   1. OVERVIEW LAYER                    │
│      Dashboards • KPI Cards • Analytics • Charts       │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│                  2. OPERATIONS LAYER                   │
│         List Tables • Create Forms • Edit • Details     │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│                   3. CONTROL LAYER                     │
│      Approval Queues • Status Steppers • Workflows      │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│                 4. INTELLIGENCE LAYER                  │
│       Reports • Export Dumps • Audit Diffs • Logs      │
└────────────────────────────────────────────────────────┘
```
This 4-layer model guarantees that every business module delivers complete operational control, managerial oversight, regulatory auditability, and executive intelligence without fragmented or missing user interfaces.

