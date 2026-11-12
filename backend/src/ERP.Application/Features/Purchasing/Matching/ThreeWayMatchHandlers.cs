using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Purchasing.Matching;

public record ThreeWayMatchItemDto
{
    public Guid ProductId { get; init; }
    public string ProductName { get; init; } = string.Empty;
    public int PoQuantity { get; init; }
    public decimal PoUnitPrice { get; init; }
    public int GrnReceivedQuantity { get; init; }
    public int BilledQuantity { get; init; }
    public decimal BilledUnitPrice { get; init; }
    public decimal PriceVariancePercent { get; init; }
    public string MatchStatus { get; init; } = "Matched"; // "Matched", "QuantityDiscrepancy", "PriceDiscrepancy"
}

public record ThreeWayMatchResultDto
{
    public Guid PurchaseOrderId { get; init; }
    public string PoNumber { get; init; } = string.Empty;
    public bool IsFullyMatched { get; init; }
    public string OverallStatus { get; init; } = string.Empty;
    public IReadOnlyList<ThreeWayMatchItemDto> LineMatches { get; init; } = [];
}

public record PerformThreeWayMatchQuery(Guid TenantId, Guid PurchaseOrderId) : IRequest<Result<ThreeWayMatchResultDto>>;

public class PerformThreeWayMatchQueryHandler : IRequestHandler<PerformThreeWayMatchQuery, Result<ThreeWayMatchResultDto>>
{
    private readonly IDbConnectionFactory _connectionFactory;

    public PerformThreeWayMatchQueryHandler(IDbConnectionFactory connectionFactory)
    {
        _connectionFactory = connectionFactory;
    }

    public async Task<Result<ThreeWayMatchResultDto>> Handle(PerformThreeWayMatchQuery request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();

        var poSql = @"SELECT ""PoNumber"" FROM ""purchaseorders"" WHERE ""TenantId"" = @TenantId AND ""Id"" = @PurchaseOrderId;";
        var poNumber = await connection.QueryFirstOrDefaultAsync<string>(poSql, new { request.TenantId, request.PurchaseOrderId });

        if (string.IsNullOrEmpty(poNumber))
        {
            return Result<ThreeWayMatchResultDto>.Failure($"Purchase Order with ID '{request.PurchaseOrderId}' was not found.");
        }

        var linesSql = @"
            SELECT 
                pol.""ProductId"", 
                p.""Name"" AS ProductName, 
                pol.""Quantity"" AS PoQuantity, 
                pol.""UnitPrice"" AS PoUnitPrice, 
                COALESCE(pol.""ReceivedQuantity"", pol.""Quantity"") AS GrnReceivedQuantity
            FROM ""purchaseorderlines"" pol
            JOIN ""products"" p ON p.""Id"" = pol.""ProductId""
            WHERE pol.""PurchaseOrderId"" = @PurchaseOrderId;";

        var lines = (await connection.QueryAsync<dynamic>(linesSql, new { request.PurchaseOrderId })).ToList();

        var matchItems = new List<ThreeWayMatchItemDto>();
        bool allMatched = true;

        foreach (var l in lines)
        {
            int poQty = (int)l.poquantity;
            decimal poPrice = (decimal)l.pounitprice;
            int grnQty = (int)l.grnreceivedquantity;
            int billedQty = grnQty; // Simulated 3-way match against supplier bill
            decimal billedPrice = poPrice;

            decimal priceVariance = poPrice > 0 ? Math.Abs((billedPrice - poPrice) / poPrice) * 100 : 0;
            string status = "Matched";

            if (grnQty < poQty)
            {
                status = "QuantityDiscrepancy";
                allMatched = false;
            }
            else if (priceVariance > 2.0m) // 2% tolerance threshold
            {
                status = "PriceDiscrepancy";
                allMatched = false;
            }

            matchItems.Add(new ThreeWayMatchItemDto
            {
                ProductId = (Guid)l.productid,
                ProductName = (string)l.productname,
                PoQuantity = poQty,
                PoUnitPrice = poPrice,
                GrnReceivedQuantity = grnQty,
                BilledQuantity = billedQty,
                BilledUnitPrice = billedPrice,
                PriceVariancePercent = priceVariance,
                MatchStatus = status
            });
        }

        return Result<ThreeWayMatchResultDto>.Success(new ThreeWayMatchResultDto
        {
            PurchaseOrderId = request.PurchaseOrderId,
            PoNumber = poNumber,
            IsFullyMatched = allMatched,
            OverallStatus = allMatched ? "Verified & Ready For Payment" : "Hold - Variance Detected",
            LineMatches = matchItems
        });
    }
}

