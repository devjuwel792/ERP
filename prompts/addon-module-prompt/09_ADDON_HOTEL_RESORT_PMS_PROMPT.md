# HOTEL, RESORT & HOSPITALITY PROPERTY PMS ERP ADD-ON PACK SPECIFICATION PROMPT

> **Add-on Package ID:** `addon.hospitality.hotelpms`  
> **Target Industry:** Hotels, Luxury Resorts, Guest Houses, Boutique Inns, Serviced Apartments  
> **Classification:** Dynamic Uploadable Industry Add-on (`.erp-addon` / `.zip`)  
> **Schema Isolation:** `addon_hotel`  

---

## 1. Executive Overview & Industry Context
Hotel & property management requires real-time room availability matrix, reservation calendars, front desk check-in/out, room key card issuance, housekeeping status coordination, guest folio billing (room + mini-bar + restaurant + laundry), and Online Travel Agency (OTA) channel synchronization (Booking.com, Agoda).

---

## 2. Dynamic Add-on Manifest (`addon.manifest.json`)
```json
{
  "id": "addon.hospitality.hotelpms",
  "name": "Hotel & Resort Property PMS Pack",
  "version": "1.0.0",
  "author": "Enterprise Systems Architect",
  "minErpVersion": "2.0.0",
  "category": "Hospitality & Leisure",
  "description": "Room inventory, front-desk check-in, housekeeping status, guest folio billing, and OTA channel management.",
  "isolatedSchema": "addon_hotel",
  "entryAssembly": "backend/ERP.Addon.HotelPms.dll",
  "frontendEntry": "frontend/remoteEntry.js",
  "permissions": [
    { "code": "Hotel.Reservation.Manage", "name": "Manage Room Bookings & Check-in", "category": "Hotel" },
    { "code": "Hotel.Housekeeping.Update", "name": "Update Room Cleaning Status", "category": "Hotel" },
    { "code": "Hotel.Folio.Settle", "name": "Post Charges & Settle Guest Folio", "category": "Hotel" }
  ],
  "routes": [
    { "path": "/hotel/frontdesk", "component": "FrontDeskView", "title": "Front Desk & Room Matrix" },
    { "path": "/hotel/housekeeping", "component": "HousekeepingView", "title": "Housekeeping & Room Status" },
    { "path": "/hotel/reservations", "component": "ReservationCalendarView", "title": "Reservation Calendar" }
  ]
}
```

---

## 3. Specialized Capabilities & Sub-Modules
1. **Interactive Room Grid & Front Desk:**
   - Visual timeline matrix of all rooms (Deluxe, Suite, Standard) with color-coded status (Occupied, Reserved, Clean, Dirty, Out of Order).
   - Fast guest check-in, passport/ID scanning, and advance security deposit receipt.
2. **Guest Folio & Unified Billing:**
   - Continuous posting of room night tariff, room service orders, mini-bar consumption, laundry, and spa charges onto the guest's folio.
3. **Housekeeping & Maintenance Coordination:**
   - Mobile cleaning checklist for maids; real-time status update from "Dirty" to "Clean & Inspected".
4. **Night Audit Automation:**
   - Midnight automated posting of daily room tariffs, tax recalculation, and daily manager occupancy report.
5. **OTA Channel Manager Integration:**
   - 2-way sync with Booking.com, Expedia, and Agoda to update room availability and import reservations automatically.

---

## 4. Isolated Database Schema DDL (`001_initial_schema.sql`)
```sql
CREATE SCHEMA IF NOT EXISTS addon_hotel;

CREATE TABLE IF NOT EXISTS addon_hotel.rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    room_type VARCHAR(50) NOT NULL, -- Deluxe, Executive Suite, Standard
    bed_type VARCHAR(30) NOT NULL, -- King, Twin, Single
    max_occupancy INT NOT NULL DEFAULT 2,
    base_nightly_rate NUMERIC(10, 2) NOT NULL,
    status VARCHAR(30) DEFAULT 'Clean', -- Clean, Dirty, Occupied, Maintenance
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS addon_hotel.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID REFERENCES addon_hotel.rooms(id),
    guest_name VARCHAR(150) NOT NULL,
    guest_phone VARCHAR(50) NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    paid_amount NUMERIC(12, 2) DEFAULT 0.00,
    booking_status VARCHAR(30) DEFAULT 'Reserved', -- Reserved, CheckedIn, CheckedOut, Cancelled
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Core ERP Touchpoints & Event Hooks
- **Finance Accounting:** Generates guest tax invoices, municipal tourism levies, and POS cross-postings.
- **Inventory:** Tracks linen, toiletries, and mini-bar beverage inventories.

