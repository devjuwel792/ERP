-- Migration: Product Management Modularization, Catalog & Attribute-wise Branch Overrides

-- 1. Ensure branch_items has IsHidden column for branch-specific product show/hide
ALTER TABLE "branch_items" ADD COLUMN IF NOT EXISTS "IsHidden" BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Ensure branch_item_variants has IsHidden column for branch-specific variant show/hide
ALTER TABLE "branch_item_variants" ADD COLUMN IF NOT EXISTS "IsHidden" BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Register Feature.ProductManagement in systemmodules catalog
INSERT INTO "systemmodules" ("TenantId", "ModuleKey", "Name", "Category", "IsRequired", "IsInstalled", "IsEnabled", "Version", "Author", "Icon", "Description")
VALUES (
    '00000000-0000-0000-0000-000000000001'::uuid,
    'Feature.ProductManagement',
    'Product Management & Multi-Branch Catalog',
    'Feature',
    FALSE,
    TRUE,
    TRUE,
    '1.0.0',
    'Enterprise Core Team',
    'package',
    'Central product catalog, brand & category taxonomy, multi-attribute variants, and branch-specific pricing, stock availability, and visibility overrides.'
)
ON CONFLICT ("TenantId", "ModuleKey") DO UPDATE 
SET "Name" = EXCLUDED."Name",
    "Description" = EXCLUDED."Description",
    "IsEnabled" = EXCLUDED."IsEnabled";

-- 4. Seed sample product variants for testing attribute-wise pricing
DO $$
DECLARE
    v_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
    v_dell_id UUID;
    v_chair_id UUID;
    v_v1 UUID := gen_random_uuid();
    v_v2 UUID := gen_random_uuid();
    v_v3 UUID := gen_random_uuid();
    v_v4 UUID := gen_random_uuid();
    v_v5 UUID := gen_random_uuid();
    v_gulshan_id UUID;
    v_uttara_id UUID;
BEGIN
    SELECT "Id" INTO v_dell_id FROM "products" WHERE "Code" = 'PRD-LPT-01' LIMIT 1;
    SELECT "Id" INTO v_chair_id FROM "products" WHERE "Code" = 'PRD-CHR-02' LIMIT 1;
    SELECT "Id" INTO v_gulshan_id FROM "branches" WHERE "Code" = 'MB-01' LIMIT 1;
    SELECT "Id" INTO v_uttara_id FROM "branches" WHERE "Code" = 'UT-03' LIMIT 1;

    -- Dell laptop variants: 16GB/512GB, 32GB/1TB, 64GB/2TB
    IF v_dell_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "productvariants" WHERE "ProductId" = v_dell_id) THEN
        INSERT INTO "productvariants" ("Id", "TenantId", "ProductId", "VariantName", "Sku", "Barcode", "Price", "CostPrice", "CurrentStock", "IsActive")
        VALUES 
        (v_v1, v_tenant_id, v_dell_id, '16GB RAM / 512GB NVMe (Base)', 'SKU-DELL-5520-16G', '8901234567890-16', 115000.00, 85000.00, 10, TRUE),
        (v_v2, v_tenant_id, v_dell_id, '32GB RAM / 1TB NVMe (Pro)', 'SKU-DELL-5520-32G', '8901234567890-32', 135000.00, 102000.00, 6, TRUE),
        (v_v3, v_tenant_id, v_dell_id, '64GB RAM / 2TB NVMe (Enterprise)', 'SKU-DELL-5520-64G', '8901234567890-64', 165000.00, 128000.00, 3, TRUE);
    END IF;

    -- Chair variants: Black Mesh High Back, Grey Mesh Mid Back
    IF v_chair_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "productvariants" WHERE "ProductId" = v_chair_id) THEN
        INSERT INTO "productvariants" ("Id", "TenantId", "ProductId", "VariantName", "Sku", "Barcode", "Price", "CostPrice", "CurrentStock", "IsActive")
        VALUES 
        (v_v4, v_tenant_id, v_chair_id, 'Black Mesh - Ergonomic High Back', 'SKU-ERGO-001-BLK', '8901234567891-BLK', 18500.00, 12000.00, 15, TRUE),
        (v_v5, v_tenant_id, v_chair_id, 'Grey Mesh - Executive Mid Back', 'SKU-ERGO-001-GRY', '8901234567891-GRY', 16500.00, 10800.00, 8, TRUE);
    END IF;

    -- Seed Gulshan branch attribute overrides
    IF v_gulshan_id IS NOT NULL THEN
        -- Dell 32GB variant in Gulshan has custom price override
        INSERT INTO "branch_item_variants" ("TenantId", "BranchId", "VariantId", "IsAvailable", "CustomPrice", "IsHidden")
        VALUES (v_tenant_id, v_gulshan_id, v_v2, TRUE, 142000.00, FALSE)
        ON CONFLICT ("BranchId", "VariantId") DO UPDATE 
        SET "CustomPrice" = EXCLUDED."CustomPrice", "IsAvailable" = EXCLUDED."IsAvailable";

        -- Dell 64GB variant in Gulshan is out of stock / sold out
        INSERT INTO "branch_item_variants" ("TenantId", "BranchId", "VariantId", "IsAvailable", "CustomPrice", "IsHidden")
        VALUES (v_tenant_id, v_gulshan_id, v_v3, FALSE, 168000.00, FALSE)
        ON CONFLICT ("BranchId", "VariantId") DO UPDATE 
        SET "IsAvailable" = FALSE;
    END IF;

    -- Seed Uttara branch attribute overrides
    IF v_uttara_id IS NOT NULL THEN
        -- Grey chair variant is hidden at Uttara branch
        INSERT INTO "branch_item_variants" ("TenantId", "BranchId", "VariantId", "IsAvailable", "CustomPrice", "IsHidden")
        VALUES (v_tenant_id, v_uttara_id, v_v5, FALSE, NULL, TRUE)
        ON CONFLICT ("BranchId", "VariantId") DO UPDATE 
        SET "IsHidden" = TRUE;
    END IF;
END $$;

