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
