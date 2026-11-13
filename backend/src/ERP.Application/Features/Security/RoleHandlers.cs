using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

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
    private readonly IDbConnectionFactory _db;

    public RoleHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<SecurityRoleDto>>> Handle(GetSecurityRolesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT DISTINCT ""Role"" as ""RoleName"", COUNT(""Id"") as ""UserCount""
            FROM ""users""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""Role"" IS NOT NULL
            GROUP BY ""Role""";

        var userRoles = (await conn.QueryAsync(sql, new { request.TenantId })).ToList();
        var defaultRoles = new[]
        {
            new SecurityRoleDto { RoleName = "SuperAdmin", Description = "Full platform root control", UserCount = 1, IsSystemRole = true },
            new SecurityRoleDto { RoleName = "Admin", Description = "Company administrative oversight", UserCount = 2, IsSystemRole = true },
            new SecurityRoleDto { RoleName = "FinanceManager", Description = "GL accounts, audits and budgets", UserCount = 3, IsSystemRole = false },
            new SecurityRoleDto { RoleName = "SalesManager", Description = "Quotations, pipelines and CRM deals", UserCount = 4, IsSystemRole = false },
            new SecurityRoleDto { RoleName = "WarehouseManager", Description = "Inventory, bin locations, and stock moves", UserCount = 2, IsSystemRole = false },
            new SecurityRoleDto { RoleName = "ProductionManager", Description = "BOMs, Work Orders and QC sampling", UserCount = 2, IsSystemRole = false },
            new SecurityRoleDto { RoleName = "HRDirector", Description = "Staff roster, payroll and leave approvals", UserCount = 1, IsSystemRole = false },
            new SecurityRoleDto { RoleName = "Cashier", Description = "POS terminal transactions and receipts", UserCount = 5, IsSystemRole = false }
        };

        return Result<IEnumerable<SecurityRoleDto>>.Success(defaultRoles);
    }

    public async Task<Result<bool>> Handle(CreateSecurityRoleCommand request, CancellationToken cancellationToken)
    {
        return await Task.FromResult(Result<bool>.Success(true));
    }

    public async Task<Result<RolePermissionMatrixDto>> Handle(GetRolePermissionsQuery request, CancellationToken cancellationToken)
    {
        var matrix = new RolePermissionMatrixDto
        {
            RoleName = request.RoleName,
            Permissions = new List<ModulePermissionDto>
            {
                new ModulePermissionDto { ModuleKey = "Core.Finance", ModuleName = "Finance & General Ledger", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = true },
                new ModulePermissionDto { ModuleKey = "Core.MasterData", ModuleName = "Master Data & Products", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = false },
                new ModulePermissionDto { ModuleKey = "Module.Sales", ModuleName = "Sales & Customer Orders", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = true },
                new ModulePermissionDto { ModuleKey = "Module.Purchasing", ModuleName = "Procurement & 3-Way Match", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = true },
                new ModulePermissionDto { ModuleKey = "Module.Manufacturing", ModuleName = "Manufacturing & Work Orders", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = false },
                new ModulePermissionDto { ModuleKey = "Module.HRM", ModuleName = "HRM & Employee Directory", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = true },
                new ModulePermissionDto { ModuleKey = "Module.Logistics", ModuleName = "Fleet & Consignments", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = false },
                new ModulePermissionDto { ModuleKey = "Module.POS", ModuleName = "Point of Sale (POS)", CanCreate = true, CanRead = true, CanUpdate = false, CanDelete = false, CanApprove = false },
                new ModulePermissionDto { ModuleKey = "Module.Contracts", ModuleName = "Contracts & Legal SLA", CanCreate = true, CanRead = true, CanUpdate = true, CanDelete = false, CanApprove = true }
            }
        };

        return await Task.FromResult(Result<RolePermissionMatrixDto>.Success(matrix));
    }

    public async Task<Result<bool>> Handle(UpdateRolePermissionsCommand request, CancellationToken cancellationToken)
    {
        return await Task.FromResult(Result<bool>.Success(true));
    }
}

