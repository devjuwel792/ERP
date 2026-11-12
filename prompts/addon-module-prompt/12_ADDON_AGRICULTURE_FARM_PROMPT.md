# AGRICULTURE, FARM & LIVESTOCK MANAGEMENT ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.agriculture.farm`  
> **Target Industry:** Commercial Agribusiness, Poultry & Dairy Farms, Fisheries, Agro-processors  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_agriculture`  

---

## 1. Executive Overview & Industry Context
Agribusiness operations depend on biological assets, weather seasons, land plot leasing, crop rotation, fertilizer & pesticide cycles, animal vaccination schedules, Feed Conversion Ratio (FCR) tracking, and harvest yield accounting.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.agriculture.farm",
  "name": "Agriculture & Livestock Farm Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Agribusiness & Farming",
  "description": "Land plot tracking, crop seasons, poultry/dairy feed conversion (FCR), vaccination schedules, and harvest yield.",
  "isolatedSchema": "addon_agriculture",
  "entryAssembly": "backend/ERP.Addon.Agriculture.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Agri.Plot.Manage", "name": "Manage Land Plots & Cultivation", "category": "Agriculture" },
    { "code": "Agri.Livestock.Track", "name": "Track Animal Flocks & Feed (FCR)", "category": "Agriculture" }
  ],
  "routes": [
    { "path": "/agriculture/plots", "component": "FarmPlotView", "title": "Land Plots & Crops" },
    { "path": "/agriculture/flocks", "component": "FlockLivestockView", "title": "Poultry & Dairy Flocks" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Land & Plot Management:**
   - Acreage/bigha land boundaries, soil test records, crop seasonal calendars.
2. **Crop Lifecycle & Input Application:**
   - Seed planting, scheduled irrigation, fertilizer application, pest spray tracking.
3. **Livestock & Poultry Batch Flocks:**
   - Daily mortality logging, Feed Conversion Ratio (FCR = kg feed consumed / kg live weight gained), milk production yield per cow.
4. **Harvest & Cold Storage:**
   - Field harvest weighing, sorting, cold storage lot tracking, and wholesale produce sales.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_agriculture;

CREATE TABLE IF NOT EXISTS addon_agriculture.farm_plots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plot_name VARCHAR(100) NOT NULL,
    area_acres NUMERIC(8, 2) NOT NULL,
    current_crop VARCHAR(100) NOT NULL,
    planting_date DATE NOT NULL,
    expected_harvest_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Cultivating',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Inventory Ledger:** Issues seeds, fertilizers, and animal feed from the farm store.
- **Finance Accounting:** Capitalizes seasonal inputs into biological assets and records agricultural revenue upon harvest sales.

