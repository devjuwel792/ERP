# APPROVAL_WORKFLOW_GUIDE.md
# Enterprise Approval Engine & Workflow Architecture Guide

This document describes the multi-tier approval architecture supporting sequential, parallel, and consensus authorization across enterprise transactions.

---

## 1. Approval Architecture Principles

1. **Deterministic Multi-Tier Routing:** Transactions evaluate configured `approvalworkflows` based on transaction type (`PurchaseRequisition`, `PurchaseOrder`, `PurchaseBill`, etc.) and amount thresholds.
2. **Sequential Escalation:** In `Sequential` mode, Step 1 must be satisfied before Step 2 is notified or eligible for action.
3. **Delegation Support:** If a manager is out of office, an active delegation in `approvaldelegations` allows the assigned proxy officer to act on their behalf with full audit logging.
4. **Permanent Audit Trail:** Every action (`Submitted`, `UnderReview`, `Approved`, `Rejected`, `Escalated`, `Delegated`) writes an immutable entry into `documentapprovals`.

---

## 2. Seeded Procurement Workflows

### A. Purchase Requisition Multi-Tier Approval (`WF-PR-DEFAULT`)
- **Type:** `PurchaseRequisition`
- **Mode:** `Sequential`
- **Tier 1:** Line Manager / Department Head (Checks necessity & budget)
- **Tier 2:** Procurement Officer (Checks supplier availability & item specifications)
- **Tier 3:** Finance Director (For requisitions exceeding BDT 200,000.00)

### B. Purchase Order Authorization (`WF-PO-DEFAULT`)
- **Type:** `PurchaseOrder`
- **Mode:** `Sequential`
- **Tier 1:** Supply Chain Manager (Validates CS comparison & delivery terms)
- **Tier 2:** Procurement Head (Commercial sign-off)
- **Tier 3:** Executive Management (For orders > BDT 500,000.00)

### C. Purchase Bill Matching (`WF-BILL-DEFAULT`)
- **Type:** `PurchaseBill`
- **Mode:** `Sequential`
- **Tier 1:** AP Accountant (Verifies 3-way match against PO and GRN)
- **Tier 2:** Accounts Manager (Releases voucher for payment schedule)

---

## 3. Delegation Mechanics
Delegations are managed via:
- `GET /api/v1/approvals/delegations`: List active delegations
- `POST /api/v1/approvals/delegations`: Assign delegate with start and end dates

During evaluation, if `OriginalApproverId` has an active record matching `CURRENT_DATE BETWEEN StartDate AND EndDate`, the system permits `DelegateUserId` to authorize the document and logs:
`ActionByName: "Tariqul Islam (Delegated by Rafiqul Alam)"`

