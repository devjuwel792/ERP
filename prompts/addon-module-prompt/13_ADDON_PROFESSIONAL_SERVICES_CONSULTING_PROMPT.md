# PROFESSIONAL SERVICES, LAW FIRM & CONSULTING ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.services.consulting`  
> **Target Industry:** Law Firms, Audit & Accounting Practices, IT & Software Houses, Architecture Consultancies  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_services`  

---

## 1. Executive Overview & Industry Context
Professional services firms sell human time and specialized intellectual expertise. Standard manufacturing/inventory ERPs fail here because they lack billable vs non-billable employee timesheet logging, client retainers, court hearing litigation diaries, partner profit sharing, and Work-in-Progress (WIP) milestone billing.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.services.consulting",
  "name": "Professional Services & Law Firm Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Professional Services",
  "description": "Client engagement retainers, billable timesheets, legal case litigation tracking, and milestone WIP billing.",
  "isolatedSchema": "addon_services",
  "entryAssembly": "backend/ERP.Addon.Services.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Services.Engagement.Manage", "name": "Manage Client Retainers & Contracts", "category": "Services" },
    { "code": "Services.Timesheet.Log", "name": "Log Billable Consultant Timesheets", "category": "Services" }
  ],
  "routes": [
    { "path": "/services/engagements", "component": "EngagementContractView", "title": "Client Engagements" },
    { "path": "/services/timesheets", "component": "ConsultantTimesheetView", "title": "Billable Timesheets" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Client Engagements & Retainers:**
   - Fixed-fee engagements, hourly billing rates by consultant seniority (Partner, Senior Associate, Junior).
   - Monthly retainer deductions against hours logged.
2. **Billable Timesheets & Activity Codes:**
   - Daily timer stopwatch, activity codes (Research, Court Appearance, Drafting, Client Meeting).
   - Work-in-Progress (WIP) accumulation before invoice drafting.
3. **Legal Case & Litigation Diary:**
   - Case number, court bench, opposing counsel, upcoming hearing calendar with SMS alerts.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_services;

CREATE TABLE IF NOT EXISTS addon_services.engagements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    client_name VARCHAR(150) NOT NULL,
    matter_title VARCHAR(200) NOT NULL,
    billing_type VARCHAR(50) NOT NULL, -- Hourly, FixedFee, MonthlyRetainer
    hourly_rate NUMERIC(10, 2) DEFAULT 0.00,
    retainer_balance NUMERIC(12, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Generates professional fee invoices directly from approved timesheet hours.
- **HR & Payroll:** Calculates partner profit distributions and associate billing bonuses.

