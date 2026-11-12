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

// --- Requisitions, GRN & 3-Way Match ---
public record PurchaseRequisitionDto
{
    public Guid Id { get; init; }
    public string RequisitionNumber { get; init; } = string.Empty;
    public string Department { get; init; } = string.Empty;
    public decimal EstimatedAmount { get; init; }
    public string Status { get; init; } = string.Empty;
    public DateTime CreatedAt { get; init; }
}

public record GetPurchaseRequisitionsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<PurchaseRequisitionDto>>>;

public record CreatePurchaseRequisitionCommand(
    Guid TenantId,
    Guid CompanyId,
    string RequisitionNumber,
    string Department,
    decimal EstimatedAmount
) : IRequest<Result<Guid>>;

public record GoodsReceivedNoteDto
{
    public Guid Id { get; init; }
    public string GrnNumber { get; init; } = string.Empty;
    public Guid PurchaseOrderId { get; init; }
    public string SupplierName { get; init; } = string.Empty;
    public int ReceivedQuantity { get; init; }
    public string Status { get; init; } = string.Empty;
    public DateTime ReceivedDate { get; init; }
}

public record GetGoodsReceivedNotesQuery(Guid TenantId) : IRequest<Result<IEnumerable<GoodsReceivedNoteDto>>>;

public record CreateGoodsReceivedNoteCommand(
    Guid TenantId,
    Guid PurchaseOrderId,
    string GrnNumber,
    int ReceivedQuantity
) : IRequest<Result<Guid>>;

public record Audit3WayMatchCommand(
    Guid TenantId,
    Guid PurchaseOrderId
) : IRequest<Result<bool>>;

public class ProcurementExtendedHandlers :
    IRequestHandler<GetPurchaseRequisitionsQuery, Result<IEnumerable<PurchaseRequisitionDto>>>,
    IRequestHandler<CreatePurchaseRequisitionCommand, Result<Guid>>,
    IRequestHandler<GetGoodsReceivedNotesQuery, Result<IEnumerable<GoodsReceivedNoteDto>>>,
    IRequestHandler<CreateGoodsReceivedNoteCommand, Result<Guid>>,
    IRequestHandler<Audit3WayMatchCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;

    public ProcurementExtendedHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<PurchaseRequisitionDto>>> Handle(GetPurchaseRequisitionsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""RequisitionNumber"", ""Department"", ""EstimatedAmount"", ""Status"", ""CreatedAt""
            FROM ""purchaserequisitions""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
            ORDER BY ""CreatedAt"" DESC";

        var list = await conn.QueryAsync<PurchaseRequisitionDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<PurchaseRequisitionDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreatePurchaseRequisitionCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""purchaserequisitions"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""RequisitionNumber"", ""Department"", 
                ""EstimatedAmount"", ""Status"", ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @RequisitionNumber, @Department, 
                @EstimatedAmount, 'Submitted', CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.RequisitionNumber,
            request.Department,
            request.EstimatedAmount
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<IEnumerable<GoodsReceivedNoteDto>>> Handle(GetGoodsReceivedNotesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT grn.""Id"", grn.""GrnNumber"", grn.""PurchaseOrderId"", 
                   bp.""Name"" as ""SupplierName"", grn.""ReceivedQuantity"", 
                   grn.""Status"", grn.""ReceivedDate""
            FROM ""goodsreceivednotes"" grn
            LEFT JOIN ""purchaseorders"" po ON grn.""PurchaseOrderId"" = po.""Id""
            LEFT JOIN ""businesspartners"" bp ON po.""SupplierId"" = bp.""Id""
            WHERE grn.""TenantId"" = @TenantId
            ORDER BY grn.""ReceivedDate"" DESC";

        var list = await conn.QueryAsync<GoodsReceivedNoteDto>(sql, new { request.TenantId });
        return Result<IEnumerable<GoodsReceivedNoteDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateGoodsReceivedNoteCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""goodsreceivednotes"" (
                ""Id"", ""TenantId"", ""PurchaseOrderId"", ""GrnNumber"", 
                ""ReceivedQuantity"", ""Status"", ""ReceivedDate""
            ) VALUES (
                @Id, @TenantId, @PurchaseOrderId, @GrnNumber, 
                @ReceivedQuantity, 'Completed', CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.PurchaseOrderId,
            request.GrnNumber,
            request.ReceivedQuantity
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(Audit3WayMatchCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""purchaseorders""
            SET ""Status"" = 'Matched'
            WHERE ""Id"" = @PurchaseOrderId AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.PurchaseOrderId, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Purchase order not found");
    }
}
