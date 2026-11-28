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
    "TradeName" VARCHAR(255),
    "Code" VARCHAR(50) NOT NULL,
    "TaxNumber" VARCHAR(100),
    "BinVatNumber" VARCHAR(100),
    "RegistrationNumber" VARCHAR(100),
    "TradeLicenseNo" VARCHAR(100),
    "Email" VARCHAR(150),
    "Phone" VARCHAR(50),
    "Website" VARCHAR(255),
    "AddressLine1" TEXT,
    "AddressLine2" TEXT,
    "City" VARCHAR(100),
    "Division" VARCHAR(100),
    "PostalCode" VARCHAR(50),
    "Country" VARCHAR(100) DEFAULT 'Bangladesh',
    "LogoUrl" TEXT,
    "DarkLogoUrl" TEXT,
    "SealUrl" TEXT,
    "SignatureUrl" TEXT,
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

-- 1b. Company Settings Table
CREATE TABLE IF NOT EXISTS "company_settings" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL UNIQUE REFERENCES "companies"("Id") ON DELETE CASCADE,
    "FunctionalCurrency" VARCHAR(10) NOT NULL DEFAULT 'BDT',
    "CurrencySymbol" VARCHAR(10) NOT NULL DEFAULT '৳',
    "TimeZone" VARCHAR(50) NOT NULL DEFAULT 'Asia/Dhaka',
    "DateFormat" VARCHAR(20) NOT NULL DEFAULT 'DD/MM/YYYY',
    "FiscalYearStart" INT NOT NULL DEFAULT 7,
    "FiscalYearEnd" INT NOT NULL DEFAULT 6,
    "InventoryCostingMethod" VARCHAR(50) NOT NULL DEFAULT 'FIFO',
    "InvoicePrefix" VARCHAR(20) NOT NULL DEFAULT 'INV-',
    "PoPrefix" VARCHAR(20) NOT NULL DEFAULT 'PO-',
    "ChallanPrefix" VARCHAR(20) NOT NULL DEFAULT 'DC-',
    "StartingSequence" INT NOT NULL DEFAULT 1,
    "AllowMultiBranch" BOOLEAN NOT NULL DEFAULT TRUE,
    "EnforceMfa" BOOLEAN NOT NULL DEFAULT FALSE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMPTZ
);

-- 2. Branches Table
CREATE TABLE IF NOT EXISTS "branches" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL REFERENCES "companies"("Id") ON DELETE RESTRICT,
    "Name" VARCHAR(200) NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Address" TEXT,
    "City" VARCHAR(100),
    "Division" VARCHAR(100),
    "PostalCode" VARCHAR(50),
    "Phone" VARCHAR(50),
    "Email" VARCHAR(150),
    "ManagerName" VARCHAR(150),
    "IsHeadquarters" BOOLEAN NOT NULL DEFAULT FALSE,
    "BranchType" VARCHAR(50) NOT NULL DEFAULT 'RetailShowroom',
    "DefaultWarehouseId" UUID,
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
-- PART 2: SECTIONS 15 TO 28 ENTERPRISE DOMAIN TABLES
-- ==============================================================================

-- 25. HRM: Departments, Designations & Employees (Section 15)
CREATE TABLE IF NOT EXISTS "departments" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "ManagerName" VARCHAR(100),
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "designations" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Title" VARCHAR(100) NOT NULL,
    "Grade" VARCHAR(20) NOT NULL DEFAULT 'L1',
    "BaseSalary" NUMERIC(18, 2) NOT NULL DEFAULT 35000.00
);

CREATE TABLE IF NOT EXISTS "employees" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "DepartmentId" UUID REFERENCES "departments"("Id"),
    "DesignationId" UUID REFERENCES "designations"("Id"),
    "EmployeeCode" VARCHAR(50) NOT NULL,
    "FirstName" VARCHAR(100) NOT NULL,
    "LastName" VARCHAR(100) NOT NULL,
    "Email" VARCHAR(256) NOT NULL,
    "Phone" VARCHAR(50),
    "JoiningDate" DATE NOT NULL,
    "EmploymentType" VARCHAR(50) NOT NULL DEFAULT 'Permanent', -- 'Permanent', 'Contract', 'Probation'
    "GrossSalary" NUMERIC(18, 2) NOT NULL DEFAULT 50000.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active', -- 'Active', 'OnLeave', 'Resigned', 'Terminated'
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 26. Attendance & Leave Management (Section 16)
CREATE TABLE IF NOT EXISTS "attendancelogs" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "EmployeeId" UUID NOT NULL REFERENCES "employees"("Id") ON DELETE CASCADE,
    "AttendanceDate" DATE NOT NULL,
    "CheckInTime" TIME,
    "CheckOutTime" TIME,
    "TotalHours" NUMERIC(4, 2) NOT NULL DEFAULT 8.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Present', -- 'Present', 'Late', 'HalfDay', 'Absent'
    "DeviceSource" VARCHAR(50) NOT NULL DEFAULT 'Biometric' -- 'Biometric', 'MobileGPS', 'Web'
);

CREATE TABLE IF NOT EXISTS "leaverequests" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "EmployeeId" UUID NOT NULL REFERENCES "employees"("Id") ON DELETE CASCADE,
    "LeaveType" VARCHAR(50) NOT NULL DEFAULT 'Annual', -- 'Annual', 'Casual', 'Sick', 'Maternity'
    "StartDate" DATE NOT NULL,
    "EndDate" DATE NOT NULL,
    "TotalDays" INT NOT NULL DEFAULT 1,
    "Reason" TEXT,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Approved', -- 'Pending', 'Approved', 'Rejected'
    "ApprovedBy" UUID
);

-- 27. Payroll & Compensation (Section 17)
CREATE TABLE IF NOT EXISTS "payrolls" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Month" INT NOT NULL,
    "Year" INT NOT NULL,
    "TotalGrossAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalDeductions" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TotalNetAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Approved', -- 'Draft', 'Approved', 'Disbursed'
    "DisbursedAt" TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS "payrollitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "PayrollId" UUID NOT NULL REFERENCES "payrolls"("Id") ON DELETE CASCADE,
    "EmployeeId" UUID NOT NULL REFERENCES "employees"("Id"),
    "BasicSalary" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "HouseRent" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "MedicalAllowance" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "SpecialAllowance" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TaxDeduction" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ProvidentFund" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "NetSalary" NUMERIC(18, 2) NOT NULL DEFAULT 0.00
);

-- 28. Performance (PMS) & Learning (LMS) (Sections 18 & 19)
CREATE TABLE IF NOT EXISTS "performancereviews" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "EmployeeId" UUID NOT NULL REFERENCES "employees"("Id"),
    "ReviewPeriod" VARCHAR(50) NOT NULL DEFAULT '2026-Q1',
    "KpiScore" NUMERIC(5, 2) NOT NULL DEFAULT 85.00,
    "Rating" VARCHAR(20) NOT NULL DEFAULT 'Exceeds Expectations',
    "Feedback" TEXT,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Completed'
);

CREATE TABLE IF NOT EXISTS "trainingcourses" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Title" VARCHAR(200) NOT NULL,
    "Category" VARCHAR(100) NOT NULL DEFAULT 'Technical',
    "DurationHours" INT NOT NULL DEFAULT 16,
    "Instructor" VARCHAR(100),
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active'
);

-- 29. Project & Task Management (Section 20)
CREATE TABLE IF NOT EXISTS "projects" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Code" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "CustomerId" UUID REFERENCES "businesspartners"("Id"),
    "StartDate" DATE NOT NULL,
    "EndDate" DATE NOT NULL,
    "Budget" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ActualCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active' -- 'Planning', 'Active', 'OnHold', 'Completed'
);

CREATE TABLE IF NOT EXISTS "projecttasks" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ProjectId" UUID NOT NULL REFERENCES "projects"("Id") ON DELETE CASCADE,
    "Title" VARCHAR(200) NOT NULL,
    "AssignedTo" VARCHAR(100),
    "Priority" VARCHAR(20) NOT NULL DEFAULT 'Medium', -- 'High', 'Medium', 'Low'
    "EstimatedHours" INT NOT NULL DEFAULT 10,
    "ActualHours" INT NOT NULL DEFAULT 0,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'InProgress', -- 'Todo', 'InProgress', 'Review', 'Done'
    "DueDate" DATE
);

-- 30. Manufacturing & Production: BOM & Work Orders (Section 21)
CREATE TABLE IF NOT EXISTS "billsofmaterials" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "BomCode" VARCHAR(50) NOT NULL,
    "Version" VARCHAR(20) NOT NULL DEFAULT '1.0',
    "BatchSize" INT NOT NULL DEFAULT 1,
    "TotalCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS "bomitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "BomId" UUID NOT NULL REFERENCES "billsofmaterials"("Id") ON DELETE CASCADE,
    "ComponentProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "Quantity" NUMERIC(10, 4) NOT NULL DEFAULT 1.0000,
    "UnitCost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "ScrapPercentage" NUMERIC(5, 2) NOT NULL DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS "workorders" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "OrderNumber" VARCHAR(50) NOT NULL,
    "BomId" UUID NOT NULL REFERENCES "billsofmaterials"("Id"),
    "TargetProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "TargetQuantity" INT NOT NULL DEFAULT 100,
    "CompletedQuantity" INT NOT NULL DEFAULT 0,
    "ScrapQuantity" INT NOT NULL DEFAULT 0,
    "StartDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "DueDate" TIMESTAMPTZ NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'InProduction' -- 'Released', 'InProduction', 'Completed', 'Closed'
);

-- 31. Quality Management System (QMS) (Section 22)
CREATE TABLE IF NOT EXISTS "qualityinspections" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "InspectionNumber" VARCHAR(50) NOT NULL,
    "Type" VARCHAR(50) NOT NULL DEFAULT 'IncomingGRN', -- 'IncomingGRN', 'InProcess', 'FinalFinished'
    "ProductId" UUID NOT NULL REFERENCES "products"("Id"),
    "SampleSize" INT NOT NULL DEFAULT 10,
    "PassedQuantity" INT NOT NULL DEFAULT 10,
    "FailedQuantity" INT NOT NULL DEFAULT 0,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Passed', -- 'Passed', 'Conditional', 'Rejected'
    "Inspector" VARCHAR(100) NOT NULL,
    "InspectedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Remarks" TEXT
);

-- 32. Maintenance & Facility Management (CMMS) (Section 23)
CREATE TABLE IF NOT EXISTS "maintenanceorders" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "OrderNumber" VARCHAR(50) NOT NULL,
    "MachineCode" VARCHAR(50) NOT NULL,
    "MachineName" VARCHAR(100) NOT NULL,
    "Type" VARCHAR(50) NOT NULL DEFAULT 'Preventive', -- 'Preventive', 'Breakdown', 'Calibration'
    "ScheduledDate" DATE NOT NULL,
    "CompletedDate" DATE,
    "Technician" VARCHAR(100) NOT NULL,
    "Cost" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "DowntimeHours" NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Completed' -- 'Scheduled', 'InProgress', 'Completed'
);

-- 33. IT Asset Management (Section 24)
CREATE TABLE IF NOT EXISTS "itassets" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "AssetTag" VARCHAR(50) NOT NULL,
    "Name" VARCHAR(150) NOT NULL,
    "Category" VARCHAR(50) NOT NULL DEFAULT 'Laptop', -- 'Laptop', 'Server', 'Networking', 'License'
    "SerialNumber" VARCHAR(100),
    "AssignedEmployeeId" UUID REFERENCES "employees"("Id"),
    "PurchaseDate" DATE NOT NULL,
    "WarrantyExpiry" DATE,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Assigned' -- 'InStock', 'Assigned', 'InRepair', 'Retired'
);

-- 34. Logistics, Carrier & Fleet Management (Section 25)
CREATE TABLE IF NOT EXISTS "fleetvehicles" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "RegistrationNumber" VARCHAR(50) NOT NULL,
    "Model" VARCHAR(100) NOT NULL,
    "CapacityTons" NUMERIC(5, 2) NOT NULL DEFAULT 5.0,
    "DriverName" VARCHAR(100) NOT NULL,
    "DriverPhone" VARCHAR(50),
    "FuelType" VARCHAR(30) NOT NULL DEFAULT 'Diesel',
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Available' -- 'Available', 'OnTrip', 'Maintenance'
);

CREATE TABLE IF NOT EXISTS "consignments" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "TrackingCode" VARCHAR(50) NOT NULL,
    "SalesOrderId" UUID REFERENCES "salesorders"("Id"),
    "VehicleId" UUID REFERENCES "fleetvehicles"("Id"),
    "CarrierName" VARCHAR(100) DEFAULT 'Enterprise In-House Fleet',
    "DestinationCity" VARCHAR(100) NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'InTransit', -- 'Dispatched', 'InTransit', 'Delivered'
    "DispatchedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "DeliveredAt" TIMESTAMPTZ
);

-- 35. Helpdesk & Support Tickets (Section 26)
CREATE TABLE IF NOT EXISTS "supporttickets" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "TicketNumber" VARCHAR(50) NOT NULL,
    "Subject" VARCHAR(200) NOT NULL,
    "CustomerName" VARCHAR(100) NOT NULL,
    "CustomerEmail" VARCHAR(256),
    "Priority" VARCHAR(20) NOT NULL DEFAULT 'Medium', -- 'Urgent', 'High', 'Medium', 'Low'
    "Channel" VARCHAR(50) NOT NULL DEFAULT 'Email', -- 'Email', 'WebPortal', 'WhatsApp'
    "AssignedTo" VARCHAR(100),
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Open', -- 'Open', 'InProgress', 'Resolved', 'Closed'
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ResolvedAt" TIMESTAMPTZ
);

-- 36. Contract & Legal Agreements (Section 27)
CREATE TABLE IF NOT EXISTS "contracts" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ContractNumber" VARCHAR(50) NOT NULL,
    "Title" VARCHAR(200) NOT NULL,
    "PartnerName" VARCHAR(150) NOT NULL,
    "Type" VARCHAR(50) NOT NULL DEFAULT 'CustomerSLA', -- 'CustomerSLA', 'VendorSupply', 'Employment', 'NDA'
    "StartDate" DATE NOT NULL,
    "EndDate" DATE NOT NULL,
    "TotalValue" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active', -- 'Draft', 'Active', 'Expired'
    "AutoRenew" BOOLEAN NOT NULL DEFAULT FALSE
);

-- 37. Document Management System (DMS) (Section 28)
CREATE TABLE IF NOT EXISTS "dmsdocuments" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Title" VARCHAR(200) NOT NULL,
    "Folder" VARCHAR(100) NOT NULL DEFAULT 'General',
    "FileName" VARCHAR(255) NOT NULL,
    "FileSizeKb" INT NOT NULL DEFAULT 512,
    "Version" VARCHAR(20) NOT NULL DEFAULT '1.0',
    "OcrTags" TEXT,
    "UploadedBy" VARCHAR(100) NOT NULL,
    "UploadedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active'
);

-- ==============================================================================
-- PART 3: SECTIONS 29 TO 46 ENTERPRISE ARCHITECTURE TABLES
-- ==============================================================================

-- 38. Visual Workflows & Approvals (Section 30)
CREATE TABLE IF NOT EXISTS "workflowdefinitions" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Name" VARCHAR(200) NOT NULL,
    "TriggerEvent" VARCHAR(100) NOT NULL, -- 'OnOrderCreated', 'OnExpenseSubmitted', 'OnStockThreshold'
    "ConditionsJson" JSONB,
    "StepsJson" JSONB NOT NULL,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL
);

CREATE TABLE IF NOT EXISTS "workflowexecutionlogs" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "WorkflowId" UUID NOT NULL REFERENCES "workflowdefinitions"("Id") ON DELETE CASCADE,
    "TenantId" UUID NOT NULL,
    "EntityId" UUID NOT NULL,
    "CurrentStep" VARCHAR(100) NOT NULL,
    "Action" VARCHAR(50) NOT NULL, -- 'Pending', 'Approved', 'Rejected', 'AutoEscalated'
    "ActorName" VARCHAR(100),
    "Comments" TEXT,
    "ExecutedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 39. Communication & Digital Notice Board (Section 31 & 32)
CREATE TABLE IF NOT EXISTS "companyannouncements" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Title" VARCHAR(200) NOT NULL,
    "Content" TEXT NOT NULL,
    "Priority" VARCHAR(20) NOT NULL DEFAULT 'Normal', -- 'Normal', 'Important', 'Urgent'
    "TargetDepartment" VARCHAR(100),
    "PublishedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ExpiresAt" TIMESTAMPTZ
);

-- 40. Universal Calendar & Resource Bookings (Section 33)
CREATE TABLE IF NOT EXISTS "calendarevents" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Title" VARCHAR(200) NOT NULL,
    "EventType" VARCHAR(50) NOT NULL DEFAULT 'CorporateMeeting', -- 'Holiday', 'Shift', 'Audit', 'Meeting'
    "StartTime" TIMESTAMPTZ NOT NULL,
    "EndTime" TIMESTAMPTZ NOT NULL,
    "Location" VARCHAR(150),
    "OrganizerEmail" VARCHAR(256)
);

CREATE TABLE IF NOT EXISTS "resourcebookings" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ResourceName" VARCHAR(100) NOT NULL, -- 'Main Boardroom', 'Pool Car 01', 'High-res Projector'
    "BookedBy" VARCHAR(100) NOT NULL,
    "StartTime" TIMESTAMPTZ NOT NULL,
    "EndTime" TIMESTAMPTZ NOT NULL,
    "Purpose" TEXT,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Confirmed'
);

-- 41. Risk Register & Regulatory Compliance (Section 34)
CREATE TABLE IF NOT EXISTS "riskregisters" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "RiskTitle" VARCHAR(200) NOT NULL,
    "Category" VARCHAR(100) NOT NULL DEFAULT 'Financial', -- 'Operational', 'Compliance', 'Security'
    "Probability" INT NOT NULL DEFAULT 3, -- 1 to 5
    "Impact" INT NOT NULL DEFAULT 4, -- 1 to 5
    "RiskScore" INT GENERATED ALWAYS AS ("Probability" * "Impact") STORED,
    "MitigationPlan" TEXT,
    "Owner" VARCHAR(100) NOT NULL,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Mitigating'
);

CREATE TABLE IF NOT EXISTS "compliancerecords" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "StandardName" VARCHAR(100) NOT NULL, -- 'ISO 9001:2015', 'ISO 27001', 'NBR VAT 6.3 Audit'
    "AuditPeriod" VARCHAR(50) NOT NULL DEFAULT '2026-Annual',
    "ComplianceScore" NUMERIC(5, 2) NOT NULL DEFAULT 98.50,
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Certified',
    "NextAuditDate" DATE NOT NULL
);

-- 42. Custom Dynamic Fields Engine (Section 35)
CREATE TABLE IF NOT EXISTS "customfields" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "EntityName" VARCHAR(100) NOT NULL, -- 'Product', 'Customer', 'Employee', 'SalesOrder'
    "FieldName" VARCHAR(100) NOT NULL,
    "FieldLabel" VARCHAR(150) NOT NULL,
    "FieldType" VARCHAR(50) NOT NULL DEFAULT 'Text', -- 'Text', 'Number', 'Date', 'Dropdown', 'Boolean'
    "IsRequired" BOOLEAN NOT NULL DEFAULT FALSE,
    "DefaultValue" TEXT
);

-- 43. Multi-Tenant SaaS Subscriptions & Billing (Section 36)
CREATE TABLE IF NOT EXISTS "subscriptionplans" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "Name" VARCHAR(100) NOT NULL,
    "MonthlyFee" NUMERIC(18, 2) NOT NULL DEFAULT 99.00,
    "AnnualFee" NUMERIC(18, 2) NOT NULL DEFAULT 999.00,
    "MaxUsers" INT NOT NULL DEFAULT 50,
    "MaxStorageGb" INT NOT NULL DEFAULT 200,
    "FeaturesJson" JSONB
);

CREATE TABLE IF NOT EXISTS "tenantsubscriptions" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "PlanId" UUID NOT NULL REFERENCES "subscriptionplans"("Id"),
    "StartDate" DATE NOT NULL,
    "EndDate" DATE NOT NULL,
    "BillingCycle" VARCHAR(30) NOT NULL DEFAULT 'Annual', -- 'Monthly', 'Annual'
    "Status" VARCHAR(50) NOT NULL DEFAULT 'Active', -- 'Trial', 'Active', 'Overdue', 'Cancelled'
    "MonthlyRecurringRevenue" NUMERIC(18, 2) NOT NULL DEFAULT 99.00
);

-- 44. API Gateway, Webhooks & Rate Limiters (Section 37)
CREATE TABLE IF NOT EXISTS "apikeys" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "KeyPrefix" VARCHAR(20) NOT NULL,
    "HashedSecret" VARCHAR(256) NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Scopes" VARCHAR(255) NOT NULL DEFAULT 'read,write',
    "RateLimitPerMin" INT NOT NULL DEFAULT 600,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "webhooksubscriptions" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "TargetUrl" VARCHAR(500) NOT NULL,
    "SubscribedEvents" VARCHAR(255) NOT NULL DEFAULT 'order.created,invoice.paid',
    "SecretToken" VARCHAR(100) NOT NULL,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE
);

-- 45. AI Assistant & Anomaly Detection Logs (Section 38 - Human in the Loop)
CREATE TABLE IF NOT EXISTS "aiquerylogs" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "UserId" UUID NOT NULL,
    "PromptQuery" TEXT NOT NULL,
    "GeneratedSqlOrSummary" TEXT NOT NULL,
    "AnomalyFlag" BOOLEAN NOT NULL DEFAULT FALSE,
    "AnomalyDetails" TEXT,
    "HumanApproved" BOOLEAN NOT NULL DEFAULT FALSE,
    "ExecutedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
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
INSERT INTO "users" ("Id", "TenantId", "CompanyId", "BranchId", "Email", "PhoneNumber", "PasswordHash", "FirstName", "LastName", "Role", "CreatedBy")
VALUES 
('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'admin@erp.com', '+8801711000001', '$2a$11$w8N8h7N00u8b6O34346h3eezL9eO3h5G56p0aR2h6eU8gP4/7zM4S', 'Super', 'Admin', 'Admin', '00000000-0000-0000-0000-000000000000')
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
('00000000-0000-0000-0000-000000000001', 'Module.HRM', 'Human Resource Management & Lifecycle', 'Feature', FALSE, TRUE, TRUE, 'users', 'Employee directory, designations, onboarding/offboarding, and ATS recruitment.'),
('00000000-0000-0000-0000-000000000001', 'Module.Attendance', 'Attendance & Workforce Shifts', 'Feature', FALSE, TRUE, TRUE, 'clock', 'Biometric sync, mobile GPS geofencing, shift rosters, and leave approvals.'),
('00000000-0000-0000-0000-000000000001', 'Module.Payroll', 'Payroll & Compensation Management', 'Feature', FALSE, TRUE, TRUE, 'dollar-sign', 'Salary structures, tax TDS, deductions, bank advice, and digital payslips.'),
('00000000-0000-0000-0000-000000000001', 'Module.PMS', 'Performance Management (PMS)', 'Feature', FALSE, TRUE, TRUE, 'award', 'OKRs, KPIs, 360 performance appraisals, and promotion recommendations.'),
('00000000-0000-0000-0000-000000000001', 'Module.LMS', 'Training & Learning Management (LMS)', 'Feature', FALSE, TRUE, TRUE, 'book-open', 'Enterprise training calendar, courses, assessments, and certifications.'),
('00000000-0000-0000-0000-000000000001', 'Module.Manufacturing', 'Manufacturing & Production (MRP)', 'Feature', FALSE, TRUE, TRUE, 'cpu', 'Multi-level BOM, Work Orders, shop floor execution, and production costing.'),
('00000000-0000-0000-0000-000000000001', 'Module.QMS', 'Quality Management System (QMS)', 'Feature', FALSE, TRUE, TRUE, 'check-circle', 'Incoming, in-process, and final inspection, AQL sampling, and CAPA resolution.'),
('00000000-0000-0000-0000-000000000001', 'Module.Maintenance', 'Equipment Maintenance & CMMS', 'Feature', FALSE, TRUE, TRUE, 'tool', 'Preventive/breakdown maintenance, work orders, MTBF/MTTR tracking.'),
('00000000-0000-0000-0000-000000000001', 'Module.Project', 'Project & Task Management', 'Feature', FALSE, TRUE, TRUE, 'trello', 'Interactive Gantt charts, Kanban tasks, timesheets, and project accounting.'),
('00000000-0000-0000-0000-000000000001', 'Module.Logistics', 'Logistics, Fleet & Consignments', 'Feature', FALSE, TRUE, TRUE, 'truck', 'Vehicle telematics, driver rosters, multi-stop delivery routes, and tracking.'),
('00000000-0000-0000-0000-000000000001', 'Module.Helpdesk', 'Customer Support & Helpdesk Ticketing', 'Feature', FALSE, TRUE, TRUE, 'life-buoy', 'SLA ticket routing, multi-channel intake, knowledge base, and CSAT ratings.'),
('00000000-0000-0000-0000-000000000001', 'Module.Contracts', 'Contract & Legal Agreement Management', 'Feature', FALSE, TRUE, TRUE, 'file-text', 'Contract lifecycles, milestone deliverables, renewals, and e-signatures.'),
('00000000-0000-0000-0000-000000000001', 'Module.DMS', 'Document Management System (DMS)', 'Feature', FALSE, TRUE, TRUE, 'folder', 'Central repository, version control, OCR tags, and tamper-evident audit logs.'),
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

-- Seed Part 2 Demo Records
INSERT INTO "departments" ("Id", "TenantId", "CompanyId", "Name", "Code", "ManagerName")
VALUES 
('d1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Engineering & IT', 'DEP-IT', 'Tariqul Islam'),
('d2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Manufacturing & Assembly', 'DEP-MFG', 'Kamrul Hasan')
ON CONFLICT DO NOTHING;

INSERT INTO "designations" ("Id", "TenantId", "CompanyId", "Title", "Grade", "BaseSalary")
VALUES
('e1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Principal Systems Architect', 'L5', 120000.00),
('e2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Production Line Lead', 'L3', 65000.00)
ON CONFLICT DO NOTHING;

INSERT INTO "employees" ("Id", "TenantId", "CompanyId", "BranchId", "DepartmentId", "DesignationId", "EmployeeCode", "FirstName", "LastName", "Email", "Phone", "JoiningDate", "GrossSalary", "Status")
VALUES
('f1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'd1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', 'EMP-001', 'Juwel', 'Rana', 'juwel@enterprise.com', '+8801711000001', '2024-01-01', 120000.00, 'Active')
ON CONFLICT DO NOTHING;

INSERT INTO "projects" ("Id", "TenantId", "CompanyId", "Code", "Name", "StartDate", "EndDate", "Budget", "ActualCost", "Status")
VALUES
('71111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'PRJ-2026-01', 'ERP Cloud Enterprise Architecture & Automation', '2026-01-01', '2026-12-31', 2500000.00, 850000.00, 'Active')
ON CONFLICT DO NOTHING;

INSERT INTO "projecttasks" ("Id", "TenantId", "ProjectId", "Title", "AssignedTo", "Priority", "EstimatedHours", "ActualHours", "Status", "DueDate")
VALUES
('81111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', '71111111-1111-1111-1111-111111111111', 'Deploy Dapper Clean Architecture and PowerSync Local-First', 'Juwel Rana', 'High', 80, 75, 'Done', '2026-03-31')
ON CONFLICT DO NOTHING;

INSERT INTO "fleetvehicles" ("Id", "TenantId", "RegistrationNumber", "Model", "CapacityTons", "DriverName", "DriverPhone", "FuelType", "Status")
VALUES
('91111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Dhaka Metro-TA 11-4521', 'Tata Prima 2528 Heavy Hauler', 10.0, 'Abdul Karim', '+8801819000002', 'Diesel', 'Available')
ON CONFLICT DO NOTHING;

INSERT INTO "supporttickets" ("Id", "TenantId", "TicketNumber", "Subject", "CustomerName", "CustomerEmail", "Priority", "Channel", "AssignedTo", "Status")
VALUES
('61111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'TICK-1042', 'Integration verification of offline PowerSync POS terminal', 'Apex Footwear Ltd', 'support@apex.com', 'High', 'Email', 'Enterprise Support Team', 'Open')
ON CONFLICT DO NOTHING;

-- Seed Part 3 Demo Records (SaaS, Workflows, Compliance & AI)
INSERT INTO "subscriptionplans" ("Id", "Name", "MonthlyFee", "AnnualFee", "MaxUsers", "MaxStorageGb")
VALUES
('a1111111-1111-1111-1111-111111111111', 'Enterprise Unlimited', 499.00, 4990.00, 500, 1000)
ON CONFLICT DO NOTHING;

INSERT INTO "tenantsubscriptions" ("Id", "TenantId", "PlanId", "StartDate", "EndDate", "BillingCycle", "Status", "MonthlyRecurringRevenue")
VALUES
('b1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', '2026-01-01', '2026-12-31', 'Annual', 'Active', 499.00)
ON CONFLICT DO NOTHING;

INSERT INTO "workflowdefinitions" ("Id", "TenantId", "Name", "TriggerEvent", "StepsJson", "IsActive", "CreatedBy")
VALUES
('c1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'High Value PO Multi-Tier Approval', 'OnPurchaseOrderCreated', '[{"step": 1, "role": "DepartmentManager"}, {"step": 2, "role": "FinanceDirector"}]'::jsonb, TRUE, '00000000-0000-0000-0000-000000000000')
ON CONFLICT DO NOTHING;

INSERT INTO "compliancerecords" ("Id", "TenantId", "StandardName", "AuditPeriod", "ComplianceScore", "Status", "NextAuditDate")
VALUES
('c2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'ISO 9001:2015 Quality Management', '2026-Annual', 99.20, 'Certified', '2027-01-15')
ON CONFLICT DO NOTHING;

INSERT INTO "companyannouncements" ("Id", "TenantId", "CompanyId", "Title", "Content", "Priority")
VALUES
('c3333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Q4 Strategy & Cloud Migration Announcement', 'All branches successfully migrated to Dapper Clean Architecture and PowerSync Local-first SQLite.', 'Important')
ON CONFLICT DO NOTHING;






-- ==============================================================================
-- Extended Enterprise Modules (Catalog, Variants, Counters, Quotations, Returns,
-- Waste, Warranties, Standard Approvals & Role Actions)
-- ==============================================================================

-- 69. Brands Table
CREATE TABLE IF NOT EXISTS "productbrands" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Name" VARCHAR(150) NOT NULL,
    "Code" VARCHAR(50),
    "Slug" VARCHAR(150),
    "LogoUrl" TEXT,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000',
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE
);

-- 70. Product Groups Table
CREATE TABLE IF NOT EXISTS "productgroups" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Name" VARCHAR(150) NOT NULL,
    "Code" VARCHAR(50),
    "Slug" VARCHAR(150),
    "Description" TEXT,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000',
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE
);

-- 71. Product Tags Table
CREATE TABLE IF NOT EXISTS "producttags" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Slug" VARCHAR(100),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 72. Product Attributes Table (e.g. Size, Color, Material)
CREATE TABLE IF NOT EXISTS "productattributes" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Code" VARCHAR(50),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 73. Product Attribute Values Table (e.g. Red, Blue; S, M, L, XL)
CREATE TABLE IF NOT EXISTS "productattributevalues" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "AttributeId" UUID NOT NULL REFERENCES "productattributes"("Id") ON DELETE CASCADE,
    "Value" VARCHAR(100) NOT NULL,
    "HexColor" VARCHAR(20),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 74. Product Variants Table
CREATE TABLE IF NOT EXISTS "productvariants" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id") ON DELETE CASCADE,
    "VariantName" VARCHAR(200) NOT NULL,
    "Sku" VARCHAR(100) NOT NULL,
    "Barcode" VARCHAR(100),
    "Price" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "CostPrice" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "CurrentStock" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 75. Tax Rates Table
CREATE TABLE IF NOT EXISTS "taxrates" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Rate" NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    "TaxType" VARCHAR(20) NOT NULL DEFAULT 'percentage', -- 'percentage', 'fixed'
    "IsInclusive" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 76. POS Cash Counters Table
CREATE TABLE IF NOT EXISTS "poscounters" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "BranchId" UUID NOT NULL,
    "CounterName" VARCHAR(100) NOT NULL,
    "CounterCode" VARCHAR(50) NOT NULL,
    "TerminalId" UUID,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 77. POS Cash Movements Table (Cash In, Cash Out, Expense, Adjustment)
CREATE TABLE IF NOT EXISTS "countercashmovements" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CounterId" UUID NOT NULL REFERENCES "poscounters"("Id") ON DELETE CASCADE,
    "ShiftId" UUID,
    "MovementType" VARCHAR(30) NOT NULL, -- 'cash_in', 'cash_out', 'expense', 'adjustment'
    "Amount" NUMERIC(18, 2) NOT NULL,
    "Reason" TEXT,
    "PerformedBy" UUID NOT NULL,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 78. Supplier Quotations Table
CREATE TABLE IF NOT EXISTS "supplierquotations" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "QuotationNumber" VARCHAR(100) NOT NULL,
    "RequisitionId" UUID,
    "SupplierId" UUID NOT NULL REFERENCES "businesspartners"("Id") ON DELETE RESTRICT,
    "QuotationDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ValidUntil" DATE,
    "SubTotal" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "TaxAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "GrandTotal" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(30) NOT NULL DEFAULT 'Pending', -- 'Pending', 'Selected', 'Rejected'
    "Notes" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "supplierquotationitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "QuotationId" UUID NOT NULL REFERENCES "supplierquotations"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL,
    "Quantity" NUMERIC(18, 2) NOT NULL,
    "UnitPrice" NUMERIC(18, 2) NOT NULL,
    "TotalPrice" NUMERIC(18, 2) NOT NULL,
    "Remarks" TEXT
);

-- 79. Purchase Returns Table
CREATE TABLE IF NOT EXISTS "purchasereturns" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "ReturnNumber" VARCHAR(100) NOT NULL,
    "PurchaseOrderId" UUID,
    "SupplierId" UUID NOT NULL,
    "ReturnDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ReturnType" VARCHAR(20) NOT NULL DEFAULT 'refund', -- 'refund', 'exchange'
    "TotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(30) NOT NULL DEFAULT 'Draft', -- 'Draft', 'PendingApproval', 'Approved', 'Completed', 'Rejected'
    "ApprovalStatus" VARCHAR(30) NOT NULL DEFAULT 'Draft',
    "ApprovedBy" UUID,
    "ApprovedAt" TIMESTAMPTZ,
    "RejectionReason" TEXT,
    "Notes" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "purchasereturnitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "ReturnId" UUID NOT NULL REFERENCES "purchasereturns"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL,
    "Quantity" NUMERIC(18, 2) NOT NULL,
    "UnitCost" NUMERIC(18, 2) NOT NULL,
    "TotalAmount" NUMERIC(18, 2) NOT NULL,
    "Reason" TEXT
);

-- 80. Sales Returns Table
CREATE TABLE IF NOT EXISTS "salereturns" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "ReturnNumber" VARCHAR(100) NOT NULL,
    "SalesOrderId" UUID,
    "CustomerId" UUID NOT NULL,
    "ReturnDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ReturnType" VARCHAR(20) NOT NULL DEFAULT 'refund', -- 'refund', 'exchange'
    "TotalRefund" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(30) NOT NULL DEFAULT 'Draft', -- 'Draft', 'PendingApproval', 'Approved', 'Completed', 'Rejected'
    "ApprovalStatus" VARCHAR(30) NOT NULL DEFAULT 'Draft',
    "ApprovedBy" UUID,
    "ApprovedAt" TIMESTAMPTZ,
    "RejectionReason" TEXT,
    "Notes" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "salereturnitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "ReturnId" UUID NOT NULL REFERENCES "salereturns"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL,
    "Quantity" NUMERIC(18, 2) NOT NULL,
    "UnitPrice" NUMERIC(18, 2) NOT NULL,
    "TotalRefund" NUMERIC(18, 2) NOT NULL,
    "Reason" TEXT
);

-- 81. Waste Management Table (Damage / Scrap Loss)
CREATE TABLE IF NOT EXISTS "wastes" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "WarehouseId" UUID NOT NULL,
    "WasteNumber" VARCHAR(100) NOT NULL,
    "WasteDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "TotalAmount" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    "Status" VARCHAR(30) NOT NULL DEFAULT 'Reported', -- 'Reported', 'PendingApproval', 'Approved', 'Processed', 'Cancelled'
    "ApprovalStatus" VARCHAR(30) NOT NULL DEFAULT 'Reported',
    "ApprovedBy" UUID,
    "ApprovedAt" TIMESTAMPTZ,
    "RejectionReason" TEXT,
    "Notes" TEXT,
    "ReportedBy" UUID NOT NULL,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "wasteitems" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "WasteId" UUID NOT NULL REFERENCES "wastes"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL,
    "Quantity" NUMERIC(18, 2) NOT NULL,
    "UnitCost" NUMERIC(18, 2) NOT NULL,
    "TotalAmount" NUMERIC(18, 2) NOT NULL,
    "Reason" TEXT
);

-- 82. Warranties & Claims
CREATE TABLE IF NOT EXISTS "warranties" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "ProductId" UUID NOT NULL,
    "SerialNumber" VARCHAR(100),
    "CustomerId" UUID,
    "PeriodMonths" INT NOT NULL DEFAULT 12,
    "ValidStartDate" DATE NOT NULL,
    "ValidEndDate" DATE NOT NULL,
    "Status" VARCHAR(30) NOT NULL DEFAULT 'Active', -- 'Active', 'Claimed', 'Expired', 'Cancelled'
    "Terms" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "warrantyclaims" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "WarrantyId" UUID NOT NULL REFERENCES "warranties"("Id") ON DELETE CASCADE,
    "ClaimNumber" VARCHAR(100) NOT NULL,
    "ClaimDate" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CustomerIssue" TEXT NOT NULL,
    "Status" VARCHAR(30) NOT NULL DEFAULT 'Pending', -- 'Pending', 'Approved', 'Rejected', 'Resolved'
    "ApprovalStatus" VARCHAR(30) NOT NULL DEFAULT 'Pending',
    "ApprovedBy" UUID,
    "ApprovedAt" TIMESTAMPTZ,
    "RejectionReason" TEXT,
    "Resolution" TEXT,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 83. Standard Document Approvals Audit History
CREATE TABLE IF NOT EXISTS "documentapprovals" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "DocumentType" VARCHAR(50) NOT NULL, -- 'PurchaseRequisition', 'PurchaseOrder', 'StockTransfer', 'Waste', 'SaleReturn', 'PurchaseReturn', 'WarrantyClaim'
    "DocumentId" UUID NOT NULL,
    "DocumentNumber" VARCHAR(100) NOT NULL,
    "Action" VARCHAR(30) NOT NULL, -- 'Submitted', 'Approved', 'Rejected', 'Recalled'
    "ActionBy" UUID NOT NULL,
    "ActionByName" VARCHAR(150),
    "ActionAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "Comments" TEXT,
    "PreviousStatus" VARCHAR(30),
    "NewStatus" VARCHAR(30)
);

-- 84. Role Permissions Action Matrix (Granular 9 Flags)
CREATE TABLE IF NOT EXISTS "rolepermissionsactions" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "RoleId" VARCHAR(50) NOT NULL,
    "ModuleKey" VARCHAR(100) NOT NULL,
    "IsRead" BOOLEAN NOT NULL DEFAULT TRUE,
    "IsAdd" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsEdit" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsDelete" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsHardDelete" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsDetailsView" BOOLEAN NOT NULL DEFAULT TRUE,
    "IsExport" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsImport" BOOLEAN NOT NULL DEFAULT FALSE,
    "IsPrint" BOOLEAN NOT NULL DEFAULT TRUE
);

-- Demo Seed Records for Extended Modules
INSERT INTO "taxrates" ("Id", "TenantId", "Name", "Rate", "TaxType", "IsInclusive")
VALUES
('t1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Standard VAT 15%', 15.00, 'percentage', FALSE),
('t2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'Retail VAT 5%', 5.00, 'percentage', TRUE),
('t3333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', 'Zero Rate Export 0%', 0.00, 'percentage', FALSE)
ON CONFLICT DO NOTHING;

INSERT INTO "productbrands" ("Id", "TenantId", "CompanyId", "Name", "Code", "Slug")
VALUES
('b1111111-1111-1111-1111-222222222222', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Apex Premier', 'BR-APX', 'apex-premier'),
('b2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Lotto Sport', 'BR-LTO', 'lotto-sport')
ON CONFLICT DO NOTHING;

INSERT INTO "productgroups" ("Id", "TenantId", "CompanyId", "Name", "Code", "Slug", "Description")
VALUES
('g1111111-1111-1111-1111-222222222222', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Finished Goods Apparel', 'GRP-APP', 'finished-apparel', 'Standard consumer apparel and footwear line')
ON CONFLICT DO NOTHING;

INSERT INTO "productattributes" ("Id", "TenantId", "Name", "Code")
VALUES
('a1111111-1111-1111-1111-333333333333', '00000000-0000-0000-0000-000000000001', 'Color', 'ATTR-COL'),
('a2222222-2222-2222-2222-333333333333', '00000000-0000-0000-0000-000000000001', 'Size', 'ATTR-SIZ')
ON CONFLICT DO NOTHING;

INSERT INTO "productattributevalues" ("Id", "TenantId", "AttributeId", "Value", "HexColor")
VALUES
('v1111111-1111-1111-1111-444444444444', '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-333333333333', 'Midnight Black', '#000000'),
('v2222222-2222-2222-2222-444444444444', '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-333333333333', 'Royal Navy', '#000080'),
('v3333333-3333-3333-3333-444444444444', '00000000-0000-0000-0000-000000000001', 'a2222222-2222-2222-2222-333333333333', 'Large (L)', NULL),
('v4444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000001', 'a2222222-2222-2222-2222-333333333333', 'Medium (M)', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO "poscounters" ("Id", "TenantId", "BranchId", "CounterName", "CounterCode", "TerminalId")
VALUES
('c1111111-1111-1111-1111-555555555555', '00000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Checkout Counter #01 (Express)', 'CNT-01', 'cccccccc-cccc-cccc-cccc-cccccccccccc')
ON CONFLICT DO NOTHING;

INSERT INTO "wastes" ("Id", "TenantId", "CompanyId", "WarehouseId", "WasteNumber", "TotalAmount", "Status", "ApprovalStatus", "Notes", "ReportedBy")
VALUES
('w1111111-1111-1111-1111-666666666666', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'WST-2026-001', 3450.00, 'PendingApproval', 'PendingApproval', 'Damaged during central warehouse handling', '00000000-0000-0000-0000-000000000000')
ON CONFLICT DO NOTHING;

INSERT INTO "warranties" ("Id", "TenantId", "ProductId", "SerialNumber", "PeriodMonths", "ValidStartDate", "ValidEndDate", "Status", "Terms")
VALUES
('war11111-1111-1111-1111-777777777777', '00000000-0000-0000-0000-000000000001', '55555555-5555-5555-5555-555555555555', 'SN-2026-APX-001', 12, '2026-01-01', '2027-01-01', 'Active', '1 Year Standard Manufacturer Parts & Labor Warranty')
ON CONFLICT DO NOTHING;

INSERT INTO "warrantyclaims" ("Id", "TenantId", "WarrantyId", "ClaimNumber", "CustomerIssue", "Status", "ApprovalStatus", "Resolution")
VALUES
('clm11111-1111-1111-1111-888888888888', '00000000-0000-0000-0000-000000000001', 'war11111-1111-1111-1111-777777777777', 'CLM-2026-001', 'Sole separation after 3 weeks of normal use', 'Pending', 'Pending', 'Inspection scheduled by QA specialist')
ON CONFLICT DO NOTHING;



-- ==============================================================================
-- PRODUCT MANAGEMENT MODULE TABLES
-- ==============================================================================

-- Product Brands
CREATE TABLE IF NOT EXISTS "productbrands" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Code" VARCHAR(50),
    "Slug" VARCHAR(100),
    "LogoUrl" TEXT,
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_productbrands_tenant_name" ON "productbrands" ("TenantId", "CompanyId", lower("Name")) WHERE ("IsDeleted" = FALSE);

-- Product Attributes
CREATE TABLE IF NOT EXISTS "productattributes" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Code" VARCHAR(50),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_productattributes_tenant_name" ON "productattributes" ("TenantId", "CompanyId", lower("Name")) WHERE ("IsDeleted" = FALSE);

-- Product Attribute Values
CREATE TABLE IF NOT EXISTS "productattributevalues" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "AttributeId" UUID NOT NULL REFERENCES "productattributes"("Id") ON DELETE CASCADE,
    "Value" VARCHAR(100) NOT NULL,
    "HexColor" VARCHAR(10),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);

-- Units (with conversion support)
CREATE TABLE IF NOT EXISTS "units" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "CompanyId" UUID NOT NULL,
    "Name" VARCHAR(100) NOT NULL,
    "Symbol" VARCHAR(20) NOT NULL,
    "BaseUnitId" UUID REFERENCES "units"("Id") ON DELETE SET NULL,
    "ConversionFactor" NUMERIC(18, 6) NOT NULL DEFAULT 1.0,
    "ConversionOperator" VARCHAR(1) NOT NULL DEFAULT '*',
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "CreatedBy" UUID NOT NULL,
    "UpdatedAt" TIMESTAMPTZ,
    "UpdatedBy" UUID,
    "IsDeleted" BOOLEAN NOT NULL DEFAULT FALSE,
    "DeletedAt" TIMESTAMPTZ,
    "DeletedBy" UUID
);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_units_tenant_name" ON "units" ("TenantId", "CompanyId", lower("Name")) WHERE ("IsDeleted" = FALSE);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_units_tenant_symbol" ON "units" ("TenantId", "CompanyId", lower("Symbol")) WHERE ("IsDeleted" = FALSE);

-- Enhanced Product Categories (add extra columns if not present)
ALTER TABLE "productcategories" ADD COLUMN IF NOT EXISTS "Slug" VARCHAR(200);
ALTER TABLE "productcategories" ADD COLUMN IF NOT EXISTS "Description" TEXT;
ALTER TABLE "productcategories" ADD COLUMN IF NOT EXISTS "ImageUrl" TEXT;
ALTER TABLE "productcategories" ADD COLUMN IF NOT EXISTS "BranchId" UUID;
ALTER TABLE "productcategories" ADD COLUMN IF NOT EXISTS "BrandId" UUID;

-- Enhanced Products table (add Product Management fields)
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "BranchId" UUID;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "BrandId" UUID REFERENCES "productbrands"("Id") ON DELETE SET NULL;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "Slug" VARCHAR(255);
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "ShortDescription" TEXT;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "PublishStatus" VARCHAR(20) NOT NULL DEFAULT 'publish';
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "ManageStock" BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "SoldIndividually" BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "LowStockThreshold" NUMERIC(12,2) NOT NULL DEFAULT 1;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "Quantity" NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "UnitId" UUID REFERENCES "units"("Id") ON DELETE SET NULL;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "IsSerialProduct" BOOLEAN NOT NULL DEFAULT FALSE;
