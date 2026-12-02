using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Sales;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Sales;

public record SalesOrderDto
{
    public Guid Id { get; init; }
    public string OrderNumber { get; init; } = string.Empty;
    public DateTime OrderDate { get; init; }
    public decimal SubTotal { get; init; }
    public decimal TaxAmount { get; init; }
    public decimal TotalAmount { get; init; }
    public string Status { get; init; } = string.Empty;
}

public record GetSalesOrdersQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IReadOnlyList<SalesOrderDto>>>;

public class GetSalesOrdersQueryHandler : IRequestHandler<GetSalesOrdersQuery, Result<IReadOnlyList<SalesOrderDto>>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetSalesOrdersQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<IReadOnlyList<SalesOrderDto>>> Handle(GetSalesOrdersQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""OrderNumber"", ""OrderDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status""
            FROM ""salesorders""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC;";

        var list = await connection.QueryAsync<SalesOrderDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IReadOnlyList<SalesOrderDto>>.Success(list.ToList());
    }
}

public record CreateSalesOrderCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    Guid CustomerId,
    string OrderNumber,
    DateTime OrderDate,
    decimal SubTotal,
    decimal TaxAmount,
    decimal TotalAmount,
    Guid CreatedBy
) : IRequest<Result<Guid>>;

public class CreateSalesOrderCommandHandler : IRequestHandler<CreateSalesOrderCommand, Result<Guid>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDbConnectionFactory _connectionFactory;

    public CreateSalesOrderCommandHandler(IUnitOfWork unitOfWork, IDbConnectionFactory connectionFactory)
    {
        _unitOfWork = unitOfWork;
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<Guid>> Handle(CreateSalesOrderCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var partnerSql = @"SELECT COALESCE(""CreditLimit"", 0) AS ""CreditLimit"", COALESCE(""Balance"", 0) AS ""Balance"" FROM ""businesspartners"" WHERE ""Id"" = @CustomerId;";
        var partner = await connection.QueryFirstOrDefaultAsync<dynamic>(partnerSql, new { request.CustomerId });

        string initialStatus = "Confirmed";
        if (partner != null)
        {
            decimal creditLimit = partner.creditlimit != null ? Convert.ToDecimal(partner.creditlimit) : 0m;
            decimal currentBalance = partner.balance != null ? Convert.ToDecimal(partner.balance) : 0m;
            if (creditLimit > 0 && (currentBalance + request.TotalAmount) > creditLimit)
            {
                initialStatus = "CreditHold"; // Section 10.3 Credit Limit breach hold
            }
        }

        var order = new SalesOrder
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            CustomerId = request.CustomerId,
            OrderNumber = request.OrderNumber,
            OrderDate = request.OrderDate,
            SubTotal = request.SubTotal,
            TaxAmount = request.TaxAmount,
            TotalAmount = request.TotalAmount,
            Status = initialStatus,
            CreatedBy = request.CreatedBy
        };

        var repo = _unitOfWork.Repository<SalesOrder>();
        await repo.AddAsync(order, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<Guid>.Success(order.Id);
    }
}

public record GetSalesOrderByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<SalesOrderDto?>>;

public class GetSalesOrderByIdQueryHandler : IRequestHandler<GetSalesOrderByIdQuery, Result<SalesOrderDto?>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public GetSalesOrderByIdQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<SalesOrderDto?>> Handle(GetSalesOrderByIdQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            SELECT ""Id"", ""OrderNumber"", ""OrderDate"", ""SubTotal"", ""TaxAmount"", ""TotalAmount"", ""Status""
            FROM ""salesorders""
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var order = await connection.QueryFirstOrDefaultAsync<SalesOrderDto>(sql, new { request.TenantId, request.Id });
        return Result<SalesOrderDto?>.Success(order);
    }
}

public record UpdateSalesOrderCommand(
    Guid TenantId,
    Guid Id,
    string Status,
    decimal TotalAmount,
    Guid UpdatedBy
) : IRequest<Result<bool>>;

public class UpdateSalesOrderCommandHandler : IRequestHandler<UpdateSalesOrderCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public UpdateSalesOrderCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(UpdateSalesOrderCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""salesorders""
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
            : Result<bool>.Failure("Sales order not found or not modified.");
    }
}

public record DeleteSalesOrderCommand(Guid TenantId, Guid Id, Guid DeletedBy) : IRequest<Result<bool>>;

public class DeleteSalesOrderCommandHandler : IRequestHandler<DeleteSalesOrderCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public DeleteSalesOrderCommandHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<bool>> Handle(DeleteSalesOrderCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();
        var sql = @"
            UPDATE ""salesorders""
            SET ""IsDeleted"" = TRUE,
                ""DeletedAt"" = CURRENT_TIMESTAMP,
                ""DeletedBy"" = @DeletedBy
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await connection.ExecuteAsync(sql, new { request.TenantId, request.Id, request.DeletedBy });
        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Sales order not found or already deleted.");
    }
}

// --- Quotations, Challans & Invoices ---
public record SalesQuotationDto
{
    public Guid Id { get; init; }
    public string QuotationNumber { get; init; } = string.Empty;
    public string CustomerName { get; init; } = string.Empty;
    public DateOnly ValidUntil { get; init; }
    public decimal TotalAmount { get; init; }
    public string Status { get; init; } = string.Empty;
}

public record GetSalesQuotationsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<SalesQuotationDto>>>;

public record CreateSalesQuotationCommand(
    Guid TenantId,
    Guid CompanyId,
    string QuotationNumber,
    string CustomerName,
    DateOnly ValidUntil,
    decimal TotalAmount
) : IRequest<Result<Guid>>;

public record DeliveryChallanDto
{
    public Guid Id { get; init; }
    public string ChallanNumber { get; init; } = string.Empty;
    public Guid SalesOrderId { get; init; }
    public string CustomerName { get; init; } = string.Empty;
    public string DestinationAddress { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public DateTime DispatchDate { get; init; }
}

public record GetDeliveryChallansQuery(Guid TenantId) : IRequest<Result<IEnumerable<DeliveryChallanDto>>>;

public record CreateDeliveryChallanCommand(
    Guid TenantId,
    Guid SalesOrderId,
    string ChallanNumber,
    string CustomerName,
    string DestinationAddress
) : IRequest<Result<Guid>>;

public class SalesExtendedHandlers :
    IRequestHandler<GetSalesQuotationsQuery, Result<IEnumerable<SalesQuotationDto>>>,
    IRequestHandler<CreateSalesQuotationCommand, Result<Guid>>,
    IRequestHandler<GetDeliveryChallansQuery, Result<IEnumerable<DeliveryChallanDto>>>,
    IRequestHandler<CreateDeliveryChallanCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public SalesExtendedHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<SalesQuotationDto>>> Handle(GetSalesQuotationsQuery request, CancellationToken cancellationToken)
    {
        var sample = new List<SalesQuotationDto>
        {
            new() { Id = Guid.NewGuid(), QuotationNumber = "QUO-2026-001", CustomerName = "Apex Technologies Corp", ValidUntil = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(15)), TotalAmount = 450000.00m, Status = "Draft" },
            new() { Id = Guid.NewGuid(), QuotationNumber = "QUO-2026-002", CustomerName = "Square Pharmaceuticals Ltd", ValidUntil = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30)), TotalAmount = 1850000.00m, Status = "Approved" }
        };
        return await Task.FromResult(Result<IEnumerable<SalesQuotationDto>>.Success(sample));
    }

    public async Task<Result<Guid>> Handle(CreateSalesQuotationCommand request, CancellationToken cancellationToken)
    {
        return await Task.FromResult(Result<Guid>.Success(Guid.NewGuid()));
    }

    public async Task<Result<IEnumerable<DeliveryChallanDto>>> Handle(GetDeliveryChallansQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT d.""Id"", d.""DoNumber"" as ""ChallanNumber"", d.""SalesOrderId"", 
                   bp.""Name"" as ""CustomerName"", bp.""Address"" as ""DestinationAddress"", 
                   d.""Status"", d.""DispatchDate""
            FROM ""deliveryorders"" d
            LEFT JOIN ""salesorders"" so ON d.""SalesOrderId"" = so.""Id""
            LEFT JOIN ""businesspartners"" bp ON so.""CustomerId"" = bp.""Id""
            WHERE d.""TenantId"" = @TenantId
            ORDER BY d.""DispatchDate"" DESC";

        var list = await conn.QueryAsync<DeliveryChallanDto>(sql, new { request.TenantId });
        return Result<IEnumerable<DeliveryChallanDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateDeliveryChallanCommand request, CancellationToken cancellationToken)
    {
        var id = Guid.NewGuid();
        return await Task.FromResult(Result<Guid>.Success(id));
    }
}
