using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Masters;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Masters.Products;

public record ProductDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string SKU { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public decimal PurchasePrice { get; init; }
    public decimal SalePrice { get; init; }
    public int MinStock { get; init; }
    public int ReorderPoint { get; init; }
    public bool IsActive { get; init; }
}

public record GetProductsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<ProductDto>>>;

public class GetProductsQueryHandler : IRequestHandler<GetProductsQuery, Result<IReadOnlyList<ProductDto>>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetProductsQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IReadOnlyList<ProductDto>>> Handle(GetProductsQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""Code"", ""SKU"", ""Name"", ""PurchasePrice"", ""SalePrice"", ""MinStock"", ""ReorderPoint"", ""IsActive""
            FROM ""products""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC;";

        var products = await connection.QueryAsync<ProductDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IReadOnlyList<ProductDto>>.Success(products.ToList());
    }
}

public record CreateProductCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string SKU,
    string? Barcode,
    string Name,
    string? Description,
    decimal PurchasePrice,
    decimal SalePrice,
    int MinStock,
    int ReorderPoint,
    Guid CreatedBy
) : IRequest<Result<Guid>>;

public class CreateProductCommandHandler : IRequestHandler<CreateProductCommand, Result<Guid>>
{
    private readonly IUnitOfWork _unitOfWork;

    public CreateProductCommandHandler(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<Guid>> Handle(CreateProductCommand request, CancellationToken cancellationToken)
    {
        var product = new Product
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            Code = request.Code,
            SKU = request.SKU,
            Barcode = request.Barcode,
            Name = request.Name,
            Description = request.Description,
            PurchasePrice = request.PurchasePrice,
            SalePrice = request.SalePrice,
            StandardCost = request.PurchasePrice,
            MinStock = request.MinStock,
            ReorderPoint = request.ReorderPoint,
            CreatedBy = request.CreatedBy
        };

        var repo = _unitOfWork.Repository<Product>();
        await repo.AddAsync(product, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<Guid>.Success(product.Id);
    }
}

public record GetProductByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<ProductDto?>>;

public class GetProductByIdQueryHandler : IRequestHandler<GetProductByIdQuery, Result<ProductDto?>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetProductByIdQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<ProductDto?>> Handle(GetProductByIdQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""Code"", ""SKU"", ""Name"", ""PurchasePrice"", ""SalePrice"", ""MinStock"", ""ReorderPoint"", ""IsActive""
            FROM ""products""
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var product = await connection.QueryFirstOrDefaultAsync<ProductDto>(sql, new { request.TenantId, request.Id });
        return Result<ProductDto?>.Success(product);
    }
}

public record UpdateProductCommand(
    Guid TenantId,
    Guid Id,
    string Name,
    decimal PurchasePrice,
    decimal SalePrice,
    int MinStock,
    int ReorderPoint,
    bool IsActive,
    Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdateProductCommandHandler : IRequestHandler<UpdateProductCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UpdateProductCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(UpdateProductCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""products""
            SET ""Name"" = @Name,
                ""PurchasePrice"" = @PurchasePrice,
                ""SalePrice"" = @SalePrice,
                ""MinStock"" = @MinStock,
                ""ReorderPoint"" = @ReorderPoint,
                ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP,
                ""UpdatedBy"" = @UpdatedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new
        {
            request.Name,
            request.PurchasePrice,
            request.SalePrice,
            request.MinStock,
            request.ReorderPoint,
            request.IsActive,
            request.UpdatedBy,
            request.TenantId,
            request.Id
        });

        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Product not found or not modified.");
    }
}

public record DeleteProductCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteProductCommandHandler : IRequestHandler<DeleteProductCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public DeleteProductCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(DeleteProductCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""products""
            SET ""IsDeleted"" = TRUE,
                ""DeletedAt"" = CURRENT_TIMESTAMP,
                ""DeletedBy"" = @DeletedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new { request.TenantId, request.Id, request.DeletedBy });
        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Product not found or already deleted.");
    }
}
