# FREIGHT FORWARDING, C&F & 3PL LOGISTICS ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.logistics.freight`  
> **Target Industry:** Shipping Agents, Clearing & Forwarding (C&F) Agents, Freight Forwarders, 3PL Operators  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_freight`  

---

## 1. Executive Overview & Industry Context
Freight forwarding and customs clearance demand specialized documentation: Ocean/Air Bills of Lading (BL / AWB), container tracking, HS code customs assessment, port demurrage tracking, multimodal shipping manifests, and agency billing.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.logistics.freight",
  "name": "Freight Forwarding & C&F Logistics Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Logistics & Supply Chain",
  "description": "Bill of Lading, container tracking, customs clearance, port demurrage, and multimodal shipment management.",
  "isolatedSchema": "addon_freight",
  "entryAssembly": "backend/ERP.Addon.Freight.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Freight.Shipment.Manage", "name": "Manage Shipments & Consignments", "category": "Freight" },
    { "code": "Freight.Bl.Create", "name": "Issue Master & House Bill of Lading", "category": "Freight" },
    { "code": "Freight.Customs.Clear", "name": "Manage Customs Clearing & Assessment", "category": "Freight" }
  ],
  "routes": [
    { "path": "/freight/shipments", "component": "ShipmentDirectoryView", "title": "Shipments & Consignments" },
    { "path": "/freight/bl", "component": "BillOfLadingView", "title": "Bill of Lading (B/L)" },
    { "path": "/freight/containers", "component": "ContainerTrackingView", "title": "Container Tracking" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Master & House Bill of Lading (B/L & HBL):**
   - Shipper, Consignee, Notify Party, Port of Loading (POL), Port of Discharge (POD), Vessel/Voyage.
   - Air Waybill (AWB) for air cargo consignments.
2. **Container Tracking & Demurrage:**
   - 20ft, 40ft, Refrigerated (Reefer) container inventory; tracking of free days vs detention/demurrage fees at port yards.
3. **Customs Clearance (C&F Workflow):**
   - Bill of Entry (B/E) generation, HS code tariff calculations, customs duty assessment, bonded warehouse passes.
4. **Agency Disbursement & Invoicing:**
   - Agency freight charges, ocean freight collections, local handling fees, and carrier payments.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_freight;

CREATE TABLE IF NOT EXISTS addon_freight.consignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    bl_number VARCHAR(100) UNIQUE NOT NULL,
    shipment_mode VARCHAR(20) NOT NULL, -- Ocean, Air, Land
    shipper_name VARCHAR(150) NOT NULL,
    consignee_name VARCHAR(150) NOT NULL,
    pol_port VARCHAR(100) NOT NULL,
    pod_port VARCHAR(100) NOT NULL,
    vessel_name VARCHAR(100) NULL,
    total_gross_weight_kg NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Booking',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Generates customer freight debit notes, shipping line payables, and customs agency invoices.
- **Operations Fleet:** Synchronizes port container moves with internal fleet truck drivers.

