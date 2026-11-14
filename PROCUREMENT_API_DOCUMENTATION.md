# PROCUREMENT_API_DOCUMENTATION.md
# Enterprise Procurement, Purchasing & Approval API Catalog
**Base URL:** `http://localhost:5000/api/v1`  
**Authentication:** JWT Bearer Token (`Authorization: Bearer <token>`)

---

## 1. Approval Hub & Requisition Endpoints

### A. Central Approval Hub Summary
- **Endpoint:** `GET /api/v1/approvals/summary`
- **Description:** Returns real authorization queue counts across all enterprise departments (Purchase, Sales, Account, HR, Inventory, Asset, Production) matching Managerium Hub layout.
- **Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "category": "PURCHASE APPROVAL",
        "cards": [
          { "key": "purchase-orders", "title": "Purchase Order Approval", "count": 20, "route": "/purchase/orders" },
          { "key": "purchase-requisitions", "title": "Purchase Requisition Approval", "count": 30, "route": "/approvals/purchase-requisitions", "isHighlighted": true }
        ]
      }
    ]
  }
  ```

### B. Purchase Requisition Approval Table
- **Endpoint:** `GET /api/v1/approvals/requisitions`
- **Query Parameters:**
  - `office` (string): Office / Branch filter (e.g. `MGM Head Office`)
  - `supplierId` (UUID): Optional supplier filter
  - `fromDate` (DateTime): Start date filter
  - `toDate` (DateTime): End date filter
  - `status` (string): Requisition status (`Pending`, `UnderReview`, `Approved`, `Rejected`)
  - `search` (string): Free-text search on PR Number, Buyer, Requester
  - `page` (int, default 1)
  - `pageSize` (int, default 15)
- **Response:** Paged collection of requisitions matching Managerium table columns.

### C. Multi-Row Bulk Action
- **Endpoint:** `POST /api/v1/approvals/requisitions/bulk-action`
- **Role Requirement:** `[Authorize(Roles = "Admin,SuperAdmin,Manager,PurchaseManager,ProcurementOfficer")]`
- **Request Body:**
  ```json
  {
    "requisitionIds": ["87654321-0000-0000-0000-000000000001", "87654321-0000-0000-0000-000000000002"],
    "action": "Approve",
    "comments": "Approved via bulk review meeting",
    "reviewerId": "44440000-0000-0000-0000-000000000004",
    "reviewerName": "Procurement Head"
  }
  ```

---

## 2. Procure-to-Pay Core Endpoints

### A. Purchase Requisitions
- `GET /api/v1/purchasing/requisitions`: Filterable list of all PRs
- `GET /api/v1/purchasing/requisitions/{id}`: Detailed PR with line items
- `POST /api/v1/purchasing/requisitions`: Create new PR
- `PUT /api/v1/purchasing/requisitions/{id}`: Edit PR draft
- `DELETE /api/v1/purchasing/requisitions/{id}`: Soft-delete PR

### B. Requests for Quotation (RFQ)
- `GET /api/v1/purchasing/rfqs`: List of RFQs and tender statuses
- `GET /api/v1/purchasing/rfqs/{id}`: Details including invited suppliers
- `POST /api/v1/purchasing/rfqs`: Publish new tender

### C. Supplier Quotations & Comparative Statements
- `GET /api/v1/purchasing/quotations`: List of supplier bids
- `POST /api/v1/purchasing/quotations`: Log supplier quotation
- `GET /api/v1/purchasing/comparative-statements`: CS evaluation summaries
- `GET /api/v1/purchasing/comparative-statements/{rfqId}/analysis`: Dynamic matrix of all quotes for an RFQ

### D. Purchase Orders & Goods Receiving
- `GET /api/v1/purchasing/orders`: Purchase Orders list
- `POST /api/v1/purchasing/orders`: Create PO from awarded CS
- `GET /api/v1/purchasing/grn`: Goods Received Notes
- `POST /api/v1/purchasing/grn`: Process inward receipt & inspection
- `GET /api/v1/purchasing/3-way-match`: Audit log of PO vs GRN vs Invoiced amounts

### E. Bills, Returns & Import LCs
- `GET /api/v1/purchasing/purchases`: Purchase bills
- `GET /api/v1/purchasing/returns`: Debit notes & returned items
- `GET /api/v1/purchasing/imports`: Letter of Credit & customs clearances
- `GET /api/v1/purchasing/evaluations`: Supplier performance scores

