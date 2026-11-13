using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Masters;

public record BusinessPartnerDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public int Type { get; init; } // 1: Customer, 2: Supplier, 3: Both
    public string? Email { get; init; }
    public string? Phone { get; init; }
    public string? Address { get; init; }
    public string? TaxNumber { get; init; }
    public decimal CreditLimit { get; init; }
    public bool IsActive { get; init; }
}

public record GetBusinessPartnersQuery(Guid TenantId, Guid? CompanyId, int? Type) : IRequest<Result<IEnumerable<BusinessPartnerDto>>>;

public record GetBusinessPartnerByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<BusinessPartnerDto>>;

public record CreateBusinessPartnerCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    int Type,
    string? Email,
    string? Phone,
    string? Address,
    string? TaxNumber,
    decimal CreditLimit
) : IRequest<Result<Guid>>;

public record UpdateBusinessPartnerCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    string? Email,
    string? Phone,
    string? Address,
    decimal CreditLimit,
    bool IsActive
) : IRequest<Result<bool>>;

public record DeleteBusinessPartnerCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record ProductCategoryDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public Guid? ParentId { get; init; }
    public bool IsActive { get; init; }
}

public record GetProductCategoriesQuery(Guid TenantId, Guid? CompanyId) : IRequest<Result<IEnumerable<ProductCategoryDto>>>;

public record CreateProductCategoryCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    Guid? ParentId
) : IRequest<Result<Guid>>;

public record UnitOfMeasureDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Symbol { get; init; } = string.Empty;
    public decimal BaseConversionRate { get; init; }
    public bool IsActive { get; init; }
}

public record GetUnitsOfMeasureQuery(Guid TenantId) : IRequest<Result<IEnumerable<UnitOfMeasureDto>>>;

public record CreateUnitOfMeasureCommand(
    Guid TenantId,
    string Code,
    string Name,
    string Symbol,
    decimal BaseConversionRate
) : IRequest<Result<Guid>>;

public class MasterDataHandlers :
    IRequestHandler<GetBusinessPartnersQuery, Result<IEnumerable<BusinessPartnerDto>>>,
    IRequestHandler<GetBusinessPartnerByIdQuery, Result<BusinessPartnerDto>>,
    IRequestHandler<CreateBusinessPartnerCommand, Result<Guid>>,
    IRequestHandler<UpdateBusinessPartnerCommand, Result<bool>>,
    IRequestHandler<DeleteBusinessPartnerCommand, Result<bool>>,
    IRequestHandler<GetProductCategoriesQuery, Result<IEnumerable<ProductCategoryDto>>>,
    IRequestHandler<CreateProductCategoryCommand, Result<Guid>>,
    IRequestHandler<GetUnitsOfMeasureQuery, Result<IEnumerable<UnitOfMeasureDto>>>,
    IRequestHandler<CreateUnitOfMeasureCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public MasterDataHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<BusinessPartnerDto>>> Handle(GetBusinessPartnersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""Type"", ""Email"", 
                   ""Phone"", ""Address"", ""TaxNumber"", ""CreditLimit"", ""IsActive""
            FROM ""businesspartners""
            WHERE ""TenantId"" = @TenantId 
              AND (@CompanyId IS NULL OR ""CompanyId"" = @CompanyId)
              AND (@Type IS NULL OR ""Type"" = @Type OR ""Type"" = 3)
              AND ""IsDeleted"" = FALSE
            ORDER BY ""Name"" ASC";

        var list = await conn.QueryAsync<BusinessPartnerDto>(sql, new { request.TenantId, request.CompanyId, request.Type });
        return Result<IEnumerable<BusinessPartnerDto>>.Success(list);
    }

    public async Task<Result<BusinessPartnerDto>> Handle(GetBusinessPartnerByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""Type"", ""Email"", 
                   ""Phone"", ""Address"", ""TaxNumber"", ""CreditLimit"", ""IsActive""
            FROM ""businesspartners""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var item = await conn.QueryFirstOrDefaultAsync<BusinessPartnerDto>(sql, new { request.Id, request.TenantId });
        if (item == null)
            return Result<BusinessPartnerDto>.Failure("Partner not found");

        return Result<BusinessPartnerDto>.Success(item);
    }

    public async Task<Result<Guid>> Handle(CreateBusinessPartnerCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""businesspartners"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", 
                ""Type"", ""Email"", ""Phone"", ""Address"", ""TaxNumber"", 
                ""CreditLimit"", ""IsActive"", ""CreatedAt"", ""CreatedBy"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, 
                @Type, @Email, @Phone, @Address, @TaxNumber, 
                @CreditLimit, TRUE, CURRENT_TIMESTAMP, @TenantId, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Code,
            request.Name,
            request.Type,
            request.Email,
            request.Phone,
            request.Address,
            request.TaxNumber,
            request.CreditLimit
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateBusinessPartnerCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""businesspartners""
            SET ""Name"" = @Name,
                ""Email"" = @Email,
                ""Phone"" = @Phone,
                ""Address"" = @Address,
                ""CreditLimit"" = @CreditLimit,
                ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.Email,
            request.Phone,
            request.Address,
            request.CreditLimit,
            request.IsActive
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Partner not found");
    }

    public async Task<Result<bool>> Handle(DeleteBusinessPartnerCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""businesspartners""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Partner not found");
    }

    public async Task<Result<IEnumerable<ProductCategoryDto>>> Handle(GetProductCategoriesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""Code"", ""Name"", ""ParentId"", ""IsActive""
            FROM ""productcategories""
            WHERE ""TenantId"" = @TenantId AND (@CompanyId IS NULL OR ""CompanyId"" = @CompanyId) AND ""IsDeleted"" = FALSE
            ORDER BY ""Code"" ASC";

        var list = await conn.QueryAsync<ProductCategoryDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<ProductCategoryDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateProductCategoryCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""productcategories"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", 
                ""ParentId"", ""IsActive"", ""CreatedAt"", ""CreatedBy"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, 
                @ParentId, TRUE, CURRENT_TIMESTAMP, @TenantId, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Code,
            request.Name,
            request.ParentId
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<IEnumerable<UnitOfMeasureDto>>> Handle(GetUnitsOfMeasureQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""Code"", ""Name"", ""Symbol"", ""BaseConversionRate"", ""IsActive""
            FROM ""unitsofmeasure""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""Code"" ASC";

        var list = await conn.QueryAsync<UnitOfMeasureDto>(sql, new { request.TenantId });
        return Result<IEnumerable<UnitOfMeasureDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateUnitOfMeasureCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""unitsofmeasure"" (
                ""Id"", ""TenantId"", ""Code"", ""Name"", ""Symbol"", 
                ""BaseConversionRate"", ""IsActive"", ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @Code, @Name, @Symbol, 
                @BaseConversionRate, TRUE, CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.Code,
            request.Name,
            request.Symbol,
            request.BaseConversionRate
        });

        return Result<Guid>.Success(id);
    }
}

