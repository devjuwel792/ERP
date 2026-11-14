# DATABASE_RELATIONSHIPS.md
# Enterprise Procurement & Purchase Management ERD & Table Relationships

This document visualizes the foreign keys, multi-tenant hierarchy, and transaction flows connecting suppliers, requisitions, RFQs, quotations, purchase orders, goods receipts, bills, payments, and the approval engine.

---

## 1. Procurement Procure-to-Pay (P2P) Entity Relationship Diagram

```mermaid
erDiagram
    COMPANIES ||--o{ BRANCHES : owns
    BRANCHES ||--o{ WAREHOUSES : houses
    COMPANIES ||--o{ DEPARTMENTS : contains
    COMPANIES ||--o{ USERS : employs

    COMPANIES ||--o{ BUSINESSPARTNERS : registers
    BUSINESSPARTNERS ||--o{ SUPPLIERDOCUMENTS : holds
    BUSINESSPARTNERS ||--o{ SUPPLIEREVALUATIONS : receives

    COMPANIES ||--o{ PURCHASEREQUISITIONS : initiates
    USERS ||--o{ PURCHASEREQUISITIONS : requests
    DEPARTMENTS ||--o{ PURCHASEREQUISITIONS : originates
    PURCHASEREQUISITIONS ||--|{ PURCHASEREQUISITIONLINES : contains
    PRODUCTS ||--o{ PURCHASEREQUISITIONLINES : specifies

    PURCHASEREQUISITIONS ||--o{ REQUESTFORQUOTATIONS : triggers
    REQUESTFORQUOTATIONS ||--|{ RFQITEMS : details
    REQUESTFORQUOTATIONS ||--|{ RFQSUPPLIERS : invites
    BUSINESSPARTNERS ||--o{ RFQSUPPLIERS : receives

    REQUESTFORQUOTATIONS ||--o{ SUPPLIERQUOTATIONS : collects
    BUSINESSPARTNERS ||--o{ SUPPLIERQUOTATIONS : submits
    SUPPLIERQUOTATIONS ||--|{ SUPPLIERQUOTATIONITEMS : quotes

    REQUESTFORQUOTATIONS ||--o{ COMPARATIVESTATEMENTS : evaluated_by
    COMPARATIVESTATEMENTS ||--o{ PURCHASEORDERS : awards

    BUSINESSPARTNERS ||--o{ PURCHASEORDERS : fulfills
    PURCHASEORDERS ||--|{ PURCHASEORDERLINES : includes
    PRODUCTS ||--o{ PURCHASEORDERLINES : purchases

    PURCHASEORDERS ||--o{ GOODSRECEIVEDNOTES : delivers
    WAREHOUSES ||--o{ GOODSRECEIVEDNOTES : receives_at
    GOODSRECEIVEDNOTES ||--|{ GOODSRECEIVEDNOTELINES : contains

    PURCHASEORDERS ||--o{ PURCHASES : billed_as
    BUSINESSPARTNERS ||--o{ PURCHASES : invoices
    PURCHASES ||--|{ PURCHASEITEMS : lists
    PURCHASES ||--o{ PURCHASEPAYMENTS : settles

    PURCHASEORDERS ||--o{ PURCHASEBILLMATCHES : three_way_matches
    GOODSRECEIVEDNOTES ||--o{ PURCHASEBILLMATCHES : verifies
    PURCHASES ||--o{ PURCHASEBILLMATCHES : reconciles

    GOODSRECEIVEDNOTES ||--o{ PURCHASERETURNS : rejects_to
    BUSINESSPARTNERS ||--o{ PURCHASERETURNS : debited_by

    COMPANIES ||--o{ APPROVALWORKFLOWS : defines
    APPROVALWORKFLOWS ||--|{ APPROVALWORKFLOWSTEPS : sequences
    PURCHASEREQUISITIONS ||--o{ DOCUMENTAPPROVALS : audits
    PURCHASEORDERS ||--o{ DOCUMENTAPPROVALS : audits
```

---

## 2. Key Foreign Key Constraints & Cascade Rules

| Source Relation | Foreign Key | Target Relation | Cascade Action |
|---|---|---|---|
| `purchaserequisitionlines` | `PurchaseRequisitionId` | `purchaserequisitions(Id)` | `ON DELETE CASCADE` |
| `purchaserequisitionlines` | `ProductId` | `products(Id)` | `RESTRICT` |
| `rfqitems` | `RfqId` | `requestforquotations(Id)` | `ON DELETE CASCADE` |
| `rfqsuppliers` | `RfqId` | `requestforquotations(Id)` | `ON DELETE CASCADE` |
| `supplierquotationitems` | `QuotationId` | `supplierquotations(Id)` | `ON DELETE CASCADE` |
| `purchaseorderlines` | `PurchaseOrderId` | `purchaseorders(Id)` | `ON DELETE CASCADE` |
| `goodsreceivednotelines` | `GoodsReceivedNoteId` | `goodsreceivednotes(Id)` | `ON DELETE CASCADE` |
| `purchaseitems` | `PurchaseId` | `purchases(Id)` | `ON DELETE CASCADE` |
| `approvalworkflowsteps` | `WorkflowId` | `approvalworkflows(Id)` | `ON DELETE CASCADE` |

---

## 3. Multi-Tenancy & Soft Deletion Enforcement
- **Multi-Tenant Filter:** All top-level transactional tables include `TenantId` and `CompanyId` indexed columns. Every query must enforce:
  ```sql
  WHERE "TenantId" = @TenantId AND "CompanyId" = @CompanyId
  ```
- **Soft Deletion Filter:** Tables with logical deletion (`purchaserequisitions`, `requestforquotations`, `supplierquotations`, `purchaseorders`, `goodsreceivednotes`, `purchases`, `purchasereturns`) implement:
  ```sql
  AND "IsDeleted" = FALSE
  ```

