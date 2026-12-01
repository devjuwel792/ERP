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
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""Currency"" VARCHAR(10) DEFAULT 'BDT';
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""CurrencyCode"" VARCHAR(10) DEFAULT 'BDT';
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""FiscalYearStart"" INT DEFAULT 7;
                ALTER TABLE ""companies"" ADD COLUMN IF NOT EXISTS ""FiscalYearEnd"" INT DEFAULT 6;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""BranchId"" UUID;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""Reason"" TEXT;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""WarehouseId"" UUID;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""CreatedBy"" UUID;
                ALTER TABLE ""stockitems"" ADD COLUMN IF NOT EXISTS ""CurrentStock"" NUMERIC(18,2) DEFAULT 0;
                ALTER TABLE ""stockitems"" ADD COLUMN IF NOT EXISTS ""AllocatedStock"" NUMERIC(18,2) DEFAULT 0;
                ALTER TABLE ""stockitems"" ADD COLUMN IF NOT EXISTS ""AvailableStock"" NUMERIC(18,2) DEFAULT 0;
                ALTER TABLE ""products"" ADD COLUMN IF NOT EXISTS ""IsSerialProduct"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""documentapprovals"" ADD COLUMN IF NOT EXISTS ""ActionDate"" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;
                ALTER TABLE ""documentapprovals"" ADD COLUMN IF NOT EXISTS ""DocumentNumber"" VARCHAR(100);
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""ProductVariantId"" UUID;
                ALTER TABLE ""rfqitems"" ADD COLUMN IF NOT EXISTS ""ProductVariantId"" UUID;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""ApprovalWorkflowId"" UUID;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""CurrentApprovalStep"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""TotalApprovalSteps"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""CurrentApproverRole"" VARCHAR(100);
                ALTER TABLE ""requestforquotations"" ADD COLUMN IF NOT EXISTS ""ApprovalWorkflowId"" UUID;
                ALTER TABLE ""requestforquotations"" ADD COLUMN IF NOT EXISTS ""CurrentApprovalStep"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""requestforquotations"" ADD COLUMN IF NOT EXISTS ""TotalApprovalSteps"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""requestforquotations"" ADD COLUMN IF NOT EXISTS ""CurrentApproverRole"" VARCHAR(100);
                ALTER TABLE ""requestforquotations"" ADD COLUMN IF NOT EXISTS ""RejectionReason"" TEXT;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""RfqId"" UUID;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""ProductVariantId"" UUID;
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""ApprovalWorkflowId"" UUID;
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""CurrentApprovalStep"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""TotalApprovalSteps"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""CurrentApproverRole"" VARCHAR(100);
                ALTER TABLE ""comparativestatements"" ADD COLUMN IF NOT EXISTS ""RejectionReason"" TEXT;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""RfqId"" UUID;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""CsId"" UUID;
                ALTER TABLE ""purchases"" ADD COLUMN IF NOT EXISTS ""PurchaseOrderId"" UUID;
                ALTER TABLE ""purchases"" ADD COLUMN IF NOT EXISTS ""GoodsReceivedNoteId"" UUID;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""ApprovalWorkflowId"" UUID;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""CurrentApprovalStep"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""TotalApprovalSteps"" INT NOT NULL DEFAULT 1;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""CurrentApproverRole"" VARCHAR(100);
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""RejectionReason"" TEXT;
                ALTER TABLE ""purchaseorderlines"" ADD COLUMN IF NOT EXISTS ""ProductVariantId"" UUID;

                -- Extended Supplier columns on businesspartners
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""ContactPerson"" VARCHAR(150);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""City"" VARCHAR(100);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""Country"" VARCHAR(100) DEFAULT 'Bangladesh';
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""AlternativePhone"" VARCHAR(50);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""Website"" VARCHAR(255);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""TaxIdentificationNumber"" VARCHAR(100);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""VATRegistrationNumber"" VARCHAR(100);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""RegistrationNumber"" VARCHAR(100);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""CurrencyCode"" VARCHAR(10) DEFAULT 'BDT';
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""BankName"" VARCHAR(150);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""BankAccountName"" VARCHAR(150);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""BankAccountNumber"" VARCHAR(100);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""BankBranch"" VARCHAR(150);
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""Status"" VARCHAR(50) DEFAULT 'Active';
                ALTER TABLE ""businesspartners"" ADD COLUMN IF NOT EXISTS ""IsVerified"" BOOLEAN DEFAULT TRUE;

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
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""RequisitionId"" UUID;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""DiscountAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""Notes"" TEXT;
                ALTER TABLE ""purchaseorders"" ADD COLUMN IF NOT EXISTS ""TermsAndConditions"" TEXT;

                ALTER TABLE ""purchaseorderlines"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
                ALTER TABLE ""purchaseorderlines"" ADD COLUMN IF NOT EXISTS ""DiscountAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00;
                ALTER TABLE ""purchaseorderlines"" ADD COLUMN IF NOT EXISTS ""TaxAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00;
                ALTER TABLE ""purchaseorderlines"" ADD COLUMN IF NOT EXISTS ""TaxPercent"" NUMERIC(5, 2) NOT NULL DEFAULT 0.00;
                ALTER TABLE ""purchaseorderlines"" ADD COLUMN IF NOT EXISTS ""Notes"" TEXT;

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
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""RequestType"" VARCHAR(50) DEFAULT 'Employee';
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""RequestedEntityId"" UUID;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""RequestedEntityName"" VARCHAR(255);
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""BuyerName"" VARCHAR(255);
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""BuyerOffice"" VARCHAR(255);
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""Method"" VARCHAR(50) DEFAULT 'Purchase Order Method';
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""Budget"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""ExpectedDate"" DATE;
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""InventoryType"" VARCHAR(100) DEFAULT 'Inventory Item';
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""Section"" VARCHAR(100);
                ALTER TABLE ""purchaserequisitions"" ADD COLUMN IF NOT EXISTS ""Office"" VARCHAR(100) DEFAULT 'MGM Head Office';

                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""WarehouseId"" UUID;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""Notes"" TEXT;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""CurrentStock"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""Shortage"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""Rate"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""Description"" TEXT;
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""Category"" VARCHAR(100);
                ALTER TABLE ""purchaserequisitionlines"" ADD COLUMN IF NOT EXISTS ""SubCategory"" VARCHAR(100);

                -- Schema for Request For Quotations (RFQ)
                CREATE TABLE IF NOT EXISTS ""requestforquotations"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""BranchId"" UUID,
                    ""RfqCode"" VARCHAR(100) NOT NULL,
                    ""RequisitionId"" UUID,
                    ""RfqType"" VARCHAR(50) DEFAULT 'Open Method',
                    ""RfqDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""ExpectedDate"" DATE,
                    ""TenderOpenDateTime"" TIMESTAMPTZ,
                    ""SubmissionDateTime"" TIMESTAMPTZ,
                    ""Urgency"" VARCHAR(50) DEFAULT 'Medium',
                    ""Currency"" VARCHAR(10) DEFAULT 'BDT',
                    ""MinimumSupplier"" INT DEFAULT 1,
                    ""ShippingAddress"" TEXT,
                    ""Purpose"" TEXT,
                    ""TermsAndConditions"" TEXT,
                    ""AcceptanceCriteria"" TEXT,
                    ""Status"" VARCHAR(50) NOT NULL DEFAULT 'Approved',
                    ""Office"" VARCHAR(100) DEFAULT 'MGM Head Office',
                    ""ItemType"" VARCHAR(100) DEFAULT 'Inventory Item',
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""CreatedBy"" UUID,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""UpdatedAt"" TIMESTAMPTZ
                );

                CREATE TABLE IF NOT EXISTS ""rfqitems"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""RfqId"" UUID NOT NULL REFERENCES ""requestforquotations""(""Id"") ON DELETE CASCADE,
                    ""ProductId"" UUID NOT NULL,
                    ""Quantity"" NUMERIC(18, 2) NOT NULL DEFAULT 1,
                    ""Uom"" VARCHAR(50) DEFAULT 'PCS',
                    ""Brand"" VARCHAR(100),
                    ""Specification"" TEXT,
                    ""Description"" TEXT
                );

                CREATE TABLE IF NOT EXISTS ""rfqsuppliers"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""RfqId"" UUID NOT NULL REFERENCES ""requestforquotations""(""Id"") ON DELETE CASCADE,
                    ""SupplierId"" UUID NOT NULL
                );

                -- Schema for Supplier Quotations
                CREATE TABLE IF NOT EXISTS ""supplierquotations"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""QuotationNumber"" VARCHAR(100) NOT NULL,
                    ""RfqId"" UUID,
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
                    ""Office"" VARCHAR(100) DEFAULT 'MGM Head Office',
                    ""ItemType"" VARCHAR(100) DEFAULT 'Inventory Item',
                    ""Urgency"" VARCHAR(50) DEFAULT 'Medium',
                    ""ExpectedReceiveDate"" DATE,
                    ""Attachments"" TEXT,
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
                    ""IsDiscountFixedTk"" BOOLEAN DEFAULT FALSE,
                    ""TaxRate"" NUMERIC(5, 2) DEFAULT 0,
                    ""TaxAmount"" NUMERIC(18, 2) DEFAULT 0,
                    ""TotalPrice"" NUMERIC(18, 2) NOT NULL,
                    ""NegotiatedRate"" NUMERIC(18, 2) DEFAULT 0,
                    ""NegotiatedTotal"" NUMERIC(18, 2) DEFAULT 0,
                    ""IsAwarded"" BOOLEAN DEFAULT FALSE,
                    ""Remarks"" TEXT,
                    ""UnitId"" UUID
                );

                -- Schema enhancements for Supplier Quotations
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""RfqId"" UUID;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""Currency"" VARCHAR(10) DEFAULT 'BDT';
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""PaymentTerms"" VARCHAR(255);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryTerms"" VARCHAR(255);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryLocation"" VARCHAR(500);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""LeadTimeDays"" INT DEFAULT 7;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ShippingCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""FreightCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""OtherCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""TotalQty"" NUMERIC(12, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""Status"" VARCHAR(30) DEFAULT 'Pending';
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""Office"" VARCHAR(100) DEFAULT 'MGM Head Office';
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ItemType"" VARCHAR(100) DEFAULT 'Inventory Item';
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""Urgency"" VARCHAR(50) DEFAULT 'Medium';
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ExpectedReceiveDate"" DATE;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""Attachments"" TEXT;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" TIMESTAMPTZ;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""UpdatedBy"" UUID;

                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""DiscountRate"" NUMERIC(5, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""DiscountAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""IsDiscountFixedTk"" BOOLEAN DEFAULT FALSE;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""TaxRate"" NUMERIC(5, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""TaxAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""NegotiatedRate"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""NegotiatedTotal"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""IsAwarded"" BOOLEAN DEFAULT FALSE;
                ALTER TABLE ""supplierquotationitems"" ADD COLUMN IF NOT EXISTS ""TotalPrice"" NUMERIC(18, 2) DEFAULT 0;

                -- RFQ Extensions
                ALTER TABLE ""rfqsuppliers"" ADD COLUMN IF NOT EXISTS ""ResponseStatus"" VARCHAR(50) DEFAULT 'Invited';
                ALTER TABLE ""rfqsuppliers"" ADD COLUMN IF NOT EXISTS ""InvitationDate"" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;
                ALTER TABLE ""rfqsuppliers"" ADD COLUMN IF NOT EXISTS ""ResponseDate"" TIMESTAMPTZ;
                ALTER TABLE ""rfqsuppliers"" ADD COLUMN IF NOT EXISTS ""Remarks"" TEXT;
                ALTER TABLE ""rfqitems"" ADD COLUMN IF NOT EXISTS ""RequiredQuantity"" NUMERIC(18, 4) DEFAULT 1;
                ALTER TABLE ""rfqitems"" ADD COLUMN IF NOT EXISTS ""TechnicalSpecification"" TEXT;
                ALTER TABLE ""rfqitems"" ADD COLUMN IF NOT EXISTS ""Remarks"" TEXT;

                -- Supplier Quotation Extensions
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""QuotationNumber"" VARCHAR(100);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""SupplierReferenceNumber"" VARCHAR(100);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ValidUntil"" TIMESTAMPTZ;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""PaymentTerms"" VARCHAR(150);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryTerms"" VARCHAR(150);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryLocation"" VARCHAR(255);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""WarrantyTerms"" VARCHAR(150);
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ExchangeRate"" NUMERIC(18, 4) DEFAULT 1.0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DiscountAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""VATAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""TaxAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""ShippingCost"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""OtherCharges"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""GrandTotal"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""supplierquotations"" ADD COLUMN IF NOT EXISTS ""DeliveryDays"" INT DEFAULT 7;

                -- Schema for Comparative Statements (CS)
                CREATE TABLE IF NOT EXISTS ""comparativestatements"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""RfqId"" UUID NOT NULL,
                    ""CsNumber"" VARCHAR(100) NOT NULL,
                    ""Status"" VARCHAR(50) NOT NULL DEFAULT 'Pending',
                    ""ReviewComment"" TEXT,
                    ""ApprovedBy"" UUID,
                    ""ApprovedAt"" TIMESTAMPTZ,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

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

                -- Goods Received Notes (GRN) Table
                CREATE TABLE IF NOT EXISTS ""goodsreceivednotes"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""BranchId"" UUID NOT NULL,
                    ""WarehouseId"" UUID NOT NULL,
                    ""SupplierId"" UUID,
                    ""PurchaseOrderId"" UUID,
                    ""GrnNumber"" VARCHAR(50) NOT NULL,
                    ""ChallanNumber"" VARCHAR(100),
                    ""SupplierInvoiceNo"" VARCHAR(100),
                    ""ReceivedDate"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""ReceivedBy"" UUID NOT NULL,
                    ""ReceivedByName"" VARCHAR(150),
                    ""TotalReceivedQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""TotalAcceptedQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""TotalRejectedQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""InspectionStatus"" VARCHAR(50) NOT NULL DEFAULT 'Passed',
                    ""Status"" VARCHAR(50) NOT NULL DEFAULT 'Completed',
                    ""Notes"" TEXT,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE
                );

                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""SupplierId"" UUID;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""SupplierInvoiceNo"" VARCHAR(100);
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""ReceivedByName"" VARCHAR(150);
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""TotalReceivedQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""TotalAcceptedQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""TotalRejectedQty"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""InspectionStatus"" VARCHAR(50) NOT NULL DEFAULT 'Passed';
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""Notes"" TEXT;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

                -- Standard Document Approvals Audit History
                CREATE TABLE IF NOT EXISTS ""documentapprovals"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""DocumentType"" VARCHAR(50) NOT NULL,
                    ""DocumentId"" UUID NOT NULL,
                    ""DocumentNumber"" VARCHAR(100) NOT NULL,
                    ""Action"" VARCHAR(30) NOT NULL,
                    ""ActionBy"" UUID NOT NULL,
                    ""ActionByName"" VARCHAR(150),
                    ""ActionAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""Comments"" TEXT,
                    ""PreviousStatus"" VARCHAR(30),
                    ""NewStatus"" VARCHAR(30)
                );

                -- GRN Line Items
                CREATE TABLE IF NOT EXISTS ""goodsreceivednotelines"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""GoodsReceivedNoteId"" UUID NOT NULL REFERENCES ""goodsreceivednotes""(""Id"") ON DELETE CASCADE,
                    ""PurchaseOrderItemId"" UUID,
                    ""ProductId"" UUID NOT NULL,
                    ""OrderedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""DeliveredQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""AcceptedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""RejectedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""DamagedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""UnitCost"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""BatchNumber"" VARCHAR(100),
                    ""LotNumber"" VARCHAR(100),
                    ""ManufacturingDate"" DATE,
                    ""ExpiryDate"" DATE,
                    ""StorageLocation"" VARCHAR(100),
                    ""Remarks"" TEXT,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""PurchaseOrderItemId"" UUID;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""OrderedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""ReceivedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""AcceptedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""RejectedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""DeliveredQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""DamagedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""UnitCost"" DECIMAL(12, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""BatchNumber"" VARCHAR(100);
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""LotNumber"" VARCHAR(100);
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""ManufacturingDate"" DATE;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""ExpiryDate"" DATE;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""StorageLocation"" VARCHAR(100);
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""TenantId"" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001';
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""StorageLocationId"" UUID;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""InspectionStatus"" VARCHAR(50) DEFAULT 'Passed';
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""ProductVariantId"" UUID;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""UnitId"" UUID;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""UnitName"" VARCHAR(50);
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""DiscountType"" VARCHAR(20) DEFAULT 'percentage';
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""DiscountValue"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""TaxType"" VARCHAR(20) DEFAULT 'percentage';
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""TaxValue"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""IsTaxInclusive"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""LineTotal"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""IsWarranty"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""WarrantyPeriodMonths"" INT NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""WarrantyStartDate"" DATE;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""WarrantyEndDate"" DATE;
                ALTER TABLE ""goodsreceivednotelines"" ADD COLUMN IF NOT EXISTS ""SerialNumbersJson"" TEXT;

                ALTER TABLE ""goodsreceivednotes"" ALTER COLUMN ""PurchaseOrderId"" DROP NOT NULL;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""SubTotal"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""DiscountType"" VARCHAR(20) DEFAULT 'percentage';
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""DiscountValue"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""TotalDiscount"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""TotalTax"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""GrandTotal"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""PaidAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""DueAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0;
                ALTER TABLE ""goodsreceivednotes"" ADD COLUMN IF NOT EXISTS ""PaymentStatus"" VARCHAR(30) DEFAULT 'due';

                -- Product Serial Numbers Tracking Table
                CREATE TABLE IF NOT EXISTS ""productserialnumbers"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""ProductId"" UUID NOT NULL,
                    ""ProductVariantId"" UUID,
                    ""WarehouseId"" UUID,
                    ""GoodsReceivedNoteId"" UUID,
                    ""GoodsReceivedNoteLineId"" UUID,
                    ""SerialNumber"" VARCHAR(150) NOT NULL,
                    ""BatchNumber"" VARCHAR(100),
                    ""ExpiryDate"" DATE,
                    ""IsWarranty"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""WarrantyPeriodMonths"" INT NOT NULL DEFAULT 0,
                    ""WarrantyStartDate"" DATE,
                    ""WarrantyEndDate"" DATE,
                    ""Status"" VARCHAR(30) NOT NULL DEFAULT 'InStock',
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE UNIQUE INDEX IF NOT EXISTS ""UX_productserialnumbers_tenant_serial""
                    ON ""productserialnumbers"" (""TenantId"", ""SerialNumber"");

                -- Storage Locations / Bins Table
                CREATE TABLE IF NOT EXISTS ""storagelocations"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
                    ""WarehouseId"" UUID NOT NULL,
                    ""Code"" VARCHAR(60) NOT NULL,
                    ""Name"" VARCHAR(150) NOT NULL,
                    ""Zone"" VARCHAR(100),
                    ""Aisle"" VARCHAR(50),
                    ""Rack"" VARCHAR(50),
                    ""Bin"" VARCHAR(50),
                    ""Capacity"" NUMERIC(12, 2) NOT NULL DEFAULT 0,
                    ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE,
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""UpdatedAt"" TIMESTAMPTZ
                );

                INSERT INTO ""storagelocations"" (""Id"", ""TenantId"", ""WarehouseId"", ""Code"", ""Name"", ""Zone"", ""Aisle"", ""Rack"", ""Bin"", ""Capacity"", ""IsActive"")
                SELECT 'b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999991', 'BIN-A01', 'Rack A - Bin 01', 'General Zone', 'A1', 'Rack A', 'Bin 01', 500, TRUE
                WHERE NOT EXISTS (SELECT 1 FROM ""storagelocations"" LIMIT 1);
                INSERT INTO ""storagelocations"" (""Id"", ""TenantId"", ""WarehouseId"", ""Code"", ""Name"", ""Zone"", ""Aisle"", ""Rack"", ""Bin"", ""Capacity"", ""IsActive"")
                SELECT 'b1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999991', 'BIN-A02', 'Rack A - Bin 02', 'General Zone', 'A1', 'Rack A', 'Bin 02', 500, TRUE
                WHERE NOT EXISTS (SELECT 1 FROM ""storagelocations"" WHERE ""Code"" = 'BIN-A02');
                INSERT INTO ""storagelocations"" (""Id"", ""TenantId"", ""WarehouseId"", ""Code"", ""Name"", ""Zone"", ""Aisle"", ""Rack"", ""Bin"", ""Capacity"", ""IsActive"")
                SELECT 'b1000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999991', 'BIN-E01', 'Electronics Bay - Shelf 01', 'Electronics Zone', 'E1', 'Rack E', 'Shelf 01', 250, TRUE
                WHERE NOT EXISTS (SELECT 1 FROM ""storagelocations"" WHERE ""Code"" = 'BIN-E01');
                INSERT INTO ""storagelocations"" (""Id"", ""TenantId"", ""WarehouseId"", ""Code"", ""Name"", ""Zone"", ""Aisle"", ""Rack"", ""Bin"", ""Capacity"", ""IsActive"")
                SELECT 'b1000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999991', 'BIN-B01', 'Bulk Storage - Floor 01', 'Bulk Zone', 'B1', 'Floor', 'Bay 01', 2000, TRUE
                WHERE NOT EXISTS (SELECT 1 FROM ""storagelocations"" WHERE ""Code"" = 'BIN-B01');

                -- Purchase Returns Table
                CREATE TABLE IF NOT EXISTS ""purchasereturns"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""ReturnNumber"" VARCHAR(100) NOT NULL,
                    ""PurchaseOrderId"" UUID,
                    ""SupplierId"" UUID NOT NULL,
                    ""ReturnType"" VARCHAR(50) NOT NULL DEFAULT 'refund',
                    ""TotalAmount"" NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
                    ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Draft',
                    ""ApprovalStatus"" VARCHAR(30) NOT NULL DEFAULT 'Draft',
                    ""ApprovedBy"" UUID,
                    ""RejectionReason"" TEXT,
                    ""Notes"" TEXT,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE
                );

                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""BranchId"" UUID;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""WarehouseId"" UUID;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""ReturnDate"" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""Reason"" TEXT;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""CreatedBy"" UUID;
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""ReferenceNumber"" VARCHAR(100);
                ALTER TABLE ""purchasereturns"" ADD COLUMN IF NOT EXISTS ""DebitNoteNumber"" VARCHAR(100);

                -- Three-Way Matching Audit Table
                CREATE TABLE IF NOT EXISTS ""purchasebillmatches"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""PurchaseOrderId"" UUID NOT NULL,
                    ""GoodsReceivedNoteId"" UUID,
                    ""PurchaseBillId"" UUID NOT NULL,
                    ""MatchStatus"" VARCHAR(50) NOT NULL DEFAULT 'Matched',
                    ""PoQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""GrnQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""InvoicedQuantity"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""PoUnitCost"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""InvoicedUnitCost"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""PoTotalAmount"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""InvoicedTotalAmount"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""VarianceAmount"" DECIMAL(12, 2) NOT NULL DEFAULT 0,
                    ""ToleranceAllowed"" DECIMAL(5, 2) NOT NULL DEFAULT 5.00,
                    ""IsVarianceApproved"" BOOLEAN NOT NULL DEFAULT FALSE,
                    ""ApprovedBy"" UUID,
                    ""ApprovedAt"" TIMESTAMPTZ,
                    ""AuditNotes"" TEXT,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                -- Advanced Configurable Approval Workflows
                CREATE TABLE IF NOT EXISTS ""approvalworkflows"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""WorkflowName"" VARCHAR(150) NOT NULL,
                    ""WorkflowCode"" VARCHAR(50) NOT NULL,
                    ""TransactionType"" VARCHAR(50) NOT NULL,
                    ""ApprovalMode"" VARCHAR(30) NOT NULL DEFAULT 'Sequential',
                    ""MinAmount"" DECIMAL(18, 2) NOT NULL DEFAULT 0,
                    ""MaxAmount"" DECIMAL(18, 2) NOT NULL DEFAULT 999999999,
                    ""RequiredApprovals"" INT NOT NULL DEFAULT 1,
                    ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE,
                    ""CreatedBy"" UUID,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS ""approvalworkflowsteps"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""WorkflowId"" UUID NOT NULL REFERENCES ""approvalworkflows""(""Id"") ON DELETE CASCADE,
                    ""StepNumber"" INT NOT NULL,
                    ""StepName"" VARCHAR(150),
                    ""ApproverRole"" VARCHAR(50) NOT NULL,
                    ""ApproverUserId"" UUID,
                    ""TimeoutHours"" INT NOT NULL DEFAULT 48,
                    ""IsMandatory"" BOOLEAN NOT NULL DEFAULT TRUE,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""StepName"" VARCHAR(150);
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""ApproverRoleId"" UUID;
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""MinimumAmount"" NUMERIC(18, 2) DEFAULT 0;
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""MaximumAmount"" NUMERIC(18, 2) DEFAULT 999999999;
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""IsRequired"" BOOLEAN DEFAULT TRUE;
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""ApprovalMode"" VARCHAR(30) DEFAULT 'Sequential';
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""AllowDelegation"" BOOLEAN DEFAULT TRUE;
                ALTER TABLE ""approvalworkflowsteps"" ADD COLUMN IF NOT EXISTS ""EscalationAfterHours"" INT DEFAULT 24;

                CREATE TABLE IF NOT EXISTS ""approvaldelegations"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""OriginalApproverId"" UUID NOT NULL,
                    ""DelegateUserId"" UUID NOT NULL,
                    ""StartDate"" DATE NOT NULL,
                    ""EndDate"" DATE NOT NULL,
                    ""Reason"" TEXT,
                    ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Active',
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                -- Supplier Performance Evaluations
                CREATE TABLE IF NOT EXISTS ""supplierevaluations"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""SupplierId"" UUID NOT NULL REFERENCES ""businesspartners""(""Id""),
                    ""EvaluationPeriod"" VARCHAR(50) NOT NULL,
                    ""QualityScore"" DECIMAL(5, 2) NOT NULL DEFAULT 0,
                    ""DeliveryScore"" DECIMAL(5, 2) NOT NULL DEFAULT 0,
                    ""PricingScore"" DECIMAL(5, 2) NOT NULL DEFAULT 0,
                    ""ComplianceScore"" DECIMAL(5, 2) NOT NULL DEFAULT 0,
                    ""OverallRating"" DECIMAL(5, 2) NOT NULL DEFAULT 0,
                    ""Status"" VARCHAR(30) NOT NULL DEFAULT 'Active',
                    ""EvaluatorId"" UUID NOT NULL,
                    ""EvaluatorName"" VARCHAR(150),
                    ""Remarks"" TEXT,
                    ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                -- Import Procurement (Letters of Credit & Customs)
                CREATE TABLE IF NOT EXISTS ""importlcs"" (
                    ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    ""TenantId"" UUID NOT NULL,
                    ""CompanyId"" UUID NOT NULL,
                    ""LcNumber"" VARCHAR(100) NOT NULL,
                    ""BankName"" VARCHAR(150) NOT NULL,
                    ""SupplierId"" UUID NOT NULL REFERENCES ""businesspartners""(""Id""),
                    ""IssueDate"" DATE NOT NULL,
                    ""ExpiryDate"" DATE NOT NULL,
                    ""Amount"" DECIMAL(18, 2) NOT NULL,
                    ""Currency"" VARCHAR(10) NOT NULL DEFAULT 'USD',
                    ""Status"" VARCHAR(50) NOT NULL DEFAULT 'Open',
                    ""Notes"" TEXT,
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

                -- Seed Real Purchase Requisitions
                INSERT INTO ""purchaserequisitions"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""DepartmentId"", ""Department"",
                    ""WarehouseId"", ""PrNumber"", ""RequisitionDate"", ""RequiredDate"", ""Priority"",
                    ""ReferenceNumber"", ""Status"", ""TotalEstimatedCost"", ""TotalQty"", ""Notes"",
                    ""RequestType"", ""RequestedEntityName"", ""BuyerName"", ""BuyerOffice"", ""Method"", ""Budget"",
                    ""Office"", ""Section"", ""InventoryType"", ""RequestedBy"", ""CreatedBy""
                )
                VALUES
                (
                    '11112222-3333-4444-5555-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '33333333-1111-2222-3333-444444444441', 'Information Technology',
                    '99999999-9999-9999-9999-999999999991', 'PR-M-202611-001', CURRENT_DATE - 5, CURRENT_DATE + 10, 'High',
                    'PD-2026-IT-01', 'Approved', 1090000.00, 30, 'Workstations & Ergonomic Seating for new software engineers.',
                    'Department', 'Information Technology Department', 'Tariq Zaman', 'MGM Head Office', 'Purchase Order Method', 1200000.00,
                    'MGM Head Office', 'Software Engineering', 'Inventory Item', '33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '11112222-3333-4444-5555-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '33333333-1111-2222-3333-444444444442', 'Corporate Administration',
                    '99999999-9999-9999-9999-999999999991', 'PR-M-202611-002', CURRENT_DATE - 2, CURRENT_DATE + 15, 'Medium',
                    'PD-2026-ADM-04', 'Pending', 450000.00, 15, 'Executive Conference Room Furnishing.',
                    'Employee', 'Executive Suite Admin', 'Nadia Islam', 'MGM Head Office', 'Purchase Order Method', 500000.00,
                    'MGM Head Office', 'Administration', 'Inventory Item', '33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                INSERT INTO ""purchaserequisitionlines"" (
                    ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""Quantity"", ""EstimatedUnitPrice"",
                    ""EstimatedTotalAmount"", ""UnitId"", ""Notes"", ""CurrentStock"", ""Shortage"", ""Rate"", ""Description""
                )
                VALUES
                (
                    '11112222-3333-4444-5555-100000000001', '11112222-3333-4444-5555-000000000001',
                    '77777777-7777-7777-7777-777777777771', 10, 85000.00, 850000.00,
                    '66666666-6666-6666-6666-666666666661', 'High-end developer workstations', 2, 8, 85000.00, 'Dell Precision Core-i7 Workstation'
                ),
                (
                    '11112222-3333-4444-5555-100000000002', '11112222-3333-4444-5555-000000000001',
                    '77777777-7777-7777-7777-777777777772', 20, 12000.00, 240000.00,
                    '66666666-6666-6666-6666-666666666661', 'Ergonomic lumbar support chairs', 5, 15, 12000.00, 'Ergonomic Executive Mesh Chair'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Request For Quotations (RFQ)
                INSERT INTO ""requestforquotations"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""RfqCode"", ""RequisitionId"",
                    ""RfqType"", ""RfqDate"", ""ExpectedDate"", ""TenderOpenDateTime"", ""SubmissionDateTime"",
                    ""Urgency"", ""Currency"", ""MinimumSupplier"", ""ShippingAddress"", ""Purpose"",
                    ""TermsAndConditions"", ""AcceptanceCriteria"", ""Status"", ""Office"", ""ItemType"", ""CreatedBy""
                )
                VALUES
                (
                    '11112222-3333-4444-6666-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', 'RFQ-M-202611-001', '11112222-3333-4444-5555-000000000001',
                    'Open Method', CURRENT_DATE - 4, CURRENT_DATE + 8, NULL, NULL,
                    'High', 'BDT', 3, 'Tejgaon I/A, Central Logistics Depot, Dhaka', 'IT Hardware & Seating Procurement',
                    'Payment within 30 days of GRN inspection. 1-year on-site warranty mandatory.',
                    'Standard OEM specifications with brand verification certificate.', 'Approved', 'MGM Head Office', 'Inventory Item',
                    '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '11112222-3333-4444-6666-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', 'RFQ-M-202611-002', '11112222-3333-4444-5555-000000000002',
                    'Close Method', CURRENT_DATE - 1, CURRENT_DATE + 14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '10 days',
                    'Medium', 'BDT', 2, 'MGM Head Office, Gulshan-2, Dhaka', 'Executive Suite Renovation',
                    'Formal sealed tender with financial guarantee.',
                    'Compliance with ergonomic architecture standards.', 'Approved', 'MGM Head Office', 'Inventory Item',
                    '33333333-3333-3333-3333-333333333333'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                INSERT INTO ""rfqitems"" (""Id"", ""RfqId"", ""ProductId"", ""Quantity"", ""Uom"", ""Brand"", ""Specification"", ""Description"")
                VALUES
                (
                    '11112222-3333-4444-6666-100000000001', '11112222-3333-4444-6666-000000000001',
                    '77777777-7777-7777-7777-777777777771', 10, 'PCS', 'Dell', 'Intel Core-i7 13th Gen, 32GB RAM, 1TB NVMe', 'Dell Precision Core-i7 Workstation'
                ),
                (
                    '11112222-3333-4444-6666-100000000002', '11112222-3333-4444-6666-000000000001',
                    '77777777-7777-7777-7777-777777777772', 20, 'PCS', 'ErgoPro', 'Adjustable armrests, breathable mesh back', 'Ergonomic Executive Mesh Chair'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                INSERT INTO ""rfqsuppliers"" (""Id"", ""RfqId"", ""SupplierId"")
                VALUES
                ('11112222-3333-4444-6666-200000000001', '11112222-3333-4444-6666-000000000001', '88888888-8888-8888-8888-888888888882'),
                ('11112222-3333-4444-6666-200000000002', '11112222-3333-4444-6666-000000000001', '88888888-8888-8888-8888-888888888883'),
                ('11112222-3333-4444-6666-200000000003', '11112222-3333-4444-6666-000000000001', '88888888-8888-8888-8888-888888888884')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Real Supplier Quotations for RFQ-M-202611-001
                INSERT INTO ""supplierquotations"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""RfqId"", ""RequisitionId"",
                    ""SupplierId"", ""QuotationDate"", ""ValidUntil"", ""Currency"", ""PaymentTerms"",
                    ""DeliveryTerms"", ""DeliveryLocation"", ""LeadTimeDays"", ""SubTotal"",
                    ""ShippingCharges"", ""FreightCharges"", ""TaxAmount"", ""OtherCharges"",
                    ""GrandTotal"", ""TotalQty"", ""Status"", ""Notes"", ""Office"", ""ItemType"", ""Urgency"", ""CreatedBy""
                )
                VALUES
                (
                    '22223333-4444-5555-7777-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'QT-202611-001', '11112222-3333-4444-6666-000000000001', '11112222-3333-4444-5555-000000000001',
                    '88888888-8888-8888-8888-888888888882', CURRENT_DATE - 3, CURRENT_DATE + 20, 'BDT', 'Net 30 Days',
                    'FOB Warehouse', 'Central Logistics Depot, Tejgaon', 7, 1080000.00,
                    5000.00, 0.00, 54000.00, 0.00, 1139000.00, 30, 'UnderReview', 'Special corporate partnership discount included.',
                    'MGM Head Office', 'Inventory Item', 'High', '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '22223333-4444-5555-7777-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'QT-202611-002', '11112222-3333-4444-6666-000000000001', '11112222-3333-4444-5555-000000000001',
                    '88888888-8888-8888-8888-888888888883', CURRENT_DATE - 3, CURRENT_DATE + 25, 'BDT', 'Net 15 Days',
                    'Door Delivery', 'Central Logistics Depot, Tejgaon', 5, 1090000.00,
                    0.00, 0.00, 54500.00, 0.00, 1144500.00, 30, 'UnderReview', 'Fast track 5-day dispatch commitment.',
                    'MGM Head Office', 'Inventory Item', 'High', '33333333-3333-3333-3333-333333333333'
                ),
                (
                    '22223333-4444-5555-7777-000000000003', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'QT-202611-003', '11112222-3333-4444-6666-000000000001', '11112222-3333-4444-5555-000000000001',
                    '88888888-8888-8888-8888-888888888884', CURRENT_DATE - 2, CURRENT_DATE + 15, 'BDT', 'Advance 50%',
                    'Ex-Works', 'Central Logistics Depot, Tejgaon', 10, 1140000.00,
                    10000.00, 5000.00, 57000.00, 0.00, 1212000.00, 30, 'UnderReview', 'Import stock available ex-Chittagong port.',
                    'MGM Head Office', 'Inventory Item', 'High', '33333333-3333-3333-3333-333333333333'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                INSERT INTO ""supplierquotationitems"" (
                    ""Id"", ""QuotationId"", ""ProductId"", ""Quantity"", ""UnitPrice"",
                    ""DiscountRate"", ""DiscountAmount"", ""IsDiscountFixedTk"", ""TaxRate"", ""TaxAmount"", ""TotalPrice"",
                    ""NegotiatedRate"", ""NegotiatedTotal"", ""IsAwarded"", ""Remarks"", ""UnitId""
                )
                VALUES
                -- Supplier 1 (Global Dell BD)
                ('22223333-4444-5555-7777-100000000001', '22223333-4444-5555-7777-000000000001',
                 '77777777-7777-7777-7777-777777777771', 10, 83000.00, 2.0, 16600.00, FALSE, 5.0, 40670.00, 854070.00,
                 81000.00, 810000.00, TRUE, 'Lowest unit price on workstations', '66666666-6666-6666-6666-666666666661'),
                ('22223333-4444-5555-7777-100000000002', '22223333-4444-5555-7777-000000000001',
                 '77777777-7777-7777-7777-777777777772', 20, 12500.00, 0.0, 0.00, FALSE, 5.0, 12500.00, 262500.00,
                 12000.00, 240000.00, FALSE, 'Higher chair rate', '66666666-6666-6666-6666-666666666661'),

                -- Supplier 2 (HP Solutions BD)
                ('22223333-4444-5555-7777-200000000001', '22223333-4444-5555-7777-000000000002',
                 '77777777-7777-7777-7777-777777777771', 10, 86000.00, 5.0, 43000.00, FALSE, 5.0, 40850.00, 857850.00,
                 83000.00, 830000.00, FALSE, 'Slightly higher workstation rate', '66666666-6666-6666-6666-666666666661'),
                ('22223333-4444-5555-7777-200000000002', '22223333-4444-5555-7777-000000000002',
                 '77777777-7777-7777-7777-777777777772', 20, 11500.00, 3.0, 6900.00, FALSE, 5.0, 11155.00, 234255.00,
                 11000.00, 220000.00, TRUE, 'Best price on ergonomic chairs', '66666666-6666-6666-6666-666666666661'),

                -- Supplier 3 (Universal Tech)
                ('22223333-4444-5555-7777-300000000001', '22223333-4444-5555-7777-000000000003',
                 '77777777-7777-7777-7777-777777777771', 10, 88000.00, 0.0, 0.00, FALSE, 5.0, 44000.00, 924000.00,
                 85000.00, 850000.00, FALSE, 'Highest workstation rate', '66666666-6666-6666-6666-666666666661'),
                ('22223333-4444-5555-7777-300000000002', '22223333-4444-5555-7777-000000000003',
                 '77777777-7777-7777-7777-777777777772', 20, 13000.00, 5.0, 13000.00, FALSE, 5.0, 12350.00, 259350.00,
                 12500.00, 250000.00, FALSE, 'Highest chair rate', '66666666-6666-6666-6666-666666666661')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Advance Comparative Statement (CS) Record
                INSERT INTO ""comparativestatements"" (""Id"", ""TenantId"", ""CompanyId"", ""RfqId"", ""CsNumber"", ""Status"", ""ReviewComment"", ""ApprovedBy"", ""ApprovedAt"")
                VALUES
                (
                    '33334444-5555-6666-8888-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '11112222-3333-4444-6666-000000000001', 'CS-202611-001', 'Under Review',
                    'Competitive pricing received. Supplier Global Dell BD lowest on workstations, HP Solutions BD lowest on ergonomic chairs.',
                    '33333333-3333-3333-3333-333333333333', CURRENT_TIMESTAMP
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Goods Received Notes (GRN)
                INSERT INTO ""goodsreceivednotes"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"", ""PurchaseOrderId"",
                    ""GrnNumber"", ""ChallanNumber"", ""SupplierInvoiceNo"", ""ReceivedDate"", ""ReceivedBy"", ""ReceivedByName"",
                    ""TotalReceivedQty"", ""TotalAcceptedQty"", ""TotalRejectedQty"", ""InspectionStatus"", ""Status"", ""Notes""
                )
                VALUES
                (
                    '44445555-6666-7777-8888-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '88888888-8888-8888-8888-888888888882',
                    '87654321-1111-2222-3333-444444444441', 'GRN-2026-001', 'CHL-DELL-8821', 'INV-DELL-9001', CURRENT_TIMESTAMP - INTERVAL '2 days',
                    '33333333-3333-3333-3333-333333333333', 'Super Admin', 5, 5, 0, 'Passed', 'Completed',
                    'All 5 Dell Precision towers received in mint condition with OEM factory seals intact.'
                ),
                (
                    '44445555-6666-7777-8888-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '22222222-2222-2222-2222-222222222222', '99999999-9999-9999-9999-999999999991', '88888888-8888-8888-8888-888888888883',
                    '87654321-1111-2222-3333-444444444441', 'GRN-2026-002', 'CHL-HP-1029', 'INV-HP-3320', CURRENT_TIMESTAMP - INTERVAL '1 day',
                    '33333333-3333-3333-3333-333333333333', 'Super Admin', 10, 9, 1, 'PartialPass', 'PartiallyAccepted',
                    '10 units inspected; 1 unit rejected due to transit dent on front bezel. RMA replacement requested.'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Three-Way Matching Audit Records
                INSERT INTO ""purchasebillmatches"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""PurchaseOrderId"", ""GoodsReceivedNoteId"", ""PurchaseBillId"",
                    ""MatchStatus"", ""PoQuantity"", ""GrnQuantity"", ""InvoicedQuantity"", ""PoUnitCost"", ""InvoicedUnitCost"",
                    ""PoTotalAmount"", ""InvoicedTotalAmount"", ""VarianceAmount"", ""ToleranceAllowed"", ""IsVarianceApproved"", ""AuditNotes""
                )
                VALUES
                (
                    '55556666-7777-8888-9999-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '87654321-1111-2222-3333-444444444441', '44445555-6666-7777-8888-000000000001', '33334444-1111-2222-3333-444444444441',
                    'Matched', 5.00, 5.00, 5.00, 84000.00, 84000.00, 420000.00, 420000.00, 0.00, 5.00, TRUE,
                    'Perfect 3-way match across PO-2026-001, GRN-2026-001, and PUR-2026-0001.'
                ),
                (
                    '55556666-7777-8888-9999-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '87654321-1111-2222-3333-444444444441', '44445555-6666-7777-8888-000000000002', '33334444-1111-2222-3333-444444444442',
                    'PriceDiscrepancy', 10.00, 9.00, 10.00, 27000.00, 27500.00, 270000.00, 275000.00, 5000.00, 5.00, FALSE,
                    'Unit cost exceeds PO by ৳500/unit. Additional freight surcharge flagged for Finance review.'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Configurable Approval Workflows
                INSERT INTO ""approvalworkflows"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""WorkflowName"", ""WorkflowCode"", ""TransactionType"",
                    ""ApprovalMode"", ""MinAmount"", ""MaxAmount"", ""RequiredApprovals"", ""IsActive""
                )
                VALUES
                (
                    '66667777-8888-9999-0000-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'High-Value Requisition Hierarchy', 'WF-PR-HIGH', 'PurchaseRequisition',
                    'Sequential', 100000.00, 10000000.00, 3, TRUE
                ),
                (
                    '66667777-8888-9999-0000-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'Purchase Order Standard Release', 'WF-PO-STD', 'PurchaseOrder',
                    'Conditional', 50000.00, 5000000.00, 2, TRUE
                ),
                (
                    '66667777-8888-9999-0000-000000000003', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'RFQ Tender Multi-Tier Approval', 'WF-RFQ-DEFAULT', 'RequestForQuotation',
                    'Sequential', 0.00, 999999999.00, 3, TRUE
                ),
                (
                    '66667777-8888-9999-0000-000000000004', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'Comparative Statement Multi-Tier Approval', 'WF-CS-DEFAULT', 'ComparativeStatement',
                    'Sequential', 0.00, 999999999.00, 3, TRUE
                )
                ON CONFLICT (""Id"") DO NOTHING;

                INSERT INTO ""approvalworkflowsteps"" (
                    ""Id"", ""TenantId"", ""WorkflowId"", ""StepNumber"", ""ApproverRole"", ""TimeoutHours"", ""IsMandatory""
                )
                VALUES
                ('77778888-9999-0000-1111-000000000001', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000001', 1, 'DepartmentManager', 24, TRUE),
                ('77778888-9999-0000-1111-000000000002', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000001', 2, 'PurchaseManager', 48, TRUE),
                ('77778888-9999-0000-1111-000000000003', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000001', 3, 'FinanceDirector', 72, TRUE),
                ('77778888-9999-0000-1111-000000000004', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000003', 1, 'ProcurementOfficer', 24, TRUE),
                ('77778888-9999-0000-1111-000000000005', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000003', 2, 'PurchaseManager', 48, TRUE),
                ('77778888-9999-0000-1111-000000000006', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000003', 3, 'Admin', 72, TRUE),
                ('77778888-9999-0000-1111-000000000007', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000004', 1, 'ProcurementOfficer', 24, TRUE),
                ('77778888-9999-0000-1111-000000000008', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000004', 2, 'PurchaseManager', 48, TRUE),
                ('77778888-9999-0000-1111-000000000009', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000004', 3, 'Admin', 72, TRUE),
                ('77778888-9999-0000-1111-000000000010', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000002', 1, 'PurchaseManager', 24, TRUE),
                ('77778888-9999-0000-1111-000000000011', '00000000-0000-0000-0000-000000000001', '66667777-8888-9999-0000-000000000002', 2, 'FinanceDirector', 48, TRUE)
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Supplier Performance Evaluations
                INSERT INTO ""supplierevaluations"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""SupplierId"", ""EvaluationPeriod"",
                    ""QualityScore"", ""DeliveryScore"", ""PricingScore"", ""ComplianceScore"", ""OverallRating"",
                    ""Status"", ""EvaluatorId"", ""EvaluatorName"", ""Remarks""
                )
                VALUES
                (
                    '88889999-0000-1111-2222-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '88888888-8888-8888-8888-888888888882', '2026-Q3',
                    95.0, 92.0, 90.0, 98.0, 93.8, 'Active', '33333333-3333-3333-3333-333333333333', 'Super Admin',
                    'Tier-1 Certified OEM Partner with outstanding warranty response and 99.2% on-time delivery.'
                ),
                (
                    '88889999-0000-1111-2222-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '88888888-8888-8888-8888-888888888883', '2026-Q3',
                    88.0, 85.0, 92.0, 90.0, 88.8, 'Active', '33333333-3333-3333-3333-333333333333', 'Super Admin',
                    'Reliable hardware supplier; minor shipment delay on Q3 consignment.'
                ),
                (
                    '88889999-0000-1111-2222-000000000003', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    '88888888-8888-8888-8888-888888888884', '2026-Q3',
                    82.0, 80.0, 96.0, 85.0, 85.8, 'Active', '33333333-3333-3333-3333-333333333333', 'Super Admin',
                    'Highly competitive prices on commodity peripherals and cables.'
                )
                ON CONFLICT (""Id"") DO NOTHING;

                -- Seed Import Letters of Credit (LC)
                INSERT INTO ""importlcs"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""LcNumber"", ""BankName"", ""SupplierId"",
                    ""IssueDate"", ""ExpiryDate"", ""Amount"", ""Currency"", ""Status"", ""Notes""
                )
                VALUES
                (
                    '99990000-1111-2222-3333-000000000001', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'LC-2026-SCB-9901', 'Standard Chartered Bank BD', '88888888-8888-8888-8888-888888888882',
                    CURRENT_DATE - 20, CURRENT_DATE + 40, 85000.00, 'USD', 'ShipmentUnderway',
                    'Import of 20 Dell PowerEdge rack servers from Singapore Logistics Hub via Chittagong Port.'
                ),
                (
                    '99990000-1111-2222-3333-000000000002', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
                    'LC-2026-HSBC-4412', 'HSBC Bangladesh', '88888888-8888-8888-8888-888888888883',
                    CURRENT_DATE - 10, CURRENT_DATE + 50, 42000.00, 'USD', 'CustomsClearance',
                    'Consignment of enterprise Cisco Core Switches currently undergoing customs inspection at ICD Kamalapur.'
                )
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
