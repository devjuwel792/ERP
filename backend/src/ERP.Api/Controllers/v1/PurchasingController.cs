using ERP.Application.Features.Purchasing;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class PurchasingController : ControllerBase
{
    private readonly ISender _sender;

    public PurchasingController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");

        var result = await _sender.Send(new GetPurchaseOrdersQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<PurchaseOrderDto>>.Ok(result.Value));
    }

    [HttpGet("orders/{id:guid}")]
    public async Task<IActionResult> GetOrderById(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPurchaseOrderByIdQuery(targetTenantId, id), cancellationToken);
        if (result.Value == null)
        {
            return NotFound(ApiResponse<PurchaseOrderDto?>.Fail("Purchase order not found."));
        }

        return Ok(ApiResponse<PurchaseOrderDto>.Ok(result.Value));
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateOrder([FromBody] CreatePurchaseOrderCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Purchase order created successfully."));
    }

    [HttpPut("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> UpdateOrder(Guid id, [FromBody] UpdatePurchaseOrderCommand command, CancellationToken cancellationToken)
    {
        if (id != command.Id)
        {
            return BadRequest(ApiResponse<bool>.Fail("Route ID does not match command ID."));
        }

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Purchase order updated successfully."));
    }

    [HttpDelete("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] Guid? tenantId, [FromQuery] Guid? deletedBy, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetDeletedBy = deletedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

        var result = await _sender.Send(new DeletePurchaseOrderCommand(targetTenantId, id, targetDeletedBy), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Purchase order deleted successfully."));
    }

    [HttpGet("orders/{id}/three-way-match")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager,Accountant")]
    public async Task<IActionResult> GetThreeWayMatch(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new ERP.Application.Features.Purchasing.Matching.PerformThreeWayMatchQuery(targetTenantId, id), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<ERP.Application.Features.Purchasing.Matching.ThreeWayMatchResultDto>.Fail(result.Error!));
        }

        return Ok(ApiResponse<ERP.Application.Features.Purchasing.Matching.ThreeWayMatchResultDto>.Ok(result.Value));
    }

    [HttpGet("requisitions")]
    public async Task<IActionResult> GetRequisitions([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPurchaseRequisitionsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<PurchaseRequisitionDto>>.Ok(result.Value));
    }

    [HttpPost("requisitions")]
    [Authorize(Roles = "Admin,SuperAdmin,PurchaseManager")]
    public async Task<IActionResult> CreateRequisition([FromBody] CreatePurchaseRequisitionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Purchase requisition submitted."));
    }

    [HttpGet("grn")]
    public async Task<IActionResult> GetGrn([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetGoodsReceivedNotesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<GoodsReceivedNoteDto>>.Ok(result.Value));
    }

    [HttpPost("grn")]
    [Authorize(Roles = "Admin,SuperAdmin,WarehouseManager,PurchaseManager")]
    public async Task<IActionResult> CreateGrn([FromBody] CreateGoodsReceivedNoteCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Goods Received Note generated."));
    }

    [HttpPost("3-way-match/audit")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant,PurchaseManager")]
    public async Task<IActionResult> Audit3WayMatch([FromBody] Audit3WayMatchRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new Audit3WayMatchCommand(targetTenantId, request.PurchaseOrderId), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "3-Way Match verified and authorized."));
    }
}

public record Audit3WayMatchRequest(Guid PurchaseOrderId);

