# INTERNATIONAL COMMERCIAL IMPORT & EXPORT ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.commercial.impex`  
> **Target Industry:** International Traders, Indenting Firms, Exporters, Raw Material Importers  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_commercial`  

---

## 1. Executive Overview & Industry Context
Cross-border trade requires specialized banking documents: Letters of Credit (LC Opening, Amendment, Retirement), Proforma Invoices (PI), HS Code custom duties, Marine Insurance coverage, Bill of Entry, and foreign currency exchange rate gain/loss reconciliation.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.commercial.impex",
  "name": "Commercial Import & Export Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "International Trade & Finance",
  "description": "LC opening & retirement, HS Code duty calculations, Proforma Invoices, Marine Insurance, and foreign exchange gains/losses.",
  "isolatedSchema": "addon_commercial",
  "entryAssembly": "backend/ERP.Addon.Commercial.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Commercial.Lc.Manage", "name": "Manage Import & Export LCs", "category": "Commercial" },
    { "code": "Commercial.Duty.Calculate", "name": "Calculate Customs Duty & HS Codes", "category": "Commercial" }
  ],
  "routes": [
    { "path": "/commercial/lcs", "component": "LetterOfCreditView", "title": "Letters of Credit (LC)" },
    { "path": "/commercial/duties", "component": "CustomsDutyView", "title": "HS Code & Customs Duties" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Letter of Credit (LC) Lifecycle:**
   - LC Application, Issuing Bank, Advising Bank, LC Margin, Expiry, Payment Terms (Sight LC, Usance/Deferred LC).
2. **Customs HS Code & Tariff Calculator:**
   - Database of HS codes with statutory duty rates: CD (Customs Duty), RD (Regulatory Duty), SD, VAT, AIT, and ATV.
3. **Landed Cost Allocation Engine:**
   - True landed cost absorption: Product FOB price + Ocean freight + Marine insurance + Customs duty + Port C&F charges distributed by weight or item value.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_commercial;

CREATE TABLE IF NOT EXISTS addon_commercial.letters_of_credit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    lc_number VARCHAR(100) UNIQUE NOT NULL,
    lc_type VARCHAR(50) NOT NULL, -- ImportSight, ImportUsance, ExportMaster, BackToBack
    issuing_bank VARCHAR(150) NOT NULL,
    beneficiary_name VARCHAR(150) NOT NULL,
    lc_amount NUMERIC(14, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD',
    margin_percentage NUMERIC(5, 2) DEFAULT 0.00,
    expiry_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Opened',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Generates LC margin vouchers, bank acceptances, and Forex gain/loss entries upon retirement.
- **Inventory:** Updates true unit landed costs when imported stock arrives at the warehouse.

