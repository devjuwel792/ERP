-- ==============================================================================
-- Enterprise ERP - Full Schema & Demo Seed Data (PostgreSQL 17)
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Companies Table
CREATE TABLE IF NOT EXISTS "companies" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "TaxNumber" VARCHAR(100),
    "CurrencyCode" VARCHAR(10) DEFAULT 'BDT',
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_companies_tenant_code" ON "companies" ("TenantId", "Code") WHERE ("IsDeleted" = FALSE);

-- 2. Branches Table
CREATE TABLE IF NOT EXISTS "branches" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL REFERENCES "companies"("Id") ON DELETE RESTRICT,
    "Name" VARCHAR(200) NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Address" TEXT,
    "Phone" VARCHAR(50),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

-- 3. Users Table
CREATE TABLE IF NOT EXISTS "users" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID,
    "Email" VARCHAR(256) NOT NULL,
    "PasswordHash" TEXT NOT NULL,
    "FirstName" VARCHAR(100) NOT NULL,
    "LastName" VARCHAR(100) NOT NULL,
    "PhoneNumber" VARCHAR(50),
    "Role" VARCHAR(50) DEFAULT 'Admin',
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000',
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_users_tenant_email" ON "users" ("TenantId", "Email") WHERE ("IsDeleted" = FALSE);

-- 4. User Refresh Tokens
CREATE TABLE IF NOT EXISTS "refreshtokens" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "UserId" UUID NOT NULL REFERENCES "users"("Id") ON DELETE CASCADE,
    "Token" TEXT NOT NULL,
    "ExpiresAt" TIMESTAMPTZ NOT NULL,
    "IsRevoked" BOOLEAN NOT NULL DEFAULT FALSE,
    "RevokedAt" TIMESTAMPTZ
);

-- 5. Chart of Accounts
CREATE TABLE IF NOT EXISTS "chartofaccounts" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "Type" INT NOT NULL, -- 1: Asset, 2: Liability, 3: Equity, 4: Income, 5: Expense
    "ParentId" UUID,
    "IsHeader" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CurrentBalance" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

-- 6. Journal Entries
CREATE TABLE IF NOT EXISTS "journalentries" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "EntryNumber" VARCHAR(50) NOT NULL,
    "EntryDate" DATE NOT NULL,
    "Reference" VARCHAR(100),
    "Description" TEXT,
    "IsPosted" BOOLEAN NOT NULL DEFAULT FALSE,
    "PostedAt" TIMESTAMPTZ,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

-- 7. Journal Lines
CREATE TABLE IF NOT EXISTS "journallines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "JournalEntryId" UUID NOT NULL REFERENCES "journalentries"("Id") ON DELETE CASCADE,
    "AccountId" UUID NOT NULL REFERENCES "chartofaccounts"("Id") ON DELETE RESTRICT,
    "Debit" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Credit" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Memo" VARCHAR(255)
);

-- 8. Audit Logs
CREATE TABLE IF NOT EXISTS "auditlogs" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID,
    "UserId" UUID NOT NULL,
    "UserEmail" VARCHAR(256) NOT NULL,
    "EntityName" VARCHAR(100) NOT NULL,
    "Action" VARCHAR(50) NOT NULL,
    "EntityId" VARCHAR(100),
    "OldValues" JSONB,
    "NewValues" JSONB,
    "ChangedColumns" TEXT,
    "IpAddress" VARCHAR(50),
    "UserAgent" TEXT,
    "Timestamp" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 9. Sequence Numbers
CREATE TABLE IF NOT EXISTS "sequencenumbers" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "DocumentType" VARCHAR(50) NOT NULL,
    "Prefix" VARCHAR(20) NOT NULL,
    "Suffix" VARCHAR(20),
    "CurrentNumber" INT NOT NULL DEFAULT 0,
    "PaddingZeros" INT NOT NULL DEFAULT 5,
    "ResetFrequency" VARCHAR(20) NOT NULL DEFAULT 'Yearly',
    "LastYear" INT NOT NULL DEFAULT 2026
);

-- ==============================================================================
-- SECTIONS 4 - 14: ENTERPRISE MODULE SCHEMAS
-- ==============================================================================

-- 10. Master Data: Product Categories
CREATE TABLE IF NOT EXISTS "productcategories" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "ParentId" UUID,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

-- 11. Master Data: Units of Measure
CREATE TABLE IF NOT EXISTS "unitsofmeasure" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Code" VARCHAR(20) NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Symbol" VARCHAR(10) NOT NULL,
    "BaseConversionRate" NUMERIC(18, 4) NOT NULL DEFAULT 1.0000,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

-- 12. Master Data: Products & Services
CREATE TABLE IF NOT EXISTS "products" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "SKU" VARCHAR(100) NOT NULL,
    "Barcode" VARCHAR(100),
    "Name" VARCHAR(255) NOT NULL,
    "Description" TEXT,
    "CategoryId" UUID REFERENCES "productcategories"("Id"),
    "UomId" UUID REFERENCES "unitsofmeasure"("Id"),
    "PurchasePrice" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "SalePrice" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "StandardCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "MinStock" INT NOT NULL DEFAULT 0,
    "MaxStock" INT NOT NULL DEFAULT 1000,
    "ReorderPoint" INT NOT NULL DEFAULT 10,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_products_tenant_sku" ON "products" ("TenantId", "SKU") WHERE ("IsDeleted" = FALSE);

-- 13. Master Data: Business Partners (Customers & Suppliers)
CREATE TABLE IF NOT EXISTS "businesspartners" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(255) NOT NULL,
    "Type" INT NOT NULL DEFAULT 1, -- 1: Customer, 2: Supplier, 3: Both
    "Email" VARCHAR(256),
    "Phone" VARCHAR(50),
    "Address" TEXT,
    "TaxNumber" VARCHAR(100),
    "CreditLimit" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "CreditDays" INT NOT NULL DEFAULT 30,
    "Balance" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

-- 14. Inventory & WMS: Warehouses & Bins
CREATE TABLE IF NOT EXISTS "warehouses" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "Address" TEXT,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "warehousebins" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "WarehouseId" UUID NOT NULL REFERENCES "warehouses"("Id") ON DELETE CASCADE,
    "BinCode" VARCHAR(50) NOT NULL,
    "Zone" VARCHAR(50),
    "Aisle" VARCHAR(20),
    "Rack" VARCHAR(20),
    "Shelf" VARCHAR(20),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS "stockitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "WarehouseId" UUID NOT NULL REFERENCES "warehouses"("Id"),
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "QuantityOnHand" INT NOT NULL DEFAULT 0,
    "ReservedQuantity" INT NOT NULL DEFAULT 0,
    "AverageCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "UpdatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 15. Sales Management: Orders & Lines
CREATE TABLE IF NOT EXISTS "salesorders" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "CustomerId" UUID NOT NULL REFERENCES "businesspartners"("Id"),
    "OrderNumber" VARCHAR(50) NOT NULL,
    "OrderDate" DATE NOT NULL,
    "DeliveryDate" DATE,
    "SubTotal" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TaxAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "DiscountAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Confirmed', -- Draft, Confirmed, Shipped, Delivered, Cancelled
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS "salesorderlines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "SalesOrderId" UUID NOT NULL REFERENCES "salesorders"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "Quantity" INT NOT NULL DEFAULT 1,
    "UnitPrice" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "DiscountPercent" NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    "TaxAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalLineAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00
);

-- 16. Procurement: Purchase Orders & Lines
CREATE TABLE IF NOT EXISTS "purchaseorders" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "SupplierId" UUID NOT NULL REFERENCES "businesspartners"("Id"),
    "PoNumber" VARCHAR(50) NOT NULL,
    "OrderDate" DATE NOT NULL,
    "ExpectedDeliveryDate" DATE,
    "SubTotal" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TaxAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Approved', -- Draft, Approved, Received, Closed, Cancelled
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS "purchaseorderlines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "PurchaseOrderId" UUID NOT NULL REFERENCES "purchaseorders"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "Quantity" INT NOT NULL DEFAULT 1,
    "UnitPrice" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalLineAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ReceivedQuantity" INT NOT NULL DEFAULT 0
);

-- 17. CRM & Leads
CREATE TABLE IF NOT EXISTS "crmleads" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID,
    "Name" VARCHAR(200) NOT NULL,
    "CompanyName" VARCHAR(200),
    "Email" VARCHAR(256),
    "Phone" VARCHAR(50),
    "Source" VARCHAR(50) DEFAULT 'Direct',
    "Status" VARCHAR(50) NOT NULL DEFAULT 'New', -- New, Contacted, Qualified, Won, Lost
    "EstimatedValue" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

-- 18. Retail POS: Terminals, Shifts, and Sales
CREATE TABLE IF NOT EXISTS "posterminals" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "TerminalCode" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS "posshifts" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "TerminalId" UUID NOT NULL REFERENCES "posterminals"("Id"),
    "CashierId" UUID NOT NULL,
    "OpenedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ClosedAt" TIMESTAMPTZ,
    "OpeningCash" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ClosingCash" NUMERIC(18, 2),
    "CalculatedCash" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "CashDifference" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Open' -- 'Open', 'Closed'
);

CREATE TABLE IF NOT EXISTS "possales" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "TerminalId" UUID NOT NULL REFERENCES "posterminals"("Id"),
    "ShiftId" UUID REFERENCES "posshifts"("Id"),
    "ReceiptNumber" VARCHAR(50) NOT NULL,
    "SaleDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "SubTotal" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TaxAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "DiscountAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "PaidAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ChangeAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "PaymentMethod" VARCHAR(50) NOT NULL DEFAULT 'Cash'
);

-- 18.2 Fixed Asset Accounting
CREATE TABLE IF NOT EXISTS "fixedassets" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "AssetTag" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "PurchaseDate" DATE NOT NULL,
    "PurchaseCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "SalvageValue" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "UsefulLifeMonths" INT NOT NULL DEFAULT 60,
    "DepreciationMethod" VARCHAR(50) NOT NULL DEFAULT 'StraightLine', -- 'StraightLine', 'ReducingBalance'
    "AccumulatedDepreciation" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "BookValue" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "AssetAccountId" UUID NOT NULL REFERENCES "chartofaccounts"("Id"),
    "DepreciationExpenseAccountId" UUID NOT NULL REFERENCES "chartofaccounts"("Id"),
    "AccumulatedDepreciationAccountId" UUID NOT NULL REFERENCES "chartofaccounts"("Id"),
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active'
);

-- 19. E-Commerce Orders
CREATE TABLE IF NOT EXISTS "ecommerceorders" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "OrderNumber" VARCHAR(50) NOT NULL,
    "Platform" VARCHAR(50) NOT NULL DEFAULT 'WebStore',
    "CustomerName" VARCHAR(200) NOT NULL,
    "CustomerEmail" VARCHAR(256),
    "CustomerPhone" VARCHAR(50),
    "ShippingAddress" TEXT,
    "TotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "PaymentStatus" VARCHAR(50) NOT NULL DEFAULT 'Paid',
    "FulfillmentStatus" VARCHAR(50) NOT NULL DEFAULT 'Unfulfilled',
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 20. Budgets & Budget Lines (Section 6)
CREATE TABLE IF NOT EXISTS "budgets" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID,
    "Code" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "FiscalYear" VARCHAR(20) NOT NULL DEFAULT '2026-2027',
    "PeriodType" VARCHAR(50) NOT NULL DEFAULT 'Annual',
    "Department" VARCHAR(100),
    "CostCenterCode" VARCHAR(100),
    "TotalAllocated" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalUtilized" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Approved',
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "budgetlines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "BudgetId" UUID NOT NULL REFERENCES "budgets"("Id") ON DELETE CASCADE,
    "AccountCode" VARCHAR(50) NOT NULL,
    "AllocatedAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "UtilizedAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "VarianceAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Notes" TEXT
);

-- 21. Purchase Requisitions & GRN (Section 7)
CREATE TABLE IF NOT EXISTS "purchaserequisitions" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "PrNumber" VARCHAR(50) NOT NULL,
    "Department" VARCHAR(100) NOT NULL,
    "RequiredDate" DATE NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Approved',
    "TotalEstimatedCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Notes" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "purchaserequisitionlines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "PurchaseRequisitionId" UUID NOT NULL REFERENCES "purchaserequisitions"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "Quantity" INT NOT NULL DEFAULT 1,
    "EstimatedUnitPrice" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "EstimatedTotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS "goodsreceivednotes" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "PurchaseOrderId" UUID NOT NULL REFERENCES "purchaseorders"("Id"),
    "GrnNumber" VARCHAR(50) NOT NULL,
    "ChallanNumber" VARCHAR(100),
    "ReceivedDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "WarehouseId" UUID NOT NULL REFERENCES "warehouses"("Id"),
    "ReceivedBy" UUID NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Received'
);

CREATE TABLE IF NOT EXISTS "goodsreceivednotelines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "GoodsReceivedNoteId" UUID NOT NULL REFERENCES "goodsreceivednotes"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "ReceivedQuantity" INT NOT NULL DEFAULT 0,
    "AcceptedQuantity" INT NOT NULL DEFAULT 0,
    "RejectedQuantity" INT NOT NULL DEFAULT 0,
    "Remarks" TEXT
);

-- 22. Stock Movements (Section 8 & 9)
CREATE TABLE IF NOT EXISTS "stockmovements" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "MovementType" VARCHAR(50) NOT NULL,
    "ReferenceNumber" VARCHAR(100),
    "SourceWarehouseId" UUID REFERENCES "warehouses"("Id"),
    "DestinationWarehouseId" UUID REFERENCES "warehouses"("Id"),
    "MovementDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Notes" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "stockmovementlines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "StockMovementId" UUID NOT NULL REFERENCES "stockmovements"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "Quantity" INT NOT NULL DEFAULT 1,
    "UnitCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "BatchNumber" VARCHAR(100),
    "SourceBinId" UUID REFERENCES "warehousebins"("Id"),
    "DestinationBinId" UUID REFERENCES "warehousebins"("Id")
);

-- 23. Delivery Orders / Dispatch Challans (Section 10)
CREATE TABLE IF NOT EXISTS "deliveryorders" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "SalesOrderId" UUID NOT NULL REFERENCES "salesorders"("Id"),
    "DoNumber" VARCHAR(50) NOT NULL,
    "DispatchDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Carrier" VARCHAR(100),
    "TrackingNumber" VARCHAR(100),
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Dispatched',
    "ProofOfDeliveryNotes" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "deliveryorderlines" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "DeliveryOrderId" UUID NOT NULL REFERENCES "deliveryorders"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "ShippedQuantity" INT NOT NULL DEFAULT 1
);

-- 24. CRM Opportunities & Marketing Campaigns (Section 11 & 12)
CREATE TABLE IF NOT EXISTS "crmopportunities" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID,
    "LeadId" UUID REFERENCES "crmleads"("Id"),
    "CustomerId" UUID REFERENCES "businesspartners"("Id"),
    "Title" VARCHAR(200) NOT NULL,
    "Stage" VARCHAR(50) NOT NULL DEFAULT 'Qualified',
    "Probability" NUMERIC(5, 2) NOT NULL DEFAULT 50.00,
    "ExpectedRevenue" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ExpectedCloseDate" DATE,
    "LostReason" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "marketingcampaigns" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Title" VARCHAR(200) NOT NULL,
    "Channel" VARCHAR(50) NOT NULL DEFAULT 'Email',
    "Budget" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ActualCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "StartDate" DATE NOT NULL,
    "EndDate" DATE NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active',
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

-- ==============================================================================
-- DEMO SEED DATA
-- ==============================================================================

-- Seed Demo Tenant & Company
INSERT INTO "companies" ("Id", "TenantId", "Name", "Code", "TaxNumber", "CurrencyCode", "CreatedBy")
VALUES 
('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Dhaka Enterprise Group Ltd', 'DEG-01', 'BIN-123456789', 'BDT', '00000000-0000-0000-0000-000000000000')
ON CONFLICT DO NOTHING;

-- Seed Demo Branch
INSERT INTO "branches" ("Id", "TenantId", "CompanyId", "Name", "Code", "Address", "Phone", "CreatedBy")
VALUES 
('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Main Branch (Gulshan)', 'MB-01', 'Gulshan-2, Dhaka-1212', '+8801700000000', '00000000-0000-0000-0000-000000000000')
ON CONFLICT DO NOTHING;

-- Seed Demo SuperAdmin User (Password: Admin@123456)
INSERT INTO "users" ("Id", "TenantId", "CompanyId", "BranchId", "Email", "PasswordHash", "FirstName", "LastName", "Role", "CreatedBy")
VALUES 
('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'admin@erp.com', '$2a$11$w8N8h7N00u8b6O34346h3eezL9eO3h5G56p0aR2h6eU8gP4/7zM4S', 'Super', 'Admin', 'Admin', '00000000-0000-0000-0000-000000000000')
ON CONFLICT DO NOTHING;

-- Seed Standard Chart of Accounts
INSERT INTO "chartofaccounts" ("Id", "TenantId", "CompanyId", "Code", "Name", "Type", "IsHeader", "CurrentBalance", "CreatedBy")
VALUES
('44444444-4444-4444-4444-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '1010', 'Cash on Hand', 1, FALSE, 500000.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444442', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '1020', 'City Bank Corporate Account', 1, FALSE, 2500000.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444443', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '2010', 'Accounts Payable', 2, FALSE, 150000.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '4010', 'Sales Revenue', 4, FALSE, 3000000.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444445', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '5010', 'Office Rent Expense', 5, FALSE, 150000.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444446', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '1510', 'Delivery Vehicles & Vans', 1, FALSE, 2400000.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444447', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '1519', 'Accumulated Depreciation - Vehicles', 1, FALSE, 0.00, '33333333-3333-3333-3333-333333333333'),
('44444444-4444-4444-4444-444444444448', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '5020', 'Depreciation Expense', 5, FALSE, 0.00, '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

-- Seed Sample Fixed Asset
INSERT INTO "fixedassets" ("Id", "TenantId", "CompanyId", "BranchId", "AssetTag", "Name", "PurchaseDate", "PurchaseCost", "UsefulLifeMonths", "DepreciationMethod", "BookValue", "AssetAccountId", "DepreciationExpenseAccountId", "AccumulatedDepreciationAccountId")
VALUES
('dddddddd-dddd-dddd-dddd-dddddddddddd', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'FA-VAN-01', 'Toyota HiAce Logistics Van (White)', '2026-01-01', 2400000.00, 60, 'StraightLine', 2400000.00, '44444444-4444-4444-4444-444444444446', '44444444-4444-4444-4444-444444444448', '44444444-4444-4444-4444-444444444447')
ON CONFLICT DO NOTHING;

-- Seed Product Categories & UOM
INSERT INTO "productcategories" ("Id", "TenantId", "CompanyId", "Code", "Name", "CreatedBy")
VALUES
('55555555-5555-5555-5555-555555555551', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'CAT-IT', 'IT Hardware & Equipment', '33333333-3333-3333-3333-333333333333'),
('55555555-5555-5555-5555-555555555552', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'CAT-OF', 'Office Furniture & Supplies', '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

INSERT INTO "unitsofmeasure" ("Id", "TenantId", "Code", "Name", "Symbol", "CreatedBy")
VALUES
('66666666-6666-6666-6666-666666666661', '00000000-0000-0000-0000-000000000001', 'PCS', 'Pieces', 'pcs', '33333333-3333-3333-3333-333333333333'),
('66666666-6666-6666-6666-666666666662', '00000000-0000-0000-0000-000000000001', 'BOX', 'Carton Box', 'box', '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

-- Seed Master Products
INSERT INTO "products" ("Id", "TenantId", "CompanyId", "Code", "SKU", "Barcode", "Name", "CategoryId", "UomId", "PurchasePrice", "SalePrice", "MinStock", "ReorderPoint", "CreatedBy")
VALUES
('77777777-7777-7777-7777-777777777771', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'PRD-LPT-01', 'SKU-DELL-5520', '8901234567890', 'Dell Precision Core-i7 Workstation', '55555555-5555-5555-5555-555555555551', '66666666-6666-6666-6666-666666666661', 85000.00, 115000.00, 5, 10, '33333333-3333-3333-3333-333333333333'),
('77777777-7777-7777-7777-777777777772', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'PRD-CHR-02', 'SKU-ERGO-001', '8901234567891', 'Ergonomic Executive Mesh Chair', '55555555-5555-5555-5555-555555555552', '66666666-6666-6666-6666-666666666661', 12000.00, 18500.00, 10, 20, '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

-- Seed Business Partners
INSERT INTO "businesspartners" ("Id", "TenantId", "CompanyId", "Code", "Name", "Type", "Email", "Phone", "Address", "CreditLimit", "CreatedBy")
VALUES
('88888888-8888-8888-8888-888888888881', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'CUST-001', 'Apex Technologies Corp', 1, 'contact@apextech.com', '+8801811111111', 'Mohakhali DOHS, Dhaka', 500000.00, '33333333-3333-3333-3333-333333333333'),
('88888888-8888-8888-8888-888888888882', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'SUPP-001', 'Global Dell Distribution BD', 2, 'sales@delldistribution.com', '+8801822222222', 'Kawran Bazar, Dhaka', 2000000.00, '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

-- Seed Warehouses & Stock
INSERT INTO "warehouses" ("Id", "TenantId", "CompanyId", "BranchId", "Code", "Name", "Address", "CreatedBy")
VALUES
('99999999-9999-9999-9999-999999999991', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'WH-CENTRAL', 'Central Logistics Depot', 'Tejgaon I/A, Dhaka', '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

INSERT INTO "stockitems" ("Id", "TenantId", "CompanyId", "BranchId", "WarehouseId", "ProductId", "QuantityOnHand", "AverageCost")
VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '77777777-7777-7777-7777-777777777771', 45, 85000.00),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '77777777-7777-7777-7777-777777777772', 120, 12000.00)
ON CONFLICT DO NOTHING;

-- Seed POS Terminal
INSERT INTO "posterminals" ("Id", "TenantId", "CompanyId", "BranchId", "TerminalCode", "Name")
VALUES
('cccccccc-cccc-cccc-cccc-cccccccccccc', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'POS-01', 'Gulshan Counter 01')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- 20. SYSTEM MODULES & DYNAMIC ADD-ON REGISTRY
-- ==============================================================================

CREATE TABLE IF NOT EXISTS "systemmodules" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ModuleKey" VARCHAR(100) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "Category" VARCHAR(50) NOT NULL, -- 'Core', 'Feature', 'Addon'
    "IsRequired" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsInstalled" BOOLEAN NOT NULL DEFAULT TRUE,
    "IsEnabled" BOOLEAN NOT NULL DEFAULT TRUE,
    "Version" VARCHAR(50) NOT NULL DEFAULT '1.0.0',
    "Author" VARCHAR(200) NOT NULL DEFAULT 'Enterprise Core Team',
    "Icon" VARCHAR(50),
    "Description" TEXT,
    "InstalledAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_systemmodules_tenant_key" ON "systemmodules" ("TenantId", "ModuleKey");

-- Seed Core Modules (Required - Cannot be disabled)
INSERT INTO "systemmodules" ("TenantId", "ModuleKey", "Name", "Category", "IsRequired", "IsInstalled", "IsEnabled", "Icon", "Description")
VALUES
('00000000-0000-0000-0000-000000000001', 'Core.Organization', 'Organization & Governance', 'Core', TRUE, TRUE, TRUE, 'building', 'Multi-tenant, multi-company, multi-branch, and currency governance.'),
('00000000-0000-0000-0000-000000000001', 'Core.Security', 'Security & Access Control (RBAC)', 'Core', TRUE, TRUE, TRUE, 'shield', 'User authentication, roles, granular permissions, and audit logging.'),
('00000000-0000-0000-0000-000000000001', 'Core.Finance', 'Financial Accounting & General Ledger', 'Core', TRUE, TRUE, TRUE, 'book-open', 'Double-entry general ledger, Chart of Accounts, and trial balances.'),
('00000000-0000-0000-0000-000000000001', 'Core.MasterData', 'Universal Master Data Catalog', 'Core', TRUE, TRUE, TRUE, 'database', 'Canonical item master, customers, suppliers, UOM, and tax rates.')
ON CONFLICT DO NOTHING;

-- Seed Standard Feature Modules (Optional / Configurable)
INSERT INTO "systemmodules" ("TenantId", "ModuleKey", "Name", "Category", "IsRequired", "IsInstalled", "IsEnabled", "Icon", "Description")
VALUES
('00000000-0000-0000-0000-000000000001', 'Module.Inventory', 'Inventory & Warehouse Management (WMS)', 'Feature', FALSE, TRUE, TRUE, 'box', 'Multi-warehouse stock valuation, lot/serial tracking, and bin locations.'),
('00000000-0000-0000-0000-000000000001', 'Module.Purchasing', 'Procurement & Purchase Management (P2P)', 'Feature', FALSE, TRUE, TRUE, 'shopping-cart', 'Requisitions, RFQs, purchase orders, 3-way matching, and supplier bills.'),
('00000000-0000-0000-0000-000000000001', 'Module.Sales', 'Sales & Order Management (O2C)', 'Feature', FALSE, TRUE, TRUE, 'trending-up', 'Quotations, sales orders, dispatch challans, and customer invoicing.'),
('00000000-0000-0000-0000-000000000001', 'Module.HRM', 'Human Resource Management & Payroll', 'Feature', FALSE, TRUE, TRUE, 'users', 'Employee lifecycle, attendance, biometrics, salary sheets, and leaves.'),
('00000000-0000-0000-0000-000000000001', 'Module.CRM', 'Customer Relationship Management (CRM)', 'Feature', FALSE, TRUE, TRUE, 'phone-call', 'Lead qualification, pipeline Kanban, opportunities, and customer 360.'),
('00000000-0000-0000-0000-000000000001', 'Module.POS', 'Retail Point of Sale (POS)', 'Feature', FALSE, TRUE, TRUE, 'credit-card', 'Counter shift checkout, thermal receipt printing, and barcode scanner.'),
('00000000-0000-0000-0000-000000000001', 'Module.Budgeting', 'Budgeting & Cost Allocation', 'Feature', FALSE, TRUE, TRUE, 'pie-chart', 'Cost centers, OPEX/CAPEX budgets, and variance threshold alerts.'),
('00000000-0000-0000-0000-000000000001', 'Module.Ecommerce', 'E-Commerce & Omnichannel Integration', 'Feature', FALSE, TRUE, TRUE, 'globe', 'Storefront sync, marketplace aggregation, and unified inventory.')
ON CONFLICT DO NOTHING;

-- Seed Industry Add-on Modules (Pluggable / Uploadable Packs)
INSERT INTO "systemmodules" ("TenantId", "ModuleKey", "Name", "Category", "IsRequired", "IsInstalled", "IsEnabled", "Icon", "Description")
VALUES
('00000000-0000-0000-0000-000000000001', 'Addon.Restaurant', 'Restaurant, Cafe & Hospitality Pack', 'Addon', FALSE, TRUE, TRUE, 'utensils', 'Table layout manager, Kitchen Display (KDS), KOT, recipe ingredient costing, and waste logs.'),
('00000000-0000-0000-0000-000000000001', 'Addon.School', 'School & Education Management Pack', 'Addon', FALSE, TRUE, TRUE, 'graduation-cap', 'Student admissions (SIS), class routines, gate attendance SMS, exams, grading, and student fee collection.'),
('00000000-0000-0000-0000-000000000001', 'Addon.Healthcare', 'Hospital, Clinic & Healthcare Pack', 'Addon', FALSE, TRUE, FALSE, 'activity', 'Doctor appointments (OPD), bed allocation (IPD), EMR records, and lab testing.'),
('00000000-0000-0000-0000-000000000001', 'Addon.Garments', 'RMG Garments & Apparel Manufacturing Pack', 'Addon', FALSE, TRUE, FALSE, 'scissors', 'Style tech packs, fabric consumption, cutting bundles, sewing line balancing, and export LCs.'),
('00000000-0000-0000-0000-000000000001', 'Addon.RealEstate', 'Real Estate & Construction Pack', 'Addon', FALSE, TRUE, FALSE, 'hard-hat', 'Civil BOQ estimation, site stores, subcontractor billing, flat bookings, and installment schedules.')
ON CONFLICT DO NOTHING;



