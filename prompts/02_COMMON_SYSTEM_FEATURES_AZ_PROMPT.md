# A TO Z COMMON SYSTEM FEATURES IMPLEMENTATION PROMPT

> **Role & Instruction:**  
> You are the Enterprise Systems Lead Architect and Core UI/UX Framework Designer. You must implement the following **Universal Core Platform Features (A to Z)** across all business modules in this ERP. These 36 feature categories represent the shared, reusable backbone of the entire product.
> 
> **Architectural Standard Enforcement:**
> - **Backend ORM & Querying:** High-performance **Dapper** with **PostgreSQL Native Driver (`Npgsql`)** and Repository / UnitOfWork pattern.
> - **Frontend Local-First Architecture:** **PowerSync Client (`@powersync/web`)** backed by **SQLite WebAssembly (`wa-sqlite` / OPFS)** for offline-first transactional reads/writes with cloud synchronization.
> - **State Management & Networking:** **Redux Toolkit + RTK Query** with mutex-protected automatic JWT token rotation.
> - **UI Design System:** **Tailwind CSS v4** + **TanStack Table v8** + Headless Primitives + Accessible Components.

---

## 1. Authentication & Account Security
- Email & Password Login
- Phone Number Login
- Username Login
- OTP Verification (Email & SMS)
- Email Verification flow
- Phone Verification flow
- Forgot Password request
- Reset Password with secure cryptographic token
- Change Password (with current password verification)
- Two-Factor Authentication (2FA) via TOTP Authenticator apps
- Multi-Factor Authentication (MFA)
- Google OAuth 2.0 Login
- Microsoft OAuth 2.0 / Azure AD Login
- Social Login framework
- Single Sign-On (SSO) integration (SAML 2.0 / OpenID Connect)
- OAuth 2.0 / OpenID Connect provider support
- Account Lockout after configurable failed attempts (default: 5)
- Login Attempt Limiting & IP rate limiting
- CAPTCHA Protection on suspicious login spikes
- Trusted Devices registry
- Active Session Management (view devices, browsers, IPs, last active)
- Logout From All Devices (token revocation)
- Session Expiration with grace period and slide renewal
- Strict Password Policy (minimum length, special characters, uppercase, numbers, history)
- User Login History log
- Suspicious Login Detection (geo-velocity, unrecognized device)
- Account Deactivation request & processing
- Account Recovery workflow

---

## 2. User Management
- User List with status indicators and search
- Create User with role and organization assignment
- Edit User details and contact info
- Delete User (enforcing soft delete and referential safety)
- User Details comprehensive view
- User Profile management
- Profile Picture upload, crop, and thumbnail generation
- User Status toggling (Active / Inactive / Suspended / Pending Invitation)
- Active/Inactive User filtering
- User Invitation via secure expiring email links
- Bulk User Creation via structured UI
- User Import via Excel/CSV
- User Export to Excel/CSV/PDF
- User Assignment to Company, Branch, and Department
- User Transfer between branches and business units
- User Activity log viewer
- User Login History viewer
- User Device Management (inspect & revoke linked mobile/desktop apps)
- User Suspension with immediate token invalidation
- User Reactivation flow

---

## 3. Role & Permission Management
- Role Management dashboard
- Create Custom Role
- Edit Role capabilities
- Delete Role (with protection for system-critical roles)
- Role Assignment to users (single or multiple roles)
- Role-based Access Control (RBAC) engine
- Granular Permission Matrix (grid of modules vs actions)
- Module Permissions (enable/disable entire modules per role)
- Menu Permissions (control navigation item visibility)
- Page Permissions (grant/revoke access to specific routes)
- Button-level Permissions (control Create, Edit, Delete, Export, Approve buttons)
- Field-level Permissions (read-only, editable, or hidden for sensitive fields like salary/cost)
- View Permission
- Create Permission
- Edit Permission
- Delete Permission
- Approve Permission
- Export Permission
- Branch-level Access isolation
- Department-level Access isolation
- Data-level / Record-ownership Restrictions (view own records, view department records, view all)
- Custom Permission Groups

---

## 4. Organization Management
- Multiple Company Support under a single tenant
- Multiple Branch Support per company
- Multiple Department Support per branch/company
- Division Management
- Team Management
- Business Unit Management
- Visual Organization Chart (interactive tree)
- Reporting Hierarchy configuration
- Employee Assignment to company/branch/department
- Branch Assignment
- Department Assignment
- Instant Company Switching in UI
- Instant Branch Switching in UI
- Organization Settings
- Company Branding customization
- Company Logo upload (light and dark mode versions)
- Comprehensive Company Profile (tax numbers, addresses, contacts)

---

## 5. Dashboard & Analytics
- Global Dashboard with tenant overview
- Role-based Dashboard (custom default per role)
- User-specific Dashboard customization
- KPI Cards with trend percentages and sparklines
- Statistics Cards
- Charts & Graphs library (responsive SVG)
- Bar Charts (single, stacked, grouped)
- Line Charts (multi-series, smoothed)
- Pie Charts & Doughnut Charts
- Area Charts (cumulative volume)
- Trend Analysis over time
- Comparison Analytics (Current Period vs Previous Period / Year-over-Year)
- Date Range Filter (Today, This Week, This Month, Quarter, Year, Custom)
- Branch Filter
- Department Filter
- Custom Dashboard Builder
- Widget Management (catalog of reusable metric widgets)
- Drag & Drop Widgets rearrangement
- Dashboard Customization persistence per user
- Dashboard Export as PDF or Excel summary
- Saved Dashboard Layouts
- Real-time Dashboard Updates via SignalR

---

## 6. Navigation & Layout
- Responsive Sidebar (desktop, tablet, mobile collapse)
- Collapsible Sidebar with memory state
- Nested Multi-level Menus
- Dynamic Menu rendering based on licensed modules
- Role-based Menu filtering (hides unauthorized screens)
- Top Navigation Bar with breadcrumbs, quick actions, and user menu
- Breadcrumb Navigation with clickable history
- Tab Navigation for multi-document workflows
- Quick Navigation drawer
- Recent Pages list
- Favorite Pages / Bookmarks
- Pinned Pages for rapid daily access
- Global Search shortcut (`Ctrl+K` / `Cmd+K`)
- Command Palette for instant navigation and action triggering
- Keyboard Shortcuts for common operational actions
- Quick Create Menu (+ button for Invoice, PO, Task, Customer, Employee)
- Navigation History tracking
- Mobile-optimized Drawer Navigation
- Fullscreen Mode for data-dense tables, POS, and dashboards

---

## 7. Global Search & Filtering
- Universal Global Search across all entities
- Module-wise Search filters
- Advanced Search modal with field-specific queries
- Real-time Search Suggestions / Autocomplete
- Search History retention
- Recent Searches shortcut
- Saved Searches with custom names
- Multi-field Search across names, codes, SKUs, phones, emails
- Exact Match Search vs Fuzzy Search (`pg_trgm`)
- Date Filters (creation date, transaction date, due date)
- Status Filters (multi-select status badges)
- Category Filters
- Branch Filters
- Department Filters
- Custom Filters for user-defined attributes
- Multiple Filter Combinations with AND/OR logic
- Filter Presets (save current filter state for 1-click reuse)
- Clear All Filters single action
- Search Results Export

---

## 8. CRUD & Data Management
- Create Record modal / page
- View Record details drawer / page
- Edit Record form
- Delete Record (protected by confirmation and dependency checks)
- Soft Delete (`IsDeleted = true`, retaining foreign key history)
- Restore Deleted Record
- Permanent Delete (restricted to Super Admin with audit confirmation)
- Duplicate Record (clone existing record into new draft)
- Archive Record for completed/inactive records
- Unarchive Record
- Bulk Create via batch input
- Bulk Edit selected records
- Bulk Delete selected records
- Bulk Archive selected records
- Bulk Restore selected records
- Bulk Status Change across multiple rows
- Record Locking during active edits / approval processing
- Record Versioning with incremental revision tracking
- Record History timeline
- Related Records sub-lists and relational tabs
- Parent-child Relationships management (e.g., Header + Line Items)

---

## 9. Advanced Table Management
- Dynamic Data Table built on `@tanstack/react-table` (v8) with headless rendering
- Client-side and Local-First SQLite virtualized queries powered by PowerSync
- Server-side Pagination with customizable page sizes (10, 25, 50, 100, 500)
- Optimized Dapper parameterized count and window function queries (`ROW_NUMBER() OVER (...)`)
- Column Sorting (ascending, descending, neutral)
- Multi-column Sorting
- Column Visibility toggling (show/hide individual columns)
- Column Reordering via drag-and-drop
- Column Resizing with width persistence
- Sticky Header during vertical scroll
- Sticky Columns (e.g., Checkbox, Code, Actions) during horizontal scroll
- Row Selection (single row, multi-row, select all matching query)
- Bulk Actions toolbar on row selection
- Inline Editing for quick data corrections
- Expandable Rows for nested line items and details
- Row Grouping by category, status, or date
- Table Density Settings (Compact, Normal, Comfortable)
- Custom Table Views
- Saved Table Layouts per user
- Table Export to Excel, CSV, and PDF
- Print Table view
- Fully Responsive Table layout with mobile card fallback

---

## 10. Form Management
- Reusable Form Components built with `shadcn/ui` + `react-hook-form`
- Dynamic Form Builder for runtime entity extension
- Custom Form Builder
- Multi-step Forms / Wizards for complex workflows
- Conditional Fields (show/hide fields based on previous inputs)
- Dependent Dropdowns (Country → State → City → Area)
- Dynamic Fields (dynamic line item repeaters)
- Required Field Validation indicators and client enforcement
- Input Masking (phone numbers, currency, credit cards, national IDs)
- Auto-generated Fields (sequential document codes, barcodes)
- Default Values configuration
- Form Draft saving in browser local storage
- Auto-save capabilities for long-form entries
- Form Reset to initial pristine state
- Form Preview mode before submission
- Form Templates for standardized entries
- Field-level Permissions (disable/mask fields for unauthorized roles)
- Form Submission History
- Unsaved Changes Warning on route navigation or tab closure

---

## 11. Validation & Error Handling
- Client-side Validation powered by `Zod` schemas
- Server-side Validation powered by `FluentValidation`
- Required Field Validation
- Email Validation (syntax and DNS check where necessary)
- Phone Number Validation with international regex standards
- Number & Currency Validation (min/max range, decimal precision)
- Date Range Validation (e.g., End Date >= Start Date)
- File Validation (MIME type verification, file size limits)
- Duplicate Detection across unique keys (email, SKU, code, tax ID)
- Business Rule Validation (e.g., credit limit check, stock availability)
- Cross-field Validation
- Custom, localized Validation Messages
- API Error Handling with standard `ProblemDetails` RFC 7807 responses
- Global React Error Boundary catching unhandled exceptions
- 404 Not Found Page with navigation options
- 403 Access Denied Page with role request option
- 500 Internal Server Error Page with incident tracking ID
- Network Error Handling with offline detection toast
- Retry Mechanism with exponential backoff via `Polly` / RTK Query
- Centralized Error Logging to Sentry and Seq

---

## 12. Notification Management
- In-app Notifications with real-time popup toasts
- Email Notifications via transactional templates
- SMS Notifications via telecom gateways
- Push Notifications (Web Push & Mobile Push via FCM)
- WhatsApp Business Notifications (official Cloud API)
- Browser Desktop Notifications
- Real-time Notifications delivered via SignalR Hubs
- Notification Center dropdown and dedicated page
- Unread Notification Count badge
- Mark as Read per notification
- Mark All as Read single action
- Delete Notification
- Notification Preferences (user-configurable per channel)
- Notification Templates with dynamic variable placeholders
- Notification Scheduling for future delivery
- Notification Rules (trigger on entity events)
- Event-based Notifications (Order placed, Approval needed, Stock low)
- Notification Delivery Logs
- Failed Notification Tracking and automated retry queue

---

## 13. Activity & Audit Logs
- Comprehensive User Activity Logs
- Login Activity logs (timestamp, IP, browser, OS, outcome)
- Logout Activity logs
- Create Activity tracking
- Update Activity tracking
- Delete Activity tracking
- Approval Activity tracking
- Export Activity tracking (logs who downloaded sensitive data)
- Import Activity tracking
- Record Change History showing exact diffs
- Before / After Values recorded in structured JSONB
- IP Address Tracking
- Device Information (User-Agent parsing)
- Browser & Operating System Information
- Precise Timestamp Tracking (UTC with local timezone display)
- Immutable Audit Trail (append-only database design)
- Audit Log Search across actor, entity, date, and action
- Audit Log Export for regulatory compliance
- Immutable Audit Records protected against tampering

---

## 14. File & Document Management
- File Upload controller with chunked upload support
- Multiple File Upload simultaneously
- Drag & Drop Upload zones
- File Preview modal
- Image Preview with zoom and rotation
- PDF Preview in browser viewer
- Document Preview (Office docs via viewer)
- Secure File Download via expiring signed URLs
- File Delete with permission verification
- File Rename and metadata editing
- File Versioning (upload revisions with history)
- File Categorization into predefined types
- File Tags for taxonomy and filtering
- Folder Management (nested hierarchical directories)
- File Search across filename, metadata, and tags
- File Sharing internally and externally
- File Permissions (Public, Internal, Confidential, Restricted)
- Attachment Management on every transactional entity
- File Size Restrictions configurable per tenant
- File Type Restrictions (allowlist of safe extensions)
- Virus & Malware Scanning on upload stream
- Cloud Storage Integration (S3 / GCS / Azure Blob / MinIO)
- Storage Usage Monitoring and quota warnings

---

## 15. Import & Export
- Excel (.xlsx) Import with header mapping
- CSV (.csv) Import with delimiter detection
- Excel Export with formatted tables, headers, and formulas
- CSV Export with streaming for million-row datasets
- PDF Export with styled templates and page numbers
- JSON Export for data migration and developers
- XML Export for statutory and customs compliance
- Bulk Import engine for products, customers, accounts, employees
- Bulk Export engine
- Standard Import Templates downloadable from the UI
- Visual Column Mapping interface (maps spreadsheet columns to DB fields)
- Import Preview showing parsed data before commitment
- Pre-import Data Validation (highlights errors line by line)
- Duplicate Checking during import with skip/overwrite options
- Import Error Report (downloadable spreadsheet of failed rows)
- Partial Import support (commit valid rows, reject invalid rows)
- Import History log with actor and record counts
- Export History log
- Scheduled Exports sent via email or SFTP
- Background Import Jobs running asynchronously via Hangfire

---

## 16. Approval & Workflow Management
- Configurable Approval Workflow engine
- Multi-level Approval hierarchies
- Sequential Approval (Step 1 → Step 2 → Step 3)
- Parallel Approval (all approvers must sign off simultaneously)
- Conditional Approval (e.g., if Total > $10,000 route to CFO)
- Auto Approval rules for low-risk, low-value requests
- Dynamic Approval Matrix by department, branch, and role
- Approval Assignment to specific users or role pools
- Approval Delegation (out-of-office temporary reassignment)
- Approve action with optional remarks
- Reject action with mandatory rejection reason
- Return for Correction action (sends back to author for edits)
- Approval Comments thread
- Approval Attachments support
- Comprehensive Approval History timeline
- Pending Approval List dashboard for managers
- SLA & Escalation Rules (escalate if unapproved after X hours)
- Real-time Approval Notifications
- Visual Workflow Builder (drag-and-drop nodes and transitions)
- Workflow Templates library
- Workflow Execution History and state audit

---

## 17. Communication & Collaboration
- Internal One-to-One Chat
- Group Chat for cross-functional teams
- Department Channels
- Branch Channels
- Project Channels
- Message Reply & Threading
- Message Forwarding
- Message Reactions (emojis)
- Full-text Message Search
- In-chat File Sharing (images, documents, PDFs)
- Voice Messages recording and playback
- Video Meeting Integration (Zoom / Google Meet / MS Teams / Jitsi)
- Official Company Announcements banner
- Digital Notice Board with acknowledgement tracking
- Internal Discussion Forum / Knowledge Base
- Record-level Comments thread on every business entity
- User @Mentions triggering instant notifications
- Activity Feed displaying real-time team milestones
- Team Collaboration workspaces
- Meeting Scheduling with calendar invites
- Meeting Minutes recording and task assignment

---

## 18. Calendar & Scheduling
- Global Enterprise Calendar
- Personal Calendar for user tasks and reminders
- Company Calendar for official holidays and events
- Branch Calendar
- Department Calendar
- Event Creation modal with reminders
- Event Editing and recurrence rules (Daily, Weekly, Monthly, Yearly)
- Event Deletion
- Recurring Events engine
- Meeting Scheduling with participant availability lookup
- Task Scheduling with start/due deadlines
- Customer & Patient Appointment Scheduling
- Resource Booking (Conference rooms, company vehicles, projectors)
- Official Holiday Calendar per branch/country
- Automated Reminder System (15m, 1h, 1d before)
- Calendar Sharing with team members
- Calendar Synchronization (Google Calendar & Microsoft Outlook via iCal / API)

---

## 19. Reports & Business Intelligence
- Library of Pre-built Standard Module Reports
- Custom Reports engine
- Dynamic Report Builder for end users
- Report Templates repository
- Comprehensive Report Filters (dates, branches, statuses, categories)
- Date Range Reports with period comparisons
- Branch-wise Reports
- Department-wise Reports
- User/Employee-wise Performance Reports
- Comparative Financial Reports
- Summary Reports for executive overview
- Detailed Drill-Down Reports to transaction voucher level
- Pivot Table Builder for multi-dimensional data analysis
- Drill-down Reports navigating directly to underlying records
- Chart-based Visual Reports
- High-fidelity PDF Reports generation
- Excel (.xlsx) Reports export with formatting preserved
- Scheduled Reports automated dispatch
- Email Reports subscriptions
- Saved Report Configurations per user
- Granular Report Permissions (restricts financial and payroll views)
- Report Generation History log

---

## 20. Print & Document Generation
- Instant Print Preview modal
- Responsive Print Layouts optimized for physical paper
- Server-side and Client-side PDF Generation
- Tax Invoice Printing
- POS Thermal Receipt Printing (58mm and 80mm roll support)
- Voucher and Document Printing (PO, GRN, Delivery Note, Payslip)
- Custom Print Templates designer
- Official Company Letterhead overlay option
- Header & Footer Customization (page numbers, date, company legal info)
- Barcode Printing (Code 128, EAN-13, UPC)
- QR Code Printing on invoices and asset tags
- Label Printing for warehouse bins and shipping parcels
- A4 & US Letter Paper Support
- Thermal Printer Support (ESC/POS command generation)
- Multiple Printer Selection and routing (Office printer vs Kitchen printer)
- Print Audit History log

---

## 21. Localization & Internationalization
- Multi-language Support engine (`i18next`)
- English Language pack
- Bengali (বাংলা) Language pack with proper Unicode rendering
- Right-to-Left (RTL) Language Layout Support (Arabic)
- Translation Management UI for custom terminology
- Dynamic Language Switching without page reload
- Multi-Currency Architecture with base currency and transaction currency
- Automated & Manual Currency Conversion
- Daily Exchange Rate Management with historical tracking
- Multiple Time Zones handling (store UTC, display local)
- Date Format Settings (DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD)
- Time Format Settings (12-hour AM/PM vs 24-hour military)
- Number Format Settings (comma/dot separators, lakh/crore vs million/billion)
- Decimal Precision configuration (0 to 4 decimal places)
- Global Country & Sub-region Master Configuration
- Localized Address Formats per country
- Regional Tax & Statutory Configuration (VAT, GST, NBR compliance)
- Locale-based Formatting for currencies, weights, and measures

---

## 22. Theme & UI Customization
- Light Mode theme
- Dark Mode theme (high contrast, reduced eye fatigue)
- System Theme synchronization (matches OS dark/light mode)
- Custom Theme Builder
- Primary Color Selection from brand palette
- Secondary / Accent Color Selection
- Brand Color Configuration per company
- Sidebar Customization (compact icon mode vs full expanded mode)
- Compact Layout for dense data entry
- Comfortable Layout for touch devices and accessibility
- User Font Size Settings (Small, Medium, Large)
- Font Family Settings (Inter, Aptos, Nirmala UI, Roboto)
- Table Density toggling
- Custom Dashboard Layout persistence
- 100% Responsive Design across mobile, tablet, and ultra-wide displays
- Mobile-friendly Touch Targets (minimum 44x44px)
- Accessibility Support (WCAG 2.1 AA compliance)
- Comprehensive Keyboard Navigation
- Screen Reader Support with ARIA attributes
- High Contrast Mode for visually impaired operators

---

## 23. System Settings
- General Enterprise Settings
- Company Profile & Legal Settings
- User Account & Security Settings
- Security Settings (password rules, session duration, IP allowlists)
- SMTP & Email Provider Configuration
- SMS Gateway Configuration
- Notification Settings & Channel Priorities
- Storage Settings (local disk, AWS S3, Google Cloud Storage, Azure Blob)
- Automated Database Backup & Snapshot Settings
- Third-party Integration Settings
- Public & Private API Settings
- Language & Localization Defaults
- Currency & Financial Year Settings
- Time Zone & Locale Settings
- Branding & Theme Defaults
- Numbering Sequence Management (Prefix, Suffix, Padding, Next Number)
- Document Templates & Print Settings
- Custom Field Builder (extend any entity with custom properties)
- System Preferences & Default Fallbacks
- Feature Toggles / Feature Flags for controlled rollout

---

## 24. API & Third-party Integrations
- Public & Private RESTful API
- GraphQL API (optional endpoint for custom data fetching)
- API Authentication via Bearer Tokens & API Keys
- API Key Management UI (generate, revoke, set expiration)
- OAuth 2.0 Integration provider
- Outgoing Webhook Management system
- Granular Webhook Events (e.g., `order.created`, `invoice.paid`, `stock.low`)
- Automated Webhook Retry with exponential backoff
- API Rate Limiting per key / IP
- Real-time API Usage Tracking & analytics
- Detailed API Request/Response Logs
- Integration Marketplace UI
- Payment Gateway Integrations (Stripe, PayPal, bKash, Nagad, SSLCommerz)
- Email Provider Integrations (SendGrid, Mailgun, AWS SES, SMTP)
- SMS Gateway Integrations (Twilio, local telecom APIs)
- Cloud Storage Providers
- External Accounting Software Sync (QuickBooks, Xero)
- Shipping & Courier Services Integration (FedEx, DHL, Pathao, Steadfast)
- External CRM Platforms Sync (HubSpot, Salesforce)
- Bidirectional Data Synchronization engine
- Integration Health Monitoring dashboard

---

## 25. Security & Data Protection
- Mandatory HTTPS Enforcement with HSTS
- Secure Password Hashing using PBKDF2 / Argon2 / BCrypt
- Strict Input Sanitization and XSS protection
- Parameterized Database Queries preventing SQL Injection
- Cross-Site Request Forgery (CSRF) Protection
- Secure Cookie Configuration (`HttpOnly`, `Secure`, `SameSite=Strict`)
- API Endpoint Rate Limiting
- Token-based API Authentication and signature verification
- Authorization Middleware verifying every protected route
- Encryption at Rest for database files and cloud storage
- Encryption in Transit via TLS 1.3
- Sensitive Data Masking (passwords, bank accounts, NID numbers)
- Enterprise Secrets Management (Azure Key Vault, HashiCorp Vault, AWS Secrets Manager)
- Secure File Upload validation (MIME sniffing prevention)
- IP Allowlisting for administrative endpoints
- Device Trust verification
- Active Session Security monitoring
- Security Event Logs & intrusion detection alerts
- Data Retention Policy enforcement
- Data Privacy Controls (GDPR / local compliance)
- Right to Access / Account Data Export
- Right to be Forgotten / Anonymized Data Deletion
- Encrypted Database Backups

---

## 26. Backup & Recovery
- Automated Daily & Hourly Database Backups
- Manual Backup creation on demand
- Full Database Backups
- Incremental / WAL Backups for Point-in-time Recovery
- Database Dump & Snapshot management
- Uploaded File System / Object Storage Backup
- Offsite Cloud Storage Backup replication
- Configurable Backup Scheduling
- Backup History Log with file size and integrity status
- Automated Backup Verification and checksum testing
- One-click Restore Backup execution in test environments
- Point-in-Time Recovery (PITR) via `pgBackRest`
- Documented Disaster Recovery Plan (DRP)
- Automated Recovery Drill Testing
- Instant Backup Failure Alerts to engineering leads
- Backup Retention Management (keep 7 daily, 4 weekly, 12 monthly)

---

## 27. Performance & Reliability
- Mandatory Server-side Pagination for datasets over 50 records using ultra-fast Dapper queries
- Local-First SQLite instant UI renders via PowerSync eliminating loading spinners for cached entities
- Comprehensive Database Indexing on all foreign keys, query fields, and tenant IDs (`idx_tenant_id_code`, etc.)
- Query Optimization via execution plan inspection (`EXPLAIN ANALYZE`)
- L1 Memory Cache & L2 Distributed Redis Caching via `StackExchange.Redis`
- Resilient Startup & Graceful Fallback if Redis is unreachable
- API Response Optimization (compression via Brotli / Gzip)
- Frontend Lazy Loading & Route-based Code Splitting
- Image Optimization, WebP conversion, and responsive srcset
- Background Job Execution via Hangfire / Quartz
- Priority Queue Management (Critical, Default, Low)
- Fault-tolerant Retry Mechanisms via Polly
- Circuit Breaker pattern preventing cascading API failures
- Real-time Updates via SignalR without polling overhead
- Resilient WebSocket connection management with auto-reconnect
- Offline Data Handling with local IndexedDB queue
- Client-to-Server Connection Monitoring and visual offline badge
- Comprehensive Application Health Checks (`/health/live`, `/health/ready`)
- Real-time Performance Telemetry via Prometheus
- Error Tracking and exception capture via Sentry
- Automated Uptime Monitoring with public status page integration

---

## 28. SaaS & Subscription Management
- Database/Schema Multi-tenant Architecture
- Tenant Registration portal
- Tenant Approval & automated provisioning workflow
- Complete Tenant Data Isolation (TenantId global filters & RLS)
- Tenant-specific Configuration overrides
- Tenant-specific Custom Branding and subdomains (`tenant.erp.com`)
- Tiered Subscription Plans (Free, Starter, Pro, Business, Enterprise)
- Free Trial configuration with automated feature expiration
- Paid Subscription lifecycle
- Plan Upgrade workflow with prorated billing
- Plan Downgrade workflow with resource validation
- Automated Subscription Renewal via recurring billing
- Subscription Cancellation workflow with retention survey
- Module-based Add-on Pricing
- Feature-based Access Toggling
- Usage-based Billing metrics (transactions, API calls, storage)
- User Account Limits enforcement
- Storage Limits enforcement
- API Usage Limits enforcement
- Automated Subscription Invoices generation
- Payment History log for subscription charges
- Failed Payment Handling with retry grace periods and dunning emails
- Configurable Grace Period before account suspension
- Dedicated SaaS Super Admin Control Center
- Tenant Usage Analytics and churn predictions

---

## 29. AI & Automation
- Natural Language AI Chat Assistant
- AI-powered Global Semantic Search
- Natural Language Database Queries (translates questions to safe queries)
- Automated AI Report Summaries and variance analysis
- AI Data Analysis and business health scorecards
- AI Document Extraction for invoices and receipts (OCR)
- Smart Recommendations for inventory reordering and stock levels
- Predictive Analytics for revenue and inventory run-out
- Anomaly Detection for unusual transactions and double payments
- AI-powered Demand Forecasting
- Automated Data Entry suggestions based on historical patterns
- Visual Workflow Automation rules
- Scheduled Tasks automation
- Event-based Automation triggers
- Rule-based Automation engine
- AI Provider Configuration (OpenAI, Anthropic, Google Gemini, Ollama)
- AI API Key & Model Configuration per tenant
- AI Usage & Token Tracking
- AI Cost Monitoring and departmental budgets
- Strict Human Approval required for critical financial or operational actions

---

## 30. Mobile & Progressive Web App (PWA) Support
- Fully Responsive Web Application across all form factors
- Progressive Web App (PWA) with offline caching service worker
- Installable PWA on Android, iOS, Windows, and macOS
- Native Mobile App Shells (React Native / Flutter / Capacitor)
- Android Support with APK/AAB distribution
- iOS Support with TestFlight and App Store packaging
- Push Notifications on native mobile devices
- Deep Linking directly to specific records and approvals
- Biometric App Login (Face ID, Fingerprint)
- Device Camera Access for barcode, QR code, and document scanning
- Integrated Barcode Scanner module
- Integrated QR Code Scanner module
- GPS Location tracking for attendance check-in and sales visits
- Offline Data Capture mode for remote operations
- Background Data Synchronization when network restores
- Mobile Attachment Upload from device camera and gallery
- Mobile-friendly Form layouts with touch keyboards
- Executive & Operational Mobile Dashboards
- Mobile Device Management and remote session revocation

---

## 31. Developer & System Administration
- Multi-environment Configuration (`Development`, `Staging`, `Production`)
- EF Core Database Migrations automated on deployment
- Database Seeding for system roles, permissions, and demo datasets
- Semantic Version Management (`v1.2.3`)
- Release Management runbooks
- Feature Flags management UI
- System Health Dashboard showing CPU, RAM, Disk, DB pool
- Structured Application Logs viewer
- Database Performance & Slow Query Logs
- API Request & Latency Logs
- Background Job Monitoring dashboard (Hangfire Dashboard)
- Queue Throughput & Latency Monitoring
- Failed Job Management with manual replay trigger
- Cron Job Schedule Management
- Automated Deployment Monitoring
- Real-time Error Monitoring alerts
- System Maintenance Mode toggle with customizable maintenance page
- Centralized Configuration Management via environment variables and vaults

---

## 32. Help & Support
- Built-in Help Center
- Comprehensive Knowledge Base with searchable articles
- User Documentation with contextual links from each screen
- Embedded Video Tutorials
- Frequently Asked Questions (FAQ) repository
- Internal & External Support Ticket submission
- Contact Support direct channel
- Live Chat Support integration
- In-app Bug Report submission with auto-attached screenshot and system logs
- Feature Request submission and voting board
- User Feedback Form
- Product Changelog & Release Notes
- "What's New" popup modal on version upgrades
- System Status Page indicating service operational health
- User Onboarding Guided Walkthrough
- Interactive Product Tour for first-time operators

---

## 33. Common Reusable UI Components Checklist

| Category | Headless / Styled Reusable Components |
| :--- | :--- |
| **Buttons** | Primary, Secondary, Outline, Ghost, Danger/Destructive, Link, Icon Button, Loading Button with spinner |
| **Inputs** | Text Input, Number Input, Email, Password with show/hide toggle, Phone with country flag selector, Textarea, Search Input |
| **Selection** | Single Select, Multi-select with chips, Searchable Select, Checkbox, Radio Group, Switch / Toggle |
| **Date & Time** | Date Picker, Date Range Picker, Time Picker, DateTime Picker, Month Picker, Relative Date selector |
| **Data Display** | TanStack Data Table, Virtualized List, Pagination Controls, Data Grid, Key-Value List, Stat Card |
| **Navigation** | Responsive Sidebar, Topbar, Breadcrumb, Tabs, Pagination, Stepper / Wizard bar |
| **Feedback** | Toast notifications (`Sonner`), Alert Banner, Confirmation Dialog, Modal Dialog, Drawer / Slide-over |
| **Loading States** | Skeleton loaders for tables/forms/cards, Inline Spinner, Progress Bar, Full-screen Loading Overlay |
| **Layout** | Page Container, Card, Grid Layout, Flexbox wrapper, Divider, Collapsible Accordion |
| **Overlays** | Dropdown Menu, Context Menu, Tooltip, Popover, Hover Card, Sheet Drawer |
| **Files** | Drag-and-drop Upload Zone, File Thumbnail List, Image Lightbox, PDF Viewer modal |
| **Charts** | Bar Chart, Stacked Bar, Line Chart, Pie Chart, Doughnut Chart, Area Chart, Sparkline |
| **Utility** | Copy-to-Clipboard button, Print button, Export dropdown, Share modal, QR Code renderer |
| **Status** | Status Badge (colored pill), Activity Timeline, Approval Stepper, Online/Offline indicator |

---

## 34. Standard Functional Controls on Every Screen
Every Management or CRUD screen must implement the following standardized controls:
1. **Header Zone:** Page Title, Subtitle, Breadcrumb trail, Primary Action Button (e.g., "+ Create Invoice"), Secondary Actions (Export, Print, Refresh).
2. **Filter & Search Bar:** Global keyword search input, Quick Status filter pills, Advanced Filter drawer toggle, Saved Views dropdown, Date range selector.
3. **Data Grid Zone:** Dynamic column table, row selection checkboxes, sorting headers, column customization menu, density toggle.
4. **Row Actions:** View Details, Quick Edit, Duplicate, Change Status, Print, View Audit History, Delete/Archive.
5. **Bulk Action Bar:** Appears automatically when multiple rows are checked (Bulk Delete, Bulk Status Change, Bulk Export, Bulk Assign).
6. **Footer Zone:** Server-side pagination controls (Records per page selector, Page navigation, Total record count summary).
7. **State Handlers:** Loading skeleton state, Empty state with clear call-to-action ("No records found. Click here to add one."), Error state with retry button.

---

## 35. Priority Development Staging Plan

```
[Phase 1: Core Foundation]
Authentication, Users, Roles, Permissions, Organization, DB Migrations, Base CRUD, Zod/FluentValidation.
       │
       ▼
[Phase 2: Common UI System]
Dashboards, Tables, Forms, Global Search, Advanced Filters, Notification Center, Light/Dark Theme.
       │
       ▼
[Phase 3: Business Operations Core]
Approval Engine, Report Generator, Bulk Import/Export, File/Attachment Manager, Audit Trail Diffs.
       │
       ▼
[Phase 4: Enterprise Infrastructure]
Multi-company, Multi-branch, REST API, Webhooks, Security Hardening, Automated Backups.
       │
       ▼
[Phase 5: Intelligence & Channels]
Real-time SignalR, Mobile PWA, Visual Workflow Builder, Document OCR, Assistive AI Assistant.
       │
       ▼
[Phase 6: SaaS Commercialization]
Tenant Self-service, Subscription Plans, Stripe Billing, Tenant Quotas, Super Admin Console.
```

---

## 36. Universal Project Quality & Production Checklist
Before promoting any module or service to production, verify:
- [ ] Unit test coverage on domain rules and math calculations (>85%).
- [ ] Integration tests verifying database transactions and foreign key constraints.
- [ ] API endpoint permission matrix tests (verify unauthorized users receive 403).
- [ ] End-to-end regression tests verifying primary user flows.
- [ ] SQL execution plan checked: zero sequential scans on high-volume tables.
- [ ] Security scan: zero high/critical vulnerabilities in dependencies.
- [ ] Cross-browser testing (Chrome, Firefox, Safari, Edge) and mobile viewport testing.
- [ ] Database migration rollback tested successfully.
- [ ] Backup restoration drill executed and verified against data integrity.
- [ ] Structured logging verified in Seq: no sensitive PII or credentials logged.
- [ ] CI/CD pipeline runs green automatically on pull request.

