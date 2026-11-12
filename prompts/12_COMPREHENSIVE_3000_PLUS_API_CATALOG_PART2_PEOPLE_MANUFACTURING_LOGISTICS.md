# 3,000+ ENTERPRISE API SPECIFICATION CATALOG — PART 2: PEOPLE, MANUFACTURING & LOGISTICS

> **Document ID:** `PROMPT-12-API-CATALOG-PART2`  
> **Sections Covered:** Sections 15 through 28 (HRM, Attendance, Payroll, PMS/LMS, Projects, Manufacturing, QMS, Maintenance, Assets, Logistics, CRM, DMS & Analytics)  
> **Architecture Pattern:** Clean Architecture + MediatR CQRS + Dapper ORM Runtime + PostgreSQL 17 + Redis 7 Distributed Cache  
> **Security Baseline:** Mandatory `[Authorize]`, Role/Permission Policy, Tenant Isolation (`TenantId = @TenantId`), Soft Delete (`IsDeleted = FALSE`)

---

## SECTION 15, 16 & 17: HRM, ATTENDANCE & PAYROLL PROCESSING (320+ APIs)

### 15.1 Employee Lifecycle & Organization Directory
- `GET /api/v1/hrm/employees` — Paginated directory of active, on-leave, and probation employees. [Authorize]
- `POST /api/v1/hrm/employees` — Onboard new staff member (Code, Name, DOB, NID, Department, Designation, Salary, Bank). [Authorize(Roles = "HrManager,TenantAdmin")]
- `GET /api/v1/hrm/employees/{employeeId}` — Full employee profile, employment history, documents, and emergency contacts. [Authorize]
- `PUT /api/v1/hrm/employees/{employeeId}` — Update employee designations, salary increments, or department transfers. [Authorize(Roles = "HrManager")]
- `DELETE /api/v1/hrm/employees/{employeeId}` — Terminate or archive employee profile (triggers exit clearance workflow). [Authorize(Roles = "HrManager")]
- `GET /api/v1/hrm/departments` — List corporate departments and cost centers. [Authorize]
- `POST /api/v1/hrm/departments` — Create new department with designated manager. [Authorize(Roles = "HrManager,TenantAdmin")]
- `GET /api/v1/hrm/designations` — List official designations, job descriptions, and grade bands. [Authorize]
- `POST /api/v1/hrm/designations` — Register new corporate designation. [Authorize(Roles = "HrManager")]

### 16.1 Biometric, RFID & Mobile GPS Attendance
- `GET /api/v1/hrm/attendance/daily` — Daily attendance roll call (Present, Late, Absent, On Leave) with branch filter. [Authorize]
- `POST /api/v1/hrm/attendance/punch` — Record mobile punch (GPS latitude/longitude, timestamp, selfie photo). [Authorize]
- `POST /api/v1/hrm/attendance/biometric-sync` — Ingest push packet from ZKTeco / Hikvision biometric network terminals. [AllowAnonymous / DeviceToken]
- `GET /api/v1/hrm/attendance/timesheets/{employeeId}` — Monthly attendance timesheet with punch in/out timestamps. [Authorize]
- `POST /api/v1/hrm/attendance/regularization` — Employee request to regularize missed punch with justification. [Authorize]
- `POST /api/v1/hrm/attendance/regularization/{id}/approve` — Supervisor approval of attendance regularization request. [Authorize(Roles = "Supervisor,HrManager")]
- `GET /api/v1/hrm/shifts` — List configured work shifts (Morning, Evening, Night, Rotational, Flexible). [Authorize]
- `POST /api/v1/hrm/shifts` — Define shift timing, grace period (e.g., 15 mins), and half-day thresholds. [Authorize(Roles = "HrManager")]
- `POST /api/v1/hrm/shifts/roster` — Assign weekly or monthly shift roster to employees and teams. [Authorize(Roles = "HrManager,Supervisor")]

### 16.2 Leave Management & Holiday Calendars
- `GET /api/v1/hrm/leaves/balances/{employeeId}` — Check leave balances (Casual, Sick, Annual, Maternity, Paternity). [Authorize]
- `POST /api/v1/hrm/leaves/apply` — Submit leave application with date range, leave type, and handover notes. [Authorize]
- `GET /api/v1/hrm/leaves/requests` — List pending leave applications awaiting approval. [Authorize(Roles = "Supervisor,HrManager")]
- `POST /api/v1/hrm/leaves/requests/{requestId}/approve` — Approve leave request and update attendance calendar. [Authorize(Roles = "Supervisor,HrManager")]
- `POST /api/v1/hrm/leaves/requests/{requestId}/reject` — Reject leave application with explanatory reason. [Authorize(Roles = "Supervisor,HrManager")]
- `GET /api/v1/hrm/holidays` — List official public and corporate holidays for current calendar year. [Authorize]
- `POST /api/v1/hrm/holidays` — Configure public holiday with company/branch applicability. [Authorize(Roles = "HrManager")]

### 17.1 Monthly Payroll Processing, Deductions & BEFTN Bank Advice
- `GET /api/v1/hrm/payroll/cycles` — List monthly payroll processing periods (Draft, Calculated, Audited, Disbursed). [Authorize(Roles = "HrManager,FinanceManager")]
- `POST /api/v1/hrm/payroll/cycles/generate` — Execute automated payroll calculation for month (Considers attendance, leave without pay, overtime). [Authorize(Roles = "HrManager")]
- `GET /api/v1/hrm/payroll/cycles/{cycleId}/payslips` — Retrieve detailed breakdown of all employee payslips for cycle. [Authorize(Roles = "HrManager,FinanceManager")]
- `GET /api/v1/hrm/payroll/payslips/{payslipId}` — View individual payslip (Basic, House Rent, Medical, Conveyance, Overtime, Deductions, Net). [Authorize]
- `GET /api/v1/hrm/payroll/payslips/{payslipId}/pdf` — Download official salary payslip PDF. [Authorize]
- `POST /api/v1/hrm/payroll/cycles/{cycleId}/lock` — Lock payroll cycle against modifications and trigger GL journal posting. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/hrm/payroll/cycles/{cycleId}/bank-advice` — Generate BEFTN / NPSB formatted CSV / TXT file for corporate bank disbursement. [Authorize(Roles = "FinanceManager")]
- `GET /api/v1/hrm/payroll/tax-tds-report` — Generate annual income tax deduction schedule per National Board of Revenue rules. [Authorize(Roles = "FinanceManager,Accountant")]

---

## SECTION 18 & 19: PERFORMANCE (PMS), RECRUITMENT (ATS) & LMS (140+ APIs)

### 18.1 Performance Management (PMS) & OKRs
- `GET /api/v1/pms/cycles` — List appraisal periods (Quarterly, Semi-Annual, Annual). [Authorize]
- `POST /api/v1/pms/okrs` — Define strategic Objective & Key Results (OKR) for department or employee. [Authorize(Roles = "DepartmentHead,HrManager")]
- `GET /api/v1/pms/okrs/{employeeId}` — View employee OKR milestones and current percentage progress. [Authorize]
- `PUT /api/v1/pms/okrs/{okrId}/progress` — Update OKR key result achievement metrics. [Authorize]
- `POST /api/v1/pms/appraisals` — Initiate 360-degree performance evaluation workflow (Self, Peer, Manager). [Authorize(Roles = "HrManager")]
- `POST /api/v1/pms/appraisals/{id}/submit-review` — Submit scored review across core competencies and KPIs. [Authorize]

### 19.1 Recruitment (ATS) & Learning Management (LMS)
- `GET /api/v1/ats/jobs` — List job requisitions and public career openings. [Authorize]
- `POST /api/v1/ats/jobs` — Create new job post with required qualifications and hiring budget. [Authorize(Roles = "HrManager")]
- `GET /api/v1/ats/jobs/{jobId}/candidates` — Kanban board of applicants (Applied, Screened, Interview, Offered, Hired). [Authorize(Roles = "HrManager,Interviewer")]
- `POST /api/v1/ats/candidates/{candidateId}/move-stage` — Advance candidate through recruitment pipeline. [Authorize(Roles = "HrManager,Interviewer")]
- `POST /api/v1/ats/candidates/{candidateId}/offer-letter` — Generate formal employment offer letter. [Authorize(Roles = "HrManager")]
- `GET /api/v1/lms/courses` — Corporate training courses catalog (Compliance, Safety, Technical skills). [Authorize]
- `POST /api/v1/lms/enroll` — Enroll employees into mandatory certification training modules. [Authorize(Roles = "HrManager")]
- `GET /api/v1/lms/my-certifications` — View completed training certificates and expiration dates. [Authorize]

---

## SECTION 20: PROJECT MANAGEMENT, TIMESHEETS & JOB COSTING (180+ APIs)

### 20.1 Project Planning & Milestone Tracking
- `GET /api/v1/projects` — List enterprise projects with budget, timeline, and completion health. [Authorize]
- `POST /api/v1/projects` — Create new project (Code, Title, Client, Budget, Start Date, End Date, PM). [Authorize(Roles = "ProjectManager,Executive")]
- `GET /api/v1/projects/{projectId}` — Detailed project dashboard, budget burn rate, and milestone timeline. [Authorize]
- `PUT /api/v1/projects/{projectId}` — Update project scope, timeline, and budget allocations. [Authorize(Roles = "ProjectManager")]
- `DELETE /api/v1/projects/{projectId}` — Archive project. [Authorize(Roles = "ProjectManager,TenantAdmin")]
- `GET /api/v1/projects/{projectId}/milestones` — List contractual project milestones with billing triggers. [Authorize]
- `POST /api/v1/projects/{projectId}/milestones` — Create new delivery milestone with completion criteria. [Authorize(Roles = "ProjectManager")]
- `POST /api/v1/projects/{projectId}/milestones/{milestoneId}/complete` — Mark milestone achieved and trigger customer billing. [Authorize(Roles = "ProjectManager")]

### 20.2 Agile Kanban Tasks & Timesheet Billing
- `GET /api/v1/projects/{projectId}/tasks` — Retrieve task board items grouped by status (Todo, InProgress, Review, Done). [Authorize]
- `POST /api/v1/projects/{projectId}/tasks` — Create new task with assignee, priority, estimate, and due date. [Authorize]
- `PUT /api/v1/projects/tasks/{taskId}/status` — Update task status on Kanban board. [Authorize]
- `POST /api/v1/projects/tasks/{taskId}/timesheet` — Log hours worked on task with detailed activity notes. [Authorize]
- `GET /api/v1/projects/{projectId}/timesheets` — Review submitted team timesheets awaiting project manager approval. [Authorize(Roles = "ProjectManager")]
- `POST /api/v1/projects/timesheets/{timesheetId}/approve` — Approve billable timesheet hours. [Authorize(Roles = "ProjectManager")]
- `GET /api/v1/projects/{projectId}/job-costing` — Real-time Job Costing analysis (Material Cost + Labor Hours + Overhead vs Budget). [Authorize(Roles = "ProjectManager,FinanceManager")]

---

## SECTION 21, 22 & 23: MANUFACTURING (MRP), QUALITY (QMS) & CMMS (260+ APIs)

### 21.1 Multi-Level Bill of Materials (BOM)
- `GET /api/v1/manufacturing/boms` — List active Bill of Materials specifications by finished product SKU. [Authorize]
- `POST /api/v1/manufacturing/boms` — Create new BOM specification (Finished Item, Raw Materials, Qty, Scrap %, Routing). [Authorize(Roles = "ProductionManager")]
- `GET /api/v1/manufacturing/boms/{bomId}` — Explode multi-level BOM hierarchy with component costs and sub-assemblies. [Authorize]
- `PUT /api/v1/manufacturing/boms/{bomId}` — Revise BOM engineering specification with version tracking (e.g., Rev A -> Rev B). [Authorize(Roles = "ProductionManager")]
- `POST /api/v1/manufacturing/boms/{bomId}/clone` — Duplicate existing BOM for custom product variant. [Authorize(Roles = "ProductionManager")]

### 21.2 Work Orders (WO) & Shop Floor Control
- `GET /api/v1/manufacturing/work-orders` — List production Work Orders with status, priority, and line filters. [Authorize]
- `POST /api/v1/manufacturing/work-orders` — Release new Work Order (BOM Code, Target Units, Assembly Line, Target Date). [Authorize(Roles = "ProductionManager")]
- `GET /api/v1/manufacturing/work-orders/{woId}` — View production progress, component allocation, and stage routing. [Authorize]
- `POST /api/v1/manufacturing/work-orders/{woId}/issue-materials` — Backflush or manual issue of raw materials from warehouse to line. [Authorize(Roles = "ProductionManager,WarehouseClerk")]
- `POST /api/v1/manufacturing/work-orders/{woId}/record-production` — Log completed batch units and recorded scrap count. [Authorize(Roles = "ProductionManager,LineSupervisor")]
- `POST /api/v1/manufacturing/work-orders/{woId}/complete` — Close work order and transfer finished goods into warehouse inventory. [Authorize(Roles = "ProductionManager")]

### 22.1 Quality Assurance (QA/QC) & AQL Sampling
- `GET /api/v1/manufacturing/qms/inspections` — List quality inspections across Incoming, In-Process, and Final stages. [Authorize]
- `POST /api/v1/manufacturing/qms/inspections` — Create inspection order against GRN or finished Work Order. [Authorize(Roles = "QCInspector")]
- `POST /api/v1/manufacturing/qms/inspections/{id}/record-results` — Log AQL 2.5 sample test parameters (Passed, Minor, Major, Critical). [Authorize(Roles = "QCInspector")]
- `POST /api/v1/manufacturing/qms/inspections/{id}/verdict` — Issue official Pass / Fail / Conditional Acceptance certificate. [Authorize(Roles = "QCManager")]
- `POST /api/v1/manufacturing/qms/capa` — Log Corrective and Preventive Action (CAPA) ticket for vendor root cause resolution. [Authorize(Roles = "QCManager")]

### 23.1 Plant Maintenance & Equipment CMMS
- `GET /api/v1/manufacturing/cmms/machines` — List production equipment, serial numbers, warranty, and location. [Authorize]
- `POST /api/v1/manufacturing/cmms/machines` — Register manufacturing machine or tool asset. [Authorize(Roles = "MaintenanceManager")]
- `GET /api/v1/manufacturing/cmms/schedules` — Preventive maintenance schedules (Lubrication, Calibration, Sensor checks). [Authorize]
- `POST /api/v1/manufacturing/cmms/work-orders` — Issue emergency breakdown repair work order with downtime logging. [Authorize(Roles = "MaintenanceManager,LineSupervisor")]
- `GET /api/v1/manufacturing/cmms/metrics` — Equipment reliability telemetry (MTBF - Mean Time Between Failures, MTTR - Mean Time to Repair, OEE). [Authorize(Roles = "ProductionManager,MaintenanceManager")]

---

## SECTION 24: FIXED ASSET MANAGEMENT & DEPRECIATION ENGINE (110+ APIs)

### 24.1 Asset Register & Barcode Tagging
- `GET /api/v1/assets` — List registered fixed capital assets with category, location, and custodian filters. [Authorize]
- `POST /api/v1/assets` — Register new capital asset (Asset Tag, Category, Purchase Date, Cost, Salvage Value, Life Years). [Authorize(Roles = "AssetManager,Accountant")]
- `GET /api/v1/assets/{assetId}` — View asset specifications, current net book value, and physical location. [Authorize]
- `PUT /api/v1/assets/{assetId}` — Update asset custodian or physical room location. [Authorize(Roles = "AssetManager")]
- `POST /api/v1/assets/{assetId}/transfer` — Record inter-branch asset transfer with custody acknowledgment. [Authorize(Roles = "AssetManager")]

### 24.2 Automated Depreciation Calculations
- `GET /api/v1/assets/depreciation/schedules/{assetId}` — View lifetime depreciation forecast (Straight-Line or Written-Down Value - WDV). [Authorize(Roles = "FinanceManager,Accountant")]
- `POST /api/v1/assets/depreciation/run-monthly` — Execute batch monthly depreciation posting across all enterprise assets to General Ledger. [Authorize(Roles = "FinanceManager")]
- `POST /api/v1/assets/{assetId}/dispose` — Record asset sale, scrap, or write-off with automated gain/loss on disposal GL posting. [Authorize(Roles = "FinanceManager")]

---

## SECTION 25: LOGISTICS, FLEET MANAGEMENT & TELEMATICS (160+ APIs)

### 25.1 Vehicle & Driver Management
- `GET /api/v1/logistics/vehicles` — List enterprise delivery fleet (Trucks, Vans, Motorbikes, Forklifts). [Authorize]
- `POST /api/v1/logistics/vehicles` — Register vehicle (Registration No, Chassis No, Capacity Kg, Fuel Type, Insurance Expiry). [Authorize(Roles = "LogisticsManager")]
- `GET /api/v1/logistics/drivers` — List licensed fleet drivers, active trips, and safety ratings. [Authorize]
- `POST /api/v1/logistics/drivers` — Onboard delivery driver with driving license and background verification. [Authorize(Roles = "LogisticsManager")]

### 25.2 Route Optimization & Real-Time Tracking
- `GET /api/v1/logistics/trips` — List multi-stop delivery trips with status (Planned, Loading, Dispatched, Delivered). [Authorize]
- `POST /api/v1/logistics/trips` — Create optimized delivery run bundling multiple sales challans into single vehicle route. [Authorize(Roles = "LogisticsManager")]
- `GET /api/v1/logistics/trips/{tripId}/live-location` — Retrieve real-time vehicle GPS coordinates and ETA updates. [Authorize]
- `POST /api/v1/logistics/trips/{tripId}/complete` — Close delivery trip and reconcile fuel vouchers. [Authorize(Roles = "LogisticsManager")]

---

## SECTION 26, 27 & 28: CRM, DMS & EXECUTIVE BI ANALYTICS (280+ APIs)

### 26.1 CRM Pipeline, Leads & Helpdesk Support
- `GET /api/v1/crm/leads` — List prospective sales leads with source, score, and pipeline stage. [Authorize]
- `POST /api/v1/crm/leads` — Ingest new lead from web form, exhibition, or marketing campaign. [Authorize(Roles = "SalesAgent,MarketingManager")]
- `POST /api/v1/crm/leads/{leadId}/convert` — Convert qualified lead into Customer Account and Sales Opportunity. [Authorize(Roles = "SalesAgent,SalesManager")]
- `GET /api/v1/crm/opportunities` — Kanban view of active high-value sales deals by probability tier. [Authorize]
- `GET /api/v1/crm/tickets` — List customer support tickets with SLA deadline and priority. [Authorize]
- `POST /api/v1/crm/tickets` — Create customer support ticket (Subject, Category, Severity, Customer). [Authorize]
- `POST /api/v1/crm/tickets/{ticketId}/reply` — Post customer support response and update SLA timer. [Authorize]
- `POST /api/v1/crm/tickets/{ticketId}/resolve` — Resolve support ticket with resolution notes and CSAT rating trigger. [Authorize]

### 27.1 Document Management System (DMS)
- `GET /api/v1/dms/documents` — Query enterprise documents with full-text search and metadata tagging. [Authorize]
- `POST /api/v1/dms/documents/upload` — Upload document (Contract, Trade License, Drawing, Bank Voucher) with SHA-256 integrity hash. [Authorize]
- `GET /api/v1/dms/documents/{docId}/download` — Securely stream document file with time-limited signed URL. [Authorize]
- `POST /api/v1/dms/documents/{docId}/ocr` — Trigger automated OCR extraction of invoice numbers and tax IDs. [Authorize]

### 28.1 Executive Dashboards & Real-Time BI Telemetry
- `GET /api/v1/analytics/executive/kpis` — Real-time C-suite dashboard metrics (Total Revenue, Gross Margin %, Operating Cash, Net Working Capital). [Authorize(Roles = "Executive,FinanceManager")]
- `GET /api/v1/analytics/sales/trends` — Sales revenue trends by product group, customer tier, and geographic branch. [Authorize]
- `GET /api/v1/analytics/inventory/aging-valuation` — Fast-moving vs slow-moving vs dead stock valuation breakdown. [Authorize]
- `GET /api/v1/analytics/financial/cash-flow-forecast` — 90-day predictive cash flow model based on AR due dates and AP payment schedules. [Authorize(Roles = "FinanceManager,Executive")]

