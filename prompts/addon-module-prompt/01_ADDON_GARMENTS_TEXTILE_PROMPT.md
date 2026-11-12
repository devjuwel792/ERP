# RMG GARMENTS & TEXTILE APPAREL ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.garments.rmg`  
> **Target Industry:** Ready-Made Garments (RMG), Buying Houses, Textile Mills, Apparel Exporters  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_garments`  

---

## 1. Executive Overview & Industry Context
Garments is the largest manufacturing and export sector in South Asia. Standard ERPs fail in RMG operations because generic bills of materials cannot represent multi-dimensional style-color-size matrices, fabric shrinkage allowances, cutting marker efficiencies, bundle barcode tracking, and back-to-back export Letters of Credit (LC).

This add-on plugs into the Core ERP without altering core tables, dynamically mounting into the ERP shell upon package upload.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.garments.rmg",
  "name": "RMG Garments & Apparel Manufacturing Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Manufacturing & Apparel",
  "description": "Style master, tech-pack BOM, cutting room bundle barcodes, sewing line balance, and export LC tracking.",
  "isolatedSchema": "addon_garments",
  "entryAssembly": "backend/ERP.Addon.Garments.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Garments.Style.View", "name": "View Style Tech Pack", "category": "Garments" },
    { "code": "Garments.Style.Create", "name": "Create Style & Consumption", "category": "Garments" },
    { "code": "Garments.Cutting.Manage", "name": "Manage Cutting & Lay Slips", "category": "Garments" },
    { "code": "Garments.Sewing.Track", "name": "Hourly Sewing Line Tracking", "category": "Garments" },
    { "code": "Garments.Commercial.Manage", "name": "Export LC & Commercial Docs", "category": "Garments" }
  ],
  "routes": [
    { "path": "/garments/styles", "component": "StyleListView", "title": "Style Master & Tech Packs" },
    { "path": "/garments/cutting", "component": "CuttingRoomView", "title": "Cutting Room & Bundles" },
    { "path": "/garments/sewing", "component": "SewingLineView", "title": "Sewing Line Balancing" },
    { "path": "/garments/commercial", "component": "CommercialLcView", "title": "Commercial & Export LC" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Style Master & Tech Pack Management:**
   - Buyer specification sheets, CAD sketches, size-color spec matrix (XS to 3XL across Pantone shades).
   - Fabric composition (GSM, knit/woven structure) and accessories specification.
2. **Consumption & Costing Engine:**
   - Consumption formula per dozen garments (DZN) with wastage factor calculation (fabric shrinkage, end-bits).
   - Pre-costing sheet vs post-production actual costing variance.
3. **Cutting Room Operations:**
   - Fabric roll inspection, 4-point defect system, lay planning and marker execution.
   - Barcoded bundle ticket generation for sewing traceability.
4. **Sewing & Production Line Loading:**
   - Line balancing matrix (SMV - Standard Minute Value per operation).
   - Real-time hourly production recording (target vs actual output) with RFID/barcode wand scans.
5. **Finishing & Quality Audit:**
   - In-line traffic light inspection, End-of-Line (EOL) audit, washing, ironing, needle detection log, and AQL 2.5 final inspection.
6. **Commercial & Merchandising:**
   - Master Export LC receipt, Back-to-Back (BTB) LC issuance for yarn/trims, realization, utilization declaration (UD).

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_garments;

CREATE TABLE IF NOT EXISTS addon_garments.styles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    buyer_name VARCHAR(150) NOT NULL,
    style_code VARCHAR(100) NOT NULL,
    season VARCHAR(50) NOT NULL,
    smv_minutes NUMERIC(8, 2) NOT NULL DEFAULT 0.00,
    order_quantity INT NOT NULL,
    currency VARCHAR(10) DEFAULT 'USD',
    unit_fob_price NUMERIC(12, 4) NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_garments.cutting_lays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    style_id UUID REFERENCES addon_garments.styles(id),
    lay_number VARCHAR(50) NOT NULL,
    table_number VARCHAR(50) NOT NULL,
    total_plies INT NOT NULL,
    total_pieces INT NOT NULL,
    marker_length_yards NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Stock Ledger:** Deducts fabric rolls and trims upon lay completion.
- **Finance GL:** Automatically records BTB LC opening liabilities and export realization receipts.
- **HR & Attendance:** Calculates line-level piece-rate bonuses and operator efficiency percentages.

