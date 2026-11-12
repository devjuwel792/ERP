import { useState } from 'react';

export interface ModuleTutorial {
  key: string;
  name: string;
  tier: 'Core' | 'Feature' | 'Addon';
  icon: string;
  shortDescription: string;
  features: string[]; // "কি কি ফিচার আছে"
  howItWorks: { step: number; title: string; description: string }[]; // "কেমনে কাজ করে"
  roles: string[];
  integrationPoints: string[];
  tips: string;
}

export const ALL_TUTORIALS: ModuleTutorial[] = [
  // --- Tier 1: Core Modules ---
  {
    key: 'Core.Organization',
    name: 'Organization & Governance',
    tier: 'Core',
    icon: '🏢',
    shortDescription: 'Multi-tenant, multi-company, multi-branch, and currency governance.',
    features: [
      'Multi-Company Registration under one Commercial Tenant',
      'Branch Hierarchies (Head Office, Regional, Sub-branches)',
      'Department and Cost/Profit Center Hierarchies',
      'Fiscal Year & Calendar Period Controls (July-June, Jan-Dec)',
      'Multi-Currency Exchange Rate Engine with Base Currency'
    ],
    howItWorks: [
      { step: 1, title: 'Company Setup', description: 'Create Legal Entity with Trade License, BIN/TIN, and Base Currency.' },
      { step: 2, title: 'Branch Creation', description: 'Allocate physical branches with addresses, manager assignments, and warehouse linkages.' },
      { step: 3, title: 'Fiscal Periods', description: 'Open fiscal year and 12 monthly posting periods with automated lock dates.' }
    ],
    roles: ['SuperAdmin', 'CompanyAdmin'],
    integrationPoints: ['General Ledger (GL)', 'Security RBAC', 'Branch-wise Data Isolation'],
    tips: 'Always configure fiscal periods before making any financial postings or inventory receipts.'
  },
  {
    key: 'Core.Security',
    name: 'Security & Access Control (RBAC)',
    tier: 'Core',
    icon: '🛡️',
    shortDescription: 'User identity, roles, granular permissions, BCrypt password hashing, and audit logs.',
    features: [
      'Role-Based Access Control (RBAC) across Modules, Pages, and Buttons',
      'BCrypt Password Hashing with minimum work factor 11',
      'JWT Authentication with sliding session refresh',
      'Mandatory Authorization on every mutating endpoint (POST/PUT/DELETE)',
      'Immutable Security Audit Logging (Who, When, What IP, User-Agent)'
    ],
    howItWorks: [
      { step: 1, title: 'Define Roles', description: 'Create granular roles like Accountant, SalesManager, WarehouseSupervisor.' },
      { step: 2, title: 'Assign Permissions', description: 'Grant view, edit, approve, or delete rights per module.' },
      { step: 3, title: 'User Onboarding', description: 'Register user with company and branch isolation, assigning appropriate role.' }
    ],
    roles: ['SuperAdmin', 'SecurityAdmin'],
    integrationPoints: ['Audit Logs', 'Employee Linking', 'Branch Restrictions'],
    tips: 'Use the Command Palette (Ctrl+K) for immediate security navigation and role audits.'
  },
  {
    key: 'Core.MasterData',
    name: 'Universal Master Data Catalog',
    tier: 'Core',
    icon: '📦',
    shortDescription: 'Products, categories, units of measure, customers, and suppliers.',
    features: [
      'Universal Product Catalog with SKU, barcode, and categories',
      'Dual UOM: Purchase Unit, Base Storage Unit, Sales Unit with conversions',
      'Customer & Supplier Business Partners with unified ledger profiles',
      'Customer Credit Limit and Credit Days rules',
      'Universal Document Sequence Number generator'
    ],
    howItWorks: [
      { step: 1, title: 'Define Categories & UOM', description: 'Configure measurement conversions (e.g., 1 Box = 24 Pcs) and product groupings.' },
      { step: 2, title: 'Create Products', description: 'Assign purchase cost, selling price, barcode, reorder levels, and tax rates.' },
      { step: 3, title: 'Partner Onboarding', description: 'Register customers and suppliers with payment terms, credit limits, and addresses.' }
    ],
    roles: ['Admin', 'InventoryManager', 'SalesManager'],
    integrationPoints: ['Sales Orders', 'Purchase Orders', 'WMS Inventory'],
    tips: 'Set accurate reorder thresholds to trigger automated purchase requisition alerts.'
  },
  {
    key: 'Core.Finance',
    name: 'Financial Accounting & General Ledger',
    tier: 'Core',
    icon: '🏛️',
    shortDescription: 'Double-entry GL, Chart of Accounts, Journal entries, AR/AP, and Fixed Asset depreciation.',
    features: [
      '5-Tier Hierarchical Chart of Accounts (Assets, Liabilities, Equity, Income, Expense)',
      'Double-Entry Verification (Total Debit == Total Credit > 0)',
      'Fixed Asset Straight-Line Monthly Depreciation with automatic GL vouchers',
      'Accounts Receivable (AR) & Accounts Payable (AP) aging',
      'Real-time Trial Balance, Balance Sheet, and P&L Statements'
    ],
    howItWorks: [
      { step: 1, title: 'Setup COA', description: 'Establish hierarchical posting accounts and map control accounts for AP/AR/Cash.' },
      { step: 2, title: 'Automatic & Manual Journals', description: 'Transactions post automatic journals; manual adjustments verify debit/credit balance.' },
      { step: 3, title: 'Monthly Close & Depreciation', description: 'Execute depreciation engine to post monthly asset expense vouchers and close books.' }
    ],
    roles: ['ChiefAccountant', 'Accountant', 'Auditor'],
    integrationPoints: ['Sales Invoicing', 'Supplier Bills', 'Payroll Disbursement', 'Fixed Assets'],
    tips: 'Use the Fixed Assets tab to run monthly depreciation with 1-click GL journal creation.'
  },

  // --- Tier 2: Feature Modules ---
  {
    key: 'Module.Sales',
    name: 'Sales & Order Management (O2C)',
    tier: 'Feature',
    icon: '📈',
    shortDescription: 'Quotations, Sales Orders, Credit limit checks, Delivery notes, and Invoicing.',
    features: [
      'Sales Order entry with multi-line items, discounts, and taxes',
      'Automated Customer Credit Limit Enforcement (triggers CreditHold on breach)',
      'Delivery Orders (DO) / Dispatch Challans with carrier tracking',
      'Sales Invoicing with automatic AR ledger posting',
      'Sales Rep performance analytics and margin calculations'
    ],
    howItWorks: [
      { step: 1, title: 'Create Order', description: 'Select customer, add products, verify pricing and applied VAT/discounts.' },
      { step: 2, title: 'Credit Limit Validation', description: 'System checks existing customer balance + order total against credit limit.' },
      { step: 3, title: 'Fulfill & Invoice', description: 'Generate Delivery Order for warehouse dispatch and create final tax invoice.' }
    ],
    roles: ['SalesExecutive', 'SalesManager', 'BillingClerk'],
    integrationPoints: ['Inventory Stock Reservation', 'AR Accounting', 'Delivery Challan'],
    tips: 'If a customer exceeds credit limit, the order automatically transitions to CreditHold pending manager override.'
  },
  {
    key: 'Module.Purchasing',
    name: 'Procurement & 3-Way Matching (P2P)',
    tier: 'Feature',
    icon: '🚚',
    shortDescription: 'Requisitions, Purchase Orders, Goods Received Notes (GRN), and 3-Way Audit.',
    features: [
      'Purchase Requisitions (PR) with departmental budget checks',
      'Purchase Orders (PO) with supplier terms and delivery dates',
      'Goods Received Notes (GRN) with warehouse inspection and Challan verification',
      'Automated 3-Way Matching (PO ↔ GRN ↔ Supplier Bill) with 2% price variance tolerance',
      'Supplier AP Ledger updating and payment scheduling'
    ],
    howItWorks: [
      { step: 1, title: 'Issue PO', description: 'Generate purchase order to approved vendor with agreed unit prices and terms.' },
      { step: 2, title: 'Receive Goods (GRN)', description: 'Warehouse inspects received physical items against vendor challan and signs off.' },
      { step: 3, title: 'Run 3-Way Match', description: 'Audit inspector matches PO quantities and Bill rates; flags any variance over 2%.' }
    ],
    roles: ['PurchaseOfficer', 'WarehouseReceiver', 'AccountsPayable'],
    integrationPoints: ['Inventory Stock In', 'AP Accounting', 'Budgeting'],
    tips: 'Always inspect the 3-Way Match badge before approving supplier payment vouchers.'
  },
  {
    key: 'Module.Inventory',
    name: 'Inventory & Warehouse Management (WMS)',
    tier: 'Feature',
    icon: '📦',
    shortDescription: 'Multi-warehouse stock valuation, lot/serial tracking, and bin locations.',
    features: [
      'Multi-warehouse hierarchy (Central, Regional, Transit)',
      'Bin Coordinate storage (Zone, Aisle, Rack, Shelf, Bin)',
      'Stock Movements: Stock-In, Stock-Out, Internal Transfer, and Scrap',
      'Moving Weighted Average and FIFO costing models',
      'Real-time Low Stock alerts and Reorder Point suggestions'
    ],
    howItWorks: [
      { step: 1, title: 'Define Storage Structure', description: 'Organize warehouse into zones, aisles, and specific storage bins.' },
      { step: 2, title: 'Direct Put-Away', description: 'Inbound GRN goods are assigned to designated empty storage bins.' },
      { step: 3, title: 'Pick & Dispatch', description: 'Outbound sales orders generate picking lists routed through optimal bin paths.' }
    ],
    roles: ['WarehouseManager', 'InventoryClerk', 'ForkliftOperator'],
    integrationPoints: ['Sales Dispatch', 'Procurement GRN', 'Manufacturing WIP'],
    tips: 'Keep bin codes standardized (e.g. A-01-02-04) for fast mobile barcode scanning.'
  },
  {
    key: 'Module.HRM',
    name: 'Human Resource Management & Lifecycle',
    tier: 'Feature',
    icon: '👥',
    shortDescription: 'Employee directory, designations, onboarding/offboarding, and ATS recruitment.',
    features: [
      'Complete Employee Profile (Personal, Emergency, Education, Family, Documents)',
      'Department and Job Designation hierarchy with salary grades',
      'Applicant Tracking System (ATS) for job openings and candidate screening',
      'Automated Onboarding & Offboarding clearance workflows',
      'Employee Document Vault for NID, Passport, certificates, and contracts'
    ],
    howItWorks: [
      { step: 1, title: 'Manpower Requisition', description: 'Department requests new headcount; HR posts job position and collects resumes.' },
      { step: 2, title: 'Hire & Onboard', description: 'Issue offer letter, collect compliance documents, and provision corporate credentials.' },
      { step: 3, title: 'Lifecycle Management', description: 'Manage promotions, transfers, performance records, and eventual relieving clearances.' }
    ],
    roles: ['HRManager', 'Recruiter', 'HRExecutive'],
    integrationPoints: ['Payroll Engine', 'Attendance Geofencing', 'Asset Allocation'],
    tips: 'Link every employee record to an active User account to enable Employee Self-Service (ESS).'
  },
  {
    key: 'Module.Attendance',
    name: 'Attendance & Workforce Shifts',
    tier: 'Feature',
    icon: '⏰',
    shortDescription: 'Biometric sync, mobile GPS geofencing, shift rosters, and leave approvals.',
    features: [
      'Multi-source attendance logging: Biometric fingerprint, Facial recognition, Mobile GPS',
      'Geofencing validation restricting check-ins to authorized company premises',
      'Rotational, Fixed, and Night Shift roster scheduling',
      'Automated Late Entry, Early Departure, and Overtime (OT) calculations',
      'Leave Management with balance tracking and multi-tier approval'
    ],
    howItWorks: [
      { step: 1, title: 'Shift Configuration', description: 'Define work shifts, grace periods (e.g. 15 mins), and weekend off schedules.' },
      { step: 2, title: 'Daily Punch Sync', description: 'Biometric terminals or mobile GPS capture check-in and check-out timestamps.' },
      { step: 3, title: 'Monthly Lock', description: 'HR reviews attendance regularization requests and locks the monthly attendance summary.' }
    ],
    roles: ['HRAdmin', 'ShiftSupervisor', 'Employee'],
    integrationPoints: ['Payroll Gross/Net Calculation', 'Shift Rosters', 'ESS Mobile App'],
    tips: 'Lock attendance on the 1st of every month to feed finalized working days directly into Payroll.'
  },
  {
    key: 'Module.Payroll',
    name: 'Payroll & Compensation Management',
    tier: 'Feature',
    icon: '💵',
    shortDescription: 'Salary structures, tax TDS, deductions, bank advice, and digital payslips.',
    features: [
      'Configurable Salary Structures: Basic, House Rent, Medical, Transport Allowances',
      'Statutory Deductions: Income Tax TDS, Provident Fund (PF), Gratuity',
      'Automated attendance and leave proration for gross to net calculations',
      'Bank Transfer Advice file generation and Mobile Financial Services (bKash) files',
      '1-Click automated Journal Entry creation updating General Ledger and Bank accounts'
    ],
    howItWorks: [
      { step: 1, title: 'Run Payroll Calculation', description: 'System computes net pay based on active employees and locked attendance logs.' },
      { step: 2, title: 'Review & Approve', description: 'Finance manager audits gross pay, deductions, tax withholding, and approves.' },
      { step: 3, title: 'Disburse & Post GL', description: 'Download bank transfer instruction and trigger GL voucher (Dr: Salaries Expense, Cr: Bank).' }
    ],
    roles: ['PayrollOfficer', 'ChiefFinancialOfficer', 'DisbursementManager'],
    integrationPoints: ['Attendance Engine', 'General Ledger', 'Employee Bank Accounts'],
    tips: 'Download the generated bank format text file directly into your corporate banking portal for bulk payouts.'
  },
  {
    key: 'Module.Manufacturing',
    name: 'Manufacturing & Production (MRP)',
    tier: 'Feature',
    icon: '⚙️',
    shortDescription: 'Multi-level BOM, Work Orders, shop floor execution, and production costing.',
    features: [
      'Multi-level Bill of Materials (BOM) with raw materials, sub-assemblies, and scrap %',
      'Work Orders (WO) with targeted outputs, scheduled start, and due dates',
      'Shop floor routing and Job Cards for machine operator tracking',
      'WIP Material Consumption vs Standard BOM variance calculation',
      'Finished goods inventory receipt and automated production costing'
    ],
    howItWorks: [
      { step: 1, title: 'Formulate BOM', description: 'Define all raw material components, required quantities, and standard batch sizes.' },
      { step: 2, title: 'Release Work Order', description: 'Generate production work order; system reserves raw materials in warehouse.' },
      { step: 3, title: 'Record Completion', description: 'Log completed finished units, scrap quantities, and automatically adjust inventory stock.' }
    ],
    roles: ['ProductionManager', 'PlantSupervisor', 'MachineOperator'],
    integrationPoints: ['Inventory Stock Deduction', 'Quality Inspection (QMS)', 'Cost Accounting'],
    tips: 'Review scrap percentages regularly to calibrate your Standard Cost vs Actual Production Cost.'
  },
  {
    key: 'Module.QMS',
    name: 'Quality Management System (QMS)',
    tier: 'Feature',
    icon: '✅',
    shortDescription: 'Incoming, in-process, and final inspection, AQL sampling, and CAPA resolution.',
    features: [
      'Inspection checklists for Incoming Raw Materials, In-Process, and Finished Goods',
      'Acceptable Quality Limit (AQL) statistical sampling standards',
      'Defect classification: Critical, Major, Minor with quarantine hold triggers',
      'Corrective and Preventive Action (CAPA) tracking and investigation',
      'Quality Certificates (Certificate of Analysis - COA) generation'
    ],
    howItWorks: [
      { step: 1, title: 'Trigger Inspection', description: 'Arrival of GRN or completion of Work Order queues quality inspection task.' },
      { step: 2, title: 'Sample & Test', description: 'Inspector evaluates sample units against defined tolerance parameters.' },
      { step: 3, title: 'Sign-off Status', description: 'Mark as Passed (releases to stock) or Rejected (generates Debit Note to supplier).' }
    ],
    roles: ['QualityInspector', 'QAManager', 'PlantDirector'],
    integrationPoints: ['Procurement GRN', 'Manufacturing Finished Goods', 'Supplier Scorecards'],
    tips: 'AQL 2.5 is the recommended default standard for finished commercial goods.'
  },
  {
    key: 'Module.Project',
    name: 'Project & Task Management',
    tier: 'Feature',
    icon: '📊',
    shortDescription: 'Interactive Gantt charts, Kanban tasks, timesheets, and project accounting.',
    features: [
      'Project Creation with client linkage, budget, milestones, and start/end dates',
      'Task breakdown with dependencies, priorities, and assigned personnel',
      'Interactive Kanban board with drag-and-drop status stages',
      'Timesheet logging with billable vs non-billable hour classification',
      'Project profitability analysis (Budget vs Actual Cost vs Milestone Billed)'
    ],
    howItWorks: [
      { step: 1, title: 'Initiate Project', description: 'Define scope, milestones, customer contract reference, and allocated budget.' },
      { step: 2, title: 'Assign & Track Tasks', description: 'Breakdown work packages; team members update task progress on Kanban board.' },
      { step: 3, title: 'Log Time & Bill', description: 'Engineers submit timesheets; system computes labor cost and triggers milestone invoices.' }
    ],
    roles: ['ProjectManager', 'TeamLead', 'Developer', 'ClientAuditor'],
    integrationPoints: ['Sales Milestone Invoicing', 'Employee Timesheets', 'Finance Profitability'],
    tips: 'Use the Kanban view to spot bottlenecks before they impact project milestone completion.'
  },
  {
    key: 'Module.Logistics',
    name: 'Logistics, Fleet & Consignments',
    tier: 'Feature',
    icon: '🚛',
    shortDescription: 'Vehicle telematics, driver rosters, multi-stop delivery routes, and tracking.',
    features: [
      'Vehicle Master Register (capacity, fuel type, fitness certificate expiry)',
      'Driver directory with commercial driving license tracking',
      'Consignment Dispatch with real-time tracking codes',
      'Multi-stop Delivery Route Optimization and carrier allocation',
      'Digital Proof of Delivery (POD) capture with customer signature'
    ],
    howItWorks: [
      { step: 1, title: 'Create Consignment', description: 'Link confirmed Sales Order challans to outbound consignment package.' },
      { step: 2, title: 'Assign Vehicle & Driver', description: 'Allocate suitable capacity vehicle and dispatch driver with route manifesto.' },
      { step: 3, title: 'Confirm Delivery', description: 'Customer confirms physical delivery receipt; system updates consignment status.' }
    ],
    roles: ['LogisticsSupervisor', 'FleetManager', 'Driver'],
    integrationPoints: ['Sales Order Challan', 'Warehouse Outbound', 'Fuel Logs'],
    tips: 'Track vehicle fitness expiry dates to prevent commercial transit penalties.'
  },
  {
    key: 'Module.Helpdesk',
    name: 'Customer Support & Helpdesk Ticketing',
    tier: 'Feature',
    icon: '🛟',
    shortDescription: 'SLA ticket routing, multi-channel intake, knowledge base, and CSAT ratings.',
    features: [
      'Multi-channel Ticket intake (Email, Customer Portal, WhatsApp, Phone)',
      'Service Level Agreement (SLA) response and resolution time timers',
      'Automated Ticket Assignment based on department and technician skills',
      'Internal technical notes, canned responses, and ticket escalation rules',
      'Customer Satisfaction (CSAT) survey upon ticket resolution'
    ],
    howItWorks: [
      { step: 1, title: 'Ticket Creation', description: 'Customer inquiry logs ticket with priority (Urgent, High, Medium, Low).' },
      { step: 2, title: 'Agent Assignment', description: 'Support agent diagnoses problem and corresponds with customer via thread.' },
      { step: 3, title: 'Resolution & Sign-off', description: 'Issue resolved; solution added to knowledge base and customer provides rating.' }
    ],
    roles: ['SupportAgent', 'HelpdeskLead', 'CustomerCareExecutive'],
    integrationPoints: ['CRM Customer Timeline', 'Sales Inquiries', 'Knowledge Base'],
    tips: 'Mark common resolutions as Public Articles to deflect repetitive inquiries.'
  },
  {
    key: 'Module.Contracts',
    name: 'Contract & Legal Agreement Management',
    tier: 'Feature',
    icon: '📜',
    shortDescription: 'Contract lifecycles, milestone deliverables, renewals, and e-signatures.',
    features: [
      'Contract Repository across Customer SLAs, Supplier NDAs, and Leases',
      'Milestone Deliverable and Financial Payment tracking',
      'Contract Renewal advance alerts (90, 60, 30 days prior)',
      'Multi-tier internal legal approval and digital signature integration',
      'Tamper-evident legal audit trails and litigation case tracking'
    ],
    howItWorks: [
      { step: 1, title: 'Draft Agreement', description: 'Generate agreement using approved templates and fill variable commercial terms.' },
      { step: 2, title: 'Review & Sign', description: 'Internal legal counsel reviews and both parties sign digitally.' },
      { step: 3, title: 'Monitor Obligations', description: 'Track ongoing contractual deliverables, payment milestones, and expiry renewals.' }
    ],
    roles: ['LegalCounsel', 'ComplianceOfficer', 'ExecutiveDirector'],
    integrationPoints: ['Vendor AP Bills', 'Customer AR Contracts', 'DMS Documents'],
    tips: 'Enable auto-renew warnings 60 days before contract expiry to avoid service lapses.'
  },
  {
    key: 'Module.DMS',
    name: 'Document Management System (DMS)',
    tier: 'Feature',
    icon: '📁',
    shortDescription: 'Central repository, version control, OCR tags, and tamper-evident audit logs.',
    features: [
      'Hierarchical Folder and Subfolder document repository',
      'Full-format file support (PDF, DOCX, XLSX, Images, CAD drawings)',
      'Document Versioning (v1.0, v1.1) with rollback capabilities',
      'Optical Character Recognition (OCR) tagging for scanned receipts and agreements',
      'Granular Download and View permissions with tamper-evident audit logs'
    ],
    howItWorks: [
      { step: 1, title: 'Upload & Index', description: 'Upload document; system indexes text, calculates file checksum, and assigns version.' },
      { step: 2, title: 'Set Access Rights', description: 'Grant department-level or role-level view/download permissions.' },
      { step: 3, title: 'Audit Tracking', description: 'Every view, download, or revision is logged with user timestamp and IP.' }
    ],
    roles: ['DocumentController', 'AllEmployees', 'ExternalAuditor'],
    integrationPoints: ['HR Documents Vault', 'Engineering Drawings', 'Financial Audit Vouchers'],
    tips: 'Use OCR tags to instantly locate scanned physical paper vouchers and supplier invoices.'
  },
  {
    key: 'Module.POS',
    name: 'Retail Point of Sale (POS)',
    tier: 'Feature',
    icon: '🛒',
    shortDescription: 'Counter shift checkout, thermal receipt printing, and barcode scanner.',
    features: [
      'High-speed barcode scanner and quick-sell touchscreen grid',
      'Cash register shift management (Opening Float, Mid-shift Drop, Closing Count)',
      'Multi-payment methods: Cash, Card, and Mobile Money (bKash/Nagad)',
      'Offline checkout resilience with local PowerSync SQLite sync queue',
      'Thermal receipt printing (58mm / 80mm) with ESC/POS pulse'
    ],
    howItWorks: [
      { step: 1, title: 'Open Shift', description: 'Cashier enters drawer opening cash float and terminal is declared active.' },
      { step: 2, title: 'Scan & Pay', description: 'Barcode scanner populates cart; select payment mode and print receipt.' },
      { step: 3, title: 'Z-Report Close', description: 'Count physical drawer cash against calculated sales and close shift.' }
    ],
    roles: ['Cashier', 'StoreManager', 'RetailSupervisor'],
    integrationPoints: ['Inventory Stock Deduction', 'GL Cash Book', 'Customer Loyalty'],
    tips: 'Works 100% offline! When internet drops, sales continue locally and auto-sync when online.'
  },
  {
    key: 'Module.CRM',
    name: 'Customer Relationship Management (CRM)',
    tier: 'Feature',
    icon: '🎯',
    shortDescription: 'Lead qualification, pipeline Kanban, opportunities, and customer 360.',
    features: [
      'Lead capture from website, social media, and direct entry',
      '5-Stage Visual Kanban Pipeline (New, Contacted, Qualified, Proposal, Won)',
      'Opportunity probability weighting and expected revenue forecasting',
      'Customer 360 timeline (meetings, phone calls, quotations, orders)',
      'Customer credit information and automated duplicate detection'
    ],
    howItWorks: [
      { step: 1, title: 'Capture Lead', description: 'Enter prospective customer details and assign sales agent.' },
      { step: 2, title: 'Qualify & Propose', description: 'Drag card through Kanban stages as negotiations progress.' },
      { step: 3, title: 'Convert to Order', description: 'When marked "Won", system converts lead into active Business Partner.' }
    ],
    roles: ['SalesRepresentative', 'SalesDirector', 'AccountExecutive'],
    integrationPoints: ['Sales Quotations', 'Master Business Partners', 'Campaign Tracking'],
    tips: 'Drag and drop cards across the Kanban columns to immediately update sales forecast velocity.'
  },

  // --- Tier 3: Industry Add-ons ---
  {
    key: 'Addon.Restaurant',
    name: 'Restaurant, Cafe & Hospitality Pack',
    tier: 'Addon',
    icon: '🍽️',
    shortDescription: 'Table layout visualizer, Kitchen Display (KDS), KOT, recipe ingredient costing.',
    features: [
      'Interactive Dining Floor Table Visualizer with occupancy status',
      'Kitchen Order Ticket (KOT) generation and Kitchen Display System (KDS)',
      'Recipe BOM with raw ingredient auto-deduction (e.g. Rice, Oil, Spices)',
      'Split Billing, Service Charge calculations, and Food Waste Logs'
    ],
    howItWorks: [
      { step: 1, title: 'Seat Guests', description: 'Select table on dining grid and record guest count.' },
      { step: 2, title: 'Punch Order', description: 'Items send digital ticket directly to kitchen display (KDS).' },
      { step: 3, title: 'Checkout & Cost', description: 'Print bill and system automatically deducts recipe raw ingredients from pantry stock.' }
    ],
    roles: ['Waiter', 'HeadChef', 'RestaurantCashier', 'F&BManager'],
    integrationPoints: ['Inventory Pantry Stock', 'Retail POS Checkout', 'Waste Journal'],
    tips: 'Configure recipe ingredient quantities accurately to track raw meat and vegetable inventory.'
  },
  {
    key: 'Addon.School',
    name: 'School & Education Management Pack',
    tier: 'Addon',
    icon: '🎓',
    shortDescription: 'Student admissions (SIS), class routines, gate attendance SMS, exams, and fees.',
    features: [
      'Student Information System (SIS) with parent and guardian profiles',
      'Class and Section routines with teacher subject assignments',
      'RFID Gate Attendance with automated instant SMS alerts to parents',
      'Exam Gradebook with GPA calculation and printable report cards',
      'Monthly Tuition Fee collection with automated receipt vouchers'
    ],
    howItWorks: [
      { step: 1, title: 'Enroll Student', description: 'Admit student into Class/Section and generate ID card with RFID badge.' },
      { step: 2, title: 'Daily Attendance', description: 'Gate scanner marks attendance and dispatches SMS notification to guardians.' },
      { step: 3, title: 'Fee Collection', description: 'Accountant issues fee invoice; payment automatically updates school bank ledger.' }
    ],
    roles: ['Principal', 'Teacher', 'SchoolAccountant', 'Parent'],
    integrationPoints: ['SMS Gateway', 'General Ledger Fees', 'Biometric Gate Scanner'],
    tips: 'Set up fee concession categories for siblings or scholarship recipients before generating term fees.'
  },
  {
    key: 'Addon.Healthcare',
    name: 'Hospital, Clinic & Healthcare Pack',
    tier: 'Addon',
    icon: '🏥',
    shortDescription: 'Doctor appointments (OPD), bed allocation (IPD), EMR records, and lab testing.',
    features: [
      'Patient Unique Health ID (UHID) and Electronic Medical Records (EMR)',
      'Outpatient Department (OPD) doctor appointment scheduling and queue display',
      'Inpatient Department (IPD) ward and cabin bed allocation with daily charges',
      'Diagnostic Pathology Lab test orders with digital result reporting'
    ],
    howItWorks: [
      { step: 1, title: 'Register UHID', description: 'Create permanent patient medical ID card.' },
      { step: 2, title: 'Doctor Consultation', description: 'Physician records vitals, diagnoses, and digital prescriptions.' },
      { step: 3, title: 'Discharge & Billing', description: 'Consolidate doctor fees, bed rent, medications, and lab charges into itemized bill.' }
    ],
    roles: ['Doctor', 'Nurse', 'HospitalBilling', 'LabTechnician'],
    integrationPoints: ['Pharmacy Stock', 'Diagnostic Equipment', 'Cash Counter'],
    tips: 'Always search patients by UHID or mobile number to maintain lifetime medical history.'
  },
  {
    key: 'Addon.Garments',
    name: 'RMG Garments & Apparel Manufacturing Pack',
    tier: 'Addon',
    icon: '✂️',
    shortDescription: 'Style tech packs, fabric consumption, cutting bundles, and export LCs.',
    features: [
      'Style Tech Pack with detailed size specs and fabric consumption charts (CAD/CAM)',
      'Fabric Inward Inspection with 4-Point System quality rating',
      'Cutting Room Bundle generation with Barcode / QR bundle cards',
      'Sewing Line Balancing and hourly production output tracking',
      'Commercial Export Letter of Credit (LC) and shipment documentation'
    ],
    howItWorks: [
      { step: 1, title: 'Style Costing', description: 'Calculate yarn/fabric consumption and trims cost per dozen units.' },
      { step: 2, title: 'Cutting & Bundling', description: 'Generate barcode bundle tickets for cut fabric plies.' },
      { step: 3, title: 'Sewing & Packing', description: 'Scan bundle tickets across sewing lines and pack into cartons for LC export.' }
    ],
    roles: ['Merchandiser', 'CuttingMaster', 'LineSupervisor', 'CommercialManager'],
    integrationPoints: ['Inventory Fabric Rolls', 'Export LC Banking', 'Work Orders'],
    tips: 'Track fabric shrinkage test results before spreading to prevent size out-of-tolerance rejects.'
  },
  {
    key: 'Addon.RealEstate',
    name: 'Real Estate & Construction Pack',
    tier: 'Addon',
    icon: '🏗️',
    shortDescription: 'Civil BOQ estimation, site stores, subcontractor billing, and installment schedules.',
    features: [
      'Bill of Quantities (BOQ) estimation for civil construction items (Rod, Cement, Sand)',
      'Site Store inventory requisition and material issue slips',
      'Subcontractor Work Measurement (Running Account / RA Bills) with retention deductions',
      'Apartment & Commercial Space booking with customized installment payment schedules'
    ],
    howItWorks: [
      { step: 1, title: 'BOQ Estimation', description: 'Load architectural civil BOQ with itemized material rates.' },
      { step: 2, title: 'Site Material Issue', description: 'Issue cement, steel rods, and bricks from site store against engineering indent.' },
      { step: 3, title: 'RA Billing & Booking', description: 'Verify contractor executed work and issue installment demands to apartment buyers.' }
    ],
    roles: ['ProjectEngineer', 'QuantitySurveyor', 'SiteSupervisor', 'SalesHead'],
    integrationPoints: ['Project Accounting', 'Site Inventory', 'Customer Installments'],
    tips: 'Deduct standard 5% retention money on all subcontractor RA bills until completion defect liability period.'
  }
];

interface Props {
  initialModuleKey?: string;
  onClose?: () => void;
}

export function TutorialsHub({ initialModuleKey, onClose }: Props) {
  const [selectedKey, setSelectedKey] = useState<string>(initialModuleKey || 'Core.Finance');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tierFilter, setTierFilter] = useState<'All' | 'Core' | 'Feature' | 'Addon'>('All');

  const filteredTutorials = ALL_TUTORIALS.filter((t) => {
    const matchesTier = tierFilter === 'All' || t.tier === tierFilter;
    const matchesSearch =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.features.some((f) => f.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTier && matchesSearch;
  });

  const activeTutorial = ALL_TUTORIALS.find((t) => t.key === selectedKey) || ALL_TUTORIALS[0];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-800 text-white p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📚</span>
            <h2 className="text-xl font-bold">Enterprise ERP Knowledge Hub & Tutorials</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-100 border border-blue-400/40 font-semibold">
              Sections 1 to 28 + Addons
            </span>
          </div>
          <p className="text-xs text-blue-100/80 mt-1 max-w-2xl">
            প্রতিটি মডিউলের বিস্তারিত কাজের ধাপ ("কেমনে কাজ করে") এবং সকল ফিচারের তালিকা ("কি কি ফিচার আছে")।
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition text-white border border-white/20"
          >
            ✕ Close Tutorial
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search tutorial by feature, keyword (e.g. BOM, credit limit, 3-way, depreciation)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-96 text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto text-xs">
          {(['All', 'Core', 'Feature', 'Addon'] as const).map((tier) => (
            <button
              key={tier}
              onClick={() => setTierFilter(tier)}
              className={`px-3 py-1.5 rounded-md font-semibold transition ${
                tierFilter === tier
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tier === 'All' ? '🌐 All Modules' : tier === 'Core' ? '🏛️ Core' : tier === 'Feature' ? '⚙️ Features' : '🏭 Add-ons'}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* Module Sidebar List */}
        <div className="lg:col-span-4 border-r border-slate-200 p-3 space-y-1.5 overflow-y-auto max-h-[640px] bg-slate-50/40">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
            Available Modules ({filteredTutorials.length})
          </div>
          {filteredTutorials.map((tut) => {
            const isSelected = tut.key === activeTutorial.key;
            return (
              <button
                key={tut.key}
                onClick={() => setSelectedKey(tut.key)}
                className={`w-full text-left p-3 rounded-lg border transition flex items-start gap-3 ${
                  isSelected
                    ? 'bg-blue-50 border-blue-400 text-blue-900 shadow-2xs'
                    : 'bg-white border-slate-200/80 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="text-xl shrink-0 mt-0.5">{tut.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-xs truncate">{tut.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase ${
                        tut.tier === 'Core'
                          ? 'bg-purple-100 text-purple-700 border border-purple-200'
                          : tut.tier === 'Feature'
                          ? 'bg-blue-100 text-blue-700 border border-blue-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {tut.tier}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{tut.shortDescription}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Module Tutorial Content */}
        <div className="lg:col-span-8 p-6 space-y-6 overflow-y-auto max-h-[640px]">
          {/* Module Banner */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl p-2.5 rounded-xl bg-slate-100 border border-slate-200">
                {activeTutorial.icon}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">{activeTutorial.name}</h3>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                    {activeTutorial.key}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{activeTutorial.shortDescription}</p>
              </div>
            </div>

            <div className="text-right">
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase inline-block ${
                  activeTutorial.tier === 'Core'
                    ? 'bg-purple-100 text-purple-700'
                    : activeTutorial.tier === 'Feature'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                Tier: {activeTutorial.tier}
              </span>
            </div>
          </div>

          {/* Section A: কি কি ফিচার আছে (Feature List) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                ১. কি কি ফিচার আছে (Key Features & Capabilities)
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeTutorial.features.map((feature, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50/70 border border-slate-200/90 rounded-lg p-3 text-xs text-slate-700 flex items-start gap-2.5 hover:bg-slate-50 transition"
                >
                  <span className="text-emerald-600 font-bold shrink-0">✓</span>
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section B: কেমনে কাজ করে (How it works - Operational Workflow) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                ২. কেমনে কাজ করে (Step-by-Step Workflow & SOP)
              </h4>
            </div>

            <div className="space-y-2.5">
              {activeTutorial.howItWorks.map((step) => (
                <div
                  key={step.step}
                  className="border border-slate-200 rounded-lg p-3.5 bg-white flex items-start gap-3 shadow-2xs"
                >
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {step.step}
                  </span>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{step.title}</h5>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section C: Roles, Data Flows, & Pro-tips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50">
              <h5 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <span>👥</span> অনুমোদিত রোলসমূহ (Authorized Roles)
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {activeTutorial.roles.map((r) => (
                  <span key={r} className="text-[11px] px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-medium">
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50">
              <h5 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <span>🔄</span> অটোমেটেড ইন্টিগ্রেশন (Cross-Module Integration)
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {activeTutorial.integrationPoints.map((ip) => (
                  <span key={ip} className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                    {ip}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Pro-Tips Callout */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
            <span className="text-base shrink-0">💡</span>
            <div>
              <span className="font-bold">গুরুত্বপূর্ণ টিপস ও সতর্কতা: </span>
              <span>{activeTutorial.tips}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

