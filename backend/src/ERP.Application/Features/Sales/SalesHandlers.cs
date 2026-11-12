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
        var partnerSql = @"SELECT ""CreditLimit"", ""Balance"" FROM ""businesspartners"" WHERE ""Id"" = @CustomerId;";
        var partner = await connection.QueryFirstOrDefaultAsync<dynamic>(partnerSql, new { request.CustomerId });

        string initialStatus = "Confirmed";
        if (partner != null)
        {
            decimal creditLimit = (decimal)partner.creditlimit;
            decimal currentBalance = (decimal)partner.balance;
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
