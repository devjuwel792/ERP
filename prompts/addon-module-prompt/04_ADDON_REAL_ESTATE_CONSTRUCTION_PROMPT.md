# REAL ESTATE & CONSTRUCTION MANAGEMENT ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.construction.realestate`  
> **Target Industry:** Property Developers, Real Estate Builders, Civil Contractors, Infrastructure Firms  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_realestate`  

---

## 1. Executive Overview & Industry Context
Real estate and civil construction involve multi-year capital commitments, complex engineering Bill of Quantities (BOQ), physical site store material pilferage risks, subcontractor progress billing (Measurement Books), and multi-stage customer apartment installment schedules with milestone-linked handovers.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.construction.realestate",
  "name": "Real Estate & Construction Management Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Real Estate & Infrastructure",
  "description": "BOQ estimation, site material requisition, subcontractor billing (MB), apartment unit booking, and installment schedules.",
  "isolatedSchema": "addon_realestate",
  "entryAssembly": "backend/ERP.Addon.RealEstate.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "RealEstate.Boq.Manage", "name": "Manage Project BOQ & Estimates", "category": "RealEstate" },
    { "code": "RealEstate.SiteStore.Issue", "name": "Site Store Requisition & Issues", "category": "RealEstate" },
    { "code": "RealEstate.Contractor.Bill", "name": "Subcontractor Measurement Book & Billing", "category": "RealEstate" },
    { "code": "RealEstate.Booking.Manage", "name": "Apartment Booking & Installments", "category": "RealEstate" }
  ],
  "routes": [
    { "path": "/realestate/projects", "component": "ProjectBoqView", "title": "Project BOQ & Cost Control" },
    { "path": "/realestate/site-store", "component": "SiteStoreView", "title": "Site Material Issues" },
    { "path": "/realestate/contractors", "component": "SubcontractorBillingView", "title": "Contractor Measurement Book" },
    { "path": "/realestate/units", "component": "UnitBookingView", "title": "Apartment Inventory & Installments" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Bill of Quantities (BOQ) & Civil Estimation:**
   - Detailed breakdown for Earthwork, RCC foundation, Masonry, Plumbing, Electrical, and Finishing.
   - Material coefficient analysis (e.g., Cement bags + Rod kg + Sand cft per cubic meter of concrete).
2. **Site Store & Material Requisition:**
   - Project site stores with automated reorder levels.
   - Daily site consumption logs preventing unauthorized material movement.
3. **Subcontractor Billing & Measurement Book (MB):**
   - Work certification by site engineers against agreed item rates.
   - Retention money deduction (typically 5-10% held until defects liability period).
4. **Apartment / Unit Inventory & Booking Engine:**
   - Visual floor plan selector: Floor, unit size (sqft), facing, car parking slots, utility connection fees.
   - Booking receipt generation with customer KYC.
5. **Installment Schedule & Due Reminders:**
   - Payment milestones (Down payment, Piling complete, Roof casting, Handover).
   - Automated SMS and email payment reminders, penalty calculation for overdue payments.
6. **Handover & Deed Processing:**
   - Formal joint inspection checklist, key handover, deed registration documentation.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_realestate;

CREATE TABLE IF NOT EXISTS addon_realestate.property_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL,
    building_name VARCHAR(100) NOT NULL,
    unit_number VARCHAR(50) NOT NULL,
    floor_level INT NOT NULL,
    square_feet NUMERIC(10, 2) NOT NULL,
    base_price NUMERIC(14, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Available', -- Available, Booked, Sold, HandedOver
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_realestate.installments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID REFERENCES addon_realestate.property_units(id),
    customer_id UUID NOT NULL,
    milestone_name VARCHAR(150) NOT NULL,
    due_date DATE NOT NULL,
    amount_due NUMERIC(14, 2) NOT NULL,
    amount_paid NUMERIC(14, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'Pending', -- Pending, Partial, Paid, Overdue
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Capitalizes site material into Work-in-Progress (WIP) asset accounts and recognizes revenue based on Percentage of Completion (POC).
- **Procurement:** Issues bulk purchase orders for rod, cement, and bricks directly to construction project sites.
- **HR:** Manages site labor muster roll attendance and daily wage payouts.

