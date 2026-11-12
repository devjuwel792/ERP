# NGO, NON-PROFIT & DONOR FUND ACCOUNTING ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.ngo.fundaccounting`  
> **Target Industry:** Non-Governmental Organizations (NGOs), INGOs, Charitable Trusts, Research Foundations  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_ngo`  

---

## 1. Executive Overview & Industry Context
NGOs operate on restricted donor funds rather than commercial profit motives. They require multi-donor grant management, project line-item budget allocations, Field Activity Monitoring, Fund Utilization Certificates (FUC), and regulatory foreign donation reporting (e.g., NGOAB FD-4 / FD-7 compliance).

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.ngo.fundaccounting",
  "name": "NGO & Donor Fund Accounting Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Non-Profit & Public Sector",
  "description": "Donor grant management, restricted fund accounting, field project monitoring, and statutory foreign donation reports.",
  "isolatedSchema": "addon_ngo",
  "entryAssembly": "backend/ERP.Addon.Ngo.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Ngo.Grant.Manage", "name": "Manage Donor Grants & Contracts", "category": "NGO" },
    { "code": "Ngo.Project.Budget", "name": "Project Line-Item Budgeting", "category": "NGO" }
  ],
  "routes": [
    { "path": "/ngo/grants", "component": "DonorGrantView", "title": "Donor Grants & Funds" },
    { "path": "/ngo/projects", "component": "NgoProjectBudgetView", "title": "Project Activity Budgets" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Donor Profiles & Grant Agreements:**
   - Multi-year grant contracts, currency conversion schedules, reporting milestones.
2. **Restricted vs Unrestricted Fund Accounting:**
   - Project fund balances separated from general organizational overhead.
   - Real-time spending variance against donor-approved budget line items.
3. **Fund Utilization Certificate (FUC) & Compliance:**
   - Automated export of donor-formatted financial expenditure reports and audit schedules.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_ngo;

CREATE TABLE IF NOT EXISTS addon_ngo.donor_grants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    donor_name VARCHAR(150) NOT NULL,
    grant_code VARCHAR(100) UNIQUE NOT NULL,
    total_grant_amount NUMERIC(14, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    disbursed_to_date NUMERIC(14, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Maps expenditures to specific donor grant cost centers and enforces budget locks on payment vouchers.

