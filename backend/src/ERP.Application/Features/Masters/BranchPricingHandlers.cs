using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Masters;

public class BranchVariantPricingDto
{
    public Guid VariantId { get; set; }
    public Guid ProductId { get; set; }
    public string VariantName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public string? Barcode { get; set; }
    public decimal BasePrice { get; set; }
    public decimal CostPrice { get; set; }
    public decimal? CustomPrice { get; set; }
    public decimal EffectivePrice { get; set; }
    public bool IsAvailable { get; set; } = true;
    public bool IsHidden { get; set; } = false;
    public bool IsOverridden { get; set; }
    public decimal CurrentStock { get; set; }
    public DateTime? OverrideUpdatedAt { get; set; }
}

public class BranchProductPricingDto
{
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public string? Barcode { get; set; }
    public Guid CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public string UnitName { get; set; } = string.Empty;
    public decimal BaseSalePrice { get; set; }
    public decimal PurchasePrice { get; set; }
    public decimal? CustomPrice { get; set; }
    public decimal EffectivePrice { get; set; }
    public bool IsAvailable { get; set; } = true;
    public bool IsHidden { get; set; } = false;
    public bool IsOverridden { get; set; }
    public decimal StockOnHand { get; set; }
    public string? ImageUrl { get; set; }
    public DateTime? OverrideUpdatedAt { get; set; }
    public List<BranchVariantPricingDto> Variants { get; set; } = new();
}

public record GetBranchPricingOverviewQuery(
    Guid TenantId,
    Guid BranchId,
    Guid? CategoryId = null,
    string? StatusFilter = "ALL", // ALL, AVAILABLE, SOLDOUT, OVERRIDDEN, HIDDEN
    string? Search = null
) : IRequest<Result<IEnumerable<BranchProductPricingDto>>>;

public record OverrideBranchPriceCommand(
    Guid TenantId,
    Guid BranchId,
    Guid ProductId,
    decimal? CustomPrice
) : IRequest<Result<bool>>;

public record ToggleBranchAvailabilityCommand(
    Guid TenantId,
    Guid BranchId,
    Guid ProductId,
    bool IsAvailable
) : IRequest<Result<bool>>;

public record ToggleBranchVisibilityCommand(
    Guid TenantId,
    Guid BranchId,
    Guid ProductId,
    bool IsHidden
) : IRequest<Result<bool>>;

public record ResetBranchPriceCommand(
    Guid TenantId,
    Guid BranchId,
    Guid ProductId
) : IRequest<Result<bool>>;

public record OverrideBranchVariantPriceCommand(
    Guid TenantId,
    Guid BranchId,
    Guid VariantId,
    decimal? CustomPrice
) : IRequest<Result<bool>>;

public record ToggleBranchVariantAvailabilityCommand(
    Guid TenantId,
    Guid BranchId,
    Guid VariantId,
    bool IsAvailable
) : IRequest<Result<bool>>;

public record ToggleBranchVariantVisibilityCommand(
    Guid TenantId,
    Guid BranchId,
    Guid VariantId,
    bool IsHidden
) : IRequest<Result<bool>>;

public record ResetBranchVariantPriceCommand(
    Guid TenantId,
    Guid BranchId,
    Guid VariantId
) : IRequest<Result<bool>>;

public record BatchUpdateBranchPricingItem(
    Guid ProductId,
    decimal? CustomPrice,
    bool? IsAvailable,
    bool? IsHidden
);

public record BatchUpdateBranchPricingCommand(
    Guid TenantId,
    Guid BranchId,
    List<BatchUpdateBranchPricingItem> Items
) : IRequest<Result<bool>>;

public class BranchPricingHandlers :
    IRequestHandler<GetBranchPricingOverviewQuery, Result<IEnumerable<BranchProductPricingDto>>>,
    IRequestHandler<OverrideBranchPriceCommand, Result<bool>>,
    IRequestHandler<ToggleBranchAvailabilityCommand, Result<bool>>,
    IRequestHandler<ToggleBranchVisibilityCommand, Result<bool>>,
    IRequestHandler<ResetBranchPriceCommand, Result<bool>>,
    IRequestHandler<OverrideBranchVariantPriceCommand, Result<bool>>,
    IRequestHandler<ToggleBranchVariantAvailabilityCommand, Result<bool>>,
    IRequestHandler<ToggleBranchVariantVisibilityCommand, Result<bool>>,
    IRequestHandler<ResetBranchVariantPriceCommand, Result<bool>>,
    IRequestHandler<BatchUpdateBranchPricingCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public BranchPricingHandlers(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IEnumerable<BranchProductPricingDto>>> Handle(GetBranchPricingOverviewQuery request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        var sql = @"
            SELECT 
                p.""Id"" AS ""ProductId"",
                p.""Name"" AS ""ProductName"",
                p.""Code"" AS ""ProductCode"",
                p.""SKU"" AS ""Sku"",
                p.""Barcode"" AS ""Barcode"",
                p.""CategoryId"" AS ""CategoryId"",
                COALESCE(c.""Name"", 'General') AS ""CategoryName"",
                COALESCE(u.""Name"", 'Piece') AS ""UnitName"",
                p.""SalePrice"" AS ""BaseSalePrice"",
                p.""PurchasePrice"" AS ""PurchasePrice"",
                bi.""CustomPrice"" AS ""CustomPrice"",
                COALESCE(bi.""CustomPrice"", p.""SalePrice"") AS ""EffectivePrice"",
                COALESCE(bi.""IsAvailable"", TRUE) AS ""IsAvailable"",
                COALESCE(bi.""IsHidden"", FALSE) AS ""IsHidden"",
                (bi.""CustomPrice"" IS NOT NULL) AS ""IsOverridden"",
                COALESCE(bi.""StockOnHand"", p.""Quantity"", 0) AS ""StockOnHand"",
                COALESCE(c.""ImageUrl"", '') AS ""ImageUrl"",
                bi.""UpdatedAt"" AS ""OverrideUpdatedAt""
            FROM ""products"" p
            LEFT JOIN ""productcategories"" c ON p.""CategoryId"" = c.""Id""
            LEFT JOIN ""units"" u ON p.""UnitId"" = u.""Id""
            LEFT JOIN ""branch_items"" bi ON p.""Id"" = bi.""ProductId"" AND bi.""BranchId"" = @BranchId
            WHERE p.""TenantId"" = @TenantId AND p.""IsActive"" = TRUE";

        var parameters = new DynamicParameters();
        parameters.Add("TenantId", request.TenantId);
        parameters.Add("BranchId", request.BranchId);

        if (request.CategoryId.HasValue && request.CategoryId.Value != Guid.Empty)
        {
            sql += @" AND p.""CategoryId"" = @CategoryId";
            parameters.Add("CategoryId", request.CategoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            sql += @" AND (LOWER(p.""Name"") LIKE LOWER(@Search) OR LOWER(p.""Code"") LIKE LOWER(@Search) OR LOWER(p.""SKU"") LIKE LOWER(@Search))";
            parameters.Add("Search", $"%{request.Search.Trim()}%");
        }

        if (!string.IsNullOrWhiteSpace(request.StatusFilter))
        {
            var filter = request.StatusFilter.ToUpperInvariant();
            if (filter == "AVAILABLE")
            {
                sql += @" AND COALESCE(bi.""IsAvailable"", TRUE) = TRUE AND COALESCE(bi.""IsHidden"", FALSE) = FALSE";
            }
            else if (filter == "SOLDOUT")
            {
                sql += @" AND COALESCE(bi.""IsAvailable"", TRUE) = FALSE AND COALESCE(bi.""IsHidden"", FALSE) = FALSE";
            }
            else if (filter == "HIDDEN")
            {
                sql += @" AND COALESCE(bi.""IsHidden"", FALSE) = TRUE";
            }
            else if (filter == "OVERRIDDEN")
            {
                sql += @" AND bi.""CustomPrice"" IS NOT NULL";
            }
        }

        sql += @" ORDER BY c.""Name"" ASC, p.""Name"" ASC";

        var productList = (await conn.QueryAsync<BranchProductPricingDto>(sql, parameters)).ToList();

        if (productList.Count > 0)
        {
            var productIds = productList.Select(p => p.ProductId).ToArray();

            // Fetch variants for these products with branch overrides
            var variantSql = @"
                SELECT 
                    pv.""Id"" AS ""VariantId"",
                    pv.""ProductId"" AS ""ProductId"",
                    pv.""VariantName"" AS ""VariantName"",
                    pv.""Sku"" AS ""Sku"",
                    pv.""Barcode"" AS ""Barcode"",
                    pv.""Price"" AS ""BasePrice"",
                    pv.""CostPrice"" AS ""CostPrice"",
                    biv.""CustomPrice"" AS ""CustomPrice"",
                    COALESCE(biv.""CustomPrice"", pv.""Price"") AS ""EffectivePrice"",
                    COALESCE(biv.""IsAvailable"", TRUE) AS ""IsAvailable"",
                    COALESCE(biv.""IsHidden"", FALSE) AS ""IsHidden"",
                    (biv.""CustomPrice"" IS NOT NULL) AS ""IsOverridden"",
                    pv.""CurrentStock"" AS ""CurrentStock"",
                    biv.""UpdatedAt"" AS ""OverrideUpdatedAt""
                FROM ""productvariants"" pv
                LEFT JOIN ""branch_item_variants"" biv ON pv.""Id"" = biv.""VariantId"" AND biv.""BranchId"" = @BranchId
                WHERE pv.""TenantId"" = @TenantId 
                  AND pv.""ProductId"" = ANY(@ProductIds)
                  AND pv.""IsActive"" = TRUE
                ORDER BY pv.""VariantName"" ASC";

            var variants = await conn.QueryAsync<BranchVariantPricingDto>(variantSql, new
            {
                request.TenantId,
                request.BranchId,
                ProductIds = productIds
            });

            var variantLookup = variants.ToLookup(v => v.ProductId);
            foreach (var prod in productList)
            {
                prod.Variants = variantLookup[prod.ProductId].ToList();
            }
        }

        return Result<IEnumerable<BranchProductPricingDto>>.Success(productList);
    }

    public async Task<Result<bool>> Handle(OverrideBranchPriceCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_items"" (""TenantId"", ""BranchId"", ""ProductId"", ""CustomPrice"", ""IsAvailable"", ""IsHidden"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @ProductId, @CustomPrice, TRUE, FALSE, CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""ProductId"")
            DO UPDATE SET 
                ""CustomPrice"" = EXCLUDED.""CustomPrice"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.ProductId,
            request.CustomPrice
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(ToggleBranchAvailabilityCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_items"" (""TenantId"", ""BranchId"", ""ProductId"", ""IsAvailable"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @ProductId, @IsAvailable, CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""ProductId"")
            DO UPDATE SET 
                ""IsAvailable"" = EXCLUDED.""IsAvailable"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.ProductId,
            request.IsAvailable
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(ToggleBranchVisibilityCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_items"" (""TenantId"", ""BranchId"", ""ProductId"", ""IsHidden"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @ProductId, @IsHidden, CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""ProductId"")
            DO UPDATE SET 
                ""IsHidden"" = EXCLUDED.""IsHidden"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.ProductId,
            request.IsHidden
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(ResetBranchPriceCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            UPDATE ""branch_items""
            SET ""CustomPrice"" = NULL,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""BranchId"" = @BranchId AND ""ProductId"" = @ProductId AND ""TenantId"" = @TenantId";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.ProductId
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(OverrideBranchVariantPriceCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_item_variants"" (""TenantId"", ""BranchId"", ""VariantId"", ""CustomPrice"", ""IsAvailable"", ""IsHidden"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @VariantId, @CustomPrice, TRUE, FALSE, CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""VariantId"")
            DO UPDATE SET 
                ""CustomPrice"" = EXCLUDED.""CustomPrice"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.VariantId,
            request.CustomPrice
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(ToggleBranchVariantAvailabilityCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_item_variants"" (""TenantId"", ""BranchId"", ""VariantId"", ""IsAvailable"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @VariantId, @IsAvailable, CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""VariantId"")
            DO UPDATE SET 
                ""IsAvailable"" = EXCLUDED.""IsAvailable"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.VariantId,
            request.IsAvailable
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(ToggleBranchVariantVisibilityCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_item_variants"" (""TenantId"", ""BranchId"", ""VariantId"", ""IsHidden"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @VariantId, @IsHidden, CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""VariantId"")
            DO UPDATE SET 
                ""IsHidden"" = EXCLUDED.""IsHidden"",
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.VariantId,
            request.IsHidden
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(ResetBranchVariantPriceCommand request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            UPDATE ""branch_item_variants""
            SET ""CustomPrice"" = NULL,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""BranchId"" = @BranchId AND ""VariantId"" = @VariantId AND ""TenantId"" = @TenantId";

        await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.BranchId,
            request.VariantId
        });

        return Result<bool>.Success(true);
    }

    public async Task<Result<bool>> Handle(BatchUpdateBranchPricingCommand request, CancellationToken cancellationToken)
    {
        if (request.Items == null || request.Items.Count == 0)
            return Result<bool>.Success(true);

        using var conn = _connectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""branch_items"" (""TenantId"", ""BranchId"", ""ProductId"", ""CustomPrice"", ""IsAvailable"", ""IsHidden"", ""UpdatedAt"")
            VALUES (@TenantId, @BranchId, @ProductId, @CustomPrice, COALESCE(@IsAvailable, TRUE), COALESCE(@IsHidden, FALSE), CURRENT_TIMESTAMP)
            ON CONFLICT (""BranchId"", ""ProductId"")
            DO UPDATE SET 
                ""CustomPrice"" = COALESCE(EXCLUDED.""CustomPrice"", ""branch_items"".""CustomPrice""),
                ""IsAvailable"" = COALESCE(EXCLUDED.""IsAvailable"", ""branch_items"".""IsAvailable""),
                ""IsHidden"" = COALESCE(EXCLUDED.""IsHidden"", ""branch_items"".""IsHidden""),
                ""UpdatedAt"" = CURRENT_TIMESTAMP";

        foreach (var item in request.Items)
        {
            await conn.ExecuteAsync(sql, new
            {
                request.TenantId,
                request.BranchId,
                item.ProductId,
                item.CustomPrice,
                item.IsAvailable,
                item.IsHidden
            });
        }

        return Result<bool>.Success(true);
    }
}
