# MICROFINANCE, MFI & CREDIT LENDING ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.finance.microcredit`  
> **Target Industry:** Microfinance Institutions (MFIs), Credit Cooperatives, Savings & Credit Societies  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_microfinance`  

---

## 1. Executive Overview & Industry Context
Microfinance operations involve village/community borrower groups (Samity / Kendra), joint liability borrowing, weekly/monthly loan installment collections (MRA compliance in Bangladesh), loan disbursement workflows, and portfolio-at-risk (PAR) aging analysis.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.finance.microcredit",
  "name": "Microfinance & Credit Lending Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Banking & Microfinance",
  "description": "Borrower group (Samity) management, loan disbursement, weekly installment collection sheets, and PAR aging.",
  "isolatedSchema": "addon_microfinance",
  "entryAssembly": "backend/ERP.Addon.Microfinance.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Mfi.Samity.Manage", "name": "Manage Borrower Groups (Samity)", "category": "MFI" },
    { "code": "Mfi.Loan.Disburse", "name": "Disburse Micro Loans & Schedules", "category": "MFI" },
    { "code": "Mfi.Collection.Record", "name": "Record Weekly Installment Sheets", "category": "MFI" }
  ],
  "routes": [
    { "path": "/mfi/samity", "component": "SamityGroupView", "title": "Borrower Groups (Samity)" },
    { "path": "/mfi/loans", "component": "MicroLoanListView", "title": "Loan Disbursements" },
    { "path": "/mfi/collections", "component": "WeeklyCollectionSheetView", "title": "Weekly Collection Sheet" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Borrower Groups (Samity / Kendra):**
   - Samity leadership, meeting day (e.g. Every Sunday 10:00 AM), designated Field Officer (Credit Officer / FO).
2. **Loan Products & Repayment Schedules:**
   - Declining balance vs Flat interest methods, insurance deduction, security deposit savings.
3. **Weekly Collection Sheet (WCS):**
   - Mobile-optimized tabular sheet for field officers to tick loan principal + interest + mandatory savings collected per member.
4. **Portfolio At Risk (PAR) & Regulatory Reporting:**
   - PAR 1-30 days, PAR 31-90 days, overdue bad debt provisioning per Microcredit Regulatory Authority (MRA) standards.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_microfinance;

CREATE TABLE IF NOT EXISTS addon_microfinance.samity_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    samity_code VARCHAR(50) UNIQUE NOT NULL,
    samity_name VARCHAR(150) NOT NULL,
    village_area VARCHAR(100) NOT NULL,
    meeting_day VARCHAR(20) NOT NULL,
    credit_officer_user_id UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_microfinance.loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    samity_id UUID REFERENCES addon_microfinance.samity_groups(id),
    borrower_member_id UUID NOT NULL,
    principal_amount NUMERIC(12, 2) NOT NULL,
    interest_rate_percentage NUMERIC(5, 2) NOT NULL,
    tenure_weeks INT NOT NULL,
    installment_amount NUMERIC(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Disbursed',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Generates loan disbursement vouchers, interest revenue recognition, and borrower savings ledgers.

