# HOSPITAL, CLINIC & HEALTHCARE MANAGEMENT ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.healthcare.hospital`  
> **Target Industry:** Private Hospitals, Specialized Clinics, Diagnostic Labs, Nursing Homes  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_healthcare`  

---

## 1. Executive Overview & Industry Context
Healthcare administration demands stringent patient identity verification, medical record confidentiality, real-time bed ward allocation, electronic medical records (EMR), doctor prescription writing, and synchronized clinical billing across laboratory tests, pharmacy medicines, and nursing care.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.healthcare.hospital",
  "name": "Hospital & Healthcare Management Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Healthcare & Life Sciences",
  "description": "Patient UHID, EMR, Doctor OPD schedule, IPD Bed Ward allocation, Lab diagnostics, and consolidated billing.",
  "isolatedSchema": "addon_healthcare",
  "entryAssembly": "backend/ERP.Addon.Healthcare.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Hospital.Patient.Manage", "name": "Patient Registration & EMR", "category": "Hospital" },
    { "code": "Hospital.Opd.Consult", "name": "Doctor Consultation & Prescriptions", "category": "Hospital" },
    { "code": "Hospital.Ipd.Bed", "name": "IPD Bed & Ward Assignment", "category": "Hospital" },
    { "code": "Hospital.Lab.Perform", "name": "Diagnostic Specimen & Report Entry", "category": "Hospital" },
    { "code": "Hospital.Billing.Discharge", "name": "Consolidated Patient Discharge Billing", "category": "Hospital" }
  ],
  "routes": [
    { "path": "/hospital/patients", "component": "PatientRegistrationView", "title": "Patient Registry & EMR" },
    { "path": "/hospital/opd", "component": "DoctorConsultationView", "title": "OPD Consultation Queue" },
    { "path": "/hospital/ipd", "component": "BedWardView", "title": "IPD Ward & Bed Layout" },
    { "path": "/hospital/lab", "component": "LabDiagnosticsView", "title": "Diagnostic Lab Reports" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Patient Registration & Unique Health ID (UHID):**
   - Biometric/National ID verification, allergy flags, medical history, emergency contacts.
2. **Doctor Appointments & OPD Consultation:**
   - Digital token queue display, vitals capture by triage nurses, electronic prescription builder with drug dosage presets.
3. **In-Patient Department (IPD) & Bed Management:**
   - Visual bed floor layout (ICU, CCU, General Ward, Private Cabin, Delux).
   - Daily doctor rounds log, nurse medicine administration chart (MAR).
4. **Diagnostic Laboratory & Radiology:**
   - Barcoded sample collection tubes, automated analyzer interface hooks, doctor digital report sign-off.
5. **Hospital Pharmacy Integration:**
   - Expiry-first (FEFO) medicine dispensing, allergy cross-check, narcotic prescription control.
6. **Consolidated Discharge Billing:**
   - Single invoice combining bed occupancy days, surgical theater charges, doctor consultation fees, pathology tests, and pharmacy bills.
   - Health insurance corporate TPA pre-authorization and patient copayments.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_healthcare;

CREATE TABLE IF NOT EXISTS addon_healthcare.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    uhid_number VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    blood_group VARCHAR(10) NULL,
    phone_number VARCHAR(50) NOT NULL,
    emergency_contact VARCHAR(150) NULL,
    allergies TEXT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_healthcare.beds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ward_name VARCHAR(100) NOT NULL,
    bed_number VARCHAR(50) NOT NULL,
    bed_type VARCHAR(50) NOT NULL, -- General, Cabin, ICU, CCU
    daily_rate NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Vacant', -- Vacant, Occupied, Cleaning, Maintenance
    current_patient_id UUID REFERENCES addon_healthcare.patients(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Generates consolidated patient invoices, corporate insurance receivables, and doctor revenue-share commission entries.
- **Inventory Ledger:** Deducts surgical consumables, syringes, and medication batches upon dispensing.
- **HR:** Manages on-call doctor shifts and nurse duty rosters.

