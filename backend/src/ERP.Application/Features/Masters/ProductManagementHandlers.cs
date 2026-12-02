using System.Text.RegularExpressions;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Masters.ProductManagement;

// ============================================================
// HELPER
// ============================================================
internal static class SlugHelper
{
    public static string GenerateSlug(string name)
    {
        var slug = name.ToLower().Trim();
        slug = Regex.Replace(slug, @"[^a-z0-9\s-]", "");
        slug = Regex.Replace(slug, @"\s+", "-");
        slug = Regex.Replace(slug, @"-+", "-");
        return slug.Trim('-');
    }
}

// ============================================================
// BRAND DTOs & HANDLERS
// ============================================================

public class BrandDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string? Code { get; init; }
    public string? Slug { get; init; }
    public string? LogoUrl { get; init; }
    public bool IsActive { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
}

public class BrandDropdownDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string? LogoUrl { get; init; }
}

public record GetBrandsQuery(
    Guid TenantId, Guid CompanyId,
    int Page = 1, int Limit = 20, string? Search = null
) : IRequest<Result<PagedResult<BrandDto>>>;

public class GetBrandsQueryHandler : IRequestHandler<GetBrandsQuery, Result<PagedResult<BrandDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetBrandsQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<PagedResult<BrandDto>>> Handle(GetBrandsQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var offset = (q.Page - 1) * q.Limit;
        var searchParam = string.IsNullOrWhiteSpace(q.Search) ? null : $"%{q.Search}%";
        var where = "WHERE b.\"TenantId\" = @TenantId AND b.\"CompanyId\" = @CompanyId AND b.\"IsDeleted\" = FALSE"
                  + (searchParam != null ? " AND b.\"Name\" ILIKE @Search" : "");

        var total = await conn.ExecuteScalarAsync<int>(
            $@"SELECT COUNT(*) FROM ""productbrands"" b {where}",
            new { q.TenantId, q.CompanyId, Search = searchParam });

        var items = await conn.QueryAsync<BrandDto>(
            $@"SELECT b.""Id"", b.""Name"", b.""Code"", b.""Slug"", b.""LogoUrl"", b.""IsActive"", b.""CreatedAt""
               FROM ""productbrands"" b {where}
               ORDER BY b.""CreatedAt"" DESC
               LIMIT @Limit OFFSET @Offset",
            new { q.TenantId, q.CompanyId, Search = searchParam, Limit = q.Limit, Offset = offset });

        return Result<PagedResult<BrandDto>>.Success(new PagedResult<BrandDto>(items.ToList(), total, q.Page, q.Limit));
    }
}

public record GetBrandsDropdownQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<BrandDropdownDto>>>;

public class GetBrandsDropdownQueryHandler : IRequestHandler<GetBrandsDropdownQuery, Result<IReadOnlyList<BrandDropdownDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetBrandsDropdownQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<BrandDropdownDto>>> Handle(GetBrandsDropdownQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var items = await conn.QueryAsync<BrandDropdownDto>(
            @"SELECT ""Id"", ""Name"", ""LogoUrl"" FROM ""productbrands""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND ""IsDeleted"" = FALSE AND ""IsActive"" = TRUE
              ORDER BY ""Name"" ASC",
            new { q.TenantId, q.CompanyId });
        return Result<IReadOnlyList<BrandDropdownDto>>.Success(items.ToList());
    }
}

public record GetBrandByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<BrandDto?>>;

public class GetBrandByIdQueryHandler : IRequestHandler<GetBrandByIdQuery, Result<BrandDto?>>
{
    private readonly IDbConnectionFactory _db;
    public GetBrandByIdQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<BrandDto?>> Handle(GetBrandByIdQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var item = await conn.QueryFirstOrDefaultAsync<BrandDto>(
            @"SELECT ""Id"", ""Name"", ""Code"", ""Slug"", ""LogoUrl"", ""IsActive"", ""CreatedAt""
              FROM ""productbrands""
              WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE",
            new { q.TenantId, q.Id });
        return Result<BrandDto?>.Success(item);
    }
}

public record CreateBrandCommand(
    Guid TenantId, Guid CompanyId, string Name, string? Code, string? LogoUrl, Guid CreatedBy
) : IRequest<Result<Guid>>;

public class CreateBrandCommandHandler : IRequestHandler<CreateBrandCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;
    public CreateBrandCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<Guid>> Handle(CreateBrandCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var exists = await conn.ExecuteScalarAsync<int>(
            @"SELECT COUNT(*) FROM ""productbrands""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND lower(""Name"") = lower(@Name) AND ""IsDeleted"" = FALSE",
            new { cmd.TenantId, cmd.CompanyId, cmd.Name });
        if (exists > 0) return Result<Guid>.Failure("Brand with this name already exists.");

        var id = Guid.NewGuid();
        var slug = SlugHelper.GenerateSlug(cmd.Name);
        await conn.ExecuteAsync(
            @"INSERT INTO ""productbrands"" (""Id"",""TenantId"",""CompanyId"",""Name"",""Code"",""Slug"",""LogoUrl"",""CreatedBy"")
              VALUES (@Id,@TenantId,@CompanyId,@Name,@Code,@Slug,@LogoUrl,@CreatedBy)",
            new { Id = id, cmd.TenantId, cmd.CompanyId, cmd.Name, cmd.Code, Slug = slug, cmd.LogoUrl, cmd.CreatedBy });
        return Result<Guid>.Success(id);
    }
}

public record UpdateBrandCommand(
    Guid TenantId, Guid Id, string? Name, string? Code, string? LogoUrl, bool? IsActive, Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdateBrandCommandHandler : IRequestHandler<UpdateBrandCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateBrandCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateBrandCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var current = await conn.QueryFirstOrDefaultAsync<BrandDto>(
            @"SELECT ""Id"",""Name"",""Code"",""Slug"",""LogoUrl"",""IsActive"",""CreatedAt"" FROM ""productbrands""
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId });
        if (current == null) return Result<bool>.Failure("Brand not found.");

        if (!string.IsNullOrWhiteSpace(cmd.Name) && !string.Equals(cmd.Name, current.Name, StringComparison.OrdinalIgnoreCase))
        {
            var dup = await conn.ExecuteScalarAsync<int>(
                @"SELECT COUNT(*) FROM ""productbrands""
                  WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                    AND lower(""Name"") = lower(@Name) AND ""Id"" != @Id AND ""IsDeleted"" = FALSE",
                new { cmd.TenantId, CompanyId = Guid.Empty, cmd.Name, cmd.Id }); // CompanyId lookup from current is fine
            if (dup > 0) return Result<bool>.Failure("Another brand with this name already exists.");
        }

        var newName = cmd.Name ?? current.Name;
        var newSlug = !string.IsNullOrWhiteSpace(cmd.Name) ? SlugHelper.GenerateSlug(cmd.Name!) : current.Slug;

        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productbrands"" SET
                ""Name"" = @Name, ""Code"" = @Code, ""Slug"" = @Slug, ""LogoUrl"" = @LogoUrl,
                ""IsActive"" = @IsActive, ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new
            {
                Name = newName, Code = cmd.Code ?? current.Code, Slug = newSlug,
                LogoUrl = cmd.LogoUrl ?? current.LogoUrl,
                IsActive = cmd.IsActive ?? current.IsActive, cmd.UpdatedBy, cmd.Id, cmd.TenantId
            });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Brand not found.");
    }
}

public record UpdateBrandStatusCommand(Guid TenantId, Guid Id, bool IsActive, Guid UpdatedBy) : IRequest<Result<bool>>;

public class UpdateBrandStatusCommandHandler : IRequestHandler<UpdateBrandStatusCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateBrandStatusCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateBrandStatusCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productbrands"" SET ""IsActive"" = @IsActive, ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.IsActive, cmd.UpdatedBy, cmd.Id, cmd.TenantId });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Brand not found.");
    }
}

public record DeleteBrandCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteBrandCommandHandler : IRequestHandler<DeleteBrandCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public DeleteBrandCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(DeleteBrandCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productbrands"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP, ""DeletedBy"" = @DeletedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId, cmd.DeletedBy });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Brand not found.");
    }
}

// ============================================================
// CATEGORY DTOs & HANDLERS
// ============================================================

public class CategoryDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string? Code { get; init; }
    public string? Slug { get; init; }
    public string? Description { get; init; }
    public string? ImageUrl { get; init; }
    public Guid? ParentId { get; init; }
    public string? ParentName { get; init; }
    public bool IsActive { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
}

public class CategoryDropdownDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public Guid? ParentId { get; init; }
}

public record GetCategoriesQuery(
    Guid TenantId, Guid CompanyId,
    int Page = 1, int Limit = 20, string? Search = null
) : IRequest<Result<PagedResult<CategoryDto>>>;

public class GetCategoriesQueryHandler : IRequestHandler<GetCategoriesQuery, Result<PagedResult<CategoryDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetCategoriesQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<PagedResult<CategoryDto>>> Handle(GetCategoriesQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var offset = (q.Page - 1) * q.Limit;
        var searchParam = string.IsNullOrWhiteSpace(q.Search) ? null : $"%{q.Search}%";
        var where = "WHERE c.\"TenantId\" = @TenantId AND c.\"CompanyId\" = @CompanyId AND c.\"IsDeleted\" = FALSE"
                  + (searchParam != null ? " AND c.\"Name\" ILIKE @Search" : "");

        var total = await conn.ExecuteScalarAsync<int>(
            $@"SELECT COUNT(*) FROM ""productcategories"" c {where}",
            new { q.TenantId, q.CompanyId, Search = searchParam });

        var items = await conn.QueryAsync<CategoryDto>(
            $@"SELECT c.""Id"", c.""Name"", c.""Code"", c.""Slug"", c.""Description"", c.""ImageUrl"",
                      c.""ParentId"", p.""Name"" AS ""ParentName"", c.""IsActive"", c.""CreatedAt""
               FROM ""productcategories"" c
               LEFT JOIN ""productcategories"" p ON p.""Id"" = c.""ParentId"" AND p.""IsDeleted"" = FALSE
               {where}
               ORDER BY c.""CreatedAt"" DESC
               LIMIT @Limit OFFSET @Offset",
            new { q.TenantId, q.CompanyId, Search = searchParam, Limit = q.Limit, Offset = offset });

        return Result<PagedResult<CategoryDto>>.Success(new PagedResult<CategoryDto>(items.ToList(), total, q.Page, q.Limit));
    }
}

public record GetCategoriesDropdownQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<CategoryDropdownDto>>>;

public class GetCategoriesDropdownQueryHandler : IRequestHandler<GetCategoriesDropdownQuery, Result<IReadOnlyList<CategoryDropdownDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetCategoriesDropdownQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<CategoryDropdownDto>>> Handle(GetCategoriesDropdownQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var items = await conn.QueryAsync<CategoryDropdownDto>(
            @"SELECT ""Id"", ""Name"", ""ParentId"" FROM ""productcategories""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND ""IsDeleted"" = FALSE AND ""IsActive"" = TRUE
              ORDER BY ""Name"" ASC",
            new { q.TenantId, q.CompanyId });
        return Result<IReadOnlyList<CategoryDropdownDto>>.Success(items.ToList());
    }
}

public record GetCategoryByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<CategoryDto?>>;

public class GetCategoryByIdQueryHandler : IRequestHandler<GetCategoryByIdQuery, Result<CategoryDto?>>
{
    private readonly IDbConnectionFactory _db;
    public GetCategoryByIdQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<CategoryDto?>> Handle(GetCategoryByIdQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var item = await conn.QueryFirstOrDefaultAsync<CategoryDto>(
            @"SELECT c.""Id"", c.""Name"", c.""Code"", c.""Slug"", c.""Description"", c.""ImageUrl"",
                     c.""ParentId"", p.""Name"" AS ""ParentName"", c.""IsActive"", c.""CreatedAt""
              FROM ""productcategories"" c
              LEFT JOIN ""productcategories"" p ON p.""Id"" = c.""ParentId""
              WHERE c.""TenantId"" = @TenantId AND c.""Id"" = @Id AND c.""IsDeleted"" = FALSE",
            new { q.TenantId, q.Id });
        return Result<CategoryDto?>.Success(item);
    }
}

public record CreateCategoryCommand(
    Guid TenantId, Guid CompanyId, string Name, string? Code, string? Description,
    string? ImageUrl, Guid? ParentId, Guid CreatedBy
) : IRequest<Result<Guid>>;

public class CreateCategoryCommandHandler : IRequestHandler<CreateCategoryCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;
    public CreateCategoryCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<Guid>> Handle(CreateCategoryCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var exists = await conn.ExecuteScalarAsync<int>(
            @"SELECT COUNT(*) FROM ""productcategories""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND lower(""Name"") = lower(@Name) AND ""IsDeleted"" = FALSE",
            new { cmd.TenantId, cmd.CompanyId, cmd.Name });
        if (exists > 0) return Result<Guid>.Failure("Category with this name already exists.");

        var id = Guid.NewGuid();
        var slug = SlugHelper.GenerateSlug(cmd.Name);
        await conn.ExecuteAsync(
            @"INSERT INTO ""productcategories""
                (""Id"",""TenantId"",""CompanyId"",""Code"",""Name"",""Slug"",""Description"",""ImageUrl"",""ParentId"",""CreatedBy"")
              VALUES (@Id,@TenantId,@CompanyId,@Code,@Name,@Slug,@Description,@ImageUrl,@ParentId,@CreatedBy)",
            new { Id = id, cmd.TenantId, cmd.CompanyId, Code = cmd.Code ?? "", cmd.Name, Slug = slug, cmd.Description, cmd.ImageUrl, cmd.ParentId, cmd.CreatedBy });
        return Result<Guid>.Success(id);
    }
}

public record UpdateCategoryCommand(
    Guid TenantId, Guid Id, string? Name, string? Code, string? Description,
    string? ImageUrl, Guid? ParentId, bool? IsActive, Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdateCategoryCommandHandler : IRequestHandler<UpdateCategoryCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateCategoryCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateCategoryCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var current = await conn.QueryFirstOrDefaultAsync<CategoryDto>(
            @"SELECT c.""Id"",c.""Name"",c.""Code"",c.""Slug"",c.""Description"",c.""ImageUrl"",c.""ParentId"",null as ""ParentName"",c.""IsActive"",c.""CreatedAt""
              FROM ""productcategories"" c WHERE c.""Id"" = @Id AND c.""TenantId"" = @TenantId AND c.""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId });
        if (current == null) return Result<bool>.Failure("Category not found.");

        if (cmd.ParentId == cmd.Id) return Result<bool>.Failure("Category cannot be its own parent.");

        var newName = cmd.Name ?? current.Name;
        var newSlug = !string.IsNullOrWhiteSpace(cmd.Name) ? SlugHelper.GenerateSlug(cmd.Name!) : current.Slug;
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productcategories"" SET
                ""Name"" = @Name, ""Code"" = @Code, ""Slug"" = @Slug, ""Description"" = @Description,
                ""ImageUrl"" = @ImageUrl, ""ParentId"" = @ParentId, ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new
            {
                Name = newName, Code = cmd.Code ?? current.Code, Slug = newSlug,
                Description = cmd.Description ?? current.Description, ImageUrl = cmd.ImageUrl ?? current.ImageUrl,
                ParentId = cmd.ParentId ?? current.ParentId, IsActive = cmd.IsActive ?? current.IsActive,
                cmd.UpdatedBy, cmd.Id, cmd.TenantId
            });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Category not found.");
    }
}

public record DeleteCategoryCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteCategoryCommandHandler : IRequestHandler<DeleteCategoryCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public DeleteCategoryCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(DeleteCategoryCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productcategories"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP, ""DeletedBy"" = @DeletedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId, cmd.DeletedBy });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Category not found.");
    }
}

// ============================================================
// ATTRIBUTE DTOs & HANDLERS
// ============================================================

public class AttributeValueDto
{
    public Guid Id { get; init; }
    public Guid AttributeId { get; init; }
    public string Value { get; init; } = "";
    public string? HexColor { get; init; }
    public bool IsActive { get; init; }
}

public class AttributeDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string? Code { get; init; }
    public bool IsActive { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public List<AttributeValueDto> Values { get; set; } = new();
}

public class AttributeDropdownDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
}

public record GetAttributesQuery(
    Guid TenantId, Guid CompanyId,
    int Page = 1, int Limit = 20, string? Search = null
) : IRequest<Result<PagedResult<AttributeDto>>>;

public class GetAttributesQueryHandler : IRequestHandler<GetAttributesQuery, Result<PagedResult<AttributeDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetAttributesQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<PagedResult<AttributeDto>>> Handle(GetAttributesQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var offset = (q.Page - 1) * q.Limit;
        var searchParam = string.IsNullOrWhiteSpace(q.Search) ? null : $"%{q.Search}%";
        var where = "WHERE a.\"TenantId\" = @TenantId AND a.\"CompanyId\" = @CompanyId AND a.\"IsDeleted\" = FALSE"
                  + (searchParam != null ? " AND a.\"Name\" ILIKE @Search" : "");

        var total = await conn.ExecuteScalarAsync<int>(
            $@"SELECT COUNT(*) FROM ""productattributes"" a {where}",
            new { q.TenantId, q.CompanyId, Search = searchParam });

        var items = (await conn.QueryAsync<AttributeDto>(
            $@"SELECT a.""Id"", a.""Name"", a.""Code"", a.""IsActive"", a.""CreatedAt""
               FROM ""productattributes"" a {where}
               ORDER BY a.""CreatedAt"" DESC
               LIMIT @Limit OFFSET @Offset",
            new { q.TenantId, q.CompanyId, Search = searchParam, Limit = q.Limit, Offset = offset })).ToList();

        return Result<PagedResult<AttributeDto>>.Success(new PagedResult<AttributeDto>(items, total, q.Page, q.Limit));
    }
}

public record GetAttributesDropdownQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<AttributeDropdownDto>>>;

public class GetAttributesDropdownQueryHandler : IRequestHandler<GetAttributesDropdownQuery, Result<IReadOnlyList<AttributeDropdownDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetAttributesDropdownQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<AttributeDropdownDto>>> Handle(GetAttributesDropdownQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var items = await conn.QueryAsync<AttributeDropdownDto>(
            @"SELECT ""Id"", ""Name"" FROM ""productattributes""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND ""IsDeleted"" = FALSE AND ""IsActive"" = TRUE
              ORDER BY ""Name"" ASC",
            new { q.TenantId, q.CompanyId });
        return Result<IReadOnlyList<AttributeDropdownDto>>.Success(items.ToList());
    }
}

public record GetAttributeByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<AttributeDto?>>;

public class GetAttributeByIdQueryHandler : IRequestHandler<GetAttributeByIdQuery, Result<AttributeDto?>>
{
    private readonly IDbConnectionFactory _db;
    public GetAttributeByIdQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<AttributeDto?>> Handle(GetAttributeByIdQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var attr = await conn.QueryFirstOrDefaultAsync<AttributeDto>(
            @"SELECT ""Id"", ""Name"", ""Code"", ""IsActive"", ""CreatedAt""
              FROM ""productattributes""
              WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE",
            new { q.TenantId, q.Id });
        if (attr == null) return Result<AttributeDto?>.Success(null);

        var values = await conn.QueryAsync<AttributeValueDto>(
            @"SELECT ""Id"", ""AttributeId"", ""Value"", ""HexColor"", ""IsActive""
              FROM ""productattributevalues""
              WHERE ""AttributeId"" = @AttrId AND ""IsDeleted"" = FALSE
              ORDER BY ""Value"" ASC",
            new { AttrId = attr.Id });

        attr.Values.AddRange(values);
        return Result<AttributeDto?>.Success(attr);
    }
}

public record GetAttributeValuesQuery(Guid TenantId, Guid AttributeId) : IRequest<Result<IReadOnlyList<AttributeValueDto>>>;

public class GetAttributeValuesQueryHandler : IRequestHandler<GetAttributeValuesQuery, Result<IReadOnlyList<AttributeValueDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetAttributeValuesQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<AttributeValueDto>>> Handle(GetAttributeValuesQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var values = await conn.QueryAsync<AttributeValueDto>(
            @"SELECT ""Id"", ""AttributeId"", ""Value"", ""HexColor"", ""IsActive""
              FROM ""productattributevalues""
              WHERE ""TenantId"" = @TenantId AND ""AttributeId"" = @AttributeId AND ""IsDeleted"" = FALSE
              ORDER BY ""Value"" ASC",
            new { q.TenantId, q.AttributeId });
        return Result<IReadOnlyList<AttributeValueDto>>.Success(values.ToList());
    }
}

public record CreateAttributeCommand(Guid TenantId, Guid CompanyId, string Name, string? Code, Guid CreatedBy) : IRequest<Result<Guid>>;

public class CreateAttributeCommandHandler : IRequestHandler<CreateAttributeCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;
    public CreateAttributeCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<Guid>> Handle(CreateAttributeCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var exists = await conn.ExecuteScalarAsync<int>(
            @"SELECT COUNT(*) FROM ""productattributes""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND lower(""Name"") = lower(@Name) AND ""IsDeleted"" = FALSE",
            new { cmd.TenantId, cmd.CompanyId, cmd.Name });
        if (exists > 0) return Result<Guid>.Failure("Attribute with this name already exists.");

        var id = Guid.NewGuid();
        await conn.ExecuteAsync(
            @"INSERT INTO ""productattributes"" (""Id"",""TenantId"",""CompanyId"",""Name"",""Code"",""CreatedBy"")
              VALUES (@Id,@TenantId,@CompanyId,@Name,@Code,@CreatedBy)",
            new { Id = id, cmd.TenantId, cmd.CompanyId, cmd.Name, cmd.Code, cmd.CreatedBy });
        return Result<Guid>.Success(id);
    }
}

public record UpdateAttributeCommand(Guid TenantId, Guid Id, string? Name, string? Code, bool? IsActive, Guid UpdatedBy) : IRequest<Result<bool>>;

public class UpdateAttributeCommandHandler : IRequestHandler<UpdateAttributeCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateAttributeCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateAttributeCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var current = await conn.QueryFirstOrDefaultAsync<AttributeDto>(
            @"SELECT ""Id"",""Name"",""Code"",""IsActive"",""CreatedAt"" FROM ""productattributes""
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId });
        if (current == null) return Result<bool>.Failure("Attribute not found.");

        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productattributes"" SET
                ""Name"" = @Name, ""Code"" = @Code, ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { Name = cmd.Name ?? current.Name, Code = cmd.Code ?? current.Code, IsActive = cmd.IsActive ?? current.IsActive, cmd.UpdatedBy, cmd.Id, cmd.TenantId });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Attribute not found.");
    }
}

public record UpdateAttributeStatusCommand(Guid TenantId, Guid Id, bool IsActive, Guid UpdatedBy) : IRequest<Result<bool>>;

public class UpdateAttributeStatusCommandHandler : IRequestHandler<UpdateAttributeStatusCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateAttributeStatusCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateAttributeStatusCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productattributes"" SET ""IsActive"" = @IsActive, ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.IsActive, cmd.UpdatedBy, cmd.Id, cmd.TenantId });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Attribute not found.");
    }
}

public record DeleteAttributeCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteAttributeCommandHandler : IRequestHandler<DeleteAttributeCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public DeleteAttributeCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(DeleteAttributeCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productattributes"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP, ""DeletedBy"" = @DeletedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId, cmd.DeletedBy });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Attribute not found.");
    }
}

public record AddAttributeValueCommand(Guid TenantId, Guid AttributeId, string Value, string? HexColor, Guid CreatedBy) : IRequest<Result<Guid>>;

public class AddAttributeValueCommandHandler : IRequestHandler<AddAttributeValueCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;
    public AddAttributeValueCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<Guid>> Handle(AddAttributeValueCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        await conn.ExecuteAsync(
            @"INSERT INTO ""productattributevalues"" (""Id"",""TenantId"",""AttributeId"",""Value"",""HexColor"",""CreatedBy"")
              VALUES (@Id,@TenantId,@AttributeId,@Value,@HexColor,@CreatedBy)",
            new { Id = id, cmd.TenantId, cmd.AttributeId, cmd.Value, cmd.HexColor, cmd.CreatedBy });
        return Result<Guid>.Success(id);
    }
}

public record UpdateAttributeValueCommand(Guid TenantId, Guid Id, Guid AttributeId, string? Value, string? HexColor, bool? IsActive, Guid UpdatedBy) : IRequest<Result<bool>>;

public class UpdateAttributeValueCommandHandler : IRequestHandler<UpdateAttributeValueCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateAttributeValueCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateAttributeValueCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var current = await conn.QueryFirstOrDefaultAsync<AttributeValueDto>(
            @"SELECT ""Id"",""AttributeId"",""Value"",""HexColor"",""IsActive""
              FROM ""productattributevalues""
              WHERE ""Id"" = @Id AND ""AttributeId"" = @AttributeId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.AttributeId });
        if (current == null) return Result<bool>.Failure("Attribute value not found.");

        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productattributevalues"" SET ""Value"" = @Value, ""HexColor"" = @HexColor, ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""AttributeId"" = @AttributeId AND ""IsDeleted"" = FALSE",
            new { Value = cmd.Value ?? current.Value, HexColor = cmd.HexColor ?? current.HexColor, IsActive = cmd.IsActive ?? current.IsActive, cmd.UpdatedBy, cmd.Id, cmd.AttributeId });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Attribute value not found.");
    }
}

public record DeleteAttributeValueCommand(Guid TenantId, Guid Id, Guid AttributeId, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteAttributeValueCommandHandler : IRequestHandler<DeleteAttributeValueCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public DeleteAttributeValueCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(DeleteAttributeValueCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""productattributevalues"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP, ""DeletedBy"" = @DeletedBy
              WHERE ""Id"" = @Id AND ""AttributeId"" = @AttributeId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.AttributeId, cmd.DeletedBy });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Attribute value not found.");
    }
}

// ============================================================
// UNIT DTOs & HANDLERS
// ============================================================

public class UnitDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string Symbol { get; init; } = "";
    public Guid? BaseUnitId { get; init; }
    public string? BaseUnitName { get; init; }
    public decimal ConversionFactor { get; init; }
    public string ConversionOperator { get; init; } = "*";
    public bool IsActive { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
}

public class UnitDropdownDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string Symbol { get; init; } = "";
    public Guid? BaseUnitId { get; init; }
    public decimal ConversionFactor { get; init; } = 1;
    public string ConversionOperator { get; init; } = "*";
}

public record GetUnitsQuery(
    Guid TenantId, Guid CompanyId,
    int Page = 1, int Limit = 20, string? Search = null
) : IRequest<Result<PagedResult<UnitDto>>>;

public class GetUnitsQueryHandler : IRequestHandler<GetUnitsQuery, Result<PagedResult<UnitDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetUnitsQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<PagedResult<UnitDto>>> Handle(GetUnitsQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var offset = (q.Page - 1) * q.Limit;
        var searchParam = string.IsNullOrWhiteSpace(q.Search) ? null : $"%{q.Search}%";
        var where = "WHERE u.\"TenantId\" = @TenantId AND u.\"CompanyId\" = @CompanyId AND u.\"IsDeleted\" = FALSE"
                  + (searchParam != null ? " AND (u.\"Name\" ILIKE @Search OR u.\"Symbol\" ILIKE @Search)" : "");

        var total = await conn.ExecuteScalarAsync<int>(
            $@"SELECT COUNT(*) FROM ""units"" u {where}",
            new { q.TenantId, q.CompanyId, Search = searchParam });

        var items = await conn.QueryAsync<UnitDto>(
            $@"SELECT u.""Id"", u.""Name"", u.""Symbol"", u.""BaseUnitId"", b.""Name"" AS ""BaseUnitName"",
                      u.""ConversionFactor"", u.""ConversionOperator"", u.""IsActive"", u.""CreatedAt""
               FROM ""units"" u
               LEFT JOIN ""units"" b ON b.""Id"" = u.""BaseUnitId"" AND b.""IsDeleted"" = FALSE
               {where}
               ORDER BY u.""CreatedAt"" DESC
               LIMIT @Limit OFFSET @Offset",
            new { q.TenantId, q.CompanyId, Search = searchParam, Limit = q.Limit, Offset = offset });

        return Result<PagedResult<UnitDto>>.Success(new PagedResult<UnitDto>(items.ToList(), total, q.Page, q.Limit));
    }
}

public record GetUnitsDropdownQuery(Guid TenantId, Guid CompanyId, string? Search = null) : IRequest<Result<IReadOnlyList<UnitDropdownDto>>>;

public class GetUnitsDropdownQueryHandler : IRequestHandler<GetUnitsDropdownQuery, Result<IReadOnlyList<UnitDropdownDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetUnitsDropdownQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<UnitDropdownDto>>> Handle(GetUnitsDropdownQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var search = string.IsNullOrWhiteSpace(q.Search) ? null : q.Search.Trim();
        var items = await conn.QueryAsync<UnitDropdownDto>(
            @"SELECT ""Id"", ""Name"", ""Symbol"", ""BaseUnitId"", ""ConversionFactor"", ""ConversionOperator"" FROM ""units""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND ""IsDeleted"" = FALSE AND ""IsActive"" = TRUE
                AND (@Search IS NULL OR ""Name"" ILIKE CONCAT('%', @Search, '%') OR ""Symbol"" ILIKE CONCAT('%', @Search, '%'))
              ORDER BY ""Name"" ASC",
            new { q.TenantId, q.CompanyId, Search = search });
        return Result<IReadOnlyList<UnitDropdownDto>>.Success(items.ToList());
    }
}

public record GetUnitByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<UnitDto?>>;

public class GetUnitByIdQueryHandler : IRequestHandler<GetUnitByIdQuery, Result<UnitDto?>>
{
    private readonly IDbConnectionFactory _db;
    public GetUnitByIdQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<UnitDto?>> Handle(GetUnitByIdQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var item = await conn.QueryFirstOrDefaultAsync<UnitDto>(
            @"SELECT u.""Id"", u.""Name"", u.""Symbol"", u.""BaseUnitId"", b.""Name"" AS ""BaseUnitName"",
                     u.""ConversionFactor"", u.""ConversionOperator"", u.""IsActive"", u.""CreatedAt""
              FROM ""units"" u
              LEFT JOIN ""units"" b ON b.""Id"" = u.""BaseUnitId"" AND b.""IsDeleted"" = FALSE
              WHERE u.""TenantId"" = @TenantId AND u.""Id"" = @Id AND u.""IsDeleted"" = FALSE",
            new { q.TenantId, q.Id });
        return Result<UnitDto?>.Success(item);
    }
}

public record CreateUnitCommand(
    Guid TenantId, Guid CompanyId, string Name, string Symbol,
    Guid? BaseUnitId, decimal ConversionFactor, string ConversionOperator, Guid CreatedBy
) : IRequest<Result<Guid>>;

public class CreateUnitCommandHandler : IRequestHandler<CreateUnitCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;
    public CreateUnitCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<Guid>> Handle(CreateUnitCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var exists = await conn.ExecuteScalarAsync<int>(
            @"SELECT COUNT(*) FROM ""units""
              WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
                AND (lower(""Name"") = lower(@Name) OR lower(""Symbol"") = lower(@Symbol))
                AND ""IsDeleted"" = FALSE",
            new { cmd.TenantId, cmd.CompanyId, cmd.Name, cmd.Symbol });
        if (exists > 0) return Result<Guid>.Failure("A unit with this name or symbol already exists.");

        var id = Guid.NewGuid();
        await conn.ExecuteAsync(
            @"INSERT INTO ""units"" (""Id"",""TenantId"",""CompanyId"",""Name"",""Symbol"",""BaseUnitId"",""ConversionFactor"",""ConversionOperator"",""CreatedBy"")
              VALUES (@Id,@TenantId,@CompanyId,@Name,@Symbol,@BaseUnitId,@ConversionFactor,@ConversionOperator,@CreatedBy)",
            new { Id = id, cmd.TenantId, cmd.CompanyId, cmd.Name, cmd.Symbol, cmd.BaseUnitId, cmd.ConversionFactor, cmd.ConversionOperator, cmd.CreatedBy });
        return Result<Guid>.Success(id);
    }
}

public record UpdateUnitCommand(
    Guid TenantId, Guid Id, string? Name, string? Symbol,
    Guid? BaseUnitId, decimal? ConversionFactor, string? ConversionOperator, bool? IsActive, Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdateUnitCommandHandler : IRequestHandler<UpdateUnitCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateUnitCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateUnitCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var current = await conn.QueryFirstOrDefaultAsync<UnitDto>(
            @"SELECT u.""Id"",u.""Name"",u.""Symbol"",u.""BaseUnitId"",null AS ""BaseUnitName"",u.""ConversionFactor"",u.""ConversionOperator"",u.""IsActive"",u.""CreatedAt""
              FROM ""units"" u WHERE u.""Id"" = @Id AND u.""TenantId"" = @TenantId AND u.""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId });
        if (current == null) return Result<bool>.Failure("Unit not found.");

        var affected = await conn.ExecuteAsync(
            @"UPDATE ""units"" SET
                ""Name"" = @Name, ""Symbol"" = @Symbol, ""BaseUnitId"" = @BaseUnitId,
                ""ConversionFactor"" = @ConversionFactor, ""ConversionOperator"" = @ConversionOperator,
                ""IsActive"" = @IsActive, ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new
            {
                Name = cmd.Name ?? current.Name, Symbol = cmd.Symbol ?? current.Symbol,
                BaseUnitId = cmd.BaseUnitId ?? current.BaseUnitId,
                ConversionFactor = cmd.ConversionFactor ?? current.ConversionFactor,
                ConversionOperator = cmd.ConversionOperator ?? current.ConversionOperator,
                IsActive = cmd.IsActive ?? current.IsActive,
                cmd.UpdatedBy, cmd.Id, cmd.TenantId
            });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Unit not found.");
    }
}

public record UpdateUnitStatusCommand(Guid TenantId, Guid Id, bool IsActive, Guid UpdatedBy) : IRequest<Result<bool>>;

public class UpdateUnitStatusCommandHandler : IRequestHandler<UpdateUnitStatusCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateUnitStatusCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateUnitStatusCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""units"" SET ""IsActive"" = @IsActive, ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.IsActive, cmd.UpdatedBy, cmd.Id, cmd.TenantId });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Unit not found.");
    }
}

public record DeleteUnitCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteUnitCommandHandler : IRequestHandler<DeleteUnitCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public DeleteUnitCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(DeleteUnitCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""units"" SET ""IsDeleted"" = TRUE, ""DeletedAt"" = CURRENT_TIMESTAMP, ""DeletedBy"" = @DeletedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId, cmd.DeletedBy });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Unit not found.");
    }
}

// ============================================================
// ENHANCED PRODUCT DTOs & HANDLERS
// ============================================================

public class ProductVariantDto
{
    public Guid Id { get; init; }
    public Guid ProductId { get; init; }
    public string VariantName { get; init; } = string.Empty;
    public string Sku { get; init; } = string.Empty;
    public string? Barcode { get; init; }
    public decimal Price { get; init; }
    public decimal CostPrice { get; init; }
    public decimal CurrentStock { get; init; }
    public bool IsActive { get; init; } = true;
}

public record CreateProductVariantDto(
    string VariantName,
    string Sku,
    string? Barcode,
    decimal Price,
    decimal CostPrice,
    decimal CurrentStock
);

public class ProductEnhancedDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string SKU { get; init; } = string.Empty;
    public string? Barcode { get; init; }
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public string? ShortDescription { get; init; }
    public string? Slug { get; init; }
    public Guid? CategoryId { get; init; }
    public string? CategoryName { get; init; }
    public Guid? BrandId { get; init; }
    public string? BrandName { get; init; }
    public Guid? UnitId { get; init; }
    public string? UnitSymbol { get; init; }
    public string ProductType { get; init; } = "unmanufactured";
    public bool IsSerialProduct { get; init; } = false;
    public decimal PurchasePrice { get; init; }
    public decimal SalePrice { get; init; }
    public decimal StandardCost { get; init; }
    public int MinStock { get; init; }
    public int MaxStock { get; init; }
    public int ReorderPoint { get; init; }
    public string PublishStatus { get; init; } = "publish";
    public bool ManageStock { get; init; }
    public bool SoldIndividually { get; init; }
    public decimal LowStockThreshold { get; init; }
    public decimal Quantity { get; init; }
    public bool IsActive { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public List<ProductVariantDto>? Variants { get; set; }
}

public record GetProductsEnhancedQuery(
    Guid TenantId, Guid CompanyId,
    int Page = 1, int Limit = 20, string? Search = null, string? Status = null
) : IRequest<Result<PagedResult<ProductEnhancedDto>>>;

public class GetProductsEnhancedQueryHandler : IRequestHandler<GetProductsEnhancedQuery, Result<PagedResult<ProductEnhancedDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetProductsEnhancedQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<PagedResult<ProductEnhancedDto>>> Handle(GetProductsEnhancedQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var offset = (q.Page - 1) * q.Limit;
        var searchParam = string.IsNullOrWhiteSpace(q.Search) ? null : $"%{q.Search}%";

        var conditions = new List<string>
        {
            "p.\"TenantId\" = @TenantId",
            "p.\"CompanyId\" = @CompanyId",
            "p.\"IsDeleted\" = FALSE"
        };
        if (searchParam != null) conditions.Add("(p.\"Name\" ILIKE @Search OR p.\"SKU\" ILIKE @Search OR p.\"Code\" ILIKE @Search)");
        if (!string.IsNullOrWhiteSpace(q.Status)) conditions.Add("p.\"PublishStatus\" = @Status");

        var where = "WHERE " + string.Join(" AND ", conditions);

        var total = await conn.ExecuteScalarAsync<int>(
            $@"SELECT COUNT(*) FROM ""products"" p {where}",
            new { q.TenantId, q.CompanyId, Search = searchParam, Status = q.Status });

        var items = await conn.QueryAsync<ProductEnhancedDto>(
            $@"SELECT p.""Id"", p.""Code"", p.""SKU"", p.""Barcode"", p.""Name"", p.""Description"",
                      p.""ShortDescription"", p.""Slug"", p.""CategoryId"", c.""Name"" AS ""CategoryName"",
                      p.""BrandId"", b.""Name"" AS ""BrandName"", p.""UnitId"", u.""Symbol"" AS ""UnitSymbol"",
                      COALESCE(p.""ProductType"", 'unmanufactured') AS ""ProductType"",
                     COALESCE(p.""IsSerialProduct"", FALSE) AS ""IsSerialProduct"",
                      COALESCE(p.""IsSerialProduct"", FALSE) AS ""IsSerialProduct"",
                      p.""PurchasePrice"", p.""SalePrice"", p.""StandardCost"",
                      p.""MinStock"", p.""MaxStock"", p.""ReorderPoint"",
                      p.""PublishStatus"", p.""ManageStock"", p.""SoldIndividually"",
                      p.""LowStockThreshold"", p.""Quantity"", p.""IsActive"", p.""CreatedAt""
               FROM ""products"" p
               LEFT JOIN ""productcategories"" c ON c.""Id"" = p.""CategoryId"" AND c.""IsDeleted"" = FALSE
               LEFT JOIN ""productbrands"" b ON b.""Id"" = p.""BrandId"" AND b.""IsDeleted"" = FALSE
               LEFT JOIN ""units"" u ON u.""Id"" = p.""UnitId"" AND u.""IsDeleted"" = FALSE
               {where}
               ORDER BY p.""CreatedAt"" DESC
               LIMIT @Limit OFFSET @Offset",
            new { q.TenantId, q.CompanyId, Search = searchParam, Status = q.Status, Limit = q.Limit, Offset = offset });

        return Result<PagedResult<ProductEnhancedDto>>.Success(new PagedResult<ProductEnhancedDto>(items.ToList(), total, q.Page, q.Limit));
    }
}

public record GetProductByIdEnhancedQuery(Guid TenantId, Guid Id) : IRequest<Result<ProductEnhancedDto?>>;

public class GetProductByIdEnhancedQueryHandler : IRequestHandler<GetProductByIdEnhancedQuery, Result<ProductEnhancedDto?>>
{
    private readonly IDbConnectionFactory _db;
    public GetProductByIdEnhancedQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<ProductEnhancedDto?>> Handle(GetProductByIdEnhancedQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var item = await conn.QueryFirstOrDefaultAsync<ProductEnhancedDto>(
            @"SELECT p.""Id"", p.""Code"", p.""SKU"", p.""Barcode"", p.""Name"", p.""Description"",
                     p.""ShortDescription"", p.""Slug"", p.""CategoryId"", c.""Name"" AS ""CategoryName"",
                     p.""BrandId"", b.""Name"" AS ""BrandName"", p.""UnitId"", u.""Symbol"" AS ""UnitSymbol"",
                     COALESCE(p.""ProductType"", 'unmanufactured') AS ""ProductType"",
                     COALESCE(p.""IsSerialProduct"", FALSE) AS ""IsSerialProduct"",
                     p.""PurchasePrice"", p.""SalePrice"", p.""StandardCost"",
                     p.""MinStock"", p.""MaxStock"", p.""ReorderPoint"",
                     p.""PublishStatus"", p.""ManageStock"", p.""SoldIndividually"",
                     p.""LowStockThreshold"", p.""Quantity"", p.""IsActive"", p.""CreatedAt""
              FROM ""products"" p
              LEFT JOIN ""productcategories"" c ON c.""Id"" = p.""CategoryId"" AND c.""IsDeleted"" = FALSE
              LEFT JOIN ""productbrands"" b ON b.""Id"" = p.""BrandId"" AND b.""IsDeleted"" = FALSE
              LEFT JOIN ""units"" u ON u.""Id"" = p.""UnitId"" AND u.""IsDeleted"" = FALSE
              WHERE p.""TenantId"" = @TenantId AND p.""Id"" = @Id AND p.""IsDeleted"" = FALSE",
            new { q.TenantId, q.Id });

        if (item != null)
        {
            var variants = await conn.QueryAsync<ProductVariantDto>(
                @"SELECT ""Id"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive""
                  FROM ""productvariants""
                  WHERE ""ProductId"" = @Id AND ""TenantId"" = @TenantId
                  ORDER BY ""CreatedAt"" ASC",
                new { q.Id, q.TenantId });
            item.Variants = variants.ToList();
        }

        return Result<ProductEnhancedDto?>.Success(item);
    }
}

public record CreateProductEnhancedCommand(
    Guid TenantId, Guid CompanyId, string Code, string SKU, string Name,
    string? Barcode, string? Description, string? ShortDescription,
    Guid? CategoryId, Guid? BrandId, Guid? UnitId,
    decimal PurchasePrice, decimal SalePrice, decimal StandardCost,
    int MinStock, int MaxStock, int ReorderPoint,
    string PublishStatus, bool ManageStock, bool SoldIndividually,
    decimal LowStockThreshold, decimal Quantity,
    Guid CreatedBy,
    string ProductType = "unmanufactured",
    bool IsSerialProduct = false,
    List<CreateProductVariantDto>? Variants = null
) : IRequest<Result<Guid>>;

public class CreateProductEnhancedCommandHandler : IRequestHandler<CreateProductEnhancedCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;
    public CreateProductEnhancedCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<Guid>> Handle(CreateProductEnhancedCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var exists = await conn.ExecuteScalarAsync<int>(
            @"SELECT COUNT(*) FROM ""products""
              WHERE ""TenantId"" = @TenantId AND lower(""SKU"") = lower(@SKU) AND ""IsDeleted"" = FALSE",
            new { cmd.TenantId, cmd.SKU });
        if (exists > 0) return Result<Guid>.Failure("A product with this SKU already exists.");

        var id = Guid.NewGuid();
        var slug = SlugHelper.GenerateSlug(cmd.Name);
        await conn.ExecuteAsync(
            @"INSERT INTO ""products""
                (""Id"",""TenantId"",""CompanyId"",""Code"",""SKU"",""Barcode"",""Name"",""Description"",""ShortDescription"",""Slug"",
                 ""CategoryId"",""BrandId"",""UnitId"",""ProductType"",""IsSerialProduct"",""PurchasePrice"",""SalePrice"",""StandardCost"",
                 ""MinStock"",""MaxStock"",""ReorderPoint"",""PublishStatus"",""ManageStock"",""SoldIndividually"",
                 ""LowStockThreshold"",""Quantity"",""CreatedBy"")
              VALUES (@Id,@TenantId,@CompanyId,@Code,@SKU,@Barcode,@Name,@Description,@ShortDescription,@Slug,
                 @CategoryId,@BrandId,@UnitId,@ProductType,@IsSerialProduct,@PurchasePrice,@SalePrice,@StandardCost,
                 @MinStock,@MaxStock,@ReorderPoint,@PublishStatus,@ManageStock,@SoldIndividually,
                 @LowStockThreshold,@Quantity,@CreatedBy)",
            new
            {
                Id = id, cmd.TenantId, cmd.CompanyId, cmd.Code, cmd.SKU, cmd.Barcode,
                cmd.Name, cmd.Description, cmd.ShortDescription, Slug = slug,
                cmd.CategoryId, cmd.BrandId, cmd.UnitId,
                ProductType = string.IsNullOrWhiteSpace(cmd.ProductType) ? "unmanufactured" : cmd.ProductType,
                cmd.IsSerialProduct,
                cmd.PurchasePrice, cmd.SalePrice, cmd.StandardCost,
                cmd.MinStock, cmd.MaxStock, cmd.ReorderPoint,
                cmd.PublishStatus, cmd.ManageStock, cmd.SoldIndividually,
                cmd.LowStockThreshold, cmd.Quantity, cmd.CreatedBy
            });

        if (cmd.Variants != null && cmd.Variants.Count > 0)
        {
            foreach (var v in cmd.Variants)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""productvariants""
                    (""Id"", ""TenantId"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive"")
                    VALUES (gen_random_uuid(), @TenantId, @ProductId, @VariantName, @Sku, @Barcode, @Price, @CostPrice, @CurrentStock, TRUE);
                ", new
                {
                    cmd.TenantId,
                    ProductId = id,
                    v.VariantName,
                    Sku = string.IsNullOrWhiteSpace(v.Sku) ? $"{cmd.SKU}-{Guid.NewGuid().ToString("N")[..4].ToUpper()}" : v.Sku,
                    v.Barcode,
                    Price = v.Price > 0 ? v.Price : cmd.SalePrice,
                    CostPrice = v.CostPrice > 0 ? v.CostPrice : cmd.PurchasePrice,
                    v.CurrentStock
                });
            }
        }

        return Result<Guid>.Success(id);
    }
}

public record UpdateProductEnhancedCommand(
    Guid TenantId, Guid Id, string? Name, string? Code, string? SKU, string? Barcode,
    string? Description, string? ShortDescription,
    Guid? CategoryId, Guid? BrandId, Guid? UnitId,
    decimal? PurchasePrice, decimal? SalePrice, decimal? StandardCost,
    int? MinStock, int? MaxStock, int? ReorderPoint,
    string? PublishStatus, bool? ManageStock, bool? SoldIndividually,
    decimal? LowStockThreshold, decimal? Quantity, bool? IsActive,
    Guid UpdatedBy,
    string? ProductType = null,
    bool? IsSerialProduct = null,
    List<CreateProductVariantDto>? Variants = null
) : IRequest<Result<bool>>;

public class UpdateProductEnhancedCommandHandler : IRequestHandler<UpdateProductEnhancedCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateProductEnhancedCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateProductEnhancedCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var current = await conn.QueryFirstOrDefaultAsync<ProductEnhancedDto>(
            @"SELECT p.""Id"",p.""Code"",p.""SKU"",p.""Barcode"",p.""Name"",p.""Description"",p.""ShortDescription"",p.""Slug"",
                     p.""CategoryId"",null AS ""CategoryName"",p.""BrandId"",null AS ""BrandName"",p.""UnitId"",null AS ""UnitSymbol"",
                     COALESCE(p.""ProductType"", 'unmanufactured') AS ""ProductType"",
                     COALESCE(p.""IsSerialProduct"", FALSE) AS ""IsSerialProduct"",
                     p.""PurchasePrice"",p.""SalePrice"",p.""StandardCost"",p.""MinStock"",p.""MaxStock"",p.""ReorderPoint"",
                     p.""PublishStatus"",p.""ManageStock"",p.""SoldIndividually"",p.""LowStockThreshold"",p.""Quantity"",p.""IsActive"",p.""CreatedAt""
              FROM ""products"" p WHERE p.""Id"" = @Id AND p.""TenantId"" = @TenantId AND p.""IsDeleted"" = FALSE",
            new { cmd.Id, cmd.TenantId });
        if (current == null) return Result<bool>.Failure("Product not found.");

        var newSlug = !string.IsNullOrWhiteSpace(cmd.Name) ? SlugHelper.GenerateSlug(cmd.Name!) : current.Slug;
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""products"" SET
                ""Name"" = @Name, ""Code"" = @Code, ""SKU"" = @SKU, ""Barcode"" = @Barcode,
                ""Description"" = @Description, ""ShortDescription"" = @ShortDescription, ""Slug"" = @Slug,
                ""CategoryId"" = @CategoryId, ""BrandId"" = @BrandId, ""UnitId"" = @UnitId,
                ""ProductType"" = COALESCE(@ProductType, ""ProductType""),
                ""IsSerialProduct"" = COALESCE(@IsSerialProduct, ""IsSerialProduct""),
                ""PurchasePrice"" = @PurchasePrice, ""SalePrice"" = @SalePrice, ""StandardCost"" = @StandardCost,
                ""MinStock"" = @MinStock, ""MaxStock"" = @MaxStock, ""ReorderPoint"" = @ReorderPoint,
                ""PublishStatus"" = @PublishStatus, ""ManageStock"" = @ManageStock, ""SoldIndividually"" = @SoldIndividually,
                ""LowStockThreshold"" = @LowStockThreshold, ""Quantity"" = @Quantity, ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new
            {
                Name = cmd.Name ?? current.Name, Code = cmd.Code ?? current.Code,
                SKU = cmd.SKU ?? current.SKU, Barcode = cmd.Barcode ?? current.Barcode,
                Description = cmd.Description ?? current.Description,
                ShortDescription = cmd.ShortDescription ?? current.ShortDescription, Slug = newSlug,
                CategoryId = cmd.CategoryId ?? current.CategoryId, BrandId = cmd.BrandId ?? current.BrandId,
                UnitId = cmd.UnitId ?? current.UnitId,
                ProductType = cmd.ProductType ?? current.ProductType,
                IsSerialProduct = cmd.IsSerialProduct ?? current.IsSerialProduct,
                PurchasePrice = cmd.PurchasePrice ?? current.PurchasePrice,
                SalePrice = cmd.SalePrice ?? current.SalePrice,
                StandardCost = cmd.StandardCost ?? current.StandardCost,
                MinStock = cmd.MinStock ?? current.MinStock, MaxStock = cmd.MaxStock ?? current.MaxStock,
                ReorderPoint = cmd.ReorderPoint ?? current.ReorderPoint,
                PublishStatus = cmd.PublishStatus ?? current.PublishStatus,
                ManageStock = cmd.ManageStock ?? current.ManageStock,
                SoldIndividually = cmd.SoldIndividually ?? current.SoldIndividually,
                LowStockThreshold = cmd.LowStockThreshold ?? current.LowStockThreshold,
                Quantity = cmd.Quantity ?? current.Quantity, IsActive = cmd.IsActive ?? current.IsActive,
                cmd.UpdatedBy, cmd.Id, cmd.TenantId
            });

        if (cmd.Variants != null)
        {
            await conn.ExecuteAsync(@"DELETE FROM ""productvariants"" WHERE ""ProductId"" = @Id AND ""TenantId"" = @TenantId", new { cmd.Id, cmd.TenantId });
            foreach (var v in cmd.Variants)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO ""productvariants""
                    (""Id"", ""TenantId"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive"")
                    VALUES (gen_random_uuid(), @TenantId, @ProductId, @VariantName, @Sku, @Barcode, @Price, @CostPrice, @CurrentStock, TRUE);
                ", new
                {
                    cmd.TenantId,
                    ProductId = cmd.Id,
                    v.VariantName,
                    Sku = string.IsNullOrWhiteSpace(v.Sku) ? $"{cmd.SKU ?? current.SKU}-{Guid.NewGuid().ToString("N")[..4].ToUpper()}" : v.Sku,
                    v.Barcode,
                    Price = v.Price > 0 ? v.Price : (cmd.SalePrice ?? current.SalePrice),
                    CostPrice = v.CostPrice > 0 ? v.CostPrice : (cmd.PurchasePrice ?? current.PurchasePrice),
                    v.CurrentStock
                });
            }
        }

        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Product not found.");
    }
}

public record UpdateProductStatusCommand(Guid TenantId, Guid Id, string PublishStatus, Guid UpdatedBy) : IRequest<Result<bool>>;

public class UpdateProductStatusCommandHandler : IRequestHandler<UpdateProductStatusCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    public UpdateProductStatusCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<bool>> Handle(UpdateProductStatusCommand cmd, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var affected = await conn.ExecuteAsync(
            @"UPDATE ""products"" SET ""PublishStatus"" = @PublishStatus, ""UpdatedAt"" = CURRENT_TIMESTAMP, ""UpdatedBy"" = @UpdatedBy
              WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.PublishStatus, cmd.UpdatedBy, cmd.Id, cmd.TenantId });
        return affected > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Product not found.");
    }
}

public class ProductDropdownDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = "";
    public string? Sku { get; init; }
    public string? UnitSymbol { get; init; }
    public Guid? UnitId { get; init; }
    public decimal CostPrice { get; init; }
    public decimal SalePrice { get; init; }
    public decimal TaxRate { get; init; }
    public string? ProductType { get; init; }
}

public record GetProductsDropdownQuery(Guid TenantId, Guid CompanyId, string? Search = null, string? ProductType = null) : IRequest<Result<IReadOnlyList<ProductDropdownDto>>>;

public class GetProductsDropdownQueryHandler : IRequestHandler<GetProductsDropdownQuery, Result<IReadOnlyList<ProductDropdownDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetProductsDropdownQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<ProductDropdownDto>>> Handle(GetProductsDropdownQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        await conn.ExecuteAsync(@"ALTER TABLE ""products"" ADD COLUMN IF NOT EXISTS ""TaxRate"" NUMERIC(10,2) NOT NULL DEFAULT 0;");
        var search = string.IsNullOrWhiteSpace(q.Search) ? null : q.Search.Trim();
        var productType = string.IsNullOrWhiteSpace(q.ProductType) ? null : q.ProductType.Trim();
        var items = await conn.QueryAsync<ProductDropdownDto>(
            @"SELECT p.""Id"", p.""Name"", p.""SKU"" AS ""Sku"",
                     COALESCE(u.""Symbol"", u_uom.""Symbol"", u_def.""Symbol"", 'pcs') AS ""UnitSymbol"",
                     COALESCE(p.""UnitId"", u_uom.""Id"", u_def.""Id"") AS ""UnitId"",
                     COALESCE(p.""PurchasePrice"", 0) AS ""CostPrice"",
                     COALESCE(p.""SalePrice"", 0) AS ""SalePrice"",
                     COALESCE(p.""TaxRate"", 0) AS ""TaxRate"",
                     COALESCE(p.""ProductType"", 'Inventory') AS ""ProductType""
              FROM ""products"" p
              LEFT JOIN ""units"" u ON u.""Id"" = p.""UnitId"" AND u.""IsDeleted"" = FALSE
              LEFT JOIN ""unitsofmeasure"" uom ON uom.""Id"" = p.""UomId""
              LEFT JOIN LATERAL (
                  SELECT u2.""Id"", u2.""Symbol""
                  FROM ""units"" u2
                  WHERE u2.""TenantId"" = p.""TenantId"" AND u2.""IsDeleted"" = FALSE
                    AND (LOWER(u2.""Symbol"") = LOWER(uom.""Symbol"") OR LOWER(u2.""Name"") = LOWER(uom.""Name""))
                  LIMIT 1
              ) u_uom ON p.""UnitId"" IS NULL AND uom.""Id"" IS NOT NULL
              LEFT JOIN LATERAL (
                  SELECT u3.""Id"", u3.""Symbol""
                  FROM ""units"" u3
                  WHERE u3.""TenantId"" = p.""TenantId"" AND u3.""IsDeleted"" = FALSE
                    AND LOWER(u3.""Symbol"") = 'pcs'
                  LIMIT 1
              ) u_def ON p.""UnitId"" IS NULL AND u_uom.""Id"" IS NULL
              WHERE p.""TenantId"" = @TenantId
                AND p.""IsDeleted"" = FALSE AND p.""IsActive"" = TRUE
                AND (@ProductType IS NULL OR LOWER(COALESCE(p.""ProductType"", 'Inventory')) = LOWER(@ProductType))
                AND (@Search IS NULL OR p.""Name"" ILIKE CONCAT('%', @Search, '%') OR p.""SKU"" ILIKE CONCAT('%', @Search, '%') OR p.""Code"" ILIKE CONCAT('%', @Search, '%') OR COALESCE(p.""ProductType"", '') ILIKE CONCAT('%', @Search, '%'))
              ORDER BY p.""Name"" ASC",
            new { q.TenantId, Search = search, ProductType = productType });
        return Result<IReadOnlyList<ProductDropdownDto>>.Success(items.ToList());
    }
}

public record GetProductVariantsQuery(Guid TenantId, Guid ProductId) : IRequest<Result<IReadOnlyList<ProductVariantDto>>>;

public class GetProductVariantsQueryHandler : IRequestHandler<GetProductVariantsQuery, Result<IReadOnlyList<ProductVariantDto>>>
{
    private readonly IDbConnectionFactory _db;
    public GetProductVariantsQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<ProductVariantDto>>> Handle(GetProductVariantsQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var variants = await conn.QueryAsync<ProductVariantDto>(
            @"SELECT ""Id"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive""
              FROM ""productvariants""
              WHERE ""ProductId"" = @ProductId AND ""TenantId"" = @TenantId AND ""IsActive"" = TRUE
              ORDER BY ""CreatedAt"" ASC, ""VariantName"" ASC",
            new { q.ProductId, q.TenantId });
        return Result<IReadOnlyList<ProductVariantDto>>.Success(variants.ToList());
    }
}

public record CreateProductVariantCommand(
    Guid TenantId,
    Guid ProductId,
    string VariantName,
    string? Sku,
    string? Barcode,
    decimal? Price,
    decimal? CostPrice,
    decimal CurrentStock = 0
) : IRequest<Result<ProductVariantDto>>;

public class CreateProductVariantCommandHandler : IRequestHandler<CreateProductVariantCommand, Result<ProductVariantDto>>
{
    private readonly IDbConnectionFactory _db;
    public CreateProductVariantCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<ProductVariantDto>> Handle(CreateProductVariantCommand cmd, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(cmd.VariantName))
            return Result<ProductVariantDto>.Failure("Variant name is required.");

        using var conn = _db.CreateConnection();
        var product = await conn.QuerySingleOrDefaultAsync<dynamic>(
            @"SELECT ""Id"", ""SKU"" AS ""Sku"", ""PurchasePrice"", ""SalePrice""
              FROM ""products""
              WHERE ""Id"" = @ProductId AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE",
            new { cmd.ProductId, cmd.TenantId });

        if (product == null)
            return Result<ProductVariantDto>.Failure("Product not found.");

        var baseSku = (string?)product.Sku ?? "VAR";
        var sku = string.IsNullOrWhiteSpace(cmd.Sku)
            ? $"{baseSku}-{Guid.NewGuid().ToString("N")[..4].ToUpper()}"
            : cmd.Sku.Trim();
        var price = cmd.Price is > 0 ? cmd.Price.Value : (decimal)(product.SalePrice ?? 0m);
        var costPrice = cmd.CostPrice is > 0 ? cmd.CostPrice.Value : (decimal)(product.PurchasePrice ?? 0m);

        var created = await conn.QuerySingleAsync<ProductVariantDto>(@"
            INSERT INTO ""productvariants""
                (""Id"", ""TenantId"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive"")
            VALUES
                (gen_random_uuid(), @TenantId, @ProductId, @VariantName, @Sku, @Barcode, @Price, @CostPrice, @CurrentStock, TRUE)
            RETURNING ""Id"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive"";",
            new
            {
                cmd.TenantId,
                cmd.ProductId,
                VariantName = cmd.VariantName.Trim(),
                Sku = sku,
                Barcode = string.IsNullOrWhiteSpace(cmd.Barcode) ? null : cmd.Barcode.Trim(),
                Price = price,
                CostPrice = costPrice,
                cmd.CurrentStock
            });

        return Result<ProductVariantDto>.Success(created);
    }
}

public record GetProductTypesQuery(Guid TenantId) : IRequest<Result<IReadOnlyList<string>>>;

public class GetProductTypesQueryHandler : IRequestHandler<GetProductTypesQuery, Result<IReadOnlyList<string>>>
{
    private readonly IDbConnectionFactory _db;
    public GetProductTypesQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<string>>> Handle(GetProductTypesQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var types = await conn.QueryAsync<string>(
            @"SELECT DISTINCT COALESCE(NULLIF(TRIM(""ProductType""), ''), 'Inventory') AS ""ProductType""
              FROM ""products""
              WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE AND ""IsActive"" = TRUE
              ORDER BY 1 ASC;",
            new { q.TenantId });
        return Result<IReadOnlyList<string>>.Success(types.ToList());
    }
}

public record GetProductByBarcodeQuery(Guid TenantId, string Barcode) : IRequest<Result<ProductEnhancedDto?>>;

public class GetProductByBarcodeQueryHandler : IRequestHandler<GetProductByBarcodeQuery, Result<ProductEnhancedDto?>>
{
    private readonly IDbConnectionFactory _db;
    public GetProductByBarcodeQueryHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<ProductEnhancedDto?>> Handle(GetProductByBarcodeQuery q, CancellationToken ct)
    {
        using var conn = _db.CreateConnection();
        var item = await conn.QueryFirstOrDefaultAsync<ProductEnhancedDto>(
            @"SELECT p.""Id"", p.""Code"", p.""SKU"", p.""Barcode"", p.""Name"", p.""Description"",
                     p.""ShortDescription"", p.""Slug"", p.""CategoryId"", c.""Name"" AS ""CategoryName"",
                     p.""BrandId"", b.""Name"" AS ""BrandName"", p.""UnitId"", u.""Symbol"" AS ""UnitSymbol"",
                     COALESCE(p.""ProductType"", 'unmanufactured') AS ""ProductType"",
                     COALESCE(p.""IsSerialProduct"", FALSE) AS ""IsSerialProduct"",
                     p.""PurchasePrice"", p.""SalePrice"", p.""StandardCost"",
                     p.""MinStock"", p.""MaxStock"", p.""ReorderPoint"",
                     p.""PublishStatus"", p.""ManageStock"", p.""SoldIndividually"",
                     p.""LowStockThreshold"", p.""Quantity"", p.""IsActive"", p.""CreatedAt""
              FROM ""products"" p
              LEFT JOIN ""productcategories"" c ON c.""Id"" = p.""CategoryId"" AND c.""IsDeleted"" = FALSE
              LEFT JOIN ""productbrands"" b ON b.""Id"" = p.""BrandId"" AND b.""IsDeleted"" = FALSE
              LEFT JOIN ""units"" u ON u.""Id"" = p.""UnitId"" AND u.""IsDeleted"" = FALSE
              WHERE p.""TenantId"" = @TenantId AND p.""Barcode"" = @Barcode AND p.""IsDeleted"" = FALSE",
            new { q.TenantId, q.Barcode });
        return Result<ProductEnhancedDto?>.Success(item);
    }
}

public record BulkProductItem(
    string Code, string SKU, string Name, string? Barcode, string? Description, string? ShortDescription,
    Guid? CategoryId, Guid? BrandId, Guid? UnitId,
    decimal PurchasePrice, decimal SalePrice, decimal StandardCost,
    int MinStock, int MaxStock, int ReorderPoint,
    string PublishStatus, bool ManageStock, bool SoldIndividually,
    decimal LowStockThreshold, decimal Quantity,
    bool IsSerialProduct = false);

public record CreateBulkProductsCommand(
    Guid TenantId, Guid CompanyId, IReadOnlyList<BulkProductItem> Products, Guid CreatedBy
) : IRequest<Result<IReadOnlyList<Guid>>>;

public class CreateBulkProductsCommandHandler : IRequestHandler<CreateBulkProductsCommand, Result<IReadOnlyList<Guid>>>
{
    private readonly IDbConnectionFactory _db;
    public CreateBulkProductsCommandHandler(IDbConnectionFactory db) => _db = db;

    public async Task<Result<IReadOnlyList<Guid>>> Handle(CreateBulkProductsCommand cmd, CancellationToken ct)
    {
        if (cmd.Products == null || cmd.Products.Count == 0)
            return Result<IReadOnlyList<Guid>>.Failure("Products array is required.");

        using var conn = _db.CreateConnection();
        var ids = new List<Guid>();

        foreach (var p in cmd.Products)
        {
            var exists = await conn.ExecuteScalarAsync<int>(
                @"SELECT COUNT(*) FROM ""products""
                  WHERE ""TenantId"" = @TenantId AND lower(""SKU"") = lower(@SKU) AND ""IsDeleted"" = FALSE",
                new { cmd.TenantId, p.SKU });
            if (exists > 0) return Result<IReadOnlyList<Guid>>.Failure($"A product with SKU '{p.SKU}' already exists.");

            var id = Guid.NewGuid();
            var slug = SlugHelper.GenerateSlug(p.Name);
            await conn.ExecuteAsync(
                @"INSERT INTO ""products""
                    (""Id"",""TenantId"",""CompanyId"",""Code"",""SKU"",""Barcode"",""Name"",""Description"",""ShortDescription"",""Slug"",
                     ""CategoryId"",""BrandId"",""UnitId"",""IsSerialProduct"",""PurchasePrice"",""SalePrice"",""StandardCost"",
                     ""MinStock"",""MaxStock"",""ReorderPoint"",""PublishStatus"",""ManageStock"",""SoldIndividually"",
                     ""LowStockThreshold"",""Quantity"",""CreatedBy"")
                  VALUES (@Id,@TenantId,@CompanyId,@Code,@SKU,@Barcode,@Name,@Description,@ShortDescription,@Slug,
                     @CategoryId,@BrandId,@UnitId,@IsSerialProduct,@PurchasePrice,@SalePrice,@StandardCost,
                     @MinStock,@MaxStock,@ReorderPoint,@PublishStatus,@ManageStock,@SoldIndividually,
                     @LowStockThreshold,@Quantity,@CreatedBy)",
                new
                {
                    Id = id, cmd.TenantId, cmd.CompanyId, p.Code, p.SKU, p.Barcode,
                    p.Name, p.Description, p.ShortDescription, Slug = slug,
                    p.CategoryId, p.BrandId, p.UnitId,
                    p.IsSerialProduct,
                    p.PurchasePrice, p.SalePrice, p.StandardCost,
                    p.MinStock, p.MaxStock, p.ReorderPoint,
                    p.PublishStatus, p.ManageStock, p.SoldIndividually,
                    p.LowStockThreshold, p.Quantity, cmd.CreatedBy
                });
            ids.Add(id);
        }

        return Result<IReadOnlyList<Guid>>.Success(ids);
    }
}

// ============================================================
// SHARED: Paged Result
// ============================================================

public record PagedResult<T>(
    IReadOnlyList<T> Data, int Total, int Page, int Limit)
{
    public int TotalPages => (int)Math.Ceiling((double)Total / Limit);
    public bool HasNext => Page < TotalPages;
    public bool HasPrev => Page > 1;
}
