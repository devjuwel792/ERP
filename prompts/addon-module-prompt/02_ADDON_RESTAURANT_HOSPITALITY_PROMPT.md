# RESTAURANT, CAFE & FOOD HOSPITALITY ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.hospitality.restaurant`  
> **Target Industry:** Fine Dining, Fast Food Chains, Cloud Kitchens, Cafes, Bakeries  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_restaurant`  

---

## 1. Executive Overview & Industry Context
Food service operations operate under intense speed, perishable raw materials, high cash throughput, and complex split billing. Standard retail point-of-sale systems fail because they lack Kitchen Display Systems (KDS), Kitchen Order Tickets (KOT), real-time raw ingredient assembly deductions (meat, cheese, buns per burger), and delivery aggregator integrations.

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.hospitality.restaurant",
  "name": "Restaurant, Cafe & Hospitality Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Hospitality & Retail",
  "description": "Fast touchscreen POS, visual floor/table management, KOT/KDS routing, recipe ingredient costing, and food waste tracking.",
  "isolatedSchema": "addon_restaurant",
  "entryAssembly": "backend/ERP.Addon.Restaurant.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Restaurant.Pos.Order", "name": "Take Restaurant Order", "category": "Restaurant" },
    { "code": "Restaurant.Kitchen.View", "name": "View Kitchen Display System (KDS)", "category": "Restaurant" },
    { "code": "Restaurant.Table.Manage", "name": "Manage Tables & Floor Layout", "category": "Restaurant" },
    { "code": "Restaurant.Recipe.Cost", "name": "Manage Recipes & Ingredient BOM", "category": "Restaurant" },
    { "code": "Restaurant.Waste.Log", "name": "Record Food Waste & Spoilage", "category": "Restaurant" }
  ],
  "routes": [
    { "path": "/restaurant/pos", "component": "TouchRestaurantPosView", "title": "Touch POS & Tables" },
    { "path": "/restaurant/kds", "component": "KitchenDisplayView", "title": "Kitchen Display Station" },
    { "path": "/restaurant/recipes", "component": "RecipeCostingView", "title": "Recipe & Ingredient BOM" },
    { "path": "/restaurant/waste", "component": "FoodWasteView", "title": "Spoilage & Waste Logs" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Touchscreen Fast POS:**
   - Dine-in, Takeaway, Home Delivery, and Drive-thru modes.
   - Quick modifiers (e.g., "No onions", "Extra cheese", "Medium rare").
2. **Table & Floor Management:**
   - Visual floor plan designer (Indoor, Outdoor Terrace, VIP Cabins).
   - Table merge, table shift, seat-level order assignment, and reservation calendar.
3. **KOT (Kitchen Order Ticket) & KDS (Kitchen Display System):**
   - Instant routing of food items to specific kitchen stations (Grill station, Fryer, Drinks bar).
   - Color-coded order timers (Green < 10m, Yellow 15m, Red > 20m warning).
4. **Recipe & Yield Costing:**
   - Sub-recipes (e.g., Burger Sauce batch recipe used inside Deluxe Burger).
   - Automatic deduction of raw ingredients from inventory upon order punch or KOT print.
5. **Food Waste & Spoilage Tracking:**
   - Chef disposal logs with reason codes (burnt, expired, dropped) with supervisor sign-off.
6. **Delivery Aggregator Consolidation:**
   - Unified API receiver for Foodpanda, UberEats, and Pathao Food.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_restaurant;

CREATE TABLE IF NOT EXISTS addon_restaurant.dining_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    table_number VARCHAR(50) NOT NULL,
    floor_zone VARCHAR(100) DEFAULT 'Main Dining',
    seating_capacity INT NOT NULL DEFAULT 4,
    status VARCHAR(50) DEFAULT 'Available', -- Available, Occupied, Billed, Reserved
    active_order_id UUID NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_restaurant.recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL,
    ingredient_product_id UUID NOT NULL,
    quantity NUMERIC(12, 4) NOT NULL,
    uom_code VARCHAR(20) NOT NULL,
    yield_percentage NUMERIC(5, 2) DEFAULT 100.00,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Inventory Ledger:** Deducts meat, oil, buns, and spices in real-time as dishes are prepared.
- **Finance Accounting:** Daily register closing, tips allocation, VAT/Supplementary Duty (SD) reporting.

