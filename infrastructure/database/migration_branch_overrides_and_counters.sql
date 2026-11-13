-- Migration: Branch Overrides & Billing Counters for HQ & Multi-Branch
-- Supports Central Catalog with Branch-wise Pricing & Availability overrides
-- Supports HQ Counter Management across all operational branches

-- 1. Create or ensure branch_items table
CREATE TABLE IF NOT EXISTS "branch_items" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "BranchId" UUID NOT NULL REFERENCES "branches"("Id") ON DELETE CASCADE,
    "ProductId" UUID NOT NULL REFERENCES "products"("Id") ON DELETE CASCADE,
    "IsAvailable" BOOLEAN NOT NULL DEFAULT TRUE,
    "CustomPrice" NUMERIC(18, 2),
    "StockOnHand" NUMERIC(18, 2) DEFAULT 0,
    "UpdatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "uq_branch_product" UNIQUE ("BranchId", "ProductId")
);

-- 2. Create or ensure branch_item_variants table
CREATE TABLE IF NOT EXISTS "branch_item_variants" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "BranchId" UUID NOT NULL REFERENCES "branches"("Id") ON DELETE CASCADE,
    "VariantId" UUID NOT NULL REFERENCES "productvariants"("Id") ON DELETE CASCADE,
    "IsAvailable" BOOLEAN NOT NULL DEFAULT TRUE,
    "CustomPrice" NUMERIC(18, 2),
    "UpdatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "uq_branch_variant" UNIQUE ("BranchId", "VariantId")
);

-- 3. Create poscounters table
CREATE TABLE IF NOT EXISTS "poscounters" (
    "Id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "TenantId" UUID NOT NULL,
    "BranchId" UUID NOT NULL REFERENCES "branches"("Id") ON DELETE CASCADE,
    "CounterName" VARCHAR(100) NOT NULL,
    "CounterCode" VARCHAR(50) NOT NULL,
    "TerminalId" UUID,
    "PrinterName" VARCHAR(100) DEFAULT 'EPSON-TM-T82III',
    "DefaultPaymentMethod" VARCHAR(30) DEFAULT 'CASH',
    "Description" VARCHAR(255),
    "IsActive" BOOLEAN NOT NULL DEFAULT TRUE,
    "CreatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "uq_branch_counter_code" UNIQUE ("BranchId", "CounterCode")
);

-- 4. Create countercashmovements table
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

-- 5. Seed default POS Billing Counters for all operational branches
INSERT INTO "poscounters" ("Id", "TenantId", "BranchId", "CounterName", "CounterCode", "PrinterName", "DefaultPaymentMethod", "IsActive", "Description")
SELECT 
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000001'::uuid,
    b."Id",
    'Counter 01 - Main Checkout (' || b."Name" || ')',
    'CTR-' || b."Code" || '-01',
    'EPSON-TM-T82III',
    'CASH',
    TRUE,
    'Primary point of sale and cash counter desk'
FROM "branches" b
WHERE NOT EXISTS (
    SELECT 1 FROM "poscounters" pc 
    WHERE pc."BranchId" = b."Id" AND pc."CounterCode" = 'CTR-' || b."Code" || '-01'
)
ON CONFLICT ("BranchId", "CounterCode") DO NOTHING;

INSERT INTO "poscounters" ("Id", "TenantId", "BranchId", "CounterName", "CounterCode", "PrinterName", "DefaultPaymentMethod", "IsActive", "Description")
SELECT 
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000001'::uuid,
    b."Id",
    'Counter 02 - Express / Service (' || b."Name" || ')',
    'CTR-' || b."Code" || '-02',
    'STAR-TSP143IV',
    'CARD',
    TRUE,
    'Fast-track digital and card payments counter'
FROM "branches" b
WHERE NOT EXISTS (
    SELECT 1 FROM "poscounters" pc 
    WHERE pc."BranchId" = b."Id" AND pc."CounterCode" = 'CTR-' || b."Code" || '-02'
)
ON CONFLICT ("BranchId", "CounterCode") DO NOTHING;

-- 6. Seed sample branch pricing and availability overrides
DO $$
DECLARE
    v_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
    v_gulshan_id UUID;
    v_uttara_id UUID;
    v_prod_ids UUID[];
    v_p1 UUID;
    v_p2 UUID;
BEGIN
    SELECT "Id" INTO v_gulshan_id FROM "branches" WHERE "Code" = 'MB-01' LIMIT 1;
    SELECT "Id" INTO v_uttara_id FROM "branches" WHERE "Code" = 'UT-03' LIMIT 1;

    SELECT ARRAY_AGG("Id") INTO v_prod_ids FROM (SELECT "Id" FROM "products" LIMIT 5) p;

    IF v_gulshan_id IS NOT NULL AND array_length(v_prod_ids, 1) >= 2 THEN
        v_p1 := v_prod_ids[1];
        v_p2 := v_prod_ids[2];

        -- Gulshan Branch: Premium price override on Product 1 (e.g. 5% premium in Gulshan showroom)
        INSERT INTO "branch_items" ("TenantId", "BranchId", "ProductId", "IsAvailable", "CustomPrice", "StockOnHand")
        VALUES (v_tenant_id, v_gulshan_id, v_p1, TRUE, 13500.00, 45)
        ON CONFLICT ("BranchId", "ProductId") DO UPDATE SET "CustomPrice" = EXCLUDED."CustomPrice";

        -- Uttara Branch: Product 2 sold out / temporarily unavailable
        IF v_uttara_id IS NOT NULL THEN
            INSERT INTO "branch_items" ("TenantId", "BranchId", "ProductId", "IsAvailable", "CustomPrice", "StockOnHand")
            VALUES (v_tenant_id, v_uttara_id, v_p2, FALSE, NULL, 0)
            ON CONFLICT ("BranchId", "ProductId") DO UPDATE SET "IsAvailable" = EXCLUDED."IsAvailable";
        END IF;
    END IF;
END $$;
