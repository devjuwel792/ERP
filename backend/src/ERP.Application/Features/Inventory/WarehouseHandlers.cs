using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Inventory;

public record WarehouseDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public Guid BranchId { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string? Address { get; init; }
    public bool IsActive { get; init; }
}

public record GetWarehousesQuery(Guid TenantId, Guid CompanyId, string? Search = null) : IRequest<Result<IEnumerable<WarehouseDto>>>;

public record GetWarehouseByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<WarehouseDto>>;

public record CreateWarehouseCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    string Code,
    string Name,
    string? Address
) : IRequest<Result<Guid>>;

public record UpdateWarehouseCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    string? Address,
    bool IsActive
) : IRequest<Result<bool>>;

public record DeleteWarehouseCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record StockItemDto
{
    public Guid Id { get; init; }
    public Guid WarehouseId { get; init; }
    public string WarehouseName { get; init; } = string.Empty;
    public Guid ProductId { get; init; }
    public string ProductSku { get; init; } = string.Empty;
    public string ProductName { get; init; } = string.Empty;
    public int QuantityOnHand { get; init; }
    public int ReservedQuantity { get; init; }
    public decimal AverageCost { get; init; }
}

public record GetStockItemsQuery(Guid TenantId, Guid? WarehouseId) : IRequest<Result<IEnumerable<StockItemDto>>>;

public record StockTransferDto
{
    public Guid Id { get; init; }
    public string MovementType { get; init; } = string.Empty;
    public string? ReferenceNumber { get; init; }
    public Guid? SourceWarehouseId { get; init; }
    public Guid? DestinationWarehouseId { get; init; }
    public DateTime MovementDate { get; init; }
    public string? Notes { get; init; }
}

public record GetStockTransfersQuery(Guid TenantId) : IRequest<Result<IEnumerable<StockTransferDto>>>;

public record CreateStockTransferCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    string ReferenceNumber,
    Guid SourceWarehouseId,
    Guid DestinationWarehouseId,
    string? Notes
) : IRequest<Result<Guid>>;

public record CreateStockAdjustmentCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    Guid WarehouseId,
    Guid ProductId,
    int AdjustedQuantity,
    string Reason
) : IRequest<Result<bool>>;

public record WarehouseBinDto
{
    public Guid Id { get; init; }
    public Guid WarehouseId { get; init; }
    public string BinCode { get; init; } = string.Empty;
    public string? Zone { get; init; }
    public string? Aisle { get; init; }
    public string? Rack { get; init; }
    public string? Shelf { get; init; }
    public bool IsActive { get; init; }
}

public record GetWarehouseBinsQuery(Guid TenantId, Guid WarehouseId) : IRequest<Result<IEnumerable<WarehouseBinDto>>>;

public record CreateWarehouseBinCommand(
    Guid TenantId,
    Guid WarehouseId,
    string BinCode,
    string? Zone,
    string? Aisle,
    string? Rack,
    string? Shelf
) : IRequest<Result<Guid>>;

public class WarehouseHandlers :
    IRequestHandler<GetWarehousesQuery, Result<IEnumerable<WarehouseDto>>>,
    IRequestHandler<GetWarehouseByIdQuery, Result<WarehouseDto>>,
    IRequestHandler<CreateWarehouseCommand, Result<Guid>>,
    IRequestHandler<UpdateWarehouseCommand, Result<bool>>,
    IRequestHandler<DeleteWarehouseCommand, Result<bool>>,
    IRequestHandler<GetStockItemsQuery, Result<IEnumerable<StockItemDto>>>,
    IRequestHandler<GetStockTransfersQuery, Result<IEnumerable<StockTransferDto>>>,
    IRequestHandler<CreateStockTransferCommand, Result<Guid>>,
    IRequestHandler<CreateStockAdjustmentCommand, Result<bool>>,
    IRequestHandler<GetWarehouseBinsQuery, Result<IEnumerable<WarehouseBinDto>>>,
    IRequestHandler<CreateWarehouseBinCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public WarehouseHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<WarehouseDto>>> Handle(GetWarehousesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""BranchId"", ""Code"", ""Name"", ""Address"", ""IsActive""
            FROM ""warehouses""
            WHERE ""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR ""CompanyId"" = @CompanyId)
              AND ""IsDeleted"" = FALSE
              AND (@Search IS NULL OR ""Name"" ILIKE CONCAT('%', @Search, '%') OR ""Code"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY ""Code"" ASC";

        var search = string.IsNullOrWhiteSpace(request.Search) ? null : request.Search.Trim();
        var list = await conn.QueryAsync<WarehouseDto>(sql, new { request.TenantId, request.CompanyId, Search = search });
        return Result<IEnumerable<WarehouseDto>>.Success(list);
    }

    public async Task<Result<WarehouseDto>> Handle(GetWarehouseByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""BranchId"", ""Code"", ""Name"", ""Address"", ""IsActive""
            FROM ""warehouses""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var item = await conn.QueryFirstOrDefaultAsync<WarehouseDto>(sql, new { request.Id, request.TenantId });
        if (item == null)
            return Result<WarehouseDto>.Failure("Warehouse not found");

        return Result<WarehouseDto>.Success(item);
    }

    public async Task<Result<Guid>> Handle(CreateWarehouseCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""warehouses"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Code"", 
                ""Name"", ""Address"", ""IsActive"", ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @Code, 
                @Name, @Address, TRUE, CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.Code,
            request.Name,
            request.Address
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateWarehouseCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""warehouses""
            SET ""Name"" = @Name,
                ""Address"" = @Address,
                ""IsActive"" = @IsActive
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.Address,
            request.IsActive
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Warehouse not found");
    }

    public async Task<Result<bool>> Handle(DeleteWarehouseCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            DELETE FROM ""warehouses""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Warehouse not found");
    }

    public async Task<Result<IEnumerable<StockItemDto>>> Handle(GetStockItemsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT si.""Id"", si.""WarehouseId"", w.""Name"" as ""WarehouseName"", 
                   si.""ProductId"", p.""SKU"" as ""ProductSku"", p.""Name"" as ""ProductName"", 
                   si.""QuantityOnHand"", si.""ReservedQuantity"", si.""AverageCost""
            FROM ""stockitems"" si
            JOIN ""warehouses"" w ON si.""WarehouseId"" = w.""Id""
            JOIN ""products"" p ON si.""ProductId"" = p.""Id""
            WHERE si.""TenantId"" = @TenantId AND (@WarehouseId IS NULL OR si.""WarehouseId"" = @WarehouseId)
            ORDER BY p.""Name"" ASC";

        var items = await conn.QueryAsync<StockItemDto>(sql, new { request.TenantId, request.WarehouseId });
        return Result<IEnumerable<StockItemDto>>.Success(items);
    }

    public async Task<Result<IEnumerable<StockTransferDto>>> Handle(GetStockTransfersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""MovementType"", ""ReferenceNumber"", ""SourceWarehouseId"", 
                   ""DestinationWarehouseId"", ""MovementDate"", ""Notes""
            FROM ""stockmovements""
            WHERE ""TenantId"" = @TenantId
            ORDER BY ""MovementDate"" DESC";

        var list = await conn.QueryAsync<StockTransferDto>(sql, new { request.TenantId });
        return Result<IEnumerable<StockTransferDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateStockTransferCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""stockmovements"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""MovementType"", 
                ""ReferenceNumber"", ""SourceWarehouseId"", ""DestinationWarehouseId"", 
                ""MovementDate"", ""Notes"", ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, 'Transfer', 
                @ReferenceNumber, @SourceWarehouseId, @DestinationWarehouseId, 
                CURRENT_TIMESTAMP, @Notes, CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.ReferenceNumber,
            request.SourceWarehouseId,
            request.DestinationWarehouseId,
            request.Notes
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(CreateStockAdjustmentCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""stockitems""
            SET ""QuantityOnHand"" = ""QuantityOnHand"" + @AdjustedQuantity,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""TenantId"" = @TenantId AND ""WarehouseId"" = @WarehouseId AND ""ProductId"" = @ProductId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.TenantId,
            request.WarehouseId,
            request.ProductId,
            request.AdjustedQuantity
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Stock record not found for adjustment");
    }

    public async Task<Result<IEnumerable<WarehouseBinDto>>> Handle(GetWarehouseBinsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""WarehouseId"", ""BinCode"", ""Zone"", ""Aisle"", ""Rack"", ""Shelf"", ""IsActive""
            FROM ""warehousebins""
            WHERE ""TenantId"" = @TenantId AND ""WarehouseId"" = @WarehouseId
            ORDER BY ""BinCode"" ASC";

        var list = await conn.QueryAsync<WarehouseBinDto>(sql, new { request.TenantId, request.WarehouseId });
        return Result<IEnumerable<WarehouseBinDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateWarehouseBinCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""warehousebins"" (
                ""Id"", ""TenantId"", ""WarehouseId"", ""BinCode"", 
                ""Zone"", ""Aisle"", ""Rack"", ""Shelf"", ""IsActive""
            ) VALUES (
                @Id, @TenantId, @WarehouseId, @BinCode, 
                @Zone, @Aisle, @Rack, @Shelf, TRUE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.WarehouseId,
            request.BinCode,
            request.Zone,
            request.Aisle,
            request.Rack,
            request.Shelf
        });

        return Result<Guid>.Success(id);
    }
}

