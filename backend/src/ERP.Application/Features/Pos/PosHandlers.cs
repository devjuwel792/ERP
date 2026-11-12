using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Pos;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Pos;

public record PosSaleDto
{
    public Guid Id { get; init; }
    public string ReceiptNumber { get; init; } = string.Empty;
    public DateTime SaleDate { get; init; }
    public decimal SubTotal { get; init; }
    public decimal TaxAmount { get; init; }
    public decimal DiscountAmount { get; init; }
    public decimal TotalAmount { get; init; }
    public decimal PaidAmount { get; init; }
    public decimal ChangeAmount { get; init; }
    public string PaymentMethod { get; init; } = string.Empty;
}

public record GetPosSalesQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<PosSaleDto>>>;

public record GetPosSaleByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<PosSaleDto>>;

public record PosTerminalDto
{
    public Guid Id { get; init; }
    public string TerminalCode { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public bool IsActive { get; init; }
}

public record GetPosTerminalsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<PosTerminalDto>>>;

public record CreatePosSaleCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    Guid TerminalId,
    string ReceiptNumber,
    decimal SubTotal,
    decimal TaxAmount,
    decimal DiscountAmount,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal ChangeAmount,
    string PaymentMethod
) : IRequest<Result<Guid>>;

public class PosHandlers :
    IRequestHandler<GetPosSalesQuery, Result<IEnumerable<PosSaleDto>>>,
    IRequestHandler<GetPosSaleByIdQuery, Result<PosSaleDto>>,
    IRequestHandler<GetPosTerminalsQuery, Result<IEnumerable<PosTerminalDto>>>,
    IRequestHandler<CreatePosSaleCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly IUnitOfWork _unitOfWork;

    public PosHandlers(IDbConnectionFactory connectionFactory, IUnitOfWork unitOfWork)
    {
        _connectionFactory = connectionFactory;
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<IEnumerable<PosSaleDto>>> Handle(GetPosSalesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""ReceiptNumber"", ""SaleDate"", ""SubTotal"", ""TaxAmount"", 
                   ""DiscountAmount"", ""TotalAmount"", ""PaidAmount"", ""ChangeAmount"", ""PaymentMethod""
            FROM ""possales""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
            ORDER BY ""SaleDate"" DESC";

        var sales = await conn.QueryAsync<PosSaleDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<PosSaleDto>>.Success(sales);
    }

    public async Task<Result<PosSaleDto>> Handle(GetPosSaleByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""ReceiptNumber"", ""SaleDate"", ""SubTotal"", ""TaxAmount"", 
                   ""DiscountAmount"", ""TotalAmount"", ""PaidAmount"", ""ChangeAmount"", ""PaymentMethod""
            FROM ""possales""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var sale = await conn.QueryFirstOrDefaultAsync<PosSaleDto>(sql, new { request.Id, request.TenantId });
        if (sale == null)
            return Result<PosSaleDto>.Failure("POS Sale not found");

        return Result<PosSaleDto>.Success(sale);
    }

    public async Task<Result<IEnumerable<PosTerminalDto>>> Handle(GetPosTerminalsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _connectionFactory.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""TerminalCode"", ""Name"", ""IsActive""
            FROM ""posterminals""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId
            ORDER BY ""TerminalCode"" ASC";

        var terminals = await conn.QueryAsync<PosTerminalDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<PosTerminalDto>>.Success(terminals);
    }

    public async Task<Result<Guid>> Handle(CreatePosSaleCommand request, CancellationToken cancellationToken)
    {
        var sale = new PosSale
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            TerminalId = request.TerminalId,
            ReceiptNumber = request.ReceiptNumber,
            SaleDate = DateTime.UtcNow,
            SubTotal = request.SubTotal,
            TaxAmount = request.TaxAmount,
            DiscountAmount = request.DiscountAmount,
            TotalAmount = request.TotalAmount,
            PaidAmount = request.PaidAmount,
            ChangeAmount = request.ChangeAmount,
            PaymentMethod = request.PaymentMethod
        };

        var repo = _unitOfWork.Repository<PosSale>();
        await repo.AddAsync(sale, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<Guid>.Success(sale.Id);
    }
}
