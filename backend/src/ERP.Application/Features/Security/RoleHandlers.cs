using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;
using System.Data;

namespace ERP.Application.Features.Security;

public record SecurityRoleDto
{
    public string RoleName { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public int UserCount { get; init; }
    public bool IsSystemRole { get; init; }
}

public record GetSecurityRolesQuery(Guid TenantId) : IRequest<Result<IEnumerable<SecurityRoleDto>>>;

public record CreateSecurityRoleCommand(
    Guid TenantId,
    string RoleName,
    string Description
) : IRequest<Result<bool>>;

public record RolePermissionMatrixDto
{
    public string RoleName { get; init; } = string.Empty;
    public List<ModulePermissionDto> Permissions { get; init; } = new();
}

public record ModulePermissionDto
{
    public string ModuleKey { get; init; } = string.Empty;
    public string ModuleName { get; init; } = string.Empty;
    public bool CanCreate { get; set; }
    public bool CanRead { get; set; }
    public bool CanUpdate { get; set; }
    public bool CanDelete { get; set; }
    public bool CanApprove { get; set; }
    public bool CanHardDelete { get; set; }
    public bool CanExport { get; set; }
    public bool CanImport { get; set; }
    public bool CanPrint { get; set; }
    public bool CanDetailsView { get; set; }
}

public record GetRolePermissionsQuery(string RoleName, Guid TenantId) : IRequest<Result<RolePermissionMatrixDto>>;

public record UpdateRolePermissionsCommand(
    string RoleName,
    Guid TenantId,
    List<ModulePermissionDto> Permissions
) : IRequest<Result<bool>>;

public class RoleHandlers :
    IRequestHandler<GetSecurityRolesQuery, Result<IEnumerable<SecurityRoleDto>>>,
    IRequestHandler<CreateSecurityRoleCommand, Result<bool>>,
    IRequestHandler<GetRolePermissionsQuery, Result<RolePermissionMatrixDto>>,
    IRequestHandler<UpdateRolePermissionsCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public RoleHandlers(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    private static async Task EnsureRolesSchemaAsync(IDbConnection conn, Guid tenantId)
    {
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS ""roles"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""Name"" VARCHAR(100) NOT NULL,
                ""NormalizedName"" VARCHAR(100) NOT NULL,
                ""Description"" TEXT,
                ""IsSystem"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (""TenantId"", ""Name"")
            );
            CREATE TABLE IF NOT EXISTS ""userroles"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""UserId"" UUID NOT NULL,
                ""RoleId"" UUID NOT NULL,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            );");

        await conn.ExecuteAsync(@"
            INSERT INTO ""roles"" (""Id"", ""TenantId"", ""Name"", ""NormalizedName"", ""Description"", ""IsSystem"", ""CreatedAt"")
            VALUES
                (gen_random_uuid(), @TenantId, 'SuperAdmin', 'SUPERADMIN', 'Full system-wide super administrator', TRUE, CURRENT_TIMESTAMP),
                (gen_random_uuid(), @TenantId, 'Admin', 'ADMIN', 'Tenant administrator with full module access', TRUE, CURRENT_TIMESTAMP),
                (gen_random_uuid(), @TenantId, 'PurchaseManager', 'PURCHASEMANAGER', 'Procurement & purchasing approval manager', TRUE, CURRENT_TIMESTAMP),
                (gen_random_uuid(), @TenantId, 'InventoryManager', 'INVENTORYMANAGER', 'Warehouse, stock & GRN manager', TRUE, CURRENT_TIMESTAMP),
                (gen_random_uuid(), @TenantId, 'Accountant', 'ACCOUNTANT', 'Finance, billing & ledger accountant', TRUE, CURRENT_TIMESTAMP),
                (gen_random_uuid(), @TenantId, 'SalesManager', 'SALESMANAGER', 'Sales, CRM & customer order manager', TRUE, CURRENT_TIMESTAMP),
                (gen_random_uuid(), @TenantId, 'User', 'USER', 'Standard ERP operator', TRUE, CURRENT_TIMESTAMP)
            ON CONFLICT (""TenantId"", ""Name"") DO NOTHING;", new { TenantId = tenantId });
    }

    public async Task<Result<IEnumerable<SecurityRoleDto>>> Handle(GetSecurityRolesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureRolesSchemaAsync(conn, request.TenantId);
        var sql = @"
            SELECT 
                r.""Name"" AS RoleName,
                COALESCE(r.""Description"", '') AS Description,
                (
                    SELECT COUNT(DISTINCT u.""Id"")
                    FROM ""users"" u
                    LEFT JOIN ""userroles"" ur ON ur.""UserId"" = u.""Id"" AND ur.""RoleId"" = r.""Id""
                    WHERE u.""TenantId"" = r.""TenantId""
                      AND COALESCE(u.""IsDeleted"", FALSE) = FALSE
                      AND (ur.""Id"" IS NOT NULL OR LOWER(COALESCE(u.""Role"", '')) = LOWER(r.""Name""))
                ) AS UserCount,
                r.""IsSystem"" AS IsSystemRole
            FROM ""roles"" r
            WHERE r.""TenantId"" = @TenantId
            ORDER BY r.""IsSystem"" DESC, r.""Name"" ASC;";

        var roles = await conn.QueryAsync<SecurityRoleDto>(sql, new { TenantId = request.TenantId });
        return Result<IEnumerable<SecurityRoleDto>>.Success(roles);
    }

    public async Task<Result<bool>> Handle(CreateSecurityRoleCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.RoleName))
            return Result<bool>.Failure("Role name is required.");

        using var conn = _dbConnectionFactory.CreateConnection();
        await EnsureRolesSchemaAsync(conn, request.TenantId);
        var sql = @"
            INSERT INTO ""roles"" (""Id"", ""TenantId"", ""Name"", ""NormalizedName"", ""Description"", ""IsSystem"", ""CreatedAt"")
            VALUES (gen_random_uuid(), @TenantId, @RoleName, UPPER(@RoleName), @Description, FALSE, CURRENT_TIMESTAMP)
            ON CONFLICT (""TenantId"", ""Name"") DO NOTHING;";

        await conn.ExecuteAsync(sql, new
        {
            TenantId = request.TenantId,
            RoleName = request.RoleName.Trim(),
            Description = request.Description?.Trim() ?? string.Empty
        });

        return Result<bool>.Success(true);
    }

    private static readonly List<ModulePermissionDto> DefaultModules = new()
    {
        // Procurement & Purchasing
        new ModulePermissionDto { ModuleKey = "Purchasing.Requisitions", ModuleName = "Purchase Requisitions (PR)", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.Quotations", ModuleName = "Supplier Quotations & RFQ", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.ComparativeStatement", ModuleName = "Comparative Statements (CS)", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.PurchaseOrders", ModuleName = "Purchase Orders (PO)", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.GoodsReceipt", ModuleName = "Goods Receipt Notes (GRN)", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.Invoices", ModuleName = "Purchase Invoices & Bills", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.Payments", ModuleName = "Procurement Supplier Payments", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Purchasing.Suppliers", ModuleName = "Supplier & Vendor Directory", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },

        // Sales & Commercial
        new ModulePermissionDto { ModuleKey = "Sales.Customers", ModuleName = "Customer Directory & CRM", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Sales.Quotations", ModuleName = "Sales Quotations & Inquiries", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Sales.Orders", ModuleName = "Sales Orders & Deliveries", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Sales.Invoices", ModuleName = "Sales Invoices & Billing", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Sales.Returns", ModuleName = "Sales Returns & Credit Notes", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Sales.Collections", ModuleName = "Sales & Field Collections", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Sales.Targets", ModuleName = "Sales Targets & Commissions", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },

        // Inventory & Master Data
        new ModulePermissionDto { ModuleKey = "Core.Inventory", ModuleName = "Inventory & Logistics Depots", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "MasterData.Products", ModuleName = "Product Catalog & Barcodes", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "MasterData.Categories", ModuleName = "Product Categories", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "MasterData.Brands", ModuleName = "Product Brands & Makers", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "MasterData.Units", ModuleName = "Units & Measurement Conversions", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = true, CanHardDelete = false },

        // Organization & Structure
        new ModulePermissionDto { ModuleKey = "Organization.Companies", ModuleName = "Company Profile & Legal Entities", CanRead = true, CanCreate = false, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Organization.Branches", ModuleName = "Branches & Regional Outlets", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Organization.Warehouses", ModuleName = "Warehouses & Depots", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Organization.Departments", ModuleName = "Corporate Departments", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },

        // Security & Administration
        new ModulePermissionDto { ModuleKey = "Security.Users", ModuleName = "User Accounts & Authentication", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Security.Roles", ModuleName = "Roles & Permissions Matrix", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },

        // Finance & General Ledger
        new ModulePermissionDto { ModuleKey = "Core.Finance", ModuleName = "Finance & General Ledger", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Finance.JournalEntries", ModuleName = "Journal Vouchers & Entries", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },

        // Enterprise Verticals
        new ModulePermissionDto { ModuleKey = "Module.Manufacturing", ModuleName = "Manufacturing & Work Orders", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Module.HRM", ModuleName = "HRM & Employee Directory", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Module.Logistics", ModuleName = "Fleet & Consignments", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Module.POS", ModuleName = "Point of Sale (POS)", CanRead = true, CanCreate = true, CanUpdate = false, CanDelete = false, CanApprove = false, CanPrint = true, CanDetailsView = true, CanExport = false, CanImport = false, CanHardDelete = false },
        new ModulePermissionDto { ModuleKey = "Module.Contracts", ModuleName = "Contracts & Legal SLA", CanRead = true, CanCreate = true, CanUpdate = true, CanDelete = false, CanApprove = true, CanPrint = true, CanDetailsView = true, CanExport = true, CanImport = false, CanHardDelete = false }
    };

    public async Task<Result<RolePermissionMatrixDto>> Handle(GetRolePermissionsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _dbConnectionFactory.CreateConnection();
        
        // Ensure table exists
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS ""rolepermissionsactions"" (
                ""Id"" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                ""TenantId"" UUID NOT NULL,
                ""RoleId"" VARCHAR(50) NOT NULL,
                ""ModuleKey"" VARCHAR(100) NOT NULL,
                ""IsRead"" BOOLEAN NOT NULL DEFAULT TRUE,
                ""IsAdd"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""IsEdit"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""IsDelete"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""IsHardDelete"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""IsDetailsView"" BOOLEAN NOT NULL DEFAULT TRUE,
                ""IsExport"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""IsImport"" BOOLEAN NOT NULL DEFAULT FALSE,
                ""IsPrint"" BOOLEAN NOT NULL DEFAULT TRUE,
                ""IsApprove"" BOOLEAN NOT NULL DEFAULT FALSE
            );");

        var sql = @"
            SELECT 
                ""ModuleKey"", ""IsRead"", ""IsAdd"", ""IsEdit"", ""IsDelete"",
                ""IsHardDelete"", ""IsDetailsView"", ""IsExport"", ""IsImport"", ""IsPrint"", ""IsApprove""
            FROM ""rolepermissionsactions""
            WHERE ""TenantId"" = @TenantId AND LOWER(""RoleId"") = LOWER(@RoleName);";

        var savedRows = (await conn.QueryAsync(sql, new { TenantId = request.TenantId, RoleName = request.RoleName })).ToList();
        var savedDict = savedRows.ToDictionary(r => (string)r.ModuleKey, StringComparer.OrdinalIgnoreCase);

        var resultList = new List<ModulePermissionDto>();
        bool isSuperAdmin = request.RoleName.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase) ||
                            request.RoleName.Equals("Admin", StringComparison.OrdinalIgnoreCase);

        foreach (var def in DefaultModules)
        {
            if (savedDict.TryGetValue(def.ModuleKey, out var row))
            {
                resultList.Add(new ModulePermissionDto
                {
                    ModuleKey = def.ModuleKey,
                    ModuleName = def.ModuleName,
                    CanRead = (bool)row.IsRead,
                    CanCreate = (bool)row.IsAdd,
                    CanUpdate = (bool)row.IsEdit,
                    CanDelete = (bool)row.IsDelete,
                    CanHardDelete = (bool)row.IsHardDelete,
                    CanDetailsView = (bool)row.IsDetailsView,
                    CanExport = (bool)row.IsExport,
                    CanImport = (bool)row.IsImport,
                    CanPrint = (bool)row.IsPrint,
                    CanApprove = (bool)row.IsApprove
                });
            }
            else
            {
                resultList.Add(new ModulePermissionDto
                {
                    ModuleKey = def.ModuleKey,
                    ModuleName = def.ModuleName,
                    CanRead = true,
                    CanCreate = isSuperAdmin || def.CanCreate,
                    CanUpdate = isSuperAdmin || def.CanUpdate,
                    CanDelete = isSuperAdmin || def.CanDelete,
                    CanHardDelete = isSuperAdmin,
                    CanDetailsView = true,
                    CanExport = isSuperAdmin || def.CanExport,
                    CanImport = isSuperAdmin || def.CanImport,
                    CanPrint = true,
                    CanApprove = isSuperAdmin || def.CanApprove
                });
            }
        }

        return Result<RolePermissionMatrixDto>.Success(new RolePermissionMatrixDto
        {
            RoleName = request.RoleName,
            Permissions = resultList
        });
    }

    public async Task<Result<bool>> Handle(UpdateRolePermissionsCommand request, CancellationToken cancellationToken)
    {
        using var conn = _dbConnectionFactory.CreateConnection();
        if (conn.State != ConnectionState.Open) conn.Open();
        using var tx = conn.BeginTransaction();

        try
        {
            // Ensure column IsApprove exists
            await conn.ExecuteAsync(@"
                ALTER TABLE ""rolepermissionsactions"" ADD COLUMN IF NOT EXISTS ""IsApprove"" BOOLEAN NOT NULL DEFAULT FALSE;", transaction: tx);

            // Clear existing for this role & tenant
            await conn.ExecuteAsync(@"
                DELETE FROM ""rolepermissionsactions"" 
                WHERE ""TenantId"" = @TenantId AND LOWER(""RoleId"") = LOWER(@RoleName);",
                new { TenantId = request.TenantId, RoleName = request.RoleName }, tx);

            if (request.Permissions != null && request.Permissions.Any())
            {
                var insertSql = @"
                    INSERT INTO ""rolepermissionsactions"" (
                        ""Id"", ""TenantId"", ""RoleId"", ""ModuleKey"",
                        ""IsRead"", ""IsAdd"", ""IsEdit"", ""IsDelete"",
                        ""IsHardDelete"", ""IsDetailsView"", ""IsExport"", ""IsImport"",
                        ""IsPrint"", ""IsApprove""
                    ) VALUES (
                        gen_random_uuid(), @TenantId, @RoleId, @ModuleKey,
                        @IsRead, @IsAdd, @IsEdit, @IsDelete,
                        @IsHardDelete, @IsDetailsView, @IsExport, @IsImport,
                        @IsPrint, @IsApprove
                    );";

                foreach (var p in request.Permissions)
                {
                    await conn.ExecuteAsync(insertSql, new
                    {
                        TenantId = request.TenantId,
                        RoleId = request.RoleName,
                        ModuleKey = p.ModuleKey,
                        IsRead = p.CanRead,
                        IsAdd = p.CanCreate,
                        IsEdit = p.CanUpdate,
                        IsDelete = p.CanDelete,
                        IsHardDelete = p.CanHardDelete,
                        IsDetailsView = p.CanDetailsView,
                        IsExport = p.CanExport,
                        IsImport = p.CanImport,
                        IsPrint = p.CanPrint,
                        IsApprove = p.CanApprove
                    }, tx);
                }
            }

            tx.Commit();
            return Result<bool>.Success(true);
        }
        catch (Exception ex)
        {
            tx.Rollback();
            return Result<bool>.Failure($"Failed to save permissions: {ex.Message}");
        }
    }
}
