using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Application.Features.Inventory;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class WarehousesController : ControllerBase
{
    private readonly ISender _sender;
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public WarehousesController(ISender sender, IDbConnectionFactory dbConnectionFactory)
    {
        _sender = sender;
        _dbConnectionFactory = dbConnectionFactory;
    }

    [HttpGet]
    public async Task<IActionResult> GetWarehouses([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, [FromQuery] string? search, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetWarehousesQuery(targetTenantId, targetCompanyId, search), cancellationToken);
        return Ok(ApiResponse<IEnumerable<WarehouseDto>>.Ok(result.Value));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetWarehouseById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetWarehouseByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<WarehouseDto>.Fail(result.Error!));

        return Ok(ApiResponse<WarehouseDto>.Ok(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> CreateWarehouse([FromBody] CreateWarehouseCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Warehouse created successfully."));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> UpdateWarehouse([FromRoute] Guid id, [FromBody] UpdateWarehouseRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateWarehouseCommand(id, targetTenantId, request.Name, request.Address, request.IsActive);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Warehouse updated successfully."));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> DeleteWarehouse([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteWarehouseCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Warehouse removed successfully."));
    }

    [HttpGet("stock-items")]
    public async Task<IActionResult> GetStockItems([FromQuery] Guid? tenantId, [FromQuery] Guid? warehouseId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetStockItemsQuery(targetTenantId, warehouseId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<StockItemDto>>.Ok(result.Value));
    }

    // --- BIN / STORAGE LOCATIONS CRUD ---
    [HttpGet("storage-locations")]
    public async Task<IActionResult> GetStorageLocations(
        [FromQuery] Guid? tenantId,
        [FromQuery] Guid? warehouseId,
        [FromQuery] string? search,
        [FromQuery] bool? activeOnly)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT sl.""Id"", sl.""TenantId"", sl.""WarehouseId"",
                   COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                   sl.""Code"", sl.""Name"", sl.""Zone"", sl.""Aisle"", sl.""Rack"", sl.""Bin"",
                   COALESCE(sl.""Capacity"", 0) AS ""Capacity"", sl.""IsActive"", sl.""CreatedAt""
            FROM ""storagelocations"" sl
            LEFT JOIN ""warehouses"" w ON sl.""WarehouseId"" = w.""Id""
            WHERE sl.""TenantId"" = @TenantId
              AND COALESCE(sl.""IsDeleted"", FALSE) = FALSE
              AND (@WarehouseId::uuid IS NULL OR sl.""WarehouseId"" = @WarehouseId::uuid)
              AND (@ActiveOnly::boolean IS NULL OR sl.""IsActive"" = @ActiveOnly::boolean)
              AND (@Search IS NULL OR sl.""Code"" ILIKE CONCAT('%', @Search, '%') OR sl.""Name"" ILIKE CONCAT('%', @Search, '%') OR sl.""Zone"" ILIKE CONCAT('%', @Search, '%'))
            ORDER BY sl.""Code"" ASC;";
        var list = (await conn.QueryAsync<StorageLocationDto>(sql, new
        {
            TenantId = targetTenantId,
            WarehouseId = warehouseId,
            ActiveOnly = activeOnly,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim()
        })).ToList();
        return Ok(ApiResponse<List<StorageLocationDto>>.Ok(list));
    }

    [HttpGet("storage-locations/dropdown")]
    public async Task<IActionResult> GetStorageLocationsDropdown([FromQuery] Guid? tenantId, [FromQuery] Guid? warehouseId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            SELECT sl.""Id"", sl.""WarehouseId"",
                   COALESCE(w.""Name"", 'Central Logistics Depot') AS ""WarehouseName"",
                   sl.""Code"", sl.""Name"", sl.""Zone"", sl.""Aisle"", sl.""Rack"", sl.""Bin""
            FROM ""storagelocations"" sl
            LEFT JOIN ""warehouses"" w ON sl.""WarehouseId"" = w.""Id""
            WHERE sl.""TenantId"" = @TenantId
              AND COALESCE(sl.""IsDeleted"", FALSE) = FALSE
              AND sl.""IsActive"" = TRUE
              AND (@WarehouseId::uuid IS NULL OR sl.""WarehouseId"" = @WarehouseId::uuid)
            ORDER BY sl.""Code"" ASC;";
        var list = (await conn.QueryAsync<StorageLocationDto>(sql, new { TenantId = targetTenantId, WarehouseId = warehouseId })).ToList();
        return Ok(ApiResponse<List<StorageLocationDto>>.Ok(list));
    }

    [HttpPost("storage-locations")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager,PurchaseManager")]
    public async Task<IActionResult> CreateStorageLocation([FromBody] UpsertStorageLocationRequest req, [FromQuery] Guid? tenantId)
    {
        if (string.IsNullOrWhiteSpace(req.Code) || string.IsNullOrWhiteSpace(req.Name))
            return BadRequest(ApiResponse<Guid>.Fail("Code and Name are required."));

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var warehouseId = req.WarehouseId ?? Guid.Parse("99999999-9999-9999-9999-999999999991");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        const string sql = @"
            INSERT INTO ""storagelocations"" (
                ""Id"", ""TenantId"", ""WarehouseId"", ""Code"", ""Name"", ""Zone"", ""Aisle"", ""Rack"", ""Bin"", ""Capacity"", ""IsActive""
            ) VALUES (
                @Id, @TenantId, @WarehouseId, @Code, @Name, @Zone, @Aisle, @Rack, @Bin, @Capacity, @IsActive
            );";
        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            WarehouseId = warehouseId,
            Code = req.Code.Trim(),
            Name = req.Name.Trim(),
            req.Zone,
            req.Aisle,
            req.Rack,
            req.Bin,
            req.Capacity,
            IsActive = req.IsActive ?? true
        });
        return Ok(ApiResponse<Guid>.Ok(newId, "Storage location created successfully."));
    }

    [HttpPut("storage-locations/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager,PurchaseManager")]
    public async Task<IActionResult> UpdateStorageLocation(Guid id, [FromBody] UpsertStorageLocationRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        const string sql = @"
            UPDATE ""storagelocations""
            SET ""WarehouseId"" = COALESCE(@WarehouseId, ""WarehouseId""),
                ""Code"" = @Code,
                ""Name"" = @Name,
                ""Zone"" = @Zone,
                ""Aisle"" = @Aisle,
                ""Rack"" = @Rack,
                ""Bin"" = @Bin,
                ""Capacity"" = @Capacity,
                ""IsActive"" = COALESCE(@IsActive, ""IsActive""),
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND COALESCE(""IsDeleted"", FALSE) = FALSE;";
        var affected = await conn.ExecuteAsync(sql, new
        {
            Id = id,
            TenantId = targetTenantId,
            req.WarehouseId,
            Code = req.Code.Trim(),
            Name = req.Name.Trim(),
            req.Zone,
            req.Aisle,
            req.Rack,
            req.Bin,
            req.Capacity,
            req.IsActive
        });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Storage location not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Storage location updated successfully."));
    }

    [HttpDelete("storage-locations/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> DeleteStorageLocation(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var affected = await conn.ExecuteAsync(@"
            UPDATE ""storagelocations"" SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId;", new { Id = id, TenantId = targetTenantId });
        if (affected == 0) return NotFound(ApiResponse<bool>.Fail("Storage location not found."));
        return Ok(ApiResponse<bool>.Ok(true, "Storage location deleted successfully."));
    }
}

public record UpdateWarehouseRequest(string Name, string? Address, bool IsActive);

public class StorageLocationDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Zone { get; set; }
    public string? Aisle { get; set; }
    public string? Rack { get; set; }
    public string? Bin { get; set; }
    public decimal Capacity { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}

public record UpsertStorageLocationRequest(
    Guid? WarehouseId,
    string Code,
    string Name,
    string? Zone,
    string? Aisle,
    string? Rack,
    string? Bin,
    decimal Capacity,
    bool? IsActive
);

