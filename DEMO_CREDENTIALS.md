# DEMO_CREDENTIALS.md
# Enterprise Demo User Accounts & Access Directory

All demo accounts are provisioned with BCrypt minimum work factor 11 hashed passwords and bound to **Demo Manufacturing Ltd. (`DEMO-001`)**.

**Default Master Password for all accounts:** `Demo@123456`

---

## 1. User Directory & Role Matrix

| # | Full Name | Email Address | Enterprise Role | Department | Default Responsibilities |
|---|---|---|---|---|---|
| 1 | **Tariqul Islam** | `admin@demo.erp` | `SuperAdmin` | Administration | System-wide authority, tenant configuration, workflow overrides |
| 2 | **Rafiqul Alam** | `procurement.head@demo.erp` | `ProcurementHead` | Procurement | Final sign-off on RFQs, CS awards, high-value Purchase Orders |
| 3 | **Nasrin Akter** | `purchase.officer@demo.erp` | `PurchaseOfficer` | Procurement | Creates RFQs, enters quotations, generates PO drafts |
| 4 | **Mahmudul Hasan**| `scm.manager@demo.erp` | `SupplyChainManager`| Supply Chain | Approves requisitions, evaluates logistics & lead times |
| 5 | **Kamrul Ahsan** | `finance.director@demo.erp`| `FinanceDirector` | Accounts & Finance| Approves budget allocations, releases high-value payment vouchers |
| 6 | **Fatema Begum** | `ap.accountant@demo.erp` | `Accountant` | Accounts & Finance| Performs 3-way matching, books vendor bills, creates payments |
| 7 | **Shuvo Chowdhury**| `store.manager@demo.erp` | `WarehouseManager` | Store & Warehouse | Supervises warehouse receiving, oversees stock adjustments |
| 8 | **Tanvir Ahmed** | `qc.inspector@demo.erp` | `QualityInspector` | Quality Control | Conducts inward inspections, records pass/reject counts |
| 9 | **Rezaul Karim** | `requisition.officer@demo.erp`| `Requester` | Store & Warehouse | Initiates material purchase requisitions based on reorder levels |
| 10| **Sadia Sultana** | `buyer@demo.erp` | `Buyer` | Procurement | Coordinates with vendors, tracks delivery schedules & terms |
| 11| **Farhana Yasmin** | `internal.auditor@demo.erp`| `Auditor` | Administration | Read-only compliance auditing across all P2P workflows |

---

## 2. Testing Role-Based Workflows
1. **Requisition Stage:** Login as `requisition.officer@demo.erp` to draft a PR (`/purchase-requisitions`).
2. **Review & Approval:** Login as `procurement.head@demo.erp` or `admin@demo.erp` to review and approve in `/approvals/purchase-requisitions`.
3. **RFQ & Quotation Entry:** Login as `purchase.officer@demo.erp` to publish RFQ and log quotes.
4. **Comparative Statement & Award:** Login as `scm.manager@demo.erp` to approve CS.
5. **Inward Receiving & Inspection:** Login as `qc.inspector@demo.erp` and `store.manager@demo.erp` to inspect and accept GRN.
6. **Matching & Payment:** Login as `ap.accountant@demo.erp` to match bill and release payment.

