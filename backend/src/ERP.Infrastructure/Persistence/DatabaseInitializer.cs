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
                ALTER TABLE ""branches"" ADD COLUMN IF NOT EXISTS ""City"" VARCHAR(100);
                ALTER TABLE ""employees"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""employees"" ADD COLUMN IF NOT EXISTS ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE;
                ALTER TABLE ""fixedassets"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""projects"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""projecttasks"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""crmleads"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""warehouses"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE ""chartofaccounts"" ADD COLUMN IF NOT EXISTS ""IsDeleted"" BOOLEAN NOT NULL DEFAULT FALSE;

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
            ");

            // Ensure Super Admin user has known credentials (admin@erp.com / Admin@123456) and phone (+8801711000001)
            var adminHash = BCrypt.Net.BCrypt.HashPassword("Admin@123456");
            await connection.ExecuteAsync(@"
                UPDATE ""users"" 
                SET ""PasswordHash"" = @adminHash, 
                    ""PhoneNumber"" = '+8801711000001' 
                WHERE ""Email"" = 'admin@erp.com';

                INSERT INTO ""users"" (""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", ""PhoneNumber"", ""PasswordHash"", ""FirstName"", ""LastName"", ""Role"", ""CreatedBy"")
                VALUES ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'admin@erp.com', '+8801711000001', @adminHash, 'Super', 'Admin', 'Admin', '00000000-0000-0000-0000-000000000000')
                ON CONFLICT (""Id"") DO UPDATE 
                SET ""PasswordHash"" = @adminHash,
                    ""PhoneNumber"" = '+8801711000001';
            ", new { adminHash });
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
