using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Organizations;

public class BranchDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string? Address { get; init; }
    public string? City { get; init; }
    public string? Phone { get; init; }
    public string? Email { get; init; }
    public string? ManagerName { get; init; }
    public bool IsHeadquarters { get; init; }
    public string BranchType { get; init; } = "Branch";
    public bool IsActive { get; init; }
}

public record GetBranchesQuery(Guid TenantId, Guid? CompanyId, string? Search = null) : IRequest<Result<IEnumerable<BranchDto>>>;

public record GetBranchByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<BranchDto>>;

public record CreateBranchCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    string? Address,
    string? City,
    string? Phone,
    string? Email = null,
    string? ManagerName = null,
    bool IsHeadquarters = false,
    string BranchType = "RetailShowroom"
) : IRequest<Result<Guid>>;

public record UpdateBranchCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    string? Address,
    string? City,
    string? Phone,
    string? Email = null,
    string? ManagerName = null,
    bool? IsHeadquarters = null,
    string? BranchType = null,
    bool IsActive = true
) : IRequest<Result<bool>>;

public record DeleteBranchCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record DepartmentDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string? ManagerName { get; init; }
    public DateTime CreatedAt { get; init; }
}

public record GetDepartmentsQuery(Guid TenantId, Guid? CompanyId, string? Search = null) : IRequest<Result<IEnumerable<DepartmentDto>>>;

public record GetDepartmentByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<DepartmentDto>>;

public record CreateDepartmentCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    string? ManagerName
) : IRequest<Result<Guid>>;

public record UpdateDepartmentCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    string? ManagerName
) : IRequest<Result<bool>>;

public record DeleteDepartmentCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record DesignationDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Grade { get; init; } = string.Empty;
    public decimal BaseSalary { get; init; }
}

public record GetDesignationsQuery(Guid TenantId, Guid? CompanyId) : IRequest<Result<IEnumerable<DesignationDto>>>;

public record CreateDesignationCommand(
    Guid TenantId,
    Guid CompanyId,
    string Title,
    string Grade,
    decimal BaseSalary
) : IRequest<Result<Guid>>;

public record OrgStructureNode
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Type { get; init; } = string.Empty;
    public List<OrgStructureNode> Children { get; init; } = new();
}

public record GetOrgStructureTreeQuery(Guid TenantId) : IRequest<Result<IEnumerable<OrgStructureNode>>>;

public class OrganizationHandlers :
    IRequestHandler<GetBranchesQuery, Result<IEnumerable<BranchDto>>>,
    IRequestHandler<GetBranchByIdQuery, Result<BranchDto>>,
    IRequestHandler<CreateBranchCommand, Result<Guid>>,
    IRequestHandler<UpdateBranchCommand, Result<bool>>,
    IRequestHandler<DeleteBranchCommand, Result<bool>>,
    IRequestHandler<GetDepartmentsQuery, Result<IEnumerable<DepartmentDto>>>,
    IRequestHandler<GetDepartmentByIdQuery, Result<DepartmentDto>>,
    IRequestHandler<CreateDepartmentCommand, Result<Guid>>,
    IRequestHandler<UpdateDepartmentCommand, Result<bool>>,
    IRequestHandler<DeleteDepartmentCommand, Result<bool>>,
    IRequestHandler<GetDesignationsQuery, Result<IEnumerable<DesignationDto>>>,
    IRequestHandler<CreateDesignationCommand, Result<Guid>>,
    IRequestHandler<GetOrgStructureTreeQuery, Result<IEnumerable<OrgStructureNode>>>
{
    private readonly IDbConnectionFactory _db;

    public OrganizationHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<BranchDto>>> Handle(GetBranchesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""Address"", ""City"", ""Phone"", 
                   ""Email"", ""ManagerName"", ""IsHeadquarters"", ""BranchType"", ""IsActive""
            FROM ""branches""
            WHERE ""TenantId"" = @TenantId AND (@CompanyId IS NULL OR ""CompanyId"" = @CompanyId) AND ""IsDeleted"" = FALSE
              AND (@Search IS NULL OR ""Name"" ILIKE CONCAT('%', @Search, '%') OR ""Code"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY ""IsHeadquarters"" DESC, ""Code"" ASC";

        var search = string.IsNullOrWhiteSpace(request.Search) ? null : request.Search.Trim();
        var list = await conn.QueryAsync<BranchDto>(sql, new { request.TenantId, request.CompanyId, Search = search });
        return Result<IEnumerable<BranchDto>>.Success(list);
    }

    public async Task<Result<BranchDto>> Handle(GetBranchByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""Address"", ""City"", ""Phone"", 
                   ""Email"", ""ManagerName"", ""IsHeadquarters"", ""BranchType"", ""IsActive""
            FROM ""branches""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var item = await conn.QueryFirstOrDefaultAsync<BranchDto>(sql, new { request.Id, request.TenantId });
        if (item == null)
            return Result<BranchDto>.Failure("Branch not found");

        return Result<BranchDto>.Success(item);
    }

    public async Task<Result<Guid>> Handle(CreateBranchCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""branches"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", 
                ""Address"", ""City"", ""Phone"", ""Email"", ""ManagerName"", ""IsHeadquarters"", ""BranchType"",
                ""IsActive"", ""CreatedAt"", ""CreatedBy"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, 
                @Address, @City, @Phone, @Email, @ManagerName, @IsHeadquarters, @BranchType,
                TRUE, CURRENT_TIMESTAMP, @TenantId, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Code,
            request.Name,
            request.Address,
            request.City,
            request.Phone,
            request.Email,
            request.ManagerName,
            request.IsHeadquarters,
            BranchType = string.IsNullOrWhiteSpace(request.BranchType) ? "RetailShowroom" : request.BranchType
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateBranchCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""branches""
            SET ""Name"" = @Name,
                ""Address"" = @Address,
                ""City"" = @City,
                ""Phone"" = @Phone,
                ""Email"" = COALESCE(@Email, ""Email""),
                ""ManagerName"" = COALESCE(@ManagerName, ""ManagerName""),
                ""IsHeadquarters"" = COALESCE(@IsHeadquarters, ""IsHeadquarters""),
                ""BranchType"" = COALESCE(@BranchType, ""BranchType""),
                ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.Address,
            request.City,
            request.Phone,
            request.Email,
            request.ManagerName,
            request.IsHeadquarters,
            request.BranchType,
            request.IsActive
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Branch not found");
    }

    public async Task<Result<bool>> Handle(DeleteBranchCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""branches""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Branch not found");
    }

    public async Task<Result<IEnumerable<DepartmentDto>>> Handle(GetDepartmentsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""ManagerName"", ""CreatedAt""
            FROM ""departments""
            WHERE ""TenantId"" = @TenantId AND (@CompanyId IS NULL OR ""CompanyId"" = @CompanyId)
              AND (@Search IS NULL OR ""Name"" ILIKE CONCAT('%', @Search, '%') OR ""Code"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY ""Code"" ASC";

        var search = string.IsNullOrWhiteSpace(request.Search) ? null : request.Search.Trim();
        var list = await conn.QueryAsync<DepartmentDto>(sql, new { request.TenantId, request.CompanyId, Search = search });
        return Result<IEnumerable<DepartmentDto>>.Success(list);
    }

    public async Task<Result<DepartmentDto>> Handle(GetDepartmentByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""ManagerName"", ""CreatedAt""
            FROM ""departments""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var item = await conn.QueryFirstOrDefaultAsync<DepartmentDto>(sql, new { request.Id, request.TenantId });
        if (item == null)
            return Result<DepartmentDto>.Failure("Department not found");

        return Result<DepartmentDto>.Success(item);
    }

    public async Task<Result<Guid>> Handle(CreateDepartmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""departments"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", ""ManagerName"", ""CreatedAt""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, @ManagerName, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Code,
            request.Name,
            request.ManagerName
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateDepartmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""departments""
            SET ""Name"" = @Name,
                ""ManagerName"" = @ManagerName
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.ManagerName
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Department not found");
    }

    public async Task<Result<bool>> Handle(DeleteDepartmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"DELETE FROM ""departments"" WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Department not found");
    }

    public async Task<Result<IEnumerable<DesignationDto>>> Handle(GetDesignationsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Title"", ""Grade"", ""BaseSalary""
            FROM ""designations""
            WHERE ""TenantId"" = @TenantId AND (@CompanyId IS NULL OR ""CompanyId"" = @CompanyId)
            ORDER BY ""Title"" ASC";

        var list = await conn.QueryAsync<DesignationDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<DesignationDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateDesignationCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""designations"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Title"", ""Grade"", ""BaseSalary""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Title, @Grade, @BaseSalary
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Title,
            request.Grade,
            request.BaseSalary
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<IEnumerable<OrgStructureNode>>> Handle(GetOrgStructureTreeQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string compSql = @"SELECT ""Id"", ""Name"" FROM ""companies"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";
        const string branchSql = @"SELECT ""Id"", ""CompanyId"", ""Name"" FROM ""branches"" WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";
        const string deptSql = @"SELECT ""Id"", ""CompanyId"", ""Name"" FROM ""departments"" WHERE ""TenantId"" = @TenantId";

        var companies = (await conn.QueryAsync(compSql, new { request.TenantId })).ToList();
        var branches = (await conn.QueryAsync(branchSql, new { request.TenantId })).ToList();
        var departments = (await conn.QueryAsync(deptSql, new { request.TenantId })).ToList();

        var nodes = new List<OrgStructureNode>();
        foreach (var c in companies)
        {
            var compNode = new OrgStructureNode { Id = c.Id, Name = c.Name, Type = "Company" };
            foreach (var b in branches.Where(x => x.CompanyId == c.Id))
            {
                compNode.Children.Add(new OrgStructureNode { Id = b.Id, Name = b.Name, Type = "Branch" });
            }
            foreach (var d in departments.Where(x => x.CompanyId == c.Id))
            {
                compNode.Children.Add(new OrgStructureNode { Id = d.Id, Name = d.Name, Type = "Department" });
            }
            nodes.Add(compNode);
        }

        return Result<IEnumerable<OrgStructureNode>>.Success(nodes);
    }
}

