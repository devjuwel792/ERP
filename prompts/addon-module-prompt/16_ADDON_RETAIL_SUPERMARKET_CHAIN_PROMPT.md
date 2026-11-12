# RETAIL SUPERMARKET & CHAIN STORE ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.retail.supermarket`  
> **Target Industry:** Chain Supermarkets, Hypermarkets, Department Stores, Grocery Marts  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_supermarket`  

---

## 1. Executive Overview & Industry Context
Chain supermarkets handle tens of thousands of stock-keeping units (SKUs), fast price adjustments, centralized promotional bundle rules (e.g., Happy Hour discounts), supplier shelf-space rental contracts (Gondola branding fees), Electronic Shelf Label (ESL) integration, and membership loyalty point balances.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.retail.supermarket",
  "name": "Supermarket & Retail Chain Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Retail & Supermarkets",
  "description": "Centralized pricing rules, promotional bundles, supplier shelf-space rental, and electronic shelf label (ESL) sync.",
  "isolatedSchema": "addon_supermarket",
  "entryAssembly": "backend/ERP.Addon.Supermarket.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Supermarket.Pricing.Push", "name": "Push Central Price Updates", "category": "Supermarket" },
    { "code": "Supermarket.Promotion.Set", "name": "Configure Bundle Promotions", "category": "Supermarket" },
    { "code": "Supermarket.Shelf.Rent", "name": "Manage Supplier Shelf Contracts", "category": "Supermarket" }
  ],
  "routes": [
    { "path": "/supermarket/pricing", "component": "CentralPricingView", "title": "Central Price Changes" },
    { "path": "/supermarket/promotions", "component": "BundlePromotionView", "title": "Promotions & Bundles" },
    { "path": "/supermarket/shelves", "component": "ShelfSpaceContractView", "title": "Shelf Space Rental" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Centralized Price & Barcode Distribution:**
   - Single-click price push to 50+ store locations with scheduled effective timestamps.
2. **Promotional Bundle & Combo Rules:**
   - Multi-buy discounts (e.g. 3 for $10), Mix & Match items, Member-exclusive weekend prices.
3. **Supplier Shelf-Space Rental (Gondola Income):**
   - Invoicing FMCG brands for prime display eye-level shelf space and end-cap displays.
4. **Electronic Shelf Label (ESL) Synchronization:**
   - Wireless broadcast to digital e-ink price tags on store shelves.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_supermarket;

CREATE TABLE IF NOT EXISTS addon_supermarket.shelf_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    store_branch_id UUID NOT NULL,
    supplier_vendor_id UUID NOT NULL,
    gondola_position VARCHAR(100) NOT NULL,
    monthly_rental_rate NUMERIC(10, 2) NOT NULL,
    contract_start_date DATE NOT NULL,
    contract_end_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **POS Engine:** Automatically evaluates promotional discount rules during cashier barcode scanning.
- **Finance Accounting:** Generates supplier debit notes and shelf-space rental income invoices.

