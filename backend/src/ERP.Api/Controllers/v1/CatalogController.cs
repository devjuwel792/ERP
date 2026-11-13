using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class CatalogController : ControllerBase
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public CatalogController(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    // --- TAX RATES ---
    [HttpGet("tax-rates")]
    public async Task<IActionResult> GetTaxRates([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""Name"", ""Rate"", ""TaxType"", ""IsInclusive"", ""IsActive"", ""CreatedAt""
            FROM ""taxrates""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""Name"" ASC";

        var list = await conn.QueryAsync<TaxRateDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<TaxRateDto>>.Ok(list));
    }

    [HttpPost("tax-rates")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateTaxRate([FromBody] CreateTaxRateRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""taxrates"" (""Id"", ""TenantId"", ""Name"", ""Rate"", ""TaxType"", ""IsInclusive"", ""IsActive"")
            VALUES (@Id, @TenantId, @Name, @Rate, @TaxType, @IsInclusive, TRUE)";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            req.Name,
            req.Rate,
            TaxType = req.TaxType ?? "percentage",
            req.IsInclusive
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Tax rate registered successfully."));
    }

    // --- BRANDS ---
    [HttpGet("brands")]
    public async Task<IActionResult> GetBrands([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""CompanyId"", ""Name"", ""Code"", ""Slug"", ""LogoUrl"", ""IsActive"", ""CreatedAt""
            FROM ""productbrands""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""Name"" ASC";

        var list = await conn.QueryAsync<BrandDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<BrandDto>>.Ok(list));
    }

    [HttpPost("brands")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateBrand([FromBody] CreateBrandRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""productbrands"" (""Id"", ""TenantId"", ""CompanyId"", ""Name"", ""Code"", ""Slug"", ""LogoUrl"")
            VALUES (@Id, @TenantId, @CompanyId, @Name, @Code, @Slug, @LogoUrl)";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.Name,
            req.Code,
            Slug = req.Slug ?? req.Name.ToLower().Replace(" ", "-"),
            req.LogoUrl
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Product brand created successfully."));
    }

    // --- PRODUCT GROUPS ---
    [HttpGet("groups")]
    public async Task<IActionResult> GetProductGroups([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""CompanyId"", ""Name"", ""Code"", ""Slug"", ""Description"", ""IsActive"", ""CreatedAt""
            FROM ""productgroups""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""Name"" ASC";

        var list = await conn.QueryAsync<ProductGroupDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<ProductGroupDto>>.Ok(list));
    }

    [HttpPost("groups")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateProductGroup([FromBody] CreateProductGroupRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""productgroups"" (""Id"", ""TenantId"", ""CompanyId"", ""Name"", ""Code"", ""Slug"", ""Description"")
            VALUES (@Id, @TenantId, @CompanyId, @Name, @Code, @Slug, @Description)";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.Name,
            req.Code,
            Slug = req.Slug ?? req.Name.ToLower().Replace(" ", "-"),
            req.Description
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Product group created successfully."));
    }

    // --- PRODUCT ATTRIBUTES & VALUES ---
    [HttpGet("attributes")]
    public async Task<IActionResult> GetAttributes([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var attrSql = @"
            SELECT ""Id"", ""TenantId"", ""Name"", ""Code"", ""IsActive""
            FROM ""productattributes""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""Name"" ASC";

        var valSql = @"
            SELECT ""Id"", ""TenantId"", ""AttributeId"", ""Value"", ""HexColor"", ""IsActive""
            FROM ""productattributevalues""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""Value"" ASC";

        var attributes = (await conn.QueryAsync<ProductAttributeDto>(attrSql, new { TenantId = targetTenantId })).ToList();
        var values = (await conn.QueryAsync<ProductAttributeValueDto>(valSql, new { TenantId = targetTenantId })).ToList();

        foreach (var attr in attributes)
        {
            attr.Values = values.Where(v => v.AttributeId == attr.Id).ToList();
        }

        return Ok(ApiResponse<IEnumerable<ProductAttributeDto>>.Ok(attributes));
    }

    [HttpPost("attributes")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateAttribute([FromBody] CreateAttributeRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""productattributes"" (""Id"", ""TenantId"", ""Name"", ""Code"")
            VALUES (@Id, @TenantId, @Name, @Code)";

        await conn.ExecuteAsync(sql, new { Id = newId, TenantId = targetTenantId, req.Name, req.Code });
        return Ok(ApiResponse<Guid>.Ok(newId, "Attribute defined successfully."));
    }

    [HttpPost("attributes/{id:guid}/values")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> AddAttributeValue(Guid id, [FromBody] AddAttributeValueRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""productattributevalues"" (""Id"", ""TenantId"", ""AttributeId"", ""Value"", ""HexColor"")
            VALUES (@Id, @TenantId, @AttributeId, @Value, @HexColor)";

        await conn.ExecuteAsync(sql, new { Id = newId, TenantId = targetTenantId, AttributeId = id, req.Value, req.HexColor });
        return Ok(ApiResponse<Guid>.Ok(newId, "Attribute value added successfully."));
    }

    // --- PRODUCT VARIANTS ---
    [HttpGet("products/{productId:guid}/variants")]
    public async Task<IActionResult> GetProductVariants(Guid productId, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""TenantId"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"", ""IsActive"", ""CreatedAt""
            FROM ""productvariants""
            WHERE ""TenantId"" = @TenantId AND ""ProductId"" = @ProductId
            ORDER BY ""VariantName"" ASC";

        var list = await conn.QueryAsync<ProductVariantDto>(sql, new { TenantId = targetTenantId, ProductId = productId });
        return Ok(ApiResponse<IEnumerable<ProductVariantDto>>.Ok(list));
    }

    [HttpPost("products/{productId:guid}/variants")]
    [Authorize(Roles = "Admin,SuperAdmin,InventoryManager")]
    public async Task<IActionResult> CreateVariant(Guid productId, [FromBody] CreateProductVariantRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            INSERT INTO ""productvariants"" (""Id"", ""TenantId"", ""ProductId"", ""VariantName"", ""Sku"", ""Barcode"", ""Price"", ""CostPrice"", ""CurrentStock"")
            VALUES (@Id, @TenantId, @ProductId, @VariantName, @Sku, @Barcode, @Price, @CostPrice, @CurrentStock)";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            ProductId = productId,
            req.VariantName,
            req.Sku,
            req.Barcode,
            req.Price,
            req.CostPrice,
            req.CurrentStock
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Product variant created successfully."));
    }
}

public class TaxRateDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Rate { get; set; }
    public string TaxType { get; set; } = "percentage";
    public bool IsInclusive { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class BrandDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public string? Slug { get; set; }
    public string? LogoUrl { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class ProductGroupDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public string? Slug { get; set; }
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class ProductAttributeDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public bool IsActive { get; set; }
    public List<ProductAttributeValueDto> Values { get; set; } = new();
}

public class ProductAttributeValueDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid AttributeId { get; set; }
    public string Value { get; set; } = string.Empty;
    public string? HexColor { get; set; }
    public bool IsActive { get; set; }
}

public class ProductVariantDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid ProductId { get; set; }
    public string VariantName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public string? Barcode { get; set; }
    public decimal Price { get; set; }
    public decimal CostPrice { get; set; }
    public decimal CurrentStock { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreateTaxRateRequest(string Name, decimal Rate, string? TaxType, bool IsInclusive);
public record CreateBrandRequest(Guid? CompanyId, string Name, string? Code, string? Slug, string? LogoUrl);
public record CreateProductGroupRequest(Guid? CompanyId, string Name, string? Code, string? Slug, string? Description);
public record CreateAttributeRequest(string Name, string? Code);
public record AddAttributeValueRequest(string Value, string? HexColor);
public record CreateProductVariantRequest(string VariantName, string Sku, string? Barcode, decimal Price, decimal CostPrice, decimal CurrentStock);

