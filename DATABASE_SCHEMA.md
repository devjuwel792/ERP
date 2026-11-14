# DATABASE_SCHEMA.md
# Enterprise Procurement & Purchase Management Database Schema
**Target Platform:** PostgreSQL 17 / Neon Cloud  
**ORM Support:** Dapper High-Performance ORM (Runtime) & Entity Framework Core (Migrations & Tooling)  
**Schema Standard:** Multi-Tenant Clean Architecture with Soft Delete Support

---

## 1. Executive Summary & Inventory
This document describes the 39 PostgreSQL relational tables powering the Enterprise Procurement, Purchasing, Inventory Inward, Supplier Evaluation, and Approval Engine within the ERP system.

| Domain Module | Table Count | Primary Entities |
|---|---|---|
| **A. Supplier Management** | 4 | `businesspartners`, `suppliercategories`, `supplierdocuments`, `supplierevaluations` |
| **B. Purchase Requisition** | 4 | `purchaserequisitions`, `purchaserequisitionlines`, `purchaserequisitionattachments`, `documentapprovals` |
| **C. Request For Quotation (RFQ)** | 3 | `requestforquotations`, `rfqsuppliers`, `rfqitems` |
| **D. Supplier Quotations & CS** | 4 | `supplierquotations`, `supplierquotationitems`, `supplierquotationrevisions`, `comparativestatements` |
| **E. Purchase Orders & Amendments**| 3 | `purchaseorders`, `purchaseorderlines`, `purchaseorderamendments` |
| **F. Goods Receiving (GRN) & QMS** | 3 | `goodsreceivednotes`, `goodsreceivednotelines`, `purchaseinspections` |
| **G. Direct Purchases, Bills & Matching** | 4 | `purchases`, `purchaseitems`, `purchasebillmatches`, `importlcs` |
| **H. Payments & Debit Notes** | 3 | `purchasepayments`, `purchasepaymentallocations`, `purchasereturns` |
| **I. Enterprise Approval Engine** | 9 | `approvalworkflows`, `approvalworkflowsteps`, `approvalrules`, `approvalrequests`, `approvalassignments`, `approvalactions`, `approvaldelegations`, `approvalescalations`, `approvalauditlogs` |
| **Total** | **39** | Full enterprise coverage |

---

## 2. Table Specifications

### A. Supplier Management Tables

#### 1. `businesspartners` (Suppliers & Vendors)
- **Primary Key:** `Id` UUID DEFAULT `gen_random_uuid()`
- **Multi-Tenancy:** `TenantId` UUID NOT NULL, `CompanyId` UUID NOT NULL
- **Columns:**
  - `Code` VARCHAR(50) NOT NULL UNIQUE (e.g. `SUP-001`)
  - `Name` VARCHAR(255) NOT NULL
  - `Type` VARCHAR(50) NOT NULL DEFAULT 'Supplier'
  - `ContactPerson` VARCHAR(150)
  - `Email` VARCHAR(150)
  - `Phone` VARCHAR(50)
  - `AlternativePhone` VARCHAR(50)
  - `Address` TEXT
  - `City` VARCHAR(100)
  - `Country` VARCHAR(100) DEFAULT 'Bangladesh'
  - `TaxIdentificationNumber` VARCHAR(100)
  - `VatRegistrationNumber` VARCHAR(100)
  - `CreditLimit` NUMERIC(18,2) DEFAULT 0.00
  - `Currency` VARCHAR(10) DEFAULT 'BDT'
  - `BankName` VARCHAR(150)
  - `BankAccountName` VARCHAR(150)
  - `BankAccountNumber` VARCHAR(100) (Masked in UI)
  - `BankBranch` VARCHAR(150)
  - `Status` VARCHAR(50) DEFAULT 'Active'
  - `IsVerified` BOOLEAN DEFAULT TRUE
  - `CreatedBy` UUID NOT NULL
  - `CreatedAt` TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP

#### 2. `suppliercategories`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID
- `CategoryCode` VARCHAR(50), `CategoryName` VARCHAR(150), `Description` TEXT, `IsActive` BOOLEAN

#### 3. `supplierdocuments`
- `Id` UUID PK, `TenantId` UUID, `SupplierId` UUID FK `businesspartners(Id)`
- `DocumentType` VARCHAR(100) (Trade License, TIN, BIN, ISO Cert), `FileName` VARCHAR(255), `FilePath` TEXT, `ExpiryDate` DATE, `VerificationStatus` VARCHAR(50)

#### 4. `supplierevaluations`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `SupplierId` UUID FK `businesspartners(Id)`
- `EvaluationPeriod` VARCHAR(50), `QualityScore` NUMERIC(5,2), `DeliveryScore` NUMERIC(5,2), `PricingScore` NUMERIC(5,2), `ComplianceScore` NUMERIC(5,2), `OverallRating` NUMERIC(5,2), `Status` VARCHAR(30), `EvaluatorId` UUID, `Remarks` TEXT

---

### B. Purchase Requisition Tables

#### 5. `purchaserequisitions`
- `Id` UUID PK DEFAULT `gen_random_uuid()`
- `TenantId` UUID NOT NULL, `CompanyId` UUID NOT NULL, `BranchId` UUID, `DepartmentId` UUID, `WarehouseId` UUID
- `PrNumber` VARCHAR(100) NOT NULL (e.g. `PR-DEMO-2026-001`, `PR-M261100001`)
- `RequisitionDate` TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
- `RequiredDate` DATE
- `Priority` VARCHAR(20) DEFAULT 'Medium' (Low, Medium, High, Urgent)
- `RequestType` VARCHAR(50) DEFAULT 'Employee' (Employee, Department, Project)
- `RequestedBy` UUID
- `RequestedEntityName` VARCHAR(255)
- `BuyerName` VARCHAR(255)
- `Budget` NUMERIC(18,2) DEFAULT 0.00
- `TotalEstimatedCost` NUMERIC(18,2) DEFAULT 0.00
- `TotalQty` NUMERIC(12,2) DEFAULT 0
- `Status` VARCHAR(50) NOT NULL DEFAULT 'Pending' (Draft, Pending, UnderReview, Approved, Rejected)
- `Notes` TEXT, `RejectionReason` TEXT, `IsDeleted` BOOLEAN DEFAULT FALSE

#### 6. `purchaserequisitionlines`
- `Id` UUID PK, `PurchaseRequisitionId` UUID FK `purchaserequisitions(Id)` ON DELETE CASCADE
- `ProductId` UUID NOT NULL FK `products(Id)`
- `Quantity` NUMERIC(18,2) NOT NULL
- `EstimatedUnitPrice` NUMERIC(18,2) NOT NULL
- `EstimatedTotalAmount` NUMERIC(18,2) NOT NULL
- `UnitId` UUID, `WarehouseId` UUID, `CurrentStock` NUMERIC(18,2), `Notes` TEXT

#### 7. `purchaserequisitionattachments`
- `Id` UUID PK, `RequisitionId` UUID FK `purchaserequisitions(Id)`, `FileName` VARCHAR(255), `FilePath` TEXT, `UploadedBy` UUID

---

### C. Request for Quotation (RFQ) & Supplier Quotations

#### 8. `requestforquotations`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `BranchId` UUID
- `RfqCode` VARCHAR(100) NOT NULL (e.g. `RFQ-DEMO-2026-001`), `TenderTitle` VARCHAR(255)
- `RequisitionId` UUID, `SubmissionDeadline` TIMESTAMPTZ, `DeliveryDeadline` DATE, `Status` VARCHAR(50)

#### 9. `rfqsuppliers`
- `Id` UUID PK, `RfqId` UUID FK `requestforquotations(Id)` ON DELETE CASCADE
- `SupplierId` UUID NOT NULL FK `businesspartners(Id)`, `ResponseStatus` VARCHAR(50) DEFAULT 'Invited', `ResponseDate` TIMESTAMPTZ

#### 10. `rfqitems`
- `Id` UUID PK, `RfqId` UUID FK `requestforquotations(Id)` ON DELETE CASCADE
- `ProductId` UUID NOT NULL, `Quantity` NUMERIC(18,2), `Uom` VARCHAR(50), `Specification` TEXT

#### 11. `supplierquotations`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID
- `QuotationNumber` VARCHAR(100) NOT NULL, `RfqId` UUID, `SupplierId` UUID FK `businesspartners(Id)`
- `QuotationDate` TIMESTAMPTZ, `ValidUntil` DATE, `Currency` VARCHAR(10) DEFAULT 'BDT'
- `SubTotal` NUMERIC(18,2), `TaxAmount` NUMERIC(18,2), `ShippingCharges` NUMERIC(18,2), `GrandTotal` NUMERIC(18,2), `LeadTimeDays` INT, `Status` VARCHAR(30)

#### 12. `supplierquotationitems`
- `Id` UUID PK, `QuotationId` UUID FK `supplierquotations(Id)` ON DELETE CASCADE
- `ProductId` UUID NOT NULL, `Quantity` NUMERIC(18,2), `UnitPrice` NUMERIC(18,2), `DiscountAmount` NUMERIC(18,2), `TaxAmount` NUMERIC(18,2), `TotalAmount` NUMERIC(18,2)

#### 13. `comparativestatements`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `RfqId` UUID
- `CsNumber` VARCHAR(100) NOT NULL (e.g. `CS-DEMO-2026-001`), `Status` VARCHAR(50), `ReviewComment` TEXT, `ApprovedBy` UUID, `ApprovedAt` TIMESTAMPTZ

---

### D. Purchase Orders, GRN & Inward Inspections

#### 14. `purchaseorders`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `BranchId` UUID, `SupplierId` UUID FK `businesspartners(Id)`
- `PoNumber` VARCHAR(100) NOT NULL, `OrderDate` TIMESTAMPTZ, `ExpectedDeliveryDate` DATE
- `SubTotal` NUMERIC(18,2), `TaxAmount` NUMERIC(18,2), `TotalAmount` NUMERIC(18,2), `Status` VARCHAR(50) (Approved, PartiallyReceived, Completed)

#### 15. `purchaseorderlines`
- `Id` UUID PK, `PurchaseOrderId` UUID FK `purchaseorders(Id)` ON DELETE CASCADE
- `ProductId` UUID NOT NULL, `Quantity` NUMERIC(18,2), `UnitPrice` NUMERIC(18,2), `TotalLineAmount` NUMERIC(18,2), `ReceivedQuantity` NUMERIC(18,2)

#### 16. `goodsreceivednotes`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `BranchId` UUID, `WarehouseId` UUID, `SupplierId` UUID, `PurchaseOrderId` UUID
- `GrnNumber` VARCHAR(50) NOT NULL, `ChallanNumber` VARCHAR(100), `SupplierInvoiceNo` VARCHAR(100)
- `ReceivedDate` TIMESTAMPTZ, `ReceivedBy` UUID, `ReceivedByName` VARCHAR(150)
- `TotalReceivedQty` DECIMAL(12,2), `TotalAcceptedQty` DECIMAL(12,2), `TotalRejectedQty` DECIMAL(12,2)
- `InspectionStatus` VARCHAR(50) (Passed, PartialPass, Failed), `Status` VARCHAR(50) (Completed, PartiallyAccepted)

#### 17. `goodsreceivednotelines`
- `Id` UUID PK, `GoodsReceivedNoteId` UUID FK `goodsreceivednotes(Id)` ON DELETE CASCADE
- `ProductId` UUID NOT NULL, `OrderedQuantity` DECIMAL(12,2), `ReceivedQuantity` DECIMAL(12,2), `AcceptedQuantity` DECIMAL(12,2), `RejectedQuantity` DECIMAL(12,2)
- `BatchNumber` VARCHAR(100), `LotNumber` VARCHAR(100), `StorageLocationId` UUID, `InspectionStatus` VARCHAR(50)

---

### E. Purchases (Bills), Payments & Returns

#### 18. `purchases` (Purchase Bills / Invoices)
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `BranchId` UUID, `WarehouseId` UUID, `SupplierId` UUID
- `InvoiceNo` VARCHAR(100) NOT NULL (e.g. `BILL-DEMO-2026-001`), `PurchaseDate` TIMESTAMPTZ
- `SubTotal` DECIMAL(12,2), `TotalTax` DECIMAL(12,2), `GrandTotal` DECIMAL(12,2), `PaidAmount` DECIMAL(12,2), `DueAmount` DECIMAL(12,2)
- `PurchaseStatus` VARCHAR(50) (pending, approved, partially_received, received), `PaymentStatus` VARCHAR(50) (unpaid, partially_paid, paid)

#### 19. `purchasebillmatches` (Three-Way Matching)
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `PurchaseOrderId` UUID, `GoodsReceivedNoteId` UUID, `PurchaseBillId` UUID
- `MatchStatus` VARCHAR(50) (Matched, VarianceUnderTolerance, VarianceDisputed)
- `PoQuantity` DECIMAL(12,2), `GrnQuantity` DECIMAL(12,2), `InvoicedQuantity` DECIMAL(12,2)
- `PoUnitCost` DECIMAL(12,2), `InvoicedUnitCost` DECIMAL(12,2), `VarianceAmount` DECIMAL(12,2), `ToleranceAllowed` DECIMAL(5,2), `IsVarianceApproved` BOOLEAN

#### 20. `purchasepayments`
- `Id` UUID PK, `TenantId` UUID, `PurchaseId` UUID, `SupplierId` UUID
- `PaymentMethod` VARCHAR(50) (Cash, Bank Transfer, Cheque), `PaymentDate` TIMESTAMPTZ, `Amount` DECIMAL(12,2), `ReferenceNo` VARCHAR(100)

#### 21. `purchasereturns` (Debit Notes)
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID, `BranchId` UUID, `SupplierId` UUID, `WarehouseId` UUID
- `ReturnNumber` VARCHAR(100) NOT NULL (e.g. `RET-DEMO-2026-001`), `ReturnDate` TIMESTAMPTZ, `TotalAmount` NUMERIC(18,2), `Status` VARCHAR(30) (Draft, Approved), `Reason` TEXT

---

### F. Enterprise Approval Engine Tables

#### 22. `approvalworkflows`
- `Id` UUID PK, `TenantId` UUID, `CompanyId` UUID
- `WorkflowCode` VARCHAR(100) NOT NULL, `WorkflowName` VARCHAR(255) NOT NULL, `TransactionType` VARCHAR(100) NOT NULL
- `ApprovalMode` VARCHAR(50) DEFAULT 'Sequential' (Sequential, Parallel, Consensus)
- `MinAmount` NUMERIC(18,2), `MaxAmount` NUMERIC(18,2), `RequiredApprovals` INT, `IsActive` BOOLEAN

#### 23. `approvalworkflowsteps`
- `Id` UUID PK, `TenantId` UUID, `WorkflowId` UUID FK `approvalworkflows(Id)` ON DELETE CASCADE
- `StepNumber` INT NOT NULL, `StepName` VARCHAR(150), `ApproverRole` VARCHAR(100), `TimeoutHours` INT, `IsMandatory` BOOLEAN

#### 24. `approvaldelegations`
- `Id` UUID PK, `TenantId` UUID, `OriginalApproverId` UUID, `DelegateUserId` UUID
- `StartDate` DATE NOT NULL, `EndDate` DATE NOT NULL, `Reason` TEXT, `Status` VARCHAR(30) DEFAULT 'Active'

#### 25. `documentapprovals` (Audit Trail)
- `Id` UUID PK, `TenantId` UUID, `DocumentType` VARCHAR(50), `DocumentId` UUID, `DocumentNumber` VARCHAR(100)
- `Action` VARCHAR(30), `ActionBy` UUID, `ActionByName` VARCHAR(150), `ActionAt` TIMESTAMPTZ, `Comments` TEXT, `PreviousStatus` VARCHAR(30), `NewStatus` VARCHAR(30)

