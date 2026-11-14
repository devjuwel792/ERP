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
    public string? TradeName { get; init; }
    public string Code { get; init; } = string.Empty;
    public string? TaxNumber { get; init; }
    public string? BinVatNumber { get; init; }
    public string? RegistrationNumber { get; init; }
    public string? TradeLicenseNo { get; init; }
    public string? Email { get; init; }
    public string? Phone { get; init; }
    public string? Website { get; init; }
    public string? AddressLine1 { get; init; }
    public string? AddressLine2 { get; init; }
    public string? City { get; init; }
    public string? Division { get; init; }
    public string? PostalCode { get; init; }
    public string? Country { get; init; } = "Bangladesh";
    public string? LogoUrl { get; init; }
    public string? DarkLogoUrl { get; init; }
    public string? SealUrl { get; init; }
    public string? SignatureUrl { get; init; }
    public string? CurrencyCode { get; init; } = "BDT";
    public bool IsActive { get; init; } = true;
    public int BranchCount { get; init; }
}

public record CompanySettingsDto
{
    public Guid Id { get; init; }
    public Guid TenantId { get; init; }
    public Guid CompanyId { get; init; }
    public string FunctionalCurrency { get; init; } = "BDT";
    public string CurrencySymbol { get; init; } = "৳";
    public string TimeZone { get; init; } = "Asia/Dhaka";
    public string DateFormat { get; init; } = "DD/MM/YYYY";
    public int FiscalYearStart { get; init; } = 7;
    public int FiscalYearEnd { get; init; } = 6;
    public string InventoryCostingMethod { get; init; } = "FIFO";
    public string InvoicePrefix { get; init; } = "INV-";
    public string PoPrefix { get; init; } = "PO-";
    public string ChallanPrefix { get; init; } = "DC-";
    public int StartingSequence { get; init; } = 1;
    public bool AllowMultiBranch { get; init; } = true;
    public bool EnforceMfa { get; init; } = false;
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
            SELECT c.""Id"", c.""TenantId"", c.""Name"", c.""TradeName"", c.""Code"", c.""TaxNumber"",
                   c.""BinVatNumber"", c.""RegistrationNumber"", c.""TradeLicenseNo"", c.""Email"",
                   c.""Phone"", c.""Website"", c.""AddressLine1"", c.""AddressLine2"", c.""City"",
                   c.""Division"", c.""PostalCode"", c.""Country"", c.""LogoUrl"", c.""DarkLogoUrl"",
                   c.""SealUrl"", c.""SignatureUrl"", c.""CurrencyCode"", c.""IsActive"",
                   COUNT(b.""Id"") as BranchCount
            FROM ""companies"" c
            LEFT JOIN ""branches"" b ON b.""CompanyId"" = c.""Id"" AND b.""IsDeleted"" = FALSE
            WHERE c.""TenantId"" = @TenantId AND c.""IsDeleted"" = FALSE
            GROUP BY c.""Id"", c.""TenantId"", c.""Name"", c.""TradeName"", c.""Code"", c.""TaxNumber"",
                     c.""BinVatNumber"", c.""RegistrationNumber"", c.""TradeLicenseNo"", c.""Email"",
                     c.""Phone"", c.""Website"", c.""AddressLine1"", c.""AddressLine2"", c.""City"",
                     c.""Division"", c.""PostalCode"", c.""Country"", c.""LogoUrl"", c.""DarkLogoUrl"",
                     c.""SealUrl"", c.""SignatureUrl"", c.""CurrencyCode"", c.""IsActive""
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
            SELECT c.""Id"", c.""TenantId"", c.""Name"", c.""TradeName"", c.""Code"", c.""TaxNumber"",
                   c.""BinVatNumber"", c.""RegistrationNumber"", c.""TradeLicenseNo"", c.""Email"",
                   c.""Phone"", c.""Website"", c.""AddressLine1"", c.""AddressLine2"", c.""City"",
                   c.""Division"", c.""PostalCode"", c.""Country"", c.""LogoUrl"", c.""DarkLogoUrl"",
                   c.""SealUrl"", c.""SignatureUrl"", c.""CurrencyCode"", c.""IsActive"",
                   COUNT(b.""Id"") as BranchCount
            FROM ""companies"" c
            LEFT JOIN ""branches"" b ON b.""CompanyId"" = c.""Id"" AND b.""IsDeleted"" = FALSE
            WHERE c.""TenantId"" = @TenantId AND c.""Id"" = @Id AND c.""IsDeleted"" = FALSE
            GROUP BY c.""Id"", c.""TenantId"", c.""Name"", c.""TradeName"", c.""Code"", c.""TaxNumber"",
                     c.""BinVatNumber"", c.""RegistrationNumber"", c.""TradeLicenseNo"", c.""Email"",
                     c.""Phone"", c.""Website"", c.""AddressLine1"", c.""AddressLine2"", c.""City"",
                     c.""Division"", c.""PostalCode"", c.""Country"", c.""LogoUrl"", c.""DarkLogoUrl"",
                     c.""SealUrl"", c.""SignatureUrl"", c.""CurrencyCode"", c.""IsActive"";";

        var company = await connection.QueryFirstOrDefaultAsync<CompanyDto>(sql, new { request.TenantId, request.Id });
        return Result<CompanyDto?>.Success(company);
    }
}

public record GetCompanySettingsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<CompanySettingsDto>>;

public class GetCompanySettingsQueryHandler : IRequestHandler<GetCompanySettingsQuery, Result<CompanySettingsDto>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetCompanySettingsQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<CompanySettingsDto>> Handle(GetCompanySettingsQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""CompanyId"", ""FunctionalCurrency"", ""CurrencySymbol"",
                   ""TimeZone"", ""DateFormat"", ""FiscalYearStart"", ""FiscalYearEnd"",
                   ""InventoryCostingMethod"", ""InvoicePrefix"", ""PoPrefix"", ""ChallanPrefix"",
                   ""StartingSequence"", ""AllowMultiBranch"", ""EnforceMfa""
            FROM ""company_settings""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId LIMIT 1;";

        var settings = await connection.QueryFirstOrDefaultAsync<CompanySettingsDto>(sql, new
        {
            request.TenantId,
            request.CompanyId
        });

        if (settings == null)
        {
            // Auto create default settings row if it doesn't exist yet
            var insertSql = @"
                INSERT INTO ""company_settings"" (
                    ""TenantId"", ""CompanyId"", ""FunctionalCurrency"", ""CurrencySymbol"",
                    ""TimeZone"", ""DateFormat"", ""FiscalYearStart"", ""FiscalYearEnd"",
                    ""InventoryCostingMethod"", ""InvoicePrefix"", ""PoPrefix"", ""ChallanPrefix"",
                    ""StartingSequence"", ""AllowMultiBranch"", ""EnforceMfa""
                )
                VALUES (
                    @TenantId, @CompanyId, 'BDT', '৳', 'Asia/Dhaka', 'DD/MM/YYYY', 7, 6,
                    'FIFO', 'INV-', 'PO-', 'DC-', 1001, TRUE, FALSE
                )
                ON CONFLICT (""CompanyId"") DO NOTHING
                RETURNING ""Id"", ""TenantId"", ""CompanyId"", ""FunctionalCurrency"", ""CurrencySymbol"",
                          ""TimeZone"", ""DateFormat"", ""FiscalYearStart"", ""FiscalYearEnd"",
                          ""InventoryCostingMethod"", ""InvoicePrefix"", ""PoPrefix"", ""ChallanPrefix"",
                          ""StartingSequence"", ""AllowMultiBranch"", ""EnforceMfa"";";

            settings = await connection.QueryFirstOrDefaultAsync<CompanySettingsDto>(insertSql, new
            {
                request.TenantId,
                request.CompanyId
            });
        }

        return Result<CompanySettingsDto>.Success(settings ?? new CompanySettingsDto
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId
        });
    }
}

public record UpdateCompanySettingsCommand(
    Guid TenantId,
    Guid CompanyId,
    string FunctionalCurrency,
    string CurrencySymbol,
    string TimeZone,
    string DateFormat,
    int FiscalYearStart,
    int FiscalYearEnd,
    string InventoryCostingMethod,
    string InvoicePrefix,
    string PoPrefix,
    string ChallanPrefix,
    int StartingSequence,
    bool AllowMultiBranch,
    bool EnforceMfa
) : IRequest<Result<bool>>;

public class UpdateCompanySettingsCommandHandler : IRequestHandler<UpdateCompanySettingsCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UpdateCompanySettingsCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(UpdateCompanySettingsCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""company_settings"" (
                ""TenantId"", ""CompanyId"", ""FunctionalCurrency"", ""CurrencySymbol"",
                ""TimeZone"", ""DateFormat"", ""FiscalYearStart"", ""FiscalYearEnd"",
                ""InventoryCostingMethod"", ""InvoicePrefix"", ""PoPrefix"", ""ChallanPrefix"",
                ""StartingSequence"", ""AllowMultiBranch"", ""EnforceMfa"", ""UpdatedAt""
            )
            VALUES (
                @TenantId, @CompanyId, @FunctionalCurrency, @CurrencySymbol,
                @TimeZone, @DateFormat, @FiscalYearStart, @FiscalYearEnd,
                @InventoryCostingMethod, @InvoicePrefix, @PoPrefix, @ChallanPrefix,
                @StartingSequence, @AllowMultiBranch, @EnforceMfa, CURRENT_TIMESTAMP
            )
            ON CONFLICT (""CompanyId"") DO UPDATE 
            SET ""FunctionalCurrency"" = EXCLUDED.""FunctionalCurrency"",
                ""CurrencySymbol"" = EXCLUDED.""CurrencySymbol"",
                ""TimeZone"" = EXCLUDED.""TimeZone"",
                ""DateFormat"" = EXCLUDED.""DateFormat"",
                ""FiscalYearStart"" = EXCLUDED.""FiscalYearStart"",
                ""FiscalYearEnd"" = EXCLUDED.""FiscalYearEnd"",
                ""InventoryCostingMethod"" = EXCLUDED.""InventoryCostingMethod"",
                ""InvoicePrefix"" = EXCLUDED.""InvoicePrefix"",
                ""PoPrefix"" = EXCLUDED.""PoPrefix"",
                ""ChallanPrefix"" = EXCLUDED.""ChallanPrefix"",
                ""StartingSequence"" = EXCLUDED.""StartingSequence"",
                ""AllowMultiBranch"" = EXCLUDED.""AllowMultiBranch"",
                ""EnforceMfa"" = EXCLUDED.""EnforceMfa"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP;";

        await connection.ExecuteAsync(sql, request);
        return Result<bool>.Success(true);
    }
}

public record UpdateCompanyCommand(
    Guid TenantId,
    Guid Id,
    string Name,
    string? TradeName,
    string? TaxNumber,
    string? BinVatNumber,
    string? RegistrationNumber,
    string? TradeLicenseNo,
    string? Email,
    string? Phone,
    string? Website,
    string? AddressLine1,
    string? AddressLine2,
    string? City,
    string? Division,
    string? PostalCode,
    string? Country,
    string? LogoUrl,
    string? DarkLogoUrl,
    string? SealUrl,
    string? SignatureUrl,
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
                ""TradeName"" = @TradeName,
                ""TaxNumber"" = @TaxNumber,
                ""BinVatNumber"" = @BinVatNumber,
                ""RegistrationNumber"" = @RegistrationNumber,
                ""TradeLicenseNo"" = @TradeLicenseNo,
                ""Email"" = @Email,
                ""Phone"" = @Phone,
                ""Website"" = @Website,
                ""AddressLine1"" = @AddressLine1,
                ""AddressLine2"" = @AddressLine2,
                ""City"" = @City,
                ""Division"" = @Division,
                ""PostalCode"" = @PostalCode,
                ""Country"" = @Country,
                ""LogoUrl"" = @LogoUrl,
                ""DarkLogoUrl"" = @DarkLogoUrl,
                ""SealUrl"" = @SealUrl,
                ""SignatureUrl"" = @SignatureUrl,
                ""CurrencyCode"" = @CurrencyCode,
                ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP,
                ""UpdatedBy"" = @UpdatedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new
        {
            request.Name,
            request.TradeName,
            request.TaxNumber,
            request.BinVatNumber,
            request.RegistrationNumber,
            request.TradeLicenseNo,
            request.Email,
            request.Phone,
            request.Website,
            request.AddressLine1,
            request.AddressLine2,
            request.City,
            request.Division,
            request.PostalCode,
            request.Country,
            request.LogoUrl,
            request.DarkLogoUrl,
            request.SealUrl,
            request.SignatureUrl,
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
