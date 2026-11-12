using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Purchasing;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Purchasing;

public record PurchaseOrderDto
{
    public Guid Id { get; init; }
    public string PoNumber { get; init; } = string.Empty;
    public DateTime OrderDate { get; init; }
    public decimal SubTotal { get; init; }
    public decimal TaxAmount { get; init; }
    public decimal TotalAmount { get; init; }
    public string Status { get; init; } = string.Empty;
}

public record GetPurchaseOrdersQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<PurchaseOrderDto>>>;

public class GetPurchaseOrdersQueryHandler : IRequestHandler<GetPurchaseOrdersQuery, Result<IReadOnlyList<PurchaseOrderDto>>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetPurchaseOrdersQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IReadOnlyList<PurchaseOrderDto>>> Handle(GetPurchaseOrdersQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""PoNumber"", ""OrderDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status""
            FROM ""purchaseorders""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC;";

        var list = await connection.QueryAsync<PurchaseOrderDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IReadOnlyList<PurchaseOrderDto>>.Success(list.ToList());
    }
}

public record CreatePurchaseOrderCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    Guid SupplierId,
    string PoNumber,
    DateTime OrderDate,
    decimal SubTotal,
    decimal TaxAmount,
    decimal TotalAmount,
    Guid CreatedBy
) : IRequest<Result<Guid>>;

public class CreatePurchaseOrderCommandHandler : IRequestHandler<CreatePurchaseOrderCommand, Result<Guid>>
{
    private readonly IUnitOfWork _unitOfWork;

    public CreatePurchaseOrderCommandHandler(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<Guid>> Handle(CreatePurchaseOrderCommand request, CancellationToken cancellationToken)
    {
        var order = new PurchaseOrder
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            SupplierId = request.SupplierId,
            PoNumber = request.PoNumber,
            OrderDate = request.OrderDate,
            SubTotal = request.SubTotal,
            TaxAmount = request.TaxAmount,
            TotalAmount = request.TotalAmount,
            Status = "Approved",
            CreatedBy = request.CreatedBy
        };

        var repo = _unitOfWork.Repository<PurchaseOrder>();
        await repo.AddAsync(order, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<Guid>.Success(order.Id);
    }
}

public record GetPurchaseOrderByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<PurchaseOrderDto?>>;

public class GetPurchaseOrderByIdQueryHandler : IRequestHandler<GetPurchaseOrderByIdQuery, Result<PurchaseOrderDto?>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetPurchaseOrderByIdQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<PurchaseOrderDto?>> Handle(GetPurchaseOrderByIdQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""PoNumber"", ""OrderDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status""
            FROM ""purchaseorders""
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var po = await connection.QueryFirstOrDefaultAsync<PurchaseOrderDto>(sql, new { request.TenantId, request.Id });
        return Result<PurchaseOrderDto?>.Success(po);
    }
}

public record UpdatePurchaseOrderCommand(
    Guid TenantId,
    Guid Id,
    string Status,
    decimal TotalAmount,
    Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdatePurchaseOrderCommandHandler : IRequestHandler<UpdatePurchaseOrderCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UpdatePurchaseOrderCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(UpdatePurchaseOrderCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""purchaseorders""
            SET ""Status"" = @Status,
                ""TotalAmount"" = @TotalAmount,
                ""UpdatedAt"" = CURRENT_TIMESTAMP,
                ""UpdatedBy"" = @UpdatedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new
        {
            request.Status,
            request.TotalAmount,
            request.UpdatedBy,
            request.TenantId,
            request.Id
        });

        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Purchase order not found or not modified.");
    }
}

public record DeletePurchaseOrderCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeletePurchaseOrderCommandHandler : IRequestHandler<DeletePurchaseOrderCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public DeletePurchaseOrderCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(DeletePurchaseOrderCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""purchaseorders""
            SET ""IsDeleted"" = TRUE,
                ""DeletedAt"" = CURRENT_TIMESTAMP,
                ""DeletedBy"" = @DeletedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new { request.TenantId, request.Id, request.DeletedBy });
        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Purchase order not found or already deleted.");
    }
}
