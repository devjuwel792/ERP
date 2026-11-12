using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Organizations.Companies;

public record CompanyDto
{
    public Guid Id { get; init; }
    public Guid TenantId { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Code { get; init; } = string.Empty;
    public string? TaxNumber { get; init; }
    public string? CurrencyCode { get; init; } = "BDT";
    public bool IsActive { get; init; } = true;
    public int BranchCount { get; init; }
}

public record GetCompaniesQuery(Guid TenantId) : IRequest<Result<IReadOnlyList<CompanyDto>>>;

public class GetCompaniesQueryHandler : IRequestHandler<GetCompaniesQuery, Result<IReadOnlyList<CompanyDto>>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetCompaniesQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IReadOnlyList<CompanyDto>>> Handle(GetCompaniesQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT c.""Id"", c.""TenantId"", c.""Name"", c.""Code"", c.""TaxNumber"", c.""CurrencyCode"", c.""IsActive"",
                   COUNT(b.""Id"") as BranchCount
            FROM ""companies"" c
            LEFT JOIN ""branches"" b ON b.""CompanyId"" = c.""Id"" AND b.""IsDeleted"" = FALSE
            WHERE c.""TenantId"" = @TenantId AND c.""IsDeleted"" = FALSE
            GROUP BY c.""Id"", c.""TenantId"", c.""Name"", c.""Code"", c.""TaxNumber"", c.""CurrencyCode"", c.""IsActive""
            ORDER BY c.""CreatedAt"" DESC;";

        var list = await connection.QueryAsync<CompanyDto>(sql, new { request.TenantId });
        return Result<IReadOnlyList<CompanyDto>>.Success(list.ToList());
    }
}

public record GetCompanyByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<CompanyDto?>>;

public class GetCompanyByIdQueryHandler : IRequestHandler<GetCompanyByIdQuery, Result<CompanyDto?>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetCompanyByIdQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<CompanyDto?>> Handle(GetCompanyByIdQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT c.""Id"", c.""TenantId"", c.""Name"", c.""Code"", c.""TaxNumber"", c.""CurrencyCode"", c.""IsActive"",
                   COUNT(b.""Id"") as BranchCount
            FROM ""companies"" c
            LEFT JOIN ""branches"" b ON b.""CompanyId"" = c.""Id"" AND b.""IsDeleted"" = FALSE
            WHERE c.""TenantId"" = @TenantId AND c.""Id"" = @Id AND c.""IsDeleted"" = FALSE
            GROUP BY c.""Id"", c.""TenantId"", c.""Name"", c.""Code"", c.""TaxNumber"", c.""CurrencyCode"", c.""IsActive"";";

        var company = await connection.QueryFirstOrDefaultAsync<CompanyDto>(sql, new { request.TenantId, request.Id });
        return Result<CompanyDto?>.Success(company);
    }
}

public record UpdateCompanyCommand(
    Guid TenantId,
    Guid Id,
    string Name,
    string? TaxNumber,
    string? CurrencyCode,
    bool IsActive,
    Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdateCompanyCommandHandler : IRequestHandler<UpdateCompanyCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UpdateCompanyCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(UpdateCompanyCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""companies""
            SET ""Name"" = @Name,
                ""TaxNumber"" = @TaxNumber,
                ""CurrencyCode"" = @CurrencyCode,
                ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP,
                ""UpdatedBy"" = @UpdatedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new
        {
            request.Name,
            request.TaxNumber,
            request.CurrencyCode,
            request.IsActive,
            request.UpdatedBy,
            request.TenantId,
            request.Id
        });

        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Company not found or not modified.");
    }
}

public record DeleteCompanyCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteCompanyCommandHandler : IRequestHandler<DeleteCompanyCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public DeleteCompanyCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(DeleteCompanyCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""companies""
            SET ""IsDeleted"" = TRUE,
                ""DeletedAt"" = CURRENT_TIMESTAMP,
                ""DeletedBy"" = @DeletedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new { request.TenantId, request.Id, request.DeletedBy });
        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Company not found or already deleted.");
    }
}

