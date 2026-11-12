# AUTOMOTIVE WORKSHOP & GARAGE MANAGEMENT ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.automotive.garage`  
> **Target Industry:** Automobile Workshops, Car Dealership Service Centers, Spare Parts Retailers, Fleet Garages  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_automotive`  

---

## 1. Executive Overview & Industry Context
Automotive maintenance requires vehicle identity tracking by License Plate, Chassis/VIN number, digital job cards, mechanic technician assignment with hourly labor billing, spare parts issues, and service warranty tracking.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.automotive.garage",
  "name": "Automotive Workshop & Garage Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Automotive & Field Services",
  "description": "Vehicle VIN registry, digital job cards, mechanic bay assignments, spare parts issuance, and maintenance estimation.",
  "isolatedSchema": "addon_automotive",
  "entryAssembly": "backend/ERP.Addon.Automotive.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Auto.Vehicle.Register", "name": "Register Customer Vehicles", "category": "Automotive" },
    { "code": "Auto.JobCard.Create", "name": "Create & Manage Service Job Cards", "category": "Automotive" },
    { "code": "Auto.Parts.Issue", "name": "Issue Spare Parts to Service Bay", "category": "Automotive" }
  ],
  "routes": [
    { "path": "/automotive/vehicles", "component": "VehicleRegistryView", "title": "Vehicle Registry" },
    { "path": "/automotive/jobcards", "component": "JobCardListView", "title": "Service Job Cards" },
    { "path": "/automotive/bays", "component": "ServiceBayView", "title": "Workshop Bay Status" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Vehicle Identity & History:**
   - License plate, VIN, engine number, mileage (odometer reading), make, model, year.
   - 360-degree historical service log showing all past repairs and replaced parts.
2. **Digital Job Cards & Repair Estimation:**
   - Fuel level diagram, scratch/dent visual inspection checklist upon vehicle drop-off.
   - Diagnostic complaint codes, technician estimated hours, customer pre-approval.
3. **Mechanic Assignment & Service Bay Status:**
   - Visual Kanban board of service bays (Hydraulic lift bays, Diagnostic bay, Washing bay).
   - Mechanic labor time logging.
4. **Spare Parts Issue & Counter Sales:**
   - Direct issue of engine oil, filters, brake pads, spark plugs to specific job cards.
5. **Vehicle Delivery & Service Warranty:**
   - Gate pass generation, invoice payment confirmation, post-service feedback SMS.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_automotive;

CREATE TABLE IF NOT EXISTS addon_automotive.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    customer_id UUID NOT NULL,
    license_plate VARCHAR(50) UNIQUE NOT NULL,
    chassis_vin VARCHAR(100) NOT NULL,
    make VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    manufacturing_year INT NOT NULL,
    odometer_km INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_automotive.job_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID REFERENCES addon_automotive.vehicles(id),
    job_card_number VARCHAR(50) UNIQUE NOT NULL,
    service_advisor_user_id UUID NOT NULL,
    mechanic_user_id UUID NULL,
    customer_complaints TEXT NOT NULL,
    estimated_cost NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Inspection', -- Inspection, InProgress, WaitingParts, Completed, Delivered
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Inventory:** Automatically issues vehicle spare parts from the central warehouse upon mechanic punch.
- **Finance Accounting:** Invoices customer combining labor charge + parts consumed + VAT.

