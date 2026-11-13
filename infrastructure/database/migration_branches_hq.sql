-- ============================================================
-- Single Company & Multi-Branch with HQ Governance Migration
-- ============================================================

-- 1. Enhance branches table
ALTER TABLE "branches" ADD COLUMN IF NOT EXISTS "IsHeadquarters" BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE "branches" ADD COLUMN IF NOT EXISTS "BranchType" VARCHAR(50) NOT NULL DEFAULT 'Branch';
ALTER TABLE "branches" ADD COLUMN IF NOT EXISTS "ManagerName" VARCHAR(150);
ALTER TABLE "branches" ADD COLUMN IF NOT EXISTS "Email" VARCHAR(100);

-- 2. Update existing Main Branch or seed HQ and all branches
-- Seed Headquarters (HQ)
INSERT INTO "branches" (
    "Id", "TenantId", "CompanyId", "Code", "Name", "Address", "City", "Phone", "Email", 
    "ManagerName", "IsHeadquarters", "BranchType", "IsActive", "CreatedBy"
)
VALUES (
    '22222222-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'HQ-01',
    'Corporate Headquarters (HQ)',
    'Level 18, DEG Corporate Tower, Gulshan-2, Dhaka-1212',
    'Dhaka',
    '+88029881001',
    'hq@deg.com.bd',
    'Syed Mahmudul Hasan (Group MD)',
    TRUE,
    'Headquarters',
    TRUE,
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT ("Id") DO UPDATE SET
    "Name" = EXCLUDED."Name",
    "Code" = EXCLUDED."Code",
    "IsHeadquarters" = TRUE,
    "BranchType" = 'Headquarters',
    "Address" = EXCLUDED."Address",
    "City" = EXCLUDED."City",
    "ManagerName" = EXCLUDED."ManagerName";

-- Update or seed Gulshan Flagship Branch
INSERT INTO "branches" (
    "Id", "TenantId", "CompanyId", "Code", "Name", "Address", "City", "Phone", "Email",
    "ManagerName", "IsHeadquarters", "BranchType", "IsActive", "CreatedBy"
)
VALUES (
    '22222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'MB-01',
    'Gulshan Flagship Branch',
    'Road 11, Block D, Banani / Gulshan-2, Dhaka-1212',
    'Dhaka',
    '+8801700000001',
    'gulshan@deg.com.bd',
    'Kamrul Islam (Branch Head)',
    FALSE,
    'RetailShowroom',
    TRUE,
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT ("Id") DO UPDATE SET
    "Name" = EXCLUDED."Name",
    "Code" = EXCLUDED."Code",
    "IsHeadquarters" = FALSE,
    "BranchType" = 'RetailShowroom',
    "Address" = EXCLUDED."Address",
    "City" = EXCLUDED."City",
    "ManagerName" = EXCLUDED."ManagerName";

-- Seed Motijheel Commercial Branch
INSERT INTO "branches" (
    "Id", "TenantId", "CompanyId", "Code", "Name", "Address", "City", "Phone", "Email",
    "ManagerName", "IsHeadquarters", "BranchType", "IsActive", "CreatedBy"
)
VALUES (
    '22222222-2222-2222-2222-222222222223',
    '00000000-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'MC-02',
    'Motijheel Commercial Branch',
    'Level 6, City Centre, Motijheel C/A, Dhaka-1000',
    'Dhaka',
    '+8801700000002',
    'motijheel@deg.com.bd',
    'Tareq Anam (Corporate Sales VP)',
    FALSE,
    'CorporateOffice',
    TRUE,
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT ("Id") DO UPDATE SET
    "Name" = EXCLUDED."Name",
    "Code" = EXCLUDED."Code",
    "BranchType" = 'CorporateOffice';

-- Seed Uttara Retail Hub
INSERT INTO "branches" (
    "Id", "TenantId", "CompanyId", "Code", "Name", "Address", "City", "Phone", "Email",
    "ManagerName", "IsHeadquarters", "BranchType", "IsActive", "CreatedBy"
)
VALUES (
    '22222222-2222-2222-2222-222222222224',
    '00000000-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'UT-03',
    'Uttara Retail Hub',
    'Plot 14, Sector 3, Jasimuddin Avenue, Uttara, Dhaka-1230',
    'Dhaka',
    '+8801700000003',
    'uttara@deg.com.bd',
    'Nusrat Jahan (Hub Manager)',
    FALSE,
    'RetailShowroom',
    TRUE,
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT ("Id") DO UPDATE SET
    "Name" = EXCLUDED."Name",
    "Code" = EXCLUDED."Code",
    "BranchType" = 'RetailShowroom';

-- Seed Chittagong Regional Hub
INSERT INTO "branches" (
    "Id", "TenantId", "CompanyId", "Code", "Name", "Address", "City", "Phone", "Email",
    "ManagerName", "IsHeadquarters", "BranchType", "IsActive", "CreatedBy"
)
VALUES (
    '22222222-2222-2222-2222-222222222225',
    '00000000-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'CTG-04',
    'Chittagong Regional Hub',
    'World Trade Center, Agrabad C/A, Chittagong-4100',
    'Chittagong',
    '+8801700000004',
    'ctg@deg.com.bd',
    'Mohammad Selim (Regional Director)',
    FALSE,
    'RegionalHub',
    TRUE,
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT ("Id") DO UPDATE SET
    "Name" = EXCLUDED."Name",
    "Code" = EXCLUDED."Code",
    "BranchType" = 'RegionalHub';

-- Seed Central Logistics Depot & Warehouse
INSERT INTO "branches" (
    "Id", "TenantId", "CompanyId", "Code", "Name", "Address", "City", "Phone", "Email",
    "ManagerName", "IsHeadquarters", "BranchType", "IsActive", "CreatedBy"
)
VALUES (
    '22222222-2222-2222-2222-222222222226',
    '00000000-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'WH-01',
    'Central Logistics Depot (Warehouse)',
    'Plot 45/A, Tejgaon Industrial Area, Dhaka-1208',
    'Dhaka',
    '+8801700000005',
    'warehouse@deg.com.bd',
    'Faruk Ahmed (Depot Controller)',
    FALSE,
    'DepotWarehouse',
    TRUE,
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT ("Id") DO UPDATE SET
    "Name" = EXCLUDED."Name",
    "Code" = EXCLUDED."Code",
    "BranchType" = 'DepotWarehouse';

-- 3. Ensure Warehouses have BranchId linked
UPDATE "warehouses" 
SET "BranchId" = '22222222-2222-2222-2222-222222222226'
WHERE "BranchId" IS NULL;

-- 4. Seed Stock items across multiple branches for testing
INSERT INTO "stockitems" ("Id", "TenantId", "CompanyId", "BranchId", "WarehouseId", "ProductId", "QuantityOnHand", "AverageCost")
VALUES
  ('aa000001-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '77777777-7777-7777-7777-777777777771', 15, 85000.00),
  ('aa000001-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222224', '99999999-9999-9999-9999-999999999991', '77777777-7777-7777-7777-777777777771', 8, 85000.00),
  ('aa000001-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222225', '99999999-9999-9999-9999-999999999991', '77777777-7777-7777-7777-777777777771', 12, 85000.00)
ON CONFLICT ("Id") DO NOTHING;

