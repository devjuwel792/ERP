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
-- Hash generated via BCrypt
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
('44444444-4444-4444-4444-444444444445', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '5010', 'Office Rent Expense', 5, FALSE, 150000.00, '33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

