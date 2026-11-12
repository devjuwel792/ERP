# 3,000+ ENTERPRISE API SPECIFICATION CATALOG — PART 3: COMMON SYSTEM FEATURES, DYNAMIC PLUGINS & 12 INDUSTRY ADD-ONS

> **Document ID:** `PROMPT-13-API-CATALOG-PART3`  
> **Sections Covered:** Common System Features A to Z (711 Features), Dynamic Add-on / Plugin Upload Architecture, and 12 Vertical Industry Addons  
> **Architecture Pattern:** Clean Architecture + MediatR CQRS + Dapper ORM Runtime + PostgreSQL 17 + Redis 7 Distributed Cache + PowerSync OPFS SQLite  
> **Security Baseline:** Mandatory `[Authorize]`, Role/Permission Policy, Tenant Isolation (`TenantId = @TenantId`), Soft Delete (`IsDeleted = FALSE`)

---

## 1. DYNAMIC ADD-ON UPLOAD & PLUGIN SYSTEM (120+ APIs)

The system dynamically accepts `.zip`, `.erp-module`, or `.erp-addon` bundles containing `module.manifest.json` / `addon.manifest.json`. Handlers register them at runtime and update the database without requiring application restart or core recompilation.

### 1.1 Module & Addon Marketplace Core APIs
- `GET /api/v1/modules` — List all registered modules and add-ons (Core, Feature, Industry Add-on) with status (Installed, Enabled, Version, Category). [Authorize]
- `GET /api/v1/modules/{moduleKey}` — Retrieve detailed manifest, author, dependencies, permissions, and database table metadata. [Authorize]
- `POST /api/v1/modules/upload` — Upload `.zip`, `.erp-module`, or `.erp-addon` bundle via `multipart/form-data`. Validates manifest schema, integrity hash, and dependencies. [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `POST /api/v1/modules/{moduleKey}/install` — Execute module migration script, register permission keys, and bind navigation menus. [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `POST /api/v1/modules/{moduleKey}/toggle` — Enable or disable an installed module. (Core modules like `Core.Finance` and `Core.Security` are strictly locked and reject disable requests). [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `POST /api/v1/modules/{moduleKey}/uninstall` — Safely uninstall an add-on (Verifies zero dependent child records or archives data). [Authorize(Roles = "SuperAdmin")]
- `POST /api/v1/modules/{moduleKey}/upgrade` — Upload upgraded version package (e.g. v1.0.0 -> v1.1.0) and run differential SQL schema migration. [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `GET /api/v1/modules/{moduleKey}/health` — Diagnostic telemetry for installed plugin (Memory footprint, query latency, error rate). [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `GET /api/v1/modules/dependencies/{moduleKey}` — Resolve and verify dependency tree before installation. [Authorize]
- `POST /api/v1/modules/rollback/{moduleKey}` — Revert failed plugin upgrade to previous stable state. [Authorize(Roles = "SuperAdmin")]

---

## 2. COMMON SYSTEM FEATURES A TO Z (711 SPECIFICATIONS) — 450+ CORE APIs

### A. Advanced Search & Command Palette (Ctrl + K)
- `GET /api/v1/common/search` — Unified fuzzy search across all entities (Customers, Invoices, Products, Employees, Orders, Screens). [Authorize]
- `GET /api/v1/common/search/recent` — User-specific recently accessed records cached in Redis. [Authorize]
- `POST /api/v1/common/search/shortcuts` — Customize user-specific command palette shortcut actions. [Authorize]

### B. Dynamic Data Grid & View Customization
- `GET /api/v1/common/grid-views/{screenKey}` — Retrieve user's customized column visibility, order, width, and sorting state. [Authorize]
- `POST /api/v1/common/grid-views/{screenKey}` — Save personalized grid layout as default or named preset view. [Authorize]
- `DELETE /api/v1/common/grid-views/{viewId}` — Delete saved grid preset view. [Authorize]
- `POST /api/v1/common/grid-views/share` — Share customized view preset with team or role. [Authorize]

### C. Visual Workflow & BPM Approval Engine
- `GET /api/v1/workflows/definitions` — List configured approval workflows (e.g. PO > $50,000 requires CEO approval). [Authorize(Roles = "TenantAdmin")]
- `POST /api/v1/workflows/definitions` — Create multi-step approval workflow with conditional routing and escalation rules. [Authorize(Roles = "TenantAdmin")]
- `GET /api/v1/workflows/instances/{entityType}/{entityId}` — Retrieve live approval timeline and current pending reviewer. [Authorize]
- `POST /api/v1/workflows/instances/{instanceId}/approve` — Authorize pending approval step with digital signature and remarks. [Authorize]
- `POST /api/v1/workflows/instances/{instanceId}/reject` — Reject approval step and send record back to author. [Authorize]
- `POST /api/v1/workflows/instances/{instanceId}/delegate` — Temporarily delegate approval authority to peer while on leave. [Authorize]

### D. Centralized Notification Center & SignalR Pub/Sub
- `GET /api/v1/notifications` — Paginated user notifications with category and unread filters. [Authorize]
- `POST /api/v1/notifications/{notificationId}/read` — Mark notification as read. [Authorize]
- `POST /api/v1/notifications/read-all` — Mark all active notifications as read. [Authorize]
- `POST /api/v1/notifications/broadcast` — Broadcast emergency system-wide announcement banner. [Authorize(Roles = "SuperAdmin,TenantAdmin")]
- `GET /api/v1/notifications/preferences` — Configure user delivery channels (In-App, Email, SMS, WhatsApp). [Authorize]
- `PUT /api/v1/notifications/preferences` — Update channel notification toggles. [Authorize]

### E. Data Import / Export & Template Generators
- `GET /api/v1/common/templates/{entityType}` — Download pre-formatted Excel template with validation constraints. [Authorize]
- `POST /api/v1/common/import/{entityType}` — Asynchronous batch import with row-by-row validation and error report. [Authorize]
- `GET /api/v1/common/import-status/{jobId}` — Query background import job progress percentage and error rows. [Authorize]
- `POST /api/v1/common/export/{entityType}` — Asynchronous high-volume data export to Excel / CSV / Parquet. [Authorize]

### F. Scheduled Automations & Background Jobs (Hangfire)
- `GET /api/v1/automations/jobs` — List scheduled background tasks (Recurring billing, Nightly ledger sync, Email digests). [Authorize(Roles = "TenantAdmin")]
- `POST /api/v1/automations/jobs` — Create new cron-scheduled automated task with trigger conditions. [Authorize(Roles = "TenantAdmin")]
- `POST /api/v1/automations/jobs/{jobId}/trigger-now` — Immediately fire execution of a background job. [Authorize(Roles = "TenantAdmin")]
- `GET /api/v1/automations/jobs/{jobId}/history` — Review past execution logs, duration, and failure exceptions. [Authorize(Roles = "TenantAdmin")]

### G. PowerSync Local-First Client Synchronization
- `GET /api/v1/powersync/auth-token` — Generate signed JWT token enabling frontend WebAssembly SQLite client connection. [Authorize]
- `GET /api/v1/powersync/sync-rules` — Define table replication buckets and row-level filtering for offline client sync. [Authorize(Roles = "TenantAdmin")]
- `POST /api/v1/powersync/mutations` — Batch ingest offline mutations queued in client's OPFS SQLite database. [Authorize]

### H. Multi-Currency, Multi-Language & Formatting
- `GET /api/v1/common/exchange-rates` — Daily exchange rate table with automated central bank API sync. [Authorize]
- `POST /api/v1/common/exchange-rates` — Manually configure daily spot exchange rate for accounting. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/common/languages` — List supported localization languages (English, Bengali, Arabic, etc.). [Authorize]
- `GET /api/v1/common/translations/{langCode}` — Download localized UI translation key dictionary. [AllowAnonymous]

---

## 3. VERTICAL INDUSTRY ADD-ON MODULES (12 VERTICALS — 600+ APIs)

### 3.1 Addon.Restaurant (Food & Beverage Hospitality)
- `GET /api/v1/addons/restaurant/tables` — List floor dining tables with live occupancy status (Vacant, Occupied, Billed, Reserved). [Authorize]
- `POST /api/v1/addons/restaurant/tables` — Provision floor layout tables with seat capacity. [Authorize(Roles = "RestaurantManager")]
- `POST /api/v1/addons/restaurant/orders` — Dine-in / Takeaway / Delivery order creation with table assignment and modifiers. [Authorize(Roles = "Waiter,Cashier")]
- `GET /api/v1/addons/restaurant/kds` — Kitchen Display System (KDS) live queue with prep timers and cooking status. [Authorize(Roles = "Chef,KitchenStaff")]
- `POST /api/v1/addons/restaurant/kds/{orderId}/ready` — Mark dish ready for service and ping waiter mobile notification. [Authorize(Roles = "Chef")]
- `POST /api/v1/addons/restaurant/recipes` — Configure food recipe BOM (Ingredients, Spices, Portions, Automated Stock Deduct). [Authorize(Roles = "RestaurantManager")]

### 3.2 Addon.Healthcare (Hospital & Clinic EMR)
- `GET /api/v1/addons/healthcare/patients` — Paginated patient directory with National Health ID and medical record number. [Authorize]
- `POST /api/v1/addons/healthcare/patients` — Register new patient (Demographics, Blood Group, Emergency Contact, Allergies). [Authorize]
- `GET /api/v1/addons/healthcare/appointments` — Doctor appointment calendar with time slot booking. [Authorize]
- `POST /api/v1/addons/healthcare/appointments` — Book doctor consultation appointment (OPD). [Authorize]
- `POST /api/v1/addons/healthcare/emr/prescriptions` — Electronic Medical Record (EMR) e-Prescription with dosage and diagnostic tests. [Authorize(Roles = "Doctor")]
- `GET /api/v1/addons/healthcare/beds` — In-patient Department (IPD) bed occupancy board (ICU, General Ward, Cabin). [Authorize]
- `POST /api/v1/addons/healthcare/lab/orders` — Order pathology and radiology diagnostic tests with sample barcoding. [Authorize(Roles = "Doctor,LabTechnician")]

### 3.3 Addon.School (Education & Academy Management)
- `GET /api/v1/addons/school/students` — Student directory with academic class, roll number, and guardian details. [Authorize]
- `POST /api/v1/addons/school/students` — Enroll new student with admission verification. [Authorize(Roles = "SchoolAdmin")]
- `GET /api/v1/addons/school/fees/schedules` — Tuition fee billing schedules with monthly installment breakdown. [Authorize]
- `POST /api/v1/addons/school/fees/collect` — Collect student tuition fee and print instant receipt. [Authorize(Roles = "SchoolAccountant")]
- `POST /api/v1/addons/school/attendance` — Daily student attendance roll call by section. [Authorize(Roles = "Teacher")]
- `GET /api/v1/addons/school/exams/report-cards` — Generate automated academic term report cards and grade sheets. [Authorize(Roles = "Teacher,SchoolAdmin")]

### 3.4 Addon.Garments (Apparel & Textile Manufacturing)
- `GET /api/v1/addons/garments/styles` — Style master catalog with tech pack specifications, sketch images, and sizes. [Authorize]
- `POST /api/v1/addons/garments/styles` — Create apparel style specification with fabric consumption markers. [Authorize(Roles = "Merchandiser")]
- `POST /api/v1/addons/garments/cutting` — Log fabric cutting batch, laying table output, and ply counts. [Authorize(Roles = "CuttingMaster")]
- `POST /api/v1/addons/garments/sewing` — Line hourly production tracking (Hourly target vs actual pieces). [Authorize(Roles = "LineSupervisor")]
- `POST /api/v1/addons/garments/finishing` — Ironing, packing, carton labeling, and pre-shipment audit. [Authorize(Roles = "FinishingIncharge")]
- `GET /api/v1/addons/garments/export-lc` — Export Letter of Credit (L/C) tracking with commercial invoice reconciliation. [Authorize(Roles = "CommercialManager")]

### 3.5 Addon.RealEstate (Property & Housing Development)
- `GET /api/v1/addons/realestate/projects` — Real estate residential/commercial projects with land inventory. [Authorize]
- `GET /api/v1/addons/realestate/units` — Apartment flats / plots inventory with floor plan, square footage, and facing. [Authorize]
- `POST /api/v1/addons/realestate/bookings` — Register customer flat/plot booking with installment payment plan. [Authorize(Roles = "RealEstateAgent,Manager")]
- `GET /api/v1/addons/realestate/installments/{bookingId}` — Generate construction-linked installment payment schedule. [Authorize]
- `POST /api/v1/addons/realestate/handover` — Formal unit handover certificate and key issuance. [Authorize(Roles = "ProjectDirector")]

### 3.6 Addon.Automobile (Garage & Workshop Services)
- `GET /api/v1/addons/automobile/job-cards` — List vehicle service job cards (Inspection, Repair, Paint, Quality Check, Delivery). [Authorize]
- `POST /api/v1/addons/automobile/job-cards` — Open new repair job card with customer complaint checklist and fuel gauge. [Authorize(Roles = "ServiceAdvisor")]
- `POST /api/v1/addons/automobile/job-cards/{id}/assign` — Assign mechanic technician to bay and track labor hours. [Authorize(Roles = "WorkshopManager")]
- `POST /api/v1/addons/automobile/job-cards/{id}/spare-parts` — Issue spare parts from workshop stock to job card. [Authorize(Roles = "PartsManager")]
- `POST /api/v1/addons/automobile/job-cards/{id}/invoice` — Final bill generation bundling spare parts and labor charges. [Authorize(Roles = "Cashier")]

### 3.7 Addon.Pharmacy (Retail & Wholesale Chemist)
- `GET /api/v1/addons/pharmacy/medicines` — Medicine master with generic formulation, manufacturer, and schedule warnings. [Authorize]
- `GET /api/v1/addons/pharmacy/batches` — Batch expiry alert tracker (Prioritizes FEFO: First Expiry First Out). [Authorize]
- `POST /api/v1/addons/pharmacy/pos/sale` — Dispense medicine with mandatory doctor prescription check for Schedule-H drugs. [Authorize(Roles = "Pharmacist")]
- `GET /api/v1/addons/pharmacy/narcotic-register` — Government compliance audit register for controlled substances. [Authorize(Roles = "ChiefPharmacist")]

### 3.8 Addon.Microfinance (Credit & Savings Societies)
- `GET /api/v1/addons/microfinance/groups` — Village/neighborhood loan beneficiary borrower groups (Samity). [Authorize]
- `POST /api/v1/addons/microfinance/loans/apply` — Loan disbursement application with guarantor verification. [Authorize(Roles = "LoanOfficer")]
- `POST /api/v1/addons/microfinance/loans/{id}/disburse` — Authorize loan disbursement with automated flat/declining interest schedule. [Authorize(Roles = "BranchManager")]
- `POST /api/v1/addons/microfinance/collections/daily` — Field officer mobile collection of daily/weekly loan installments. [Authorize(Roles = "FieldOfficer")]

### 3.9 Addon.Agriculture (Farm & Agro Processing)
- `GET /api/v1/addons/agriculture/plots` — Agricultural acreage plots with soil test records and irrigation schedule. [Authorize]
- `POST /api/v1/addons/agriculture/crop-cycles` — Start crop cultivation cycle (Seeds, Fertilizer, Sowing Date, Harvest Forecast). [Authorize(Roles = "AgroManager")]
- `POST /api/v1/addons/agriculture/harvest` — Record harvest yield quantity, grading, and cold storage inward receipt. [Authorize(Roles = "FarmSupervisor")]

### 3.10 Addon.Construction (Civil & Infrastructure Contracting)
- `GET /api/v1/addons/construction/boq` — Bill of Quantities (BOQ) with itemized materials, labor, and machinery rates. [Authorize]
- `POST /api/v1/addons/construction/sub-contracts` — Manage sub-contractor agreements and site retention money. [Authorize(Roles = "ProjectDirector")]
- `POST /api/v1/addons/construction/running-bills` — Generate Running Account (RA) bills against verified joint measurements. [Authorize(Roles = "QuantitySurveyor")]

### 3.11 Addon.Hospitality (Hotel & Resort Operations)
- `GET /api/v1/addons/hospitality/rooms` — Room availability matrix (Deluxe, Suite, Standard) with cleaning status. [Authorize]
- `POST /api/v1/addons/hospitality/reservations` — Guest room booking with advance deposit and check-in date. [Authorize(Roles = "FrontDesk")]
- `POST /api/v1/addons/hospitality/check-in` — Guest passport/NID scan, digital key card allocation, and room occupancy. [Authorize(Roles = "FrontDesk")]
- `POST /api/v1/addons/hospitality/checkout` — Final guest folio billing including room tariff, laundry, and minibar. [Authorize(Roles = "FrontDesk,Cashier")]

### 3.12 Addon.Legal (Law Firm & Court Practice)
- `GET /api/v1/addons/legal/cases` — Legal case directory (Suit No, Court, Opposing Counsel, Judge, Category). [Authorize]
- `POST /api/v1/addons/legal/cases` — Open new legal case matter with client retainer agreement. [Authorize(Roles = "Advocate,Partner")]
- `GET /api/v1/addons/legal/court-diary` — Daily court cause list and hearing schedule calendar with alerts. [Authorize]
- `POST /api/v1/addons/legal/time-entries` — Record partner billable hearing hours and brief preparation fees. [Authorize(Roles = "Lawyer")]

