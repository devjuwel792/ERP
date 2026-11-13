# Velzon Enterprise ERP - System Architecture, Navigation & Account Settings Specification

**Version:** 2.5.0  
**Design Standard:** Velzon Material UI (250px Sidebar / 70px Navbar)  
**Icon Library:** Lucide React SVG (`lucide-react`)  
**Frontend Framework:** React 19 + TypeScript + Vite + Tailwind CSS  
**Database & Sync:** Neon PostgreSQL + PowerSync SQLite Local-First  

---

## 1. Authentication (Auth) System Lifecycle & Pages

The enterprise authentication flow ensures zero-trust security, multi-tenant isolation, and complete user identity verification.

| # | Screen Name | Route | Core Features & Inputs |
|---|---|---|---|
| 1 | **Sign In / Login** | `/login` | • Email / Username and Password authentication<br>• Mobile OTP alternative login tab<br>• Quick demo credential chips (Super Admin, Enterprise Admin, Finance Manager, Sales Director, Fast Phone Login)<br>• "Remember Me" toggle & "Forgot Password" link<br>• SSO Enterprise Integration (Google Workspace, Microsoft 365, SAML) |
| 2 | **Registration / Sign Up** | `/auth/register` | • First Name, Last Name, Work Email, Mobile Number<br>• Enterprise Tenant / Company Name selection<br>• Strong password input with live criteria checker<br>• Terms of Service & Privacy Policy consent checkbox |
| 3 | **Forgot Password** | `/forgot-password` | • Registered email or phone number input<br>• Rate-limited password reset link & OTP dispatcher<br>• Back to login navigation |
| 4 | **Reset Password** | `/reset-password` | • Secure token verification<br>• New Password & Confirm New Password<br>• Live Password Strength Meter (Min 8 chars, uppercase, lowercase, digit, special character)<br>• Auto-logout from all existing sessions toggle |
| 5 | **Two-Factor Authentication (2FA)** | `/2fa` | • 6-digit TOTP code input (Google / Microsoft Authenticator)<br>• SMS / WhatsApp OTP fallback<br>• "Trust this device for 30 days" option<br>• Emergency one-time recovery backup code redemption |
| 6 | **2FA Enrollment / Setup** | `/2fa/setup` | • Authenticator QR code scan view<br>• Base32 secret key copy button (`JBSWY3DPEHPK3PXP`)<br>• 10 generated single-use emergency backup recovery codes download |
| 7 | **Email & Phone Verification** | `/auth/verify-otp` | • 6-digit email or SMS verification code input<br>• 60-second resend code countdown timer |
| 8 | **Lock Screen / Idle Timeout** | `/lock-screen` | • Auto-locks after user inactivity threshold<br>• User avatar and email displayed<br>• Quick PIN / Password unlock without terminating working state |

---

## 2. User Account & Profile Management Hub (`/profile`)

The User Account Settings view is accessible via `/profile` or top navbar user profile menu (`Super Admin ▼`). All icons are powered by **Lucide React SVG Icons**.

### Tab 1: 👤 General Profile (`profile`)
- **Avatar / Profile Picture:** Upload, camera photo capture, crop, remove photo with live preview ring.
- **Personal Details:**
  - `First Name` & `Last Name`
  - `Display Name` (Full system display identity)
  - `Email Address` with `Verified` badge
  - `Phone Number` with country code (+880) and verified badge
  - `Location` (City, Country)
  - `Bio / About Me` (Multi-line responsibilities description)
- **Enterprise HR Attributes:**
  - `Designation / Job Title` (e.g. Chief Technology & Systems Officer)
  - `Department` (e.g. Enterprise Information Systems)
  - `Branch HQ` (e.g. Dhaka Principal Operations HQ)
  - `Employee ID` (e.g. `EMP-CORP-001`)
  - `Joining Date` (Date picker)
  - `Reporting Manager` (Supervisor reference)
- **Action:** Primary `Save Changes` button with animated toast confirmation.

### Tab 2: 🔒 Security & Password (`security`)
- **Password Modification:**
  - `Current Password`
  - `New Password`
  - `Confirm New Password`
  - **Live Password Strength Meter:** Visual colored score bar and criteria checklist (Length, Uppercase, Lowercase, Number, Symbol).
  - *"Log out of all other active sessions after changing password"* checkbox.
- **Two-Factor Authentication (2FA / MFA):**
  - Toggle Switch (Active / Disabled).
  - **Setup 2FA Modal:** QR Code scanner, Base32 Secret Key with one-click copy, 6-digit confirmation test.
- **Emergency Backup Recovery Codes:**
  - 10 single-use emergency codes in high-contrast monospaced cards.
  - **"Download .txt"** button (Generates encrypted `.txt` file).
  - **"Regenerate Codes"** button.

### Tab 3: 💻 Active Sessions & Device Management (`sessions`)
- **Real-Time Logged-In Sessions:**
  - Device type icon (`Laptop` / `Smartphone`).
  - Device name & OS (e.g. `Google Chrome on Windows 11`, `Safari on iPhone 15 Pro`).
  - `Current Session` highlight indicator.
  - IP Address (e.g. `103.145.72.18`).
  - Geo-Location (e.g. `Dhaka, Bangladesh`).
  - Last Active Timestamp.
- **Session Actions:**
  - Individual **"Revoke"** button for suspicious devices.
  - Prominent **"Log Out of All Other Devices"** emergency action button.

### Tab 4: 🌐 Regional & Preferences (`preferences`)
- **System Language:** English, Bengali (বাংলা), Arabic (العربية), Spanish.
- **Timezone:** Dropdown with GMT offsets (e.g. `(GMT+06:00) Asia/Dhaka`, `UTC`, `America/New_York`).
- **Date Format:** `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`.
- **Time Format:** `12-hour (AM/PM)` vs `24-hour`.
- **Default Currency:** BDT (৳), USD ($), EUR (€), AED (د.إ).
- **Color Theme:** Light Mode / Dark Mode switch.

### Tab 5: 🔔 Notification Settings (`notifications`)
A complete 3x4 notification channel matrix for:
1. **Security Alerts** (New device login, password reset) → `In-App`, `Email`, `SMS`.
2. **Approval Requests** (Leave approvals, invoice sign-offs) → `In-App`, `Email`, `SMS`.
3. **Sales & Delivery Updates** (New orders, gate pass generated) → `In-App`, `Email`, `SMS`.
4. **System & Maintenance** (Platform updates, scheduled downtime) → `In-App`, `Email`, `SMS`.

### Tab 6: 🛡️ Roles & Permissions (`roles`)
- **Assigned Enterprise Roles:** Badges for `SuperAdmin`, `EnterpriseController`, `TenantAdmin`.
- **Permission Matrix (Read-Only):**
  - Granular table across all core modules (General Ledger, Sales & Invoicing, Warehouse & TMS, HR & Payroll, Security & Admin).
  - Visual checkmarks (`CheckCircle2`) for `Read`, `Write`, `Edit`, `Delete`, `Export`, and `Approve`.

### Tab 7: 🔑 Connected Accounts & API Keys (`api`)
- **SSO Provider Links:**
  - Google Workspace (Connected badge)
  - Microsoft 365 (Connect button)
  - GitHub Enterprise (Connect button)
- **Personal Access Tokens (PAT):**
  - Active token table with created date, last used date, and scope pill badges (`read:all`, `sync:sqlite`, etc.).
  - Token generator input with custom name and expiry date.
  - Single-click `Revoke` token action.

### Tab 8: ⚠️ Danger Zone (`danger`)
- **Export Account Data:** GDPR-compliant JSON archive download (`handleExportDataJson`).
- **Deactivate Account:** Temporary account suspension.
- **Delete Account:** Permanent erasure request with confirmation modal and safety checks.

---

## 3. Sidebar Navigation & Direct Module-Wise Structure

The sidebar avoids bloated section titles and presents each ERP module directly with its SVG icon and expandable submenus:

```
VELZON ENTERPRISE ERP
│
├── 📊 Dashboards [Live]
│   ├── Analytics Overview           ➔ /dashboard
│   ├── Executive Cockpit            ➔ /dashboard/executive
│   ├── Finance Dashboard            ➔ /dashboard/finance
│   ├── Sales & CRM Dashboard        ➔ /dashboard/sales
│   └── Company Overview             ➔ /dashboard/company
│
├── 💰 Finance & Accounts [GL]
│   ├── Financial Statements         ➔ /finance
│   ├── Chart of Accounts (COA)      ➔ /finance/coa
│   ├── Journal Vouchers (JV)        ➔ /finance/journals
│   ├── AP Vendor Bills              ➔ /finance/ap/bills
│   ├── Budget & Cost Centers        ➔ /budget
│   └── Fixed Assets & Dep.          ➔ /fixedassets
│
├── 🛒 Sales & Distribution [Orders]
│   ├── Sales Orders                 ➔ /sales
│   ├── Quotations & Bids            ➔ /quotations
│   ├── Delivery Challans            ➔ /delivery-challans
│   └── Customer Directory           ➔ /customers
│
├── 📋 Procurement (P2P)
│   ├── Purchase Orders              ➔ /purchasing
│   ├── Purchase Requisitions        ➔ /purchase-requisitions
│   ├── RFQs & Tenders               ➔ /rfqs
│   └── Suppliers & Vendors          ➔ /suppliers
│
├── 📦 Inventory & WMS [Stock]
│   ├── Products & SKUs              ➔ /products
│   ├── Product Categories           ➔ /categories
│   ├── Warehouses & Bins            ➔ /warehouses
│   └── Stock Valuation              ➔ /stock
│
├── 🏭 Manufacturing & MRP
│   ├── Work Orders                  ➔ /manufacturing
│   ├── Bill of Materials (BOM)      ➔ /bom
│   └── Quality Control (QMS)        ➔ /quality
│
├── 📁 Projects & Tasks
│   ├── Projects Overview            ➔ /projects
│   ├── Milestones Tracking          ➔ /projects/milestones
│   └── Timesheets Approval          ➔ /timesheets
│
├── 🚚 Logistics & Fleet (TMS)
│   ├── Fleet & Tracking             ➔ /operations
│   └── Dispatch Challans            ➔ /delivery-challans
│
├── 🏪 Retail & POS
│   ├── Cashier Terminal             ➔ /pos
│   ├── Shifts & Z-Reports           ➔ /pos/shifts
│   └── Omnichannel Store            ➔ /ecommerce
│
├── 👥 HRM & People [HR]
│   ├── Employees & Staff            ➔ /hrm
│   ├── Attendance & Roster          ➔ /attendance
│   ├── Leave Applications           ➔ /leaves
│   └── Notice & Calendar            ➔ /collaboration
│
├── 🎧 CRM & Helpdesk
│   ├── CRM Pipeline & Leads         ➔ /crm
│   ├── Support Tickets              ➔ /support
│   └── Commercial Contracts         ➔ /contracts
│
├── ⚙️ System & Admin
│   ├── My Account Settings          ➔ /profile
│   ├── Users & IAM Roles            ➔ /security/users
│   ├── Roles & Permission Matrix    ➔ /security/roles
│   ├── Company Hierarchy            ➔ /organization
│   ├── BPM & Approvals              ➔ /workflows
│   ├── Risk & Compliance            ➔ /governance
│   ├── Modules Marketplace          ➔ /modules
│   └── SaaS Administration          ➔ /saas
│
├── 🖥️ Documentation & Architecture [1,250+]
│   ├── Master Screen Catalog        ➔ /screens
│   ├── Phases 0-7 Roadmap           ➔ /roadmap
│   ├── 36 Domain Specifications     ➔ /common-system
│   └── Tutorials & SOP Hub          ➔ /tutorials
│
└── 🛡️ Authentication
    ├── Sign In                      ➔ /login
    ├── Password Reset               ➔ /forgot-password
    ├── Two-Step Verification        ➔ /2fa
    └── OTP Code                     ➔ /auth/verify-otp
```

---

## 4. Key UX & Technical Implementations
1. **Dynamic Submenu Auto-Expansion:** Powered by a React `useEffect` listening to `location.pathname`, ensuring the active module's submenu is automatically open when navigating to any route or nested URL.
2. **Precise Active Link Styling:** Soft pill highlight (`bg-white/20 text-white font-semibold`) with prefix and exact matching.
3. **No Raw Emojis:** All navigation and action buttons utilize pure vector SVG React icons from `lucide-react`.
4. **Responsive Drawer:** 250px expanded desktop mode, 70px icon-only collapsed mode, and auto-dismissing mobile drawer.
