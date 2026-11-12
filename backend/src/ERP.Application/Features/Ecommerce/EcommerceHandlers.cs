using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Ecommerce;

public record EcommerceOrderDto
{
    public Guid Id { get; init; }
    public string OrderNumber { get; init; } = string.Empty;
    public string Platform { get; init; } = string.Empty;
    public string CustomerName { get; init; } = string.Empty;
    public string? CustomerEmail { get; init; }
    public string? CustomerPhone { get; init; }
    public string? ShippingAddress { get; init; }
    public decimal TotalAmount { get; init; }
    public string PaymentStatus { get; init; } = string.Empty;
    public string FulfillmentStatus { get; init; } = string.Empty;
    public DateTime CreatedAt { get; init; }
}

public record GetEcommerceOrdersQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<EcommerceOrderDto>>>;

public record GetEcommerceOrderByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<EcommerceOrderDto>>;

public record CreateEcommerceOrderCommand(
    Guid TenantId,
    Guid CompanyId,
    string OrderNumber,
    string Platform,
    string CustomerName,
    string? CustomerEmail,
    string? CustomerPhone,
    string? ShippingAddress,
    decimal TotalAmount,
    string PaymentStatus,
    string FulfillmentStatus
) : IRequest<Result<Guid>>;

public record UpdateEcommerceOrderStatusCommand(
    Guid Id,
    Guid TenantId,
    string PaymentStatus,
    string FulfillmentStatus
) : IRequest<Result<bool>>;

public record DeleteEcommerceOrderCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public class EcommerceHandlers :
    IRequestHandler<GetEcommerceOrdersQuery, Result<IEnumerable<EcommerceOrderDto>>>,
    IRequestHandler<GetEcommerceOrderByIdQuery, Result<EcommerceOrderDto>>,
    IRequestHandler<CreateEcommerceOrderCommand, Result<Guid>>,
    IRequestHandler<UpdateEcommerceOrderStatusCommand, Result<bool>>,
    IRequestHandler<DeleteEcommerceOrderCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;

    public EcommerceHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<EcommerceOrderDto>>> Handle(GetEcommerceOrdersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""OrderNumber"", ""Platform"", ""CustomerName"", ""CustomerEmail"", 
                   ""CustomerPhone"", ""ShippingAddress"", ""TotalAmount"", ""PaymentStatus"", 
                   ""FulfillmentStatus"", ""CreatedAt""
            FROM ""ecommerceorders""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
            ORDER BY ""CreatedAt"" DESC";

        var orders = await conn.QueryAsync<EcommerceOrderDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<EcommerceOrderDto>>.Success(orders);
    }

    public async Task<Result<EcommerceOrderDto>> Handle(GetEcommerceOrderByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""OrderNumber"", ""Platform"", ""CustomerName"", ""CustomerEmail"", 
                   ""CustomerPhone"", ""ShippingAddress"", ""TotalAmount"", ""PaymentStatus"", 
                   ""FulfillmentStatus"", ""CreatedAt""
            FROM ""ecommerceorders""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var order = await conn.QueryFirstOrDefaultAsync<EcommerceOrderDto>(sql, new { request.Id, request.TenantId });
        if (order == null)
            return Result<EcommerceOrderDto>.Failure("Ecommerce order not found");

        return Result<EcommerceOrderDto>.Success(order);
    }

    public async Task<Result<Guid>> Handle(CreateEcommerceOrderCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""ecommerceorders"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""OrderNumber"", ""Platform"", 
                ""CustomerName"", ""CustomerEmail"", ""CustomerPhone"", ""ShippingAddress"", 
                ""TotalAmount"", ""PaymentStatus"", ""FulfillmentStatus"", ""CreatedAt""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @OrderNumber, @Platform, 
                @CustomerName, @CustomerEmail, @CustomerPhone, @ShippingAddress, 
                @TotalAmount, @PaymentStatus, @FulfillmentStatus, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.OrderNumber,
            request.Platform,
            request.CustomerName,
            request.CustomerEmail,
            request.CustomerPhone,
            request.ShippingAddress,
            request.TotalAmount,
            request.PaymentStatus,
            request.FulfillmentStatus
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateEcommerceOrderStatusCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""ecommerceorders""
            SET ""PaymentStatus"" = @PaymentStatus,
                ""FulfillmentStatus"" = @FulfillmentStatus
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.PaymentStatus,
            request.FulfillmentStatus
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Ecommerce order not found");
    }

    public async Task<Result<bool>> Handle(DeleteEcommerceOrderCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            DELETE FROM ""ecommerceorders""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Ecommerce order not found");
    }
}

