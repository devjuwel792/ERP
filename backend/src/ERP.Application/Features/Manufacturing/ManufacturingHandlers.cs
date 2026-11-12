using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Manufacturing;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Manufacturing;

public record GetWorkOrdersQuery(Guid TenantId) : IRequest<Result<IEnumerable<WorkOrder>>>;

public record CreateWorkOrderCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    string OrderNumber,
    Guid BomId,
    Guid TargetProductId,
    int TargetQuantity,
    DateTime DueDate
) : IRequest<Result<Guid>>;

public record RecordQualityInspectionCommand(
    Guid TenantId,
    string InspectionNumber,
    string Type,
    Guid ProductId,
    int SampleSize,
    int PassedQuantity,
    int FailedQuantity,
    string Status,
    string Inspector,
    string? Remarks
) : IRequest<Result<Guid>>;

public class ManufacturingHandlers :
    IRequestHandler<GetWorkOrdersQuery, Result<IEnumerable<WorkOrder>>>,
    IRequestHandler<CreateWorkOrderCommand, Result<Guid>>,
    IRequestHandler<RecordQualityInspectionCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public ManufacturingHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<WorkOrder>>> Handle(GetWorkOrdersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""workorders"" 
            WHERE ""TenantId"" = @TenantId 
            ORDER BY ""StartDate"" DESC";
        var orders = await conn.QueryAsync<WorkOrder>(sql, new { request.TenantId });
        return Result<IEnumerable<WorkOrder>>.Success(orders);
    }

    public async Task<Result<Guid>> Handle(CreateWorkOrderCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""workorders"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""OrderNumber"", 
                ""BomId"", ""TargetProductId"", ""TargetQuantity"", ""CompletedQuantity"", 
                ""ScrapQuantity"", ""StartDate"", ""DueDate"", ""Status""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @OrderNumber, 
                @BomId, @TargetProductId, @TargetQuantity, 0, 
                0, CURRENT_TIMESTAMP, @DueDate, 'InProduction'
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.OrderNumber,
            request.BomId,
            request.TargetProductId,
            request.TargetQuantity,
            request.DueDate
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<Guid>> Handle(RecordQualityInspectionCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""qualityinspections"" (
                ""Id"", ""TenantId"", ""InspectionNumber"", ""Type"", ""ProductId"", 
                ""SampleSize"", ""PassedQuantity"", ""FailedQuantity"", ""Status"", 
                ""Inspector"", ""InspectedAt"", ""Remarks""
            ) VALUES (
                @Id, @TenantId, @InspectionNumber, @Type, @ProductId, 
                @SampleSize, @PassedQuantity, @FailedQuantity, @Status, 
                @Inspector, CURRENT_TIMESTAMP, @Remarks
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.InspectionNumber,
            request.Type,
            request.ProductId,
            request.SampleSize,
            request.PassedQuantity,
            request.FailedQuantity,
            request.Status,
            request.Inspector,
            request.Remarks
        });

        return Result<Guid>.Success(id);
    }
}
