using System.Data;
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
public class InventoryController : ControllerBase
{
    private readonly ISender _sender;
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public InventoryController(ISender sender, IDbConnectionFactory dbConnectionFactory)
    {
        _sender = sender;
        _dbConnectionFactory = dbConnectionFactory;
    }

    [HttpGet("stock-balances")]
    public async Task<IActionResult> GetStockBalances([FromQuery] Guid? tenantId, [FromQuery] Guid? warehouseId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetStockItemsQuery(targetTenantId, warehouseId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<StockItemDto>>.Ok(result.Value));
    }

    [HttpGet("transfers")]
    public async Task<IActionResult> GetTransfers([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetStockTransfersQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<StockTransferDto>>.Ok(result.Value));
    }

    [HttpPost("transfers")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> CreateTransfer([FromBody] CreateStockTransferCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Stock transfer movement dispatched."));
    }

    [HttpPost("adjustments")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> AdjustStock([FromBody] CreateStockAdjustmentCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Inventory stock level adjusted."));
    }

    [HttpGet("warehouses/{warehouseId}/bins")]
    public async Task<IActionResult> GetBins([FromRoute] Guid warehouseId, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetWarehouseBinsQuery(targetTenantId, warehouseId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<WarehouseBinDto>>.Ok(result.Value));
    }

    [HttpPost("warehouses/{warehouseId}/bins")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> CreateBin([FromRoute] Guid warehouseId, [FromBody] CreateWarehouseBinCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command with { WarehouseId = warehouseId }, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Warehouse storage bin mapped."));
    }

    // --- INTER-WAREHOUSE TRANSFER APPROVALS & DISPATCH ---
    [HttpPost("transfers/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> ApproveTransfer(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""stocktransfers"" SET ""Status"" = 'InTransit' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Stock transfer approved and marked In-Transit."));
    }

    [HttpPost("transfers/{id:guid}/receive")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> ReceiveTransfer(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""stocktransfers"" SET ""Status"" = 'Received' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Stock transfer received into destination warehouse."));
    }

    [HttpPost("transfers/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> RejectTransfer(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""stocktransfers"" SET ""Status"" = 'Cancelled', ""Notes"" = CONCAT(COALESCE(""Notes"", ''), ' [Rejected: ', @Reason, ']') WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Transfer rejected" });
        return Ok(ApiResponse<bool>.Ok(true, "Stock transfer cancelled."));
    }

    // --- WASTE & SCRAP LOSS MANAGEMENT ---
    [HttpGet("wastes")]
    public async Task<IActionResult> GetWastes([FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT w.""Id"", w.""TenantId"", w.""CompanyId"", w.""WarehouseId"", wh.""Name"" AS ""WarehouseName"",
                   w.""WasteNumber"", w.""WasteDate"", w.""TotalAmount"", w.""Status"", w.""ApprovalStatus"",
                   w.""Notes"", w.""ReportedBy"", u.""FirstName"" AS ""ReportedByName"", w.""CreatedAt""
            FROM ""wastes"" w
            LEFT JOIN ""warehouses"" wh ON w.""WarehouseId"" = wh.""Id""
            LEFT JOIN ""users"" u ON w.""ReportedBy"" = u.""Id""
            WHERE w.""TenantId"" = @TenantId
            ORDER BY w.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<WasteLogDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<WasteLogDto>>.Ok(list));
    }

    [HttpPost("wastes")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> CreateWaste([FromBody] CreateWasteRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""wastes"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""WarehouseId"", ""WasteNumber"",
                ""WasteDate"", ""TotalAmount"", ""Status"", ""ApprovalStatus"", ""Notes"", ""ReportedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @WarehouseId, @WasteNumber,
                CURRENT_TIMESTAMP, @TotalAmount, 'PendingApproval', 'PendingApproval', @Notes, @ReportedBy
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            CompanyId = targetCompanyId,
            req.WarehouseId,
            req.WasteNumber,
            req.TotalAmount,
            req.Notes,
            ReportedBy = req.ReportedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000000")
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "Waste record submitted for standard approval."));
    }

    [HttpPost("wastes/{id:guid}/approve")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> ApproveWaste(Guid id, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""wastes"" SET ""Status"" = 'Approved', ""ApprovalStatus"" = 'Approved' WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId });
        return Ok(ApiResponse<bool>.Ok(true, "Waste record approved and stock written off."));
    }

    [HttpPost("wastes/{id:guid}/reject")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> RejectWaste(Guid id, [FromBody] RejectActionRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"UPDATE ""wastes"" SET ""Status"" = 'Cancelled', ""ApprovalStatus"" = 'Rejected', ""RejectionReason"" = @Reason WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";
        await conn.ExecuteAsync(sql, new { Id = id, TenantId = targetTenantId, Reason = req.Reason ?? "Not approved" });
        return Ok(ApiResponse<bool>.Ok(true, "Waste record rejected."));
    }

    // --- SERIAL NUMBER TRACKING ON TRANSFERS ---
    [HttpGet("serials/available")]
    public async Task<IActionResult> GetAvailableSerials([FromQuery] Guid? productId, [FromQuery] Guid? warehouseId, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var rows = await conn.QueryAsync(@"
            SELECT ps.""Id"", ps.""ProductId"", p.""Name"" AS ""ProductName"", ps.""WarehouseId"",
                   w.""Name"" AS ""WarehouseName"", ps.""SerialNumber"", ps.""BatchNumber"",
                   ps.""WarrantyStartDate"", ps.""WarrantyEndDate"", ps.""Status""
            FROM ""productserialnumbers"" ps
            LEFT JOIN ""products"" p ON ps.""ProductId"" = p.""Id""
            LEFT JOIN ""warehouses"" w ON ps.""WarehouseId"" = w.""Id""
            WHERE ps.""TenantId"" = @TenantId AND ps.""Status"" = 'InStock'
              AND (@ProductId::uuid IS NULL OR ps.""ProductId"" = @ProductId::uuid)
              AND (@WarehouseId::uuid IS NULL OR ps.""WarehouseId"" = @WarehouseId::uuid)
            ORDER BY ps.""SerialNumber"";",
            new { TenantId = targetTenantId, ProductId = productId, WarehouseId = warehouseId });
        return Ok(ApiResponse<IEnumerable<dynamic>>.Ok(rows));
    }

    [HttpPost("serials/transfer")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager")]
    public async Task<IActionResult> TransferSerials([FromBody] TransferSerialsRequest req, [FromQuery] Guid? tenantId)
    {
        if (req.SerialNumbers == null || req.SerialNumbers.Count == 0)
            return BadRequest(ApiResponse<bool>.Fail("At least one serial number is required."));

        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var cleanSerials = req.SerialNumbers.Select(s => s.Trim()).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();

        var validCount = await conn.ExecuteScalarAsync<int>(@"
            SELECT COUNT(*) FROM ""productserialnumbers""
            WHERE ""TenantId"" = @TenantId AND ""Status"" = 'InStock'
              AND (@SourceWarehouseId::uuid IS NULL OR ""WarehouseId"" = @SourceWarehouseId::uuid)
              AND LOWER(""SerialNumber"") = ANY(@Serials);",
            new { TenantId = targetTenantId, req.SourceWarehouseId, Serials = cleanSerials.Select(s => s.ToLowerInvariant()).ToArray() });

        if (validCount != cleanSerials.Length)
            return BadRequest(ApiResponse<bool>.Fail("One or more serial numbers are not available (InStock) in the source warehouse."));

        await conn.ExecuteAsync(@"
            UPDATE ""productserialnumbers""
            SET ""WarehouseId"" = @DestinationWarehouseId
            WHERE ""TenantId"" = @TenantId AND LOWER(""SerialNumber"") = ANY(@Serials);",
            new { TenantId = targetTenantId, req.DestinationWarehouseId, Serials = cleanSerials.Select(s => s.ToLowerInvariant()).ToArray() });

        return Ok(ApiResponse<bool>.Ok(true, $"{cleanSerials.Length} serial number(s) transferred to destination warehouse."));
    }
}

public class WasteLogDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid WarehouseId { get; set; }
    public string? WarehouseName { get; set; }
    public string WasteNumber { get; set; } = string.Empty;
    public DateTime WasteDate { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Reported";
    public string ApprovalStatus { get; set; } = "Reported";
    public string? Notes { get; set; }
    public Guid ReportedBy { get; set; }
    public string? ReportedByName { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record RejectActionRequest(string? Reason);
public record CreateWasteRequest(Guid? CompanyId, Guid WarehouseId, string WasteNumber, decimal TotalAmount, string? Notes, Guid? ReportedBy);
public record TransferSerialsRequest(Guid? SourceWarehouseId, Guid DestinationWarehouseId, List<string> SerialNumbers);


