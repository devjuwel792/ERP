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

    public InventoryController(ISender sender)
    {
        _sender = sender;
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
}

