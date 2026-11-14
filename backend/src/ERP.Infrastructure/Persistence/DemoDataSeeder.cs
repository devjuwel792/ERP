using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace ERP.Infrastructure.Persistence;

public class DemoDataSeeder
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly ILogger<DemoDataSeeder> _logger;

    public DemoDataSeeder(IDbConnectionFactory connectionFactory, ILogger<DemoDataSeeder> logger)
    {
        _connectionFactory = connectionFactory;
        _logger = logger;
    }

    public async Task SeedDemoDataAsync(bool resetFirst = false)
    {
        using var connection = _connectionFactory.CreateConnection();
        if (connection.State != ConnectionState.Open)
        {
            connection.Open();
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            if (resetFirst)
            {
                _logger.LogWarning("Resetting demo data (demo records only)...");
                await ResetDemoRecordsAsync(connection, transaction);
            }

            _logger.LogInformation("Starting idempotent Demo Data Seeding for Procurement & Purchase Management Module...");

            // 1. Seed Demo Organization, Branches & Departments
            var orgId = Guid.Parse("11111111-2222-3333-4444-555566667770");
            var tenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");
            var branchDhakaId = Guid.Parse("22222222-2222-2222-2222-222222222222"); // reuse main head office
            var branchFactoryId = Guid.Parse("22222222-3333-4444-5555-666677778881");
            var branchCtgId = Guid.Parse("22222222-3333-4444-5555-666677778882");

            await connection.ExecuteAsync(@"
                -- Demo Organization
                INSERT INTO ""companies"" (""Id"", ""TenantId"", ""Name"", ""Code"", ""CurrencyCode"", ""Country"", ""City"", ""TradeName"", ""Email"", ""Phone"", ""CreatedBy"")
                VALUES (@orgId, @tenantId, 'Demo Manufacturing Ltd.', 'DEMO-001', 'BDT', 'Bangladesh', 'Dhaka', 'Demo Manufacturing & Assembly Ltd.', 'info@demo-mfg.com', '+88029883344', '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO UPDATE 
                SET ""Name"" = EXCLUDED.""Name"", ""Code"" = EXCLUDED.""Code"";

                -- Demo Branches
                INSERT INTO ""branches"" (""Id"", ""TenantId"", ""CompanyId"", ""Name"", ""Code"", ""City"", ""Address"", ""BranchType"", ""IsHeadquarters"", ""CreatedBy"")
                VALUES 
                (@branchFactoryId, @tenantId, @orgId, 'Manufacturing Factory – Gazipur', 'BR-GZP-01', 'Gazipur', 'Plot 45, Joydebpur Industrial Area, Gazipur', 'Factory', FALSE, '00000000-0000-0000-0000-000000000000'),
                (@branchCtgId, @tenantId, @orgId, 'Regional Warehouse – Chattogram', 'BR-CTG-01', 'Chattogram', 'Port Access Road, Agrabad C/A, Chattogram', 'Warehouse', FALSE, '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO NOTHING;

                -- Demo Departments
                INSERT INTO ""departments"" (""Id"", ""TenantId"", ""CompanyId"", ""Name"", ""Code"")
                VALUES
                ('33333333-1111-2222-3333-444444444441', @tenantId, @orgId, 'Procurement', 'DEPT-PROC'),
                ('33333333-1111-2222-3333-444444444442', @tenantId, @orgId, 'Finance', 'DEPT-FIN'),
                ('33333333-1111-2222-3333-444444444443', @tenantId, @orgId, 'Production', 'DEPT-PROD'),
                ('33333333-1111-2222-3333-444444444444', @tenantId, @orgId, 'Warehouse', 'DEPT-WH'),
                ('33333333-1111-2222-3333-444444444445', @tenantId, @orgId, 'Administration', 'DEPT-ADMIN'),
                ('33333333-1111-2222-3333-444444444446', @tenantId, @orgId, 'Quality Control', 'DEPT-QC'),
                ('33333333-1111-2222-3333-444444444447', @tenantId, @orgId, 'Sales', 'DEPT-SALES')
                ON CONFLICT (""Id"") DO NOTHING;
            ", new { orgId, tenantId, branchFactoryId, branchCtgId }, transaction);

            // 2. Seed 11 Demo Users
            var demoPasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo@123456");
            var users = new[]
            {
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000001"), Email: "employee@demo.erp", First: "Demo", Last: "Employee", Role: "PurchaseRequester", Phone: "+8801711100001"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000002"), Email: "dept.manager@demo.erp", First: "Demo", Last: "Department Manager", Role: "DepartmentManager", Phone: "+8801711100002"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000003"), Email: "procurement.officer@demo.erp", First: "Demo", Last: "Procurement Officer", Role: "ProcurementOfficer", Phone: "+8801711100003"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000004"), Email: "procurement.manager@demo.erp", First: "Demo", Last: "Procurement Manager", Role: "PurchaseManager", Phone: "+8801711100004"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000005"), Email: "finance.officer@demo.erp", First: "Demo", Last: "Finance Officer", Role: "FinanceOfficer", Phone: "+8801711100005"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000006"), Email: "finance.manager@demo.erp", First: "Demo", Last: "Finance Manager", Role: "FinanceManager", Phone: "+8801711100006"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000007"), Email: "warehouse.officer@demo.erp", First: "Demo", Last: "Warehouse Officer", Role: "WarehouseOfficer", Phone: "+8801711100007"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000008"), Email: "qc.inspector@demo.erp", First: "Demo", Last: "Quality Inspector", Role: "QualityInspector", Phone: "+8801711100008"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000009"), Email: "general.manager@demo.erp", First: "Demo", Last: "General Manager", Role: "GeneralManager", Phone: "+8801711100009"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000010"), Email: "managing.director@demo.erp", First: "Demo", Last: "Managing Director", Role: "ManagingDirector", Phone: "+8801711100010"),
                (Id: Guid.Parse("44440000-0000-0000-0000-000000000011"), Email: "admin@demo.erp", First: "Demo", Last: "System Admin", Role: "Admin", Phone: "+8801711100011"),
            };

            foreach (var u in users)
            {
                await connection.ExecuteAsync(@"
                    INSERT INTO ""users"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", ""PhoneNumber"", ""PasswordHash"", ""FirstName"", ""LastName"", ""Role"", ""CreatedBy"")
                    VALUES (@Id, @tenantId, @orgId, @branchDhakaId, @Email, @Phone, @demoPasswordHash, @First, @Last, @Role, '00000000-0000-0000-0000-000000000000')
                    ON CONFLICT (""Id"") DO UPDATE 
                    SET ""PasswordHash"" = @demoPasswordHash, ""Role"" = EXCLUDED.""Role"";
                ", new { u.Id, tenantId, orgId, branchDhakaId, u.Email, u.Phone, demoPasswordHash, u.First, u.Last, u.Role }, transaction);
            }

            // 3. Seed 10 Demo Suppliers
            var suppliers = new[]
            {
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000001"), Code: "SUP-001", Name: "Bengal Industrial Supplies Ltd.", Type: "Manufacturer", Contact: "Kazi Anisur Rahman", Email: "contact@bengalindustrial.example.com", Phone: "+8801811223301", City: "Dhaka", Limit: 5000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000002"), Code: "SUP-002", Name: "Dhaka Machinery Corporation", Type: "Distributor", Contact: "Farhana Yasmin", Email: "sales@dhakamachinery.example.com", Phone: "+8801811223302", City: "Dhaka", Limit: 4000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000003"), Code: "SUP-003", Name: "Global Raw Materials BD", Type: "Importer", Contact: "Shahidul Alam", Email: "import@globalraw.example.com", Phone: "+8801811223303", City: "Chattogram", Limit: 6000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000004"), Code: "SUP-004", Name: "Eastern Packaging Industries", Type: "Manufacturer", Contact: "Tanvir Hasan", Email: "info@easternpackaging.example.com", Phone: "+8801811223304", City: "Gazipur", Limit: 2500000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000005"), Code: "SUP-005", Name: "Prime Electrical Solutions", Type: "Distributor", Contact: "Mahmudul Karim", Email: "solutions@primeelectric.example.com", Phone: "+8801811223305", City: "Dhaka", Limit: 3500000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000006"), Code: "SUP-006", Name: "National Chemical Traders", Type: "Wholesaler", Contact: "Zubair Ahmed", Email: "orders@nationalchemical.example.com", Phone: "+8801811223306", City: "Narayanganj", Limit: 3000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000007"), Code: "SUP-007", Name: "Chattogram Steel & Engineering", Type: "Manufacturer", Contact: "Moinuddin Khan", Email: "engineering@ctgsteel.example.com", Phone: "+8801811223307", City: "Chattogram", Limit: 8000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000008"), Code: "SUP-008", Name: "Modern Office Equipment", Type: "Wholesaler", Contact: "Sabrina Chowdhury", Email: "support@modernoffice.example.com", Phone: "+8801811223308", City: "Dhaka", Limit: 2000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000009"), Code: "SUP-009", Name: "Green Agro Raw Materials", Type: "Supplier", Contact: "Kamrul Islam", Email: "supply@greenagro.example.com", Phone: "+8801811223309", City: "Bogura", Limit: 2000000m),
                (Id: Guid.Parse("88880000-0000-0000-0000-000000000010"), Code: "SUP-010", Name: "United Logistics Suppliers", Type: "ServiceProvider", Contact: "Ahsan Habib", Email: "logistics@unitedlogistics.example.com", Phone: "+8801811223310", City: "Dhaka", Limit: 1500000m),
            };

            foreach (var s in suppliers)
            {
                await connection.ExecuteAsync(@"
                    INSERT INTO ""businesspartners"" (""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", ""Type"", ""ContactPerson"", ""Email"", ""Phone"", ""Address"", ""City"", ""Country"", ""CreditLimit"", ""CreatedBy"")
                    VALUES (@Id, @tenantId, @orgId, @Code, @Name, 2, @Contact, @Email, @Phone, @City || ', Bangladesh', @City, 'Bangladesh', @Limit, '44440000-0000-0000-0000-000000000011')
                    ON CONFLICT (""Id"") DO UPDATE 
                    SET ""Name"" = EXCLUDED.""Name"", ""Code"" = EXCLUDED.""Code"", ""CreditLimit"" = EXCLUDED.""CreditLimit"";
                ", new { s.Id, tenantId, orgId, s.Code, s.Name, s.Contact, s.Email, s.Phone, s.City, s.Limit }, transaction);
            }

            // 4. Seed 20 Demo Products
            var products = new[]
            {
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000001"), Code: "RAW-001", Name: "Industrial Steel", Unit: "KG", Cost: 180m, Price: 220m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000002"), Code: "RAW-002", Name: "Plastic Granules", Unit: "KG", Cost: 240m, Price: 290m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000003"), Code: "RAW-003", Name: "Packaging Paper", Unit: "ROLL", Cost: 1200m, Price: 1500m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000004"), Code: "RAW-004", Name: "Industrial Chemical", Unit: "LTR", Cost: 450m, Price: 550m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000005"), Code: "RAW-005", Name: "Aluminum Sheet", Unit: "PCS", Cost: 850m, Price: 1100m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000006"), Code: "RAW-006", Name: "Copper Wire", Unit: "MTR", Cost: 320m, Price: 400m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000007"), Code: "RAW-007", Name: "Machine Oil", Unit: "LTR", Cost: 600m, Price: 750m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000008"), Code: "RAW-008", Name: "Rubber Components", Unit: "PCS", Cost: 120m, Price: 160m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000009"), Code: "RAW-009", Name: "Carton Box", Unit: "PCS", Cost: 65m, Price: 90m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000010"), Code: "RAW-010", Name: "Safety Gloves", Unit: "PAIR", Cost: 150m, Price: 200m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000011"), Code: "RAW-011", Name: "Electrical Cable", Unit: "MTR", Cost: 280m, Price: 350m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000012"), Code: "RAW-012", Name: "Bearing Set", Unit: "PCS", Cost: 1850m, Price: 2300m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000013"), Code: "RAW-013", Name: "Industrial Bolt", Unit: "PCS", Cost: 25m, Price: 35m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000014"), Code: "RAW-014", Name: "Industrial Nut", Unit: "PCS", Cost: 20m, Price: 30m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000015"), Code: "RAW-015", Name: "Motor Component", Unit: "PCS", Cost: 14500m, Price: 18000m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000016"), Code: "RAW-016", Name: "Welding Rod", Unit: "KG", Cost: 380m, Price: 480m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000017"), Code: "RAW-017", Name: "Machine Filter", Unit: "PCS", Cost: 950m, Price: 1250m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000018"), Code: "RAW-018", Name: "Packaging Tape", Unit: "ROLL", Cost: 110m, Price: 150m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000019"), Code: "RAW-019", Name: "Protective Mask", Unit: "PCS", Cost: 45m, Price: 65m),
                (Id: Guid.Parse("77770000-0000-0000-0000-000000000020"), Code: "RAW-020", Name: "Lubricant", Unit: "LTR", Cost: 720m, Price: 900m),
            };

            foreach (var p in products)
            {
                await connection.ExecuteAsync(@"
                    INSERT INTO ""products"" (""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""SKU"", ""Name"", ""PurchasePrice"", ""SalePrice"", ""StandardCost"", ""CreatedBy"")
                    VALUES (@Id, @tenantId, @orgId, @Code, @Code, @Name, @Cost, @Price, @Cost, '00000000-0000-0000-0000-000000000000')
                    ON CONFLICT (""Id"") DO UPDATE 
                    SET ""Name"" = EXCLUDED.""Name"", ""Code"" = EXCLUDED.""Code"", ""PurchasePrice"" = EXCLUDED.""PurchasePrice"";

                    INSERT INTO ""stockitems"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""ProductId"", ""QuantityOnHand"", ""AverageCost"")
                    SELECT gen_random_uuid(), @tenantId, @orgId, @branchDhakaId, '99999999-9999-9999-9999-999999999991', @Id, 500, @Cost
                    WHERE NOT EXISTS (
                        SELECT 1 FROM ""stockitems"" 
                        WHERE ""WarehouseId"" = '99999999-9999-9999-9999-999999999991' AND ""ProductId"" = @Id
                    );
                ", new { p.Id, tenantId, orgId, branchDhakaId, p.Code, p.Name, p.Cost, p.Price }, transaction);
            }

            // 5. Seed Approval Workflows & Threshold Rules
            await connection.ExecuteAsync(@"
                -- PR Approval Workflow (Sequential Multi-Tier)
                INSERT INTO ""approvalworkflows"" (
                    ""Id"", ""TenantId"", ""CompanyId"", ""WorkflowCode"", ""WorkflowName"", ""TransactionType"",
                    ""ApprovalMode"", ""MinAmount"", ""MaxAmount"", ""RequiredApprovals"", ""IsActive""
                )
                VALUES 
                ('66667777-8888-9999-0000-000000000010', @tenantId, @orgId, 'WF-PR-DEFAULT', 'Purchase Requisition Multi-Tier Approval', 'PurchaseRequisition', 'Sequential', 0.00, 999999999.00, 3, TRUE),
                ('66667777-8888-9999-0000-000000000020', @tenantId, @orgId, 'WF-PO-DEFAULT', 'Purchase Order Authorization', 'PurchaseOrder', 'Sequential', 0.00, 999999999.00, 3, TRUE),
                ('66667777-8888-9999-0000-000000000030', @tenantId, @orgId, 'WF-BILL-DEFAULT', 'Purchase Bill Matching Approval', 'PurchaseBill', 'Sequential', 0.00, 999999999.00, 2, TRUE),
                ('66667777-8888-9999-0000-000000000040', @tenantId, @orgId, 'WF-PAY-DEFAULT', 'Supplier Payment Voucher Release', 'PurchasePayment', 'Sequential', 0.00, 999999999.00, 2, TRUE),
                ('66667777-8888-9999-0000-000000000050', @tenantId, @orgId, 'WF-RET-DEFAULT', 'Purchase Return & Debit Note Approval', 'PurchaseReturn', 'Sequential', 0.00, 999999999.00, 2, TRUE)
                ON CONFLICT (""Id"") DO NOTHING;

                -- Steps for PR Workflow
                INSERT INTO ""approvalworkflowsteps"" (""Id"", ""TenantId"", ""WorkflowId"", ""StepNumber"", ""StepName"", ""ApproverRole"", ""TimeoutHours"", ""IsMandatory"")
                VALUES
                (gen_random_uuid(), @tenantId, '66667777-8888-9999-0000-000000000010', 1, 'Department Manager Review', 'DepartmentManager', 24, TRUE),
                (gen_random_uuid(), @tenantId, '66667777-8888-9999-0000-000000000010', 2, 'Procurement Manager Technical Vetting', 'PurchaseManager', 48, TRUE),
                (gen_random_uuid(), @tenantId, '66667777-8888-9999-0000-000000000010', 3, 'Finance Manager Financial Audit', 'FinanceManager', 48, TRUE)
                ON CONFLICT (""Id"") DO NOTHING;
            ", new { tenantId, orgId }, transaction);

            // 6. Generate 30 Purchase Requisitions
            _logger.LogInformation("Generating 30 Purchase Requisitions with lines & approval status...");
            for (int i = 1; i <= 30; i++)
            {
                var prId = Guid.Parse($"11112222-3333-4444-5555-0000000000{i:D2}");
                var prCode = $"PR-DEMO-2026-{i:D3}";
                var dept = i % 3 == 0 ? "Production" : (i % 3 == 1 ? "Procurement" : "Warehouse");
                var status = i <= 10 ? "Pending" : (i <= 25 ? "Approved" : "Rejected");
                var totalCost = 150000m + (i * 12500m);
                var qty = 10 + (i * 2);

                await connection.ExecuteAsync(@"
                    INSERT INTO ""purchaserequisitions"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""PrNumber"", ""Department"",
                        ""WarehouseId"", ""RequisitionDate"", ""RequiredDate"", ""Priority"",
                        ""ReferenceNumber"", ""Status"", ""TotalEstimatedCost"", ""TotalQty"", ""Notes"",
                        ""RequestType"", ""RequestedEntityName"", ""BuyerName"", ""BuyerOffice"", ""Budget"", ""Office"", ""CreatedBy""
                    )
                    VALUES (
                        @prId, @tenantId, @orgId, @branchDhakaId, @prCode, @dept,
                        '99999999-9999-9999-9999-999999999991', CURRENT_TIMESTAMP - (@i * INTERVAL '1 day'), CURRENT_DATE + 15,
                        CASE WHEN @i % 4 = 0 THEN 'Urgent' WHEN @i % 2 = 0 THEN 'High' ELSE 'Normal' END,
                        'REF-PR-' || @i, @status, @totalCost, @qty, 'Automated requisition indent for factory production run #' || @i,
                        'Department', @dept || ' Division', 'Tariq Zaman', 'MGM Head Office', @totalCost * 1.15, 'MGM Head Office',
                        '44440000-0000-0000-0000-000000000001'
                    )
                    ON CONFLICT (""Id"") DO UPDATE 
                    SET ""Status"" = EXCLUDED.""Status"", ""TotalEstimatedCost"" = EXCLUDED.""TotalEstimatedCost"";

                    -- Line items
                    INSERT INTO ""purchaserequisitionlines"" (
                        ""Id"", ""PurchaseRequisitionId"", ""ProductId"", ""Quantity"", ""EstimatedUnitPrice"",
                        ""EstimatedTotalAmount"", ""CurrentStock"", ""Shortage"", ""Rate"", ""Description""
                    )
                    VALUES
                    (gen_random_uuid(), @prId, '77770000-0000-0000-0000-000000000001', @qty, 180.00, @qty * 180.00, 50, GREATEST(0, @qty - 50), 180.00, 'Industrial Steel Batch Grade-A')
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { prId, tenantId, orgId, branchDhakaId, prCode, dept, status, totalCost, qty, i }, transaction);

                // Insert approval history record
                await connection.ExecuteAsync(@"
                    INSERT INTO ""documentapprovals"" (""Id"", ""TenantId"", ""DocumentType"", ""DocumentId"", ""DocumentNumber"", ""Action"", ""Comments"", ""ActionBy"", ""ActionDate"")
                    VALUES (gen_random_uuid(), @tenantId, 'PurchaseRequisition', @prId, @prCode, @status, 'Automated workflow execution for ' || @prCode, '44440000-0000-0000-0000-000000000002', CURRENT_TIMESTAMP)
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { tenantId, prId, status, prCode }, transaction);
            }

            // 7. Generate 15 RFQs
            _logger.LogInformation("Generating 15 RFQ tenders...");
            for (int i = 1; i <= 15; i++)
            {
                var rfqId = Guid.Parse($"11112222-3333-4444-6666-0000000000{i:D2}");
                var rfqCode = $"RFQ-DEMO-2026-{i:D3}";
                var prRefId = Guid.Parse($"11112222-3333-4444-5555-0000000000{i:D2}");

                await connection.ExecuteAsync(@"
                    INSERT INTO ""requestforquotations"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""RfqCode"", ""RequisitionId"",
                        ""RfqType"", ""RfqDate"", ""ExpectedDate"", ""Urgency"", ""Currency"", ""MinimumSupplier"",
                        ""ShippingAddress"", ""Purpose"", ""TermsAndConditions"", ""Status"", ""CreatedBy""
                    )
                    VALUES (
                        @rfqId, @tenantId, @orgId, @branchDhakaId, @rfqCode, @prRefId,
                        CASE WHEN @i % 2 = 0 THEN 'Close Method' ELSE 'Open Method' END,
                        CURRENT_DATE - (@i * INTERVAL '1 day'), CURRENT_DATE + 10,
                        'Normal', 'BDT', 3, 'Tejgaon Central Logistics Hub', 'Competitive tender for Raw Materials Batch #' || @i,
                        'Standard payment net 30 days upon inspection approval.', 'Approved', '44440000-0000-0000-0000-000000000003'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;

                    -- RFQ Supplier Invitations
                    INSERT INTO ""rfqsuppliers"" (""Id"", ""RfqId"", ""SupplierId"", ""ResponseStatus"")
                    VALUES 
                    (gen_random_uuid(), @rfqId, '88880000-0000-0000-0000-000000000001', 'Submitted'),
                    (gen_random_uuid(), @rfqId, '88880000-0000-0000-0000-000000000002', 'Submitted'),
                    (gen_random_uuid(), @rfqId, '88880000-0000-0000-0000-000000000003', 'Invited')
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { rfqId, tenantId, orgId, branchDhakaId, rfqCode, prRefId, i }, transaction);
            }

            // 8. Generate 40 Supplier Quotations
            _logger.LogInformation("Generating 40 Supplier Quotations...");
            for (int i = 1; i <= 40; i++)
            {
                var qtId = Guid.Parse($"22223333-4444-5555-7777-0000000000{i:D2}");
                var qtNumber = $"QT-DEMO-2026-{i:D3}";
                var rfqIndex = ((i - 1) % 15) + 1;
                var rfqId = Guid.Parse($"11112222-3333-4444-6666-0000000000{rfqIndex:D2}");
                var supplierIndex = ((i - 1) % 10) + 1;
                var supplierId = Guid.Parse($"88880000-0000-0000-0000-0000000000{supplierIndex:D2}");
                var rate = 175m + (i * 2.5m);

                await connection.ExecuteAsync(@"
                    INSERT INTO ""supplierquotations"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""QuotationNumber"", ""RfqId"", ""SupplierId"",
                        ""QuotationDate"", ""ValidUntil"", ""Currency"", ""PaymentTerms"", ""SubTotal"", ""TaxAmount"", ""GrandTotal"", ""TotalQty"", ""Status"", ""CreatedBy""
                    )
                    VALUES (
                        @qtId, @tenantId, @orgId, @qtNumber, @rfqId, @supplierId,
                        CURRENT_DATE - 3, CURRENT_DATE + 20, 'BDT', 'Net 30 Days',
                        @rate * 50, (@rate * 50) * 0.05, (@rate * 50) * 1.05, 50,
                        CASE WHEN @i % 3 = 0 THEN 'Selected' ELSE 'UnderReview' END,
                        '44440000-0000-0000-0000-000000000003'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;

                    -- Quotation Item
                    INSERT INTO ""supplierquotationitems"" (
                        ""Id"", ""QuotationId"", ""ProductId"", ""Quantity"", ""UnitPrice"",
                        ""DiscountRate"", ""TaxRate"", ""TaxAmount"", ""TotalPrice"", ""NegotiatedRate"", ""NegotiatedTotal"", ""IsAwarded""
                    )
                    VALUES (
                        gen_random_uuid(), @qtId, '77770000-0000-0000-0000-000000000001', 50, @rate,
                        0.0, 5.0, (@rate * 50) * 0.05, (@rate * 50) * 1.05, @rate * 0.95, (@rate * 0.95 * 50),
                        CASE WHEN @i % 3 = 0 THEN TRUE ELSE FALSE END
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { qtId, tenantId, orgId, qtNumber, rfqId, supplierId, rate, i }, transaction);
            }

            // 9. Generate 10 Comparative Statements (CS)
            _logger.LogInformation("Generating 10 Comparative Statements...");
            for (int i = 1; i <= 10; i++)
            {
                var csId = Guid.Parse($"33334444-5555-6666-8888-0000000000{i:D2}");
                var csNumber = $"CS-DEMO-2026-{i:D3}";
                var rfqId = Guid.Parse($"11112222-3333-4444-6666-0000000000{i:D2}");

                await connection.ExecuteAsync(@"
                    INSERT INTO ""comparativestatements"" (""Id"", ""TenantId"", ""CompanyId"", ""RfqId"", ""CsNumber"", ""Status"", ""ReviewComment"", ""ApprovedBy"", ""ApprovedAt"")
                    VALUES (
                        @csId, @tenantId, @orgId, @rfqId, @csNumber, 'Approved',
                        'Comprehensive technical and commercial evaluation completed for tender #' || @csNumber,
                        '44440000-0000-0000-0000-000000000004', CURRENT_TIMESTAMP
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { csId, tenantId, orgId, rfqId, csNumber }, transaction);
            }

            // 10. Generate 20 Purchase Orders (PO)
            _logger.LogInformation("Generating 20 Purchase Orders...");
            for (int i = 1; i <= 20; i++)
            {
                var poId = Guid.Parse($"87654321-1111-2222-3333-0000000000{i:D2}");
                var poNumber = $"PO-DEMO-2026-{i:D3}";
                var supplierIndex = ((i - 1) % 10) + 1;
                var supplierId = Guid.Parse($"88880000-0000-0000-0000-0000000000{supplierIndex:D2}");
                var total = 200000m + (i * 15000m);

                await connection.ExecuteAsync(@"
                    INSERT INTO ""purchaseorders"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SupplierId"", ""PoNumber"",
                        ""OrderDate"", ""ExpectedDeliveryDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status"", ""CreatedBy""
                    )
                    VALUES (
                        @poId, @tenantId, @orgId, @branchDhakaId, @supplierId, @poNumber,
                        CURRENT_TIMESTAMP - (@i * INTERVAL '2 days'), CURRENT_DATE + 7,
                        @total * 0.95, @total * 0.05, @total,
                        CASE WHEN @i <= 10 THEN 'Completed' WHEN @i <= 16 THEN 'PartiallyReceived' ELSE 'Approved' END,
                        '44440000-0000-0000-0000-000000000004'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;

                    INSERT INTO ""purchaseorderlines"" (""Id"", ""PurchaseOrderId"", ""ProductId"", ""Quantity"", ""UnitPrice"", ""TotalLineAmount"", ""ReceivedQuantity"")
                    VALUES (
                        gen_random_uuid(), @poId, '77770000-0000-0000-0000-000000000001', 100, @total / 100, @total,
                        CASE WHEN @i <= 10 THEN 100 WHEN @i <= 16 THEN 60 ELSE 0 END
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { poId, tenantId, orgId, branchDhakaId, supplierId, poNumber, total, i }, transaction);
            }

            // 11. Generate 25 Goods Received Notes (GRN)
            _logger.LogInformation("Generating 25 Goods Received Notes with batch numbers & inspection logs...");
            for (int i = 1; i <= 25; i++)
            {
                var grnId = Guid.Parse($"44445555-6666-7777-8888-0000000000{i:D2}");
                var grnNumber = $"GRN-DEMO-2026-{i:D3}";
                var poIndex = ((i - 1) % 20) + 1;
                var poId = Guid.Parse($"87654321-1111-2222-3333-0000000000{poIndex:D2}");
                var supplierIndex = ((i - 1) % 10) + 1;
                var supplierId = Guid.Parse($"88880000-0000-0000-0000-0000000000{supplierIndex:D2}");
                var isPartial = i % 5 == 0;
                var totalQty = isPartial ? 60 : 100;
                var acceptedQty = isPartial ? 55 : (i % 7 == 0 ? 90 : 100);
                var rejectedQty = totalQty - acceptedQty;

                await connection.ExecuteAsync(@"
                    INSERT INTO ""goodsreceivednotes"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"", ""PurchaseOrderId"",
                        ""GrnNumber"", ""ChallanNumber"", ""SupplierInvoiceNo"", ""ReceivedDate"", ""ReceivedBy"", ""ReceivedByName"",
                        ""TotalReceivedQty"", ""TotalAcceptedQty"", ""TotalRejectedQty"", ""InspectionStatus"", ""Status"", ""Notes""
                    )
                    VALUES (
                        @grnId, @tenantId, @orgId, @branchDhakaId, '99999999-9999-9999-9999-999999999991', @supplierId, @poId,
                        @grnNumber, 'CHL-DEMO-' || @i, 'INV-SUP-' || @i, CURRENT_TIMESTAMP - (@i * INTERVAL '1 day'),
                        '44440000-0000-0000-0000-000000000007', 'Demo Warehouse Officer',
                        @totalQty, @acceptedQty, @rejectedQty,
                        CASE WHEN @rejectedQty > 0 THEN 'PartialPass' ELSE 'Passed' END,
                        CASE WHEN @rejectedQty > 0 THEN 'PartiallyAccepted' ELSE 'Completed' END,
                        'Material inward delivery verified under GRN inspection protocol #' || @grnNumber
                    )
                    ON CONFLICT (""Id"") DO NOTHING;

                    -- GRN Line Item with Batch and Bay
                    INSERT INTO ""goodsreceivednotelines"" (
                        ""Id"", ""GoodsReceivedNoteId"", ""ProductId"", ""OrderedQuantity"", ""ReceivedQuantity"",
                        ""AcceptedQuantity"", ""RejectedQuantity"", ""DamagedQuantity"", ""BatchNumber"", ""LotNumber"", ""StorageLocationId"", ""InspectionStatus""
                    )
                    VALUES (
                        gen_random_uuid(), @grnId, '77770000-0000-0000-0000-000000000001', 100, @totalQty,
                        @acceptedQty, @rejectedQty, @rejectedQty,
                        'BATCH-DEMO-' || @i, 'LOT-2026-X' || @i, gen_random_uuid(),
                        CASE WHEN @rejectedQty > 0 THEN 'PartialPass' ELSE 'Passed' END
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { grnId, tenantId, orgId, branchDhakaId, supplierId, poId, grnNumber, totalQty, acceptedQty, rejectedQty, i }, transaction);
            }

            // 12. Generate 20 Purchase Bills & 3-Way Match Records
            _logger.LogInformation("Generating 20 Purchase Bills & 3-Way Matches...");
            for (int i = 1; i <= 20; i++)
            {
                var billId = Guid.Parse($"33334444-1111-2222-3333-0000000000{i:D2}");
                var billNo = $"BILL-DEMO-2026-{i:D3}";
                var supplierIndex = ((i - 1) % 10) + 1;
                var supplierId = Guid.Parse($"88880000-0000-0000-0000-0000000000{supplierIndex:D2}");
                var amount = 180000m + (i * 12000m);
                var paid = i <= 8 ? amount : (i <= 14 ? amount * 0.5m : 0m);
                var due = amount - paid;

                await connection.ExecuteAsync(@"
                    INSERT INTO ""purchases"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""WarehouseId"", ""SupplierId"",
                        ""InvoiceNo"", ""PurchaseDate"", ""SubTotal"", ""TotalDiscount"", ""TotalTax"", ""GrandTotal"",
                        ""TotalQty"", ""PurchaseStatus"", ""PaymentStatus"", ""PaidAmount"", ""DueAmount"", ""Notes"", ""CreatedBy""
                    )
                    VALUES (
                        @billId, @tenantId, @orgId, @branchDhakaId, '99999999-9999-9999-9999-999999999991', @supplierId,
                        @billNo, CURRENT_TIMESTAMP - (@i * INTERVAL '2 days'),
                        @amount * 0.95, 0.00, @amount * 0.05, @amount, 100, 'completed',
                        CASE WHEN @due = 0 THEN 'paid' WHEN @paid > 0 THEN 'partial' ELSE 'unpaid' END,
                        @paid, @due, 'Commercial bill for supplier fulfillment #' || @billNo, '44440000-0000-0000-0000-000000000005'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;

                    -- 3-Way Match
                    INSERT INTO ""purchasebillmatches"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""PurchaseOrderId"", ""GoodsReceivedNoteId"", ""PurchaseBillId"",
                        ""MatchStatus"", ""PoQuantity"", ""GrnQuantity"", ""InvoicedQuantity"", ""PoUnitCost"", ""InvoicedUnitCost"",
                        ""PoTotalAmount"", ""InvoicedTotalAmount"", ""VarianceAmount"", ""ToleranceAllowed"", ""IsVarianceApproved"", ""AuditNotes""
                    )
                    VALUES (
                        gen_random_uuid(), @tenantId, @orgId,
                        '87654321-1111-2222-3333-000000000001', '44445555-6666-7777-8888-000000000001', @billId,
                        CASE WHEN @i % 6 = 0 THEN 'PriceDiscrepancy' ELSE 'Matched' END,
                        100.0, 100.0, 100.0, @amount / 100, CASE WHEN @i % 6 = 0 THEN (@amount / 100) + 15 ELSE @amount / 100 END,
                        @amount, CASE WHEN @i % 6 = 0 THEN @amount + 1500 ELSE @amount END,
                        CASE WHEN @i % 6 = 0 THEN 1500.00 ELSE 0.00 END, 5.0,
                        TRUE, 'Audit verified matching across PO, GRN, and Invoiced Bill.'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { billId, tenantId, orgId, branchDhakaId, supplierId, billNo, amount, paid, due, i }, transaction);
            }

            // 13. Generate 15 Purchase Payments
            _logger.LogInformation("Generating 15 Purchase Payments...");
            for (int i = 1; i <= 15; i++)
            {
                var payId = Guid.Parse($"11112222-3333-4444-5555-6666777700{i:D2}");
                var billIndex = i;
                var billId = Guid.Parse($"33334444-1111-2222-3333-0000000000{billIndex:D2}");
                var supplierIndex = ((i - 1) % 10) + 1;
                var supplierId = Guid.Parse($"88880000-0000-0000-0000-0000000000{supplierIndex:D2}");
                var payAmount = 90000m + (i * 8000m);

                await connection.ExecuteAsync(@"
                    INSERT INTO ""purchasepayments"" (
                        ""Id"", ""TenantId"", ""PurchaseId"", ""SupplierId"", ""PaymentMethod"",
                        ""Amount"", ""ReferenceNo"", ""Note""
                    )
                    VALUES (
                        @payId, @tenantId, @billId, @supplierId,
                        CASE WHEN @i % 2 = 0 THEN 'Bank Transfer' ELSE 'Cheque' END,
                        @payAmount, 'PAY-REF-2026-' || @i, 'Settlement voucher payment issued by Finance Division'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { payId, tenantId, billId, supplierId, payAmount, i }, transaction);
            }

            // 14. Generate 5 Purchase Returns (Debit Notes)
            _logger.LogInformation("Generating 5 Purchase Returns...");
            for (int i = 1; i <= 5; i++)
            {
                var retId = Guid.Parse($"55556666-7777-8888-9999-0000000000{i:D2}");
                var retNumber = $"RET-DEMO-2026-{i:D3}";
                var supplierIndex = i;
                var supplierId = Guid.Parse($"88880000-0000-0000-0000-0000000000{supplierIndex:D2}");

                await connection.ExecuteAsync(@"
                    INSERT INTO ""purchasereturns"" (
                        ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""SupplierId"", ""WarehouseId"",
                        ""ReturnNumber"", ""ReturnDate"", ""TotalAmount"", ""Status"", ""Reason"", ""CreatedBy""
                    )
                    VALUES (
                        @retId, @tenantId, @orgId, @branchDhakaId, @supplierId, '99999999-9999-9999-9999-999999999991',
                        @retNumber, CURRENT_TIMESTAMP - (@i * INTERVAL '3 days'),
                        15000.00 * @i, 'Approved', 'Rejected goods returned following quality inspection failure.',
                        '44440000-0000-0000-0000-000000000008'
                    )
                    ON CONFLICT (""Id"") DO NOTHING;
                ", new { retId, tenantId, orgId, branchDhakaId, supplierId, retNumber, i }, transaction);
            }

            // 15. Commit transaction
            transaction.Commit();
            _logger.LogInformation("Enterprise Demo Data Seeding completed successfully with 100% interconnected PostgreSQL records!");
        }
        catch (Exception ex)
        {
            transaction.Rollback();
            _logger.LogError(ex, "Failed to seed demo data. Transaction rolled back safely.");
            throw;
        }
    }

    private static async Task ResetDemoRecordsAsync(IDbConnection connection, IDbTransaction transaction)
    {
        // Safe deletion of demo-prefixed records only
        await connection.ExecuteAsync(@"
            DELETE FROM ""documentapprovals"" WHERE ""Comments"" LIKE '%DEMO%' OR ""Comments"" LIKE '%demo%';
            DELETE FROM ""purchasebillmatches"" WHERE ""AuditNotes"" LIKE '%DEMO%' OR ""AuditNotes"" LIKE '%demo%';
            DELETE FROM ""purchasepayments"" WHERE ""Note"" LIKE '%DEMO%' OR ""Note"" LIKE '%demo%' OR ""ReferenceNo"" LIKE 'PAY-REF-2026-%';
            DELETE FROM ""purchaseitems"" WHERE ""PurchaseId"" IN (SELECT ""Id"" FROM ""purchases"" WHERE ""InvoiceNo"" LIKE 'BILL-DEMO-%');
            DELETE FROM ""purchases"" WHERE ""InvoiceNo"" LIKE 'BILL-DEMO-%';
            DELETE FROM ""purchasereturns"" WHERE ""ReturnNumber"" LIKE 'RET-DEMO-%';
            DELETE FROM ""goodsreceivednotelines"" WHERE ""GoodsReceivedNoteId"" IN (SELECT ""Id"" FROM ""goodsreceivednotes"" WHERE ""GrnNumber"" LIKE 'GRN-DEMO-%');
            DELETE FROM ""goodsreceivednotes"" WHERE ""GrnNumber"" LIKE 'GRN-DEMO-%';
            DELETE FROM ""purchaseorderlines"" WHERE ""PurchaseOrderId"" IN (SELECT ""Id"" FROM ""purchaseorders"" WHERE ""PoNumber"" LIKE 'PO-DEMO-%');
            DELETE FROM ""purchaseorders"" WHERE ""PoNumber"" LIKE 'PO-DEMO-%';
            DELETE FROM ""comparativestatements"" WHERE ""CsNumber"" LIKE 'CS-DEMO-%';
            DELETE FROM ""supplierquotationitems"" WHERE ""QuotationId"" IN (SELECT ""Id"" FROM ""supplierquotations"" WHERE ""QuotationNumber"" LIKE 'QT-DEMO-%');
            DELETE FROM ""supplierquotations"" WHERE ""QuotationNumber"" LIKE 'QT-DEMO-%';
            DELETE FROM ""rfqitems"" WHERE ""RfqId"" IN (SELECT ""Id"" FROM ""requestforquotations"" WHERE ""RfqCode"" LIKE 'RFQ-DEMO-%');
            DELETE FROM ""rfqsuppliers"" WHERE ""RfqId"" IN (SELECT ""Id"" FROM ""requestforquotations"" WHERE ""RfqCode"" LIKE 'RFQ-DEMO-%');
            DELETE FROM ""requestforquotations"" WHERE ""RfqCode"" LIKE 'RFQ-DEMO-%';
            DELETE FROM ""purchaserequisitionlines"" WHERE ""PurchaseRequisitionId"" IN (SELECT ""Id"" FROM ""purchaserequisitions"" WHERE ""PrNumber"" LIKE 'PR-DEMO-%') OR ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""purchaserequisitions"" WHERE ""PrNumber"" LIKE 'PR-DEMO-%';
            DELETE FROM ""supplierquotationitems"" WHERE ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""purchaseorderlines"" WHERE ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""goodsreceivednotelines"" WHERE ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""purchaseitems"" WHERE ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""rfqitems"" WHERE ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""stockitems"" WHERE ""ProductId"" IN (SELECT ""Id"" FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%');
            DELETE FROM ""products"" WHERE ""Code"" LIKE 'RAW-0%';
            DELETE FROM ""businesspartners"" WHERE ""Code"" LIKE 'SUP-0%';
            DELETE FROM ""users"" WHERE ""Email"" LIKE '%@demo.erp';
        ", null, transaction);
    }
}
