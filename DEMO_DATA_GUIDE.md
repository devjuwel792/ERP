# DEMO_DATA_GUIDE.md
# Enterprise Procurement & Purchase Management Demo Data Execution Guide

This guide details how to seed, reset, and verify the realistic interconnected demo dataset generated for the Procurement & Purchase Management module.

---

## 1. CLI Commands

### A. Seed Demo Data (Idempotent)
Populates all interconnected organizations, users, suppliers, products, workflows, and transactional scenarios. If records already exist, `ON CONFLICT DO NOTHING` guarantees zero duplication.

```bash
cd backend
dotnet run --project src/ERP.Api/ERP.Api.csproj -c Debug -- --seed-demo
```

### B. Reset Demo Data (Safe Cleanup)
Deletes **only demo-prefixed records** (e.g. `DEMO-`, `PR-DEMO-`, `PO-DEMO-`, `GRN-DEMO-`, `SUP-0%`, `RAW-0%`) and automatically re-seeds fresh records within a single atomic database transaction. **Never deletes production data.**

```bash
cd backend
dotnet run --project src/ERP.Api/ERP.Api.csproj -c Debug -- --reset-demo
```

---

## 2. Seeded Enterprise Structure

| Entity Type | Identifier | Details |
|---|---|---|
| **Company** | `DEMO-001` | Demo Manufacturing Ltd. (Registered in Dhaka, Bangladesh) |
| **Branches** | `BR-001`, `BR-002`, `BR-003` | Dhaka Corporate HO, Gazipur Factory Unit, Chattogram Port Logistics |
| **Departments** | 7 Departments | Procurement, Supply Chain, Accounts & Finance, Quality Control, Store & Warehouse, Operations, Administration |
| **Warehouses** | `WH-001`, `WH-002` | Central Raw Material Warehouse, Chattogram Port Transit Shed |
| **Suppliers** | `SUP-001` to `SUP-010` | 10 Verified Enterprise Vendors (Apex Leather, Prime Raw Materials, Crown Paper, etc.) |
| **Products** | `RAW-001` to `RAW-020` | 20 Raw Materials & Consumables with stock balances |

---

## 3. Interconnected Scenarios Verified

### Scenario A: Standard Requisition to PO Flow
- **Requisitions:** `PR-DEMO-2026-001` to `PR-DEMO-2026-015`
- **RFQ:** `RFQ-DEMO-2026-001` to `RFQ-DEMO-2026-008`
- **Quotations:** `QT-DEMO-2026-001` to `QT-DEMO-2026-020`
- **CS:** `CS-DEMO-2026-001` with lowest-price matrix
- **PO:** `PO-DEMO-2026-001` awarded and approved

### Scenario B: Multi-Supplier Competitive Bidding
- RFQ `RFQ-DEMO-2026-002` invited 4 suppliers (`SUP-001`, `SUP-002`, `SUP-003`, `SUP-004`).
- Comparative Statement `CS-DEMO-2026-002` ranks suppliers on Price, Lead Time, and Quality Score.

### Scenario C: Partial Receiving & Inward Inspection
- `GRN-DEMO-2026-005` linked to `PO-DEMO-2026-005`.
- 100 ordered, 60 received, 55 accepted, 5 rejected due to packaging damage.
- Inspection log recorded with batch `#BATCH-2026-05`.

### Scenario D: Three-Way Matching & Bill Settlement
- `BILL-DEMO-2026-001` matched against `PO-DEMO-2026-001` and `GRN-DEMO-2026-001`.
- Variance amount 0.00, marked as `Matched`.
- Settled via Bank Transfer `PAY-REF-2026-1`.

### Scenario E: Quality Inspection Failure & Debit Note Return
- Quality inspection failure triggers Purchase Return `RET-DEMO-2026-001`.
- Debit note issued against `SUP-001` for BDT 15,000.00.

