# FMCG WHOLESALE, DEALER & VAN DISTRIBUTION ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.distribution.fmcg`  
> **Target Industry:** FMCG Distributors, Superstockists, Wholesale Beverage Importers, Commodity Traders  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_distribution`  

---

## 1. Executive Overview & Industry Context
FMCG wholesale and territory distribution requires high-speed order booking by field sales representatives (Order Bookers / SRs), geo-planned daily sales beats, mobile delivery truck loading (Van Sales), complex trade schemes (Buy 10 Get 1 Free, flat cash rebates), dealer credit limit locks, and expired market return processing.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.distribution.fmcg",
  "name": "FMCG Distribution & Van Sales Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Supply Chain & Distribution",
  "description": "Dealer hierarchy, field route beat planning, mobile van sales invoicing, trade promotional schemes, and credit hold limits.",
  "isolatedSchema": "addon_distribution",
  "entryAssembly": "backend/ERP.Addon.Distribution.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Distribution.Dealer.Manage", "name": "Manage Dealer Accounts & Quotas", "category": "Distribution" },
    { "code": "Distribution.Beat.Plan", "name": "Plan Daily Sales Beats & Routes", "category": "Distribution" },
    { "code": "Distribution.Van.Dispatch", "name": "Manage Truck Loading & Van Sales", "category": "Distribution" },
    { "code": "Distribution.Scheme.Configure", "name": "Configure Trade Promotions & Rebates", "category": "Distribution" }
  ],
  "routes": [
    { "path": "/distribution/dealers", "component": "DealerHierarchyView", "title": "Dealers & Territories" },
    { "path": "/distribution/beats", "component": "RouteBeatView", "title": "Daily Sales Beat Plans" },
    { "path": "/distribution/van-sales", "component": "VanSalesLoadingView", "title": "Van Loading & Dispatch" },
    { "path": "/distribution/schemes", "component": "TradeSchemesView", "title": "Promotional Trade Schemes" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Tiered Dealer & Sub-Dealer Network:**
   - Multi-level dealer accounts with geographic territory binding and monthly sales targets.
2. **Daily Route & Beat Planning:**
   - Route scheduling for Field Sales Reps (SR) mapping stores to visit on Monday, Tuesday, etc.
   - Mobile Order Booker sync with GPS timestamping at retail shop counters.
3. **Mobile Van Sales & Truck Loading:**
   - Morning truck stock loading sheet against booked orders.
   - On-spot mobile thermal receipt printing, cash collection, and end-of-day truck stock reconciliation.
4. **Trade Promotions & Scheme Engine:**
   - Flexible discount matrices: "Buy X Get Y Free", Slab discounts (e.g. 10 cartons = 3% off, 50 cartons = 7% off).
   - Instant promotional calculation during order punch.
5. **Dealer Credit Limit & Automatic Despatch Lock:**
   - System strictly prevents order delivery approval if dealer balance exceeds assigned credit limit or overdue invoice days exceed maximum policy.
6. **Market Return & Expiry Processing:**
   - Damaged/expired item returns from retail outlets with Credit Note issuance upon warehouse verification.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_distribution;

CREATE TABLE IF NOT EXISTS addon_distribution.dealers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    dealer_code VARCHAR(50) UNIQUE NOT NULL,
    dealer_name VARCHAR(150) NOT NULL,
    territory_zone VARCHAR(100) NOT NULL,
    assigned_sr_user_id UUID NOT NULL,
    credit_limit NUMERIC(14, 2) NOT NULL DEFAULT 50000.00,
    credit_days INT NOT NULL DEFAULT 15,
    current_due NUMERIC(14, 2) DEFAULT 0.00,
    is_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_distribution.trade_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_name VARCHAR(150) NOT NULL,
    product_id UUID NOT NULL,
    min_order_qty INT NOT NULL,
    free_product_id UUID NULL,
    free_quantity INT DEFAULT 0,
    discount_percentage NUMERIC(5, 2) DEFAULT 0.00,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **WMS Warehouse:** Automatically creates carton picking waves and truck loading slips.
- **Finance Accounting:** Generates dealer sales invoices, credit notes for market returns, and collection receipts.

