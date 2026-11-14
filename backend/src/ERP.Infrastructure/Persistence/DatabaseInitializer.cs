using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace ERP.Infrastructure.Persistence;

public class DatabaseInitializer
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<DatabaseInitializer> _logger;

    public DatabaseInitializer(IDbConnectionFactory connectionFactory, ILogger<DatabaseInitializer> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task InitializeAsync()
    {
        try
        {
            using var connection = _connectionFactory.CreateConnection();
            if (connection.State != ConnectionState.Open)
            {
                connection.Open();
            }

            var tableExists = await connection.ExecuteScalarAsync<int?>(
                "SELECT 1 FROM information_schema.tables WHERE table_name = 'users' LIMIT 1;");

            if (tableExists == null || tableExists == 0)
            {
                _logger.LogInformation("Database tables not found. Initializing PostgreSQL schema from schema.sql...");

                var schemaPath = FindSchemaSqlFile();
                if (schemaPath != null && File.Exists(schemaPath))
                {
                    var sql = await File.ReadAllTextAsync(schemaPath);
                    await connection.ExecuteAsync(sql);
                    _logger.LogInformation("Enterprise ERP schema and demo seeds successfully deployed to PostgreSQL!");
                }
                else
                {
                    _logger.LogWarning("schema.sql file could not be found to initialize database.");
                }
            }
            else
            {
                _logger.LogInformation("Database connection verified. Core tables already initialized.");
            }

            // Ensure backward compatibility columns exist
            await connection.ExecuteAsync(@"
                -- Extended Company Profile columns
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""TradeName"" VARCHAR(255);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""BinVatNumber"" VARCHAR(100);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""RegistrationNumber"" VARCHAR(100);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""TradeLicenseNo"" VARCHAR(100);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""Email"" VARCHAR(150);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""Phone"" VARCHAR(50);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""Website"" VARCHAR(255);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""AddressLine1"" TEXT;
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""AddressLine2"" TEXT;
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""City"" VARCHAR(100);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""Division"" VARCHAR(100);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""PostalCode"" VARCHAR(50);
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""Country"" VARCHAR(100) DEFAULT 'Bangladesh';
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""LogoUrl"" TEXT;
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""DarkLogoUrl"" TEXT;
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""SealUrl"" TEXT;
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""SignatureUrl"" TEXT;

                -- Company Settings Table
                CREATE TABLE IF NOT EXISTS ""company_settings"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL UNIQUE REFERENCES ""companies""(""Id"") ON DELETE CASCADE,
                    ""FunctionalCurrency"" VARCHAR(10) NOT NULL DEFAULT 'BDT',
                    ""CurrencySymbol"" VARCHAR(10) NOT NULL DEFAULT '৳',
                    ""TimeZone"" VARCHAR(50) NOT NULL DEFAULT 'Asia/Dhaka',
                    ""DateFormat"" VARCHAR(20) NOT NULL DEFAULT 'DD/MM/YYYY',
                    ""FiscalYearStart"" INT NOT NULL DEFAULT 7,
                    ""FiscalYearEnd"" INT NOT NULL DEFAULT 6,
                    ""InventoryCostingMethod"" VARCHAR(50) NOT NULL DEFAULT 'FIFO',
                    ""InvoicePrefix"" VARCHAR(20) NOT NULL DEFAULT 'INV-',
                    ""PoPrefix"" VARCHAR(20) NOT NULL DEFAULT 'PO-',
                    ""ChallanPrefix"" VARCHAR(20) NOT NULL DEFAULT 'DC-',
                    ""StartingSequence"" INT NOT NULL DEFAULT 1,
                    ""AllowMultiBranch"" BOOLEAN NOT NULL DEFAULT TRUE,
                    ""EnforceMfa"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""UpdatedAt"" TIMESTAMPTZ
                );

                -- Extended Branch Profile columns
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""City"" VARCHAR(100);
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""BranchType"" VARCHAR(50) DEFAULT 'RetailShowroom';
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""ManagerName"" VARCHAR(150);
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""Email"" VARCHAR(150);
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""PostalCode"" VARCHAR(50);
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""Division"" VARCHAR(100);
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""IsHeadquarters"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""DefaultWarehouseId"" UUID;

                -- Seed default company settings for seed company
                INSERT INTO ""company_settings"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""FunctionalCurrency"", ""CurrencySymbol"",
                    ""TimeZone"", ""DateFormat"", ""FiscalYearStart"", ""FiscalYearEnd"",
                    ""InventoryCostingMethod"", ""InvoicePrefix"", ""PoPrefix"", ""ChallanPrefix"",
                    ""StartingSequence"", ""AllowMultiBranch"", ""EnforceMfa""
                )
                VALUES (
                    '88888888-1111-2222-3333-111111111111',
                    '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111',
                    'BDT', '৳', 'Asia/Dhaka', 'DD/MM/YYYY', 7, 6, 'FIFO', 'INV-', 'PO-', 'DC-', 1001, TRUE, TRUE
                )
                ON CONFLICT (""CompanyId"") DO UPDATE 
                SET ""FunctionalCurrency"" = EXCLUDED.""FunctionalCurrency"",
                    ""CurrencySymbol"" = EXCLUDED.""CurrencySymbol"";

                -- Update demo company with rich profile details
                UPDATE ""companies""
                SET ""TradeName"" = COALESCE(""TradeName"", 'Dhaka Enterprise Retail & Solutions'),
                    ""BinVatNumber"" = COALESCE(""BinVatNumber"", 'BIN-9988776655'),
                    ""RegistrationNumber"" = COALESCE(""RegistrationNumber"", 'C-89241/2020'),
                    ""TradeLicenseNo"" = COALESCE(""TradeLicenseNo"", 'TL-DCC-NORTH-049182'),
                    ""Email"" = COALESCE(""Email"", 'corporate@dhaka-enterprise.com'),
                    ""Phone"" = COALESCE(""Phone"", '+88029881122'),
                    ""Website"" = COALESCE(""Website"", 'https://dhaka-enterprise.com'),
                    ""AddressLine1"" = COALESCE(""AddressLine1"", 'Plot 42, Road 11, Block D, Banani'),
                    ""City"" = COALESCE(""City"", 'Dhaka'),
                    ""Division"" = COALESCE(""Division"", 'Dhaka'),
                    ""PostalCode"" = COALESCE(""PostalCode"", '1213'),
                    ""Country"" = COALESCE(""Country"", 'Bangladesh')
                WHERE ""Id"" = '11111111-1111-1111-1111-111111111111';

                ALTER TABLE ""products"" ADD COLUMN IF NOT EXISTS ""ProductType"" VARCHAR(30) NOT NULL DEFAULT 'unmanufactured';
                ALTER TABLE ""employees"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""employees"" ADD COLUMN IF NOT EXISTS ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE;
                ALTER TABLE ""fixedassets"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""fixedassets"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
                ALTER TABLE ""fixedassets"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" TIMESTAMPTZ;
                ALTER TABLE ""fixedassets"" ADD COLUMN IF NOT EXISTS ""CreatedBy"" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000';
                ALTER TABLE ""projects"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""projecttasks"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""crmleads"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""warehouses"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""chartofaccounts"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""budgets"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""purchasepayments"" ADD COLUMN IF NOT EXISTS ""CreatedBy"" UUID;

                -- Schema for Purchase Requisitions
                CREATE TABLE IF NOT EXISTS ""purchaserequisitions"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""BranchId"" UUID,
                    ""DepartmentId"" UUID,
                    ""WarehouseId"" UUID,
                    ""PrNumber"" VARCHAR(100) NOT NULL,
                    ""RequestedBy"" UUID NOT NULL,
                    ""Department"" VARCHAR(100),
                    ""RequisitionDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""RequiredDate"" DATE,
                    ""Priority"" VARCHAR(20) DEFAULT 'Medium',
                    ""ReferenceNumber"" VARCHAR(100),
                    ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Pending',
                    ""TotalEstimatedCost"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                    ""TotalQty"" NUMERIC(12, 2) DEFAULT 0,
                    ""Notes"" TEXT,
                    ""RejectionReason"" TEXT,
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""CreatedBy"" UUID,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""UpdatedBy"" UUID,
                    ""UpdatedAt"" TIMESTAMPTZ
                );

                CREATE TABLE IF NOT EXISTS ""purchaserequisitionlines"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""PurchaseRequisitionId"" UUID NOT NULL REFERENCES ""purchaserequisitions""(""Id"") ON DELETE CASCADE,
                    ""ProductId"" UUID NOT NULL,
                    ""Quantity"" NUMERIC(18, 2) NOT NULL,
                    ""EstimatedUnitPrice"" NUMERIC(18, 2) NOT NULL,
                    ""EstimatedTotalAmount"" NUMERIC(18, 2) NOT NULL,
                    ""UnitId"" UUID,
                    ""WarehouseId"" UUID,
                    ""Notes"" TEXT
                );

                -- Schema enhancements for Purchase Requisitions
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""RequestedBy"" UUID;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""RequisitionDate"" TIMESTAMPTZ;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""Priority"" VARCHAR(20) DEFAULT 'Medium';
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""ReferenceNumber"" VARCHAR(100);
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""RejectionReason"" TEXT;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""WarehouseId"" UUID;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""DepartmentId"" UUID;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""TotalQty"" NUMERIC(12, 2) DEFAULT 0;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" TIMESTAMPTZ;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""UpdatedBy"" UUID;

                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""WarehouseId"" UUID;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""Notes"" TEXT;

                -- Schema for Supplier Quotations
                CREATE TABLE IF NOT EXISTS ""supplierquotations"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""QuotationNumber"" VARCHAR(100) NOT NULL,
                    ""RequisitionId"" UUID,
                    ""SupplierId"" UUID NOT NULL,
                    ""QuotationDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""ValidUntil"" DATE,
                    ""Currency"" VARCHAR(10) DEFAULT 'BDT',
                    ""PaymentTerms"" VARCHAR(255),
                    ""DeliveryTerms"" VARCHAR(255),
                    ""DeliveryLocation"" VARCHAR(500),
                    ""LeadTimeDays"" INT DEFAULT 7,
                    ""SubTotal"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                    ""ShippingCharges"" NUMERIC(18, 2) DEFAULT 0,
                    ""FreightCharges"" NUMERIC(18, 2) DEFAULT 0,
                    ""TaxAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                    ""OtherCharges"" NUMERIC(18, 2) DEFAULT 0,
                    ""GrandTotal"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                    ""TotalQty"" NUMERIC(12, 2) DEFAULT 0,
                    ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Pending',
                    ""Notes"" TEXT,
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""CreatedBy"" UUID,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""UpdatedBy"" UUID,
                    ""UpdatedAt"" TIMESTAMPTZ
                );

                CREATE TABLE IF NOT EXISTS ""supplierquotationitems"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""QuotationId"" UUID NOT NULL REFERENCES ""supplierquotations""(""Id"") ON DELETE CASCADE,
                    ""ProductId"" UUID NOT NULL,
                    ""Quantity"" NUMERIC(18, 2) NOT NULL,
                    ""UnitPrice"" NUMERIC(18, 2) NOT NULL,
                    ""DiscountRate"" NUMERIC(5, 2) DEFAULT 0,
                    ""DiscountAmount"" NUMERIC(18, 2) DEFAULT 0,
                    ""TaxRate"" NUMERIC(5, 2) DEFAULT 0,
                    ""TaxAmount"" NUMERIC(18, 2) DEFAULT 0,
                    ""TotalPrice"" NUMERIC(18, 2) NOT NULL,
                    ""Remarks"" TEXT,
                    ""UnitId"" UUID
                );

                -- Schema enhancements for Supplier Quotations
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""Currency"" VARCHAR(10) DEFAULT 'BDT';
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""PaymentTerms"" VARCHAR(255);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryTerms"" VARCHAR(255);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryLocation"" VARCHAR(500);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""LeadTimeDays"" INT DEFAULT 7;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ShippingCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""FreightCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""OtherCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""TotalQty"" NUMERIC(12, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" TIMESTAMPTZ;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""UpdatedBy"" UUID;

                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""DiscountRate"" NUMERIC(5, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""DiscountAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""TaxRate"" NUMERIC(5, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""TaxAmount"" NUMERIC(18, 2) DEFAULT 0;

                -- Direct Purchases Table (Purchase Invoices)
                CREATE TABLE IF NOT EXISTS ""purchases"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""BranchId"" UUID,
                    ""WarehouseId"" UUID,
                    ""SupplierId"" UUID NOT NULL,
                    ""InvoiceNo"" VARCHAR(100) NOT NULL,
                    ""PurchaseDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""SubTotal"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""TotalDiscount"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""TotalTax"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""ShippingCost"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""GrandTotal"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""TotalQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""PurchaseStatus"" VARCHAR(50) NOT NULL DEFAULT 'pending',
                    ""PaymentStatus"" VARCHAR(50) NOT NULL DEFAULT 'unpaid',
                    ""PaidAmount"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""DueAmount"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""Notes"" TEXT,
                    ""DocumentUrl"" TEXT,
                    ""CreatedBy"" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000',
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""UpdatedAt"" TIMESTAMPTZ,
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""DeletedAt"" TIMESTAMPTZ,
                    ""DeletedBy"" UUID
                );

                CREATE UNIQUE INDEX IF NOT EXISTS ""idx_purchases_tenant_invoice"" ON ""purchases"" (""TenantId"", ""InvoiceNo"") WHERE (""IsDeleted"" = FALSE);

                -- Purchase Items Table
                CREATE TABLE IF NOT EXISTS ""purchaseitems"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""PurchaseId"" UUID NOT NULL REFERENCES ""purchases""(""Id"") ON DELETE CASCADE,
                    ""WarehouseId"" UUID,
                    ""ProductId"" UUID NOT NULL,
                    ""ProductVariantId"" UUID,
                    ""Quantity"" DECIMAL(12, 3) NOT NULL DEFAULT 1,
                    ""UnitCost"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""UnitId"" UUID,
                    ""DiscountType"" VARCHAR(20) DEFAULT 'percentage',
                    ""DiscountValue"" DECIMAL(12, 2) DEFAULT 0,
                    ""TotalDiscount"" DECIMAL(12, 2) DEFAULT 0,
                    ""TaxType"" VARCHAR(20) DEFAULT 'percentage',
                    ""TaxValue"" DECIMAL(12, 2) DEFAULT 0,
                    ""TotalTax"" DECIMAL(12, 2) DEFAULT 0,
                    ""Total"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""BatchNumber"" VARCHAR(100),
                    ""ExpiryDate"" DATE,
                    ""IsWarranty"" BOOLEAN DEFAULT FALSE,
                    ""WarrantyMonths"" INT DEFAULT 0,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                -- Purchase Payments Table
                CREATE TABLE IF NOT EXISTS ""purchasepayments"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""PurchaseId"" UUID NOT NULL REFERENCES ""purchases""(""Id"") ON DELETE CASCADE,
                    ""SupplierId"" UUID NOT NULL,
                    ""PaymentMethod"" VARCHAR(50) NOT NULL DEFAULT 'Cash',
                    ""PaymentDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""Amount"" DECIMAL(12, 2) NOT NULL,
                    ""ReferenceNo"" VARCHAR(100),
                    ""Note"" TEXT,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                -- Seed Additional Enterprise Suppliers
                INSERT INTO ""businesspartners"" (""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", ""Type"", ""Email"", ""Phone"", ""Address"", ""CreditLimit"", ""CreatedBy"")
                VALUES
                ('88888888-8888-8888-8888-888888888883', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'SUPP-002', 'HP Enterprise Solutions BD', 2, 'support@hp-bangladesh.com', '+8801711223399', 'Gulshan-1, Dhaka', 3000000.00, '33333333-3333-3333-3333-333333333333'),
                ('88888888-8888-8888-8888-888888888884', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'SUPP-003', 'Universal Tech Importers Ltd', 2, 'procurement@universaltech.com.bd', '+8801911445566', 'Motijheel C/A, Dhaka', 1500000.00, '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Purchases (Direct Invoices)
                INSERT INTO ""purchases"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                    ""InvoiceNo"", ""PurchaseDate"", ""SubTotal"", ""TotalDiscount"", ""TotalTax"",
                    ""ShippingCost"", ""GrandTotal"", ""TotalQty"", ""PurchaseStatus"", ""PaymentStatus"",
                    ""PaidAmount"", ""DueAmount"", ""Notes"", ""CreatedBy""
                )
                VALUES
                (
                    '33334444-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '88888888-8888-8888-8888-888888888882',
                    'PUR-2026-0001', CURRENT_TIMESTAMP - INTERVAL '3 days', 420000.00, 10000.00, 15000.00, 0.00, 425000.00, 5, 'completed', 'paid',
                    425000.00, 0.00, 'Procurement of Dell PowerEdge Enterprise Servers for Central DC.', '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '33334444-1111-2222-3333-444444444442', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '88888888-8888-8888-8888-888888888883',
                    'PUR-2026-0002', CURRENT_TIMESTAMP - INTERVAL '1 day', 270000.00, 5000.00, 10000.00, 0.00, 275000.00, 10, 'received', 'partial',
                    150000.00, 125000.00, 'HP ProDesk Mini Workstations shipment received at Central Depot.', '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '33334444-1111-2222-3333-444444444443', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999992', '88888888-8888-8888-8888-888888888884',
                    'PUR-2026-0003', CURRENT_TIMESTAMP, 85000.00, 0.00, 0.00, 0.00, 85000.00, 20, 'pending', 'unpaid',
                    0.00, 85000.00, 'Cisco Gigabit Managed Network Switches pending delivery verification.', '33333333-3333-3333-3333-333333333333'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Purchase Items
                INSERT INTO ""purchaseitems"" (
                    ""Id"", ""TenantId"", ""PurchaseId"", ""WarehouseId"", ""ProductId"",
                    ""Quantity"", ""UnitCost"", ""TotalDiscount"", ""TotalTax"", ""Total"", ""BatchNumber""
                )
                VALUES
                (
                    '22223333-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001',
                    '33334444-1111-2222-3333-444444444441', '99999999-9999-9999-9999-999999999991',
                    '11112222-1111-1111-1111-111111111111', 5, 84000.00, 10000.00, 15000.00, 425000.00, 'BATCH-DELL-2026-01'
                ),
                (
                    '22223333-1111-2222-3333-444444444442', '00000000-0000-0000-0000-000000000001',
                    '33334444-1111-2222-3333-444444444442', '99999999-9999-9999-9999-999999999991',
                    '11112222-1111-1111-1111-111111111111', 10, 27000.00, 5000.00, 10000.00, 275000.00, 'BATCH-HP-2026-04'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Purchase Payments
                INSERT INTO ""purchasepayments"" (
                    ""Id"", ""TenantId"", ""PurchaseId"", ""SupplierId"", ""PaymentMethod"",
                    ""Amount"", ""ReferenceNo"", ""Note""
                )
                VALUES
                (
                    '11112222-3333-4444-5555-666677778881', '00000000-0000-0000-0000-000000000001',
                    '33334444-1111-2222-3333-444444444441', '88888888-8888-8888-8888-888888888882',
                    'Bank Transfer', 425000.00, 'EFTN-TRX-99881122', 'Full settlement via City Bank Corporate Account.'
                ),
                (
                    '11112222-3333-4444-5555-666677778882', '00000000-0000-0000-0000-000000000001',
                    '33334444-1111-2222-3333-444444444442', '88888888-8888-8888-8888-888888888883',
                    'Cheque', 150000.00, 'CHQ-889021', 'Advance payment against partial delivery.'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Enterprise Budgets
                INSERT INTO ""budgets"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Code"", ""Name"", ""FiscalYear"", ""PeriodType"", ""Department"", ""CostCenterCode"", ""TotalAllocated"", ""TotalUtilized"", ""Status"", ""CreatedBy"")
                VALUES
                ('55555555-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'OPEX-IT-2026', 'IT Infrastructure & Cloud Services', '2026-2027', 'Annual', 'Information Technology', 'CC-IT-01', 5000000.00, 1850000.00, 'Approved', '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Enterprise Sales Orders
                INSERT INTO ""salesorders"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""CustomerId"", ""OrderNumber"", ""OrderDate"", ""DeliveryDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status"", ""CreatedBy"")
                VALUES 
                ('12345678-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '88888888-8888-8888-8888-888888888881', 'SO-2026-001', CURRENT_DATE, CURRENT_DATE + 3, 230000.00, 11500.00, 241500.00, 'Confirmed', '33333333-3333-3333-3333-333333333333'),
                ('12345678-1111-2222-3333-444444444442', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '88888888-8888-8888-8888-888888888881', 'SO-2026-002', CURRENT_DATE - 1, CURRENT_DATE + 5, 55500.00, 2775.00, 58275.00, 'Delivered', '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Purchase Orders
                INSERT INTO ""purchaseorders"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SupplierId"", ""PoNumber"", ""OrderDate"", ""ExpectedDeliveryDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status"", ""CreatedBy"")
                VALUES 
                ('87654321-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '88888888-8888-8888-8888-888888888882', 'PO-2026-001', CURRENT_DATE, CURRENT_DATE + 7, 425000.00, 21250.00, 446250.00, 'Approved', '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Purchase Requisitions
                INSERT INTO ""purchaserequisitions"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""PrNumber"", ""Department"",
                    ""RequiredDate"", ""Priority"", ""ReferenceNumber"", ""Status"", ""TotalEstimatedCost"",
                    ""TotalQty"", ""Notes"", ""CreatedBy""
                ) VALUES 
                (
                    '77771111-2222-3333-4444-555566667771', '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
                    'PR-202611-001', 'Information Technology', CURRENT_DATE + 5, 'High', 'IT-REQ-9921',
                    'Approved', 180000.00, 4.00, 'Hardware equipment upgrade for Software Engineering Labs.',
                    '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '77771111-2222-3333-4444-555566667772', '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
                    'PR-202611-002', 'Operations & Logistics', CURRENT_DATE + 3, 'Urgent', 'OPS-BAR-1002',
                    'Pending', 95000.00, 10.00, 'Thermal barcode scanners & label printers for central warehouse.',
                    '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '77771111-2222-3333-4444-555566667773', '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
                    'PR-202611-003', 'Human Resources', CURRENT_DATE + 14, 'Medium', 'HR-OFF-4411',
                    'Draft', 45000.00, 5.00, 'Ergonomic office workstation chairs and standing desk accessories.',
                    '33333333-3333-3333-3333-333333333333'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Purchase Requisition Lines
                INSERT INTO ""purchaserequisitionlines"" (
                    ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""Quantity"",
                    ""EstimatedUnitPrice"", ""EstimatedTotalAmount"", ""Notes""
                ) VALUES
                (
                    '88881111-2222-3333-4444-555566667771', '77771111-2222-3333-4444-555566667771',
                    '77777777-7777-7777-7777-777777777771', 2, 90000.00, 180000.00, 'Dell Precision Core-i7 Tower'
                ),
                (
                    '88881111-2222-3333-4444-555566667772', '77771111-2222-3333-4444-555566667772',
                    '77777777-7777-7777-7777-777777777771', 10, 9500.00, 95000.00, 'Handheld 2D Barcode Scanners'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Supplier Quotations
                INSERT INTO ""supplierquotations"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""RequisitionId"",
                    ""SupplierId"", ""QuotationDate"", ""ValidUntil"", ""Currency"", ""PaymentTerms"",
                    ""DeliveryTerms"", ""DeliveryLocation"", ""LeadTimeDays"", ""SubTotal"",
                    ""ShippingCharges"", ""TaxAmount"", ""GrandTotal"", ""Status"", ""Notes""
                ) VALUES
                (
                    '66661111-2222-3333-4444-555566667771', '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111', 'QT-202611-101', '77771111-2222-3333-4444-555566667771',
                    '88888888-8888-8888-8888-888888888882', CURRENT_TIMESTAMP, CURRENT_DATE + 30, 'BDT',
                    'Net 30 Days', 'FOB Factory Warehouse', 'Central Logistics Depot, Dhaka', 5,
                    170000.00, 1000.00, 8500.00, 179500.00, 'Selected', 'Official bid submitted by Global Dell Distribution.'
                ),
                (
                    '66661111-2222-3333-4444-555566667772', '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111', 'QT-202611-102', '77771111-2222-3333-4444-555566667771',
                    '88888888-8888-8888-8888-888888888883', CURRENT_TIMESTAMP, CURRENT_DATE + 20, 'BDT',
                    '50% Advance, 50% on Delivery', 'Ex-Warehouse Gulshan', 'Gulshan Branch, Dhaka', 7,
                    175000.00, 1500.00, 8750.00, 185250.00, 'UnderReview', 'Alternative corporate workstation proposal.'
                ),
                (
                    '66661111-2222-3333-4444-555566667773', '00000000-0000-0000-0000-000000000001',
                    '11111111-1111-1111-1111-111111111111', 'QT-202611-103', '77771111-2222-3333-4444-555566667772',
                    '88888888-8888-8888-8888-888888888884', CURRENT_TIMESTAMP, CURRENT_DATE + 15, 'BDT',
                    'Cash on Delivery', 'Door to Door Delivery', 'Central Logistics Depot, Dhaka', 3,
                    88000.00, 800.00, 4400.00, 93200.00, 'Pending', 'Competitive pricing for warehouse scanning gear.'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Supplier Quotation Items
                INSERT INTO ""supplierquotationitems"" (
                    ""Id"", ""QuotationId"", ""ProductId"", ""Quantity"", ""UnitPrice"",
                    ""DiscountRate"", ""DiscountAmount"", ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""Remarks""
                ) VALUES
                (
                    '55551111-2222-3333-4444-555566667771', '66661111-2222-3333-4444-555566667771',
                    '77777777-7777-7777-7777-777777777771', 2, 85000.00,
                    0, 0, 5, 8500.00, 178500.00, 'Model: Dell Precision 3660'
                ),
                (
                    '55551111-2222-3333-4444-555566667772', '66661111-2222-3333-4444-555566667772',
                    '77777777-7777-7777-7777-777777777771', 2, 87500.00,
                    0, 0, 5, 8750.00, 183750.00, 'Model: HP Z2 Mini Workstation'
                ),
                (
                    '55551111-2222-3333-4444-555566667773', '66661111-2222-3333-4444-555566667773',
                    '77777777-7777-7777-7777-777777777771', 10, 8800.00,
                    0, 0, 5, 4400.00, 92400.00, 'Zebra Wireless Barcode Scanners'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Delivery Orders
                INSERT INTO ""deliveryorders"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SalesOrderId"", ""DoNumber"", ""DispatchDate"", ""Carrier"", ""TrackingNumber"", ""Status"", ""CreatedBy"")
                VALUES 
                ('55554444-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '12345678-1111-2222-3333-444444444441', 'DC-2026-0089', CURRENT_TIMESTAMP, 'Apex Courier Services', 'TRK-990124', 'Dispatched', '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real CRM Leads
                INSERT INTO ""crmleads"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Name"", ""CompanyName"", ""Email"", ""Phone"", ""Source"", ""Status"", ""EstimatedValue"", ""CreatedBy"")
                VALUES 
                ('99998888-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'Rahim Chowdhury', 'Meghna Logistics Ltd', 'rahim@meghnagroup.com', '+8801911223344', 'Website Referral', 'Qualified', 1500000.00, '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Warehouses
                INSERT INTO ""warehouses"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Code"", ""Name"", ""Address"", ""IsActive"", ""CreatedBy"")
                VALUES
                ('99999999-9999-9999-9999-999999999991', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'WH-CENTRAL', 'Central Logistics Depot', 'Tejgaon I/A, Dhaka', TRUE, '33333333-3333-3333-3333-333333333333'),
                ('99999999-9999-9999-9999-999999999992', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'WH-PORT', 'Chittagong Port Terminal Warehouse', 'Agrabad C/A, Chittagong', TRUE, '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Fixed Assets
                INSERT INTO ""fixedassets"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""AssetTag"", ""Name"", ""PurchaseDate"", ""PurchaseCost"", ""SalvageValue"", ""UsefulLifeMonths"", ""DepreciationMethod"", ""AccumulatedDepreciation"", ""BookValue"", ""AssetAccountId"", ""DepreciationExpenseAccountId"", ""AccumulatedDepreciationAccountId"", ""Status"")
                VALUES
                ('77777777-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'FA-VAN-01', 'Toyota HiAce Logistics Van (White)', CURRENT_DATE - 365, 2400000.00, 400000.00, 60, 'StraightLine', 400000.00, 2000000.00, '44444444-4444-4444-4444-444444444446', '44444444-4444-4444-4444-444444444448', '44444444-4444-4444-4444-444444444446', 'Active'),
                ('77777777-1111-2222-3333-444444444442', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'FA-SRV-02', 'Dell PowerEdge R750 Enterprise Server', CURRENT_DATE - 180, 1200000.00, 200000.00, 36, 'StraightLine', 200000.00, 1000000.00, '44444444-4444-4444-4444-444444444446', '44444444-4444-4444-4444-444444444448', '44444444-4444-4444-4444-444444444446', 'Active')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real General Ledger Journal Vouchers
                INSERT INTO ""journalentries"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""EntryNumber"", ""EntryDate"", ""Reference"", ""Description"", ""IsPosted"", ""PostedAt"", ""CreatedBy"")
                VALUES
                ('66666666-1111-2222-3333-444444444441', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'JV-2026-0001', CURRENT_DATE, 'REF-OPENING-01', 'Initial Capital Investment & Bank Deposit', TRUE, CURRENT_TIMESTAMP, '33333333-3333-3333-3333-333333333333')
                ON CONFLICT (""Id"") DO NOTHING;

                INSERT INTO ""journallines"" (""Id"", ""JournalEntryId"", ""AccountId"", ""Debit"", ""Credit"", ""Memo"")
                VALUES
                ('66666666-1111-2222-3333-555555555551', '66666666-1111-2222-3333-444444444441', '44444444-4444-4444-4444-444444444442', 2500000.00, 0.00, 'Bank Account Debit Deposit'),
                ('66666666-1111-2222-3333-555555555552', '66666666-1111-2222-3333-444444444441', '44444444-4444-4444-4444-444444444445', 0.00, 2500000.00, 'Share Capital Credit')
                ON CONFLICT (""Id"") DO NOTHING;
            ");

            // Ensure Super Admin & Demo users have known credentials and phone numbers
            var adminHash = BCrypt.Net.BCrypt.HashPassword("Admin@123456");
            var financeHash = BCrypt.Net.BCrypt.HashPassword("Finance@123456");
            var salesHash = BCrypt.Net.BCrypt.HashPassword("Sales@123456");
            var hrHash = BCrypt.Net.BCrypt.HashPassword("Hr@123456");

            await connection.ExecuteAsync(@"
                -- 1. Super Admin (admin@erp.com)
                INSERT INTO ""users"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", ""PhoneNumber"", ""PasswordHash"", ""FirstName"", ""LastName"", ""Role"", ""CreatedBy"")
                VALUES ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'admin@erp.com', '+8801711000001', @adminHash, 'Super', 'Admin', 'Admin', '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO UPDATE 
                SET ""PasswordHash"" = @adminHash,
                    ""PhoneNumber"" = '+8801711000001';

                -- 2. Enterprise Admin Alias (admin@enterprise.erp)
                INSERT INTO ""users"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", ""PhoneNumber"", ""PasswordHash"", ""FirstName"", ""LastName"", ""Role"", ""CreatedBy"")
                VALUES ('33333333-3333-3333-3333-333333333334', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'admin@enterprise.erp', '+8801711000001', @adminHash, 'Enterprise', 'Executive', 'Admin', '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO UPDATE 
                SET ""PasswordHash"" = @adminHash,
                    ""PhoneNumber"" = '+8801711000001';

                -- 3. Finance Manager (finance.manager@enterprise.erp)
                INSERT INTO ""users"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", ""PhoneNumber"", ""PasswordHash"", ""FirstName"", ""LastName"", ""Role"", ""CreatedBy"")
                VALUES ('33333333-3333-3333-3333-333333333335', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'finance.manager@enterprise.erp', '+8801711000002', @financeHash, 'Tariq', 'Zaman', 'FinanceManager', '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO UPDATE 
                SET ""PasswordHash"" = @financeHash,
                    ""PhoneNumber"" = '+8801711000002';

                -- 4. Sales Director (sales.director@enterprise.erp)
                INSERT INTO ""users"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", ""PhoneNumber"", ""PasswordHash"", ""FirstName"", ""LastName"", ""Role"", ""CreatedBy"")
                VALUES ('33333333-3333-3333-3333-333333333336', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'sales.director@enterprise.erp', '+8801711000003', @salesHash, 'Nadia', 'Islam', 'SalesManager', '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO UPDATE 
                SET ""PasswordHash"" = @salesHash,
                    ""PhoneNumber"" = '+8801711000003';
            ", new { adminHash, financeHash, salesHash, hrHash });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to verify or initialize database schema.");
        }
    }

    private static string? FindSchemaSqlFile()
    {
        var dir = new DirectoryInfo(Directory.GetCurrentDirectory());
        while (dir != null)
        {
            var candidate = Path.Combine(dir.FullName, "infrastructure", "database", "schema.sql");
            if (File.Exists(candidate)) return candidate;

            var direct = Path.Combine(dir.FullName, "schema.sql");
            if (File.Exists(direct)) return direct;

            dir = dir.Parent;
        }
        return null;
    }
}
