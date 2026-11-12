using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Manufacturing;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Manufacturing;

public record GetWorkOrdersQuery(Guid TenantId) : IRequest<Result<IEnumerable<WorkOrder>>>;

public record GetWorkOrderByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<WorkOrder>>;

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

public record UpdateWorkOrderCommand(
    Guid Id,
    Guid TenantId,
    int CompletedQuantity,
    int ScrapQuantity,
    string Status
) : IRequest<Result<bool>>;

public record DeleteWorkOrderCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record GetBillsOfMaterialsQuery(Guid TenantId) : IRequest<Result<IEnumerable<BillOfMaterial>>>;

public record CreateBillOfMaterialCommand(
    Guid TenantId,
    Guid ProductId,
    string BomCode,
    string Version,
    int BatchSize,
    decimal TotalCost
) : IRequest<Result<Guid>>;

public record GetQualityInspectionsQuery(Guid TenantId) : IRequest<Result<IEnumerable<QualityInspection>>>;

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
    IRequestHandler<GetWorkOrderByIdQuery, Result<WorkOrder>>,
    IRequestHandler<CreateWorkOrderCommand, Result<Guid>>,
    IRequestHandler<UpdateWorkOrderCommand, Result<bool>>,
    IRequestHandler<DeleteWorkOrderCommand, Result<bool>>,
    IRequestHandler<GetBillsOfMaterialsQuery, Result<IEnumerable<BillOfMaterial>>>,
    IRequestHandler<CreateBillOfMaterialCommand, Result<Guid>>,
    IRequestHandler<GetQualityInspectionsQuery, Result<IEnumerable<QualityInspection>>>,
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
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""StartDate"" DESC";
        var orders = await conn.QueryAsync<WorkOrder>(sql, new { request.TenantId });
        return Result<IEnumerable<WorkOrder>>.Success(orders);
    }

    public async Task<Result<WorkOrder>> Handle(GetWorkOrderByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""workorders""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";
        var order = await conn.QueryFirstOrDefaultAsync<WorkOrder>(sql, new { request.Id, request.TenantId });
        if (order == null)
            return Result<WorkOrder>.Failure("Work order not found");
        return Result<WorkOrder>.Success(order);
    }

    public async Task<Result<Guid>> Handle(CreateWorkOrderCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""workorders"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""OrderNumber"", 
                ""BomId"", ""TargetProductId"", ""TargetQuantity"", ""CompletedQuantity"", 
                ""ScrapQuantity"", ""StartDate"", ""DueDate"", ""Status"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @OrderNumber, 
                @BomId, @TargetProductId, @TargetQuantity, 0, 
                0, CURRENT_TIMESTAMP, @DueDate, 'InProduction', FALSE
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

    public async Task<Result<bool>> Handle(UpdateWorkOrderCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""workorders""
            SET ""CompletedQuantity"" = @CompletedQuantity,
                ""ScrapQuantity"" = @ScrapQuantity,
                ""Status"" = @Status,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.CompletedQuantity,
            request.ScrapQuantity,
            request.Status
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Work order not found or update failed");
    }

    public async Task<Result<bool>> Handle(DeleteWorkOrderCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""workorders""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Work order not found");
    }

    public async Task<Result<IEnumerable<BillOfMaterial>>> Handle(GetBillsOfMaterialsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""billsofmaterials""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC";
        var boms = await conn.QueryAsync<BillOfMaterial>(sql, new { request.TenantId });
        return Result<IEnumerable<BillOfMaterial>>.Success(boms);
    }

    public async Task<Result<Guid>> Handle(CreateBillOfMaterialCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""billsofmaterials"" (
                ""Id"", ""TenantId"", ""ProductId"", ""BomCode"", ""Version"", 
                ""BatchSize"", ""TotalCost"", ""IsActive"", ""CreatedAt"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @ProductId, @BomCode, @Version, 
                @BatchSize, @TotalCost, TRUE, CURRENT_TIMESTAMP, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.ProductId,
            request.BomCode,
            request.Version,
            request.BatchSize,
            request.TotalCost
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<IEnumerable<QualityInspection>>> Handle(GetQualityInspectionsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""qualityinspections""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""InspectedAt"" DESC";
        var inspections = await conn.QueryAsync<QualityInspection>(sql, new { request.TenantId });
        return Result<IEnumerable<QualityInspection>>.Success(inspections);
    }

    public async Task<Result<Guid>> Handle(RecordQualityInspectionCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""qualityinspections"" (
                ""Id"", ""TenantId"", ""InspectionNumber"", ""Type"", ""ProductId"", 
                ""SampleSize"", ""PassedQuantity"", ""FailedQuantity"", ""Status"", 
                ""Inspector"", ""InspectedAt"", ""Remarks"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @InspectionNumber, @Type, @ProductId, 
                @SampleSize, @PassedQuantity, @FailedQuantity, @Status, 
                @Inspector, CURRENT_TIMESTAMP, @Remarks, FALSE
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
