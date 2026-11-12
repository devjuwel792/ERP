using ERP.Application.Features.Manufacturing;
using ERP.Domain.Entities.Manufacturing;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class ManufacturingController : ControllerBase
{
    private readonly ISender _sender;

    public ManufacturingController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("work-orders")]
    public async Task<IActionResult> GetWorkOrders([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetWorkOrdersQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<WorkOrder>>.Ok(result.Value));
    }

    [HttpGet("work-orders/{id}")]
    public async Task<IActionResult> GetWorkOrderById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetWorkOrderByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
        {
            return NotFound(ApiResponse<WorkOrder>.Fail(result.Error!));
        }

        return Ok(ApiResponse<WorkOrder>.Ok(result.Value));
    }

    [HttpPost("work-orders")]
    [Authorize(Roles = "Admin,SuperAdmin,ProductionManager")]
    public async Task<IActionResult> CreateWorkOrder([FromBody] CreateWorkOrderCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Work order created and released to production floor."));
    }

    [HttpPut("work-orders/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,ProductionManager")]
    public async Task<IActionResult> UpdateWorkOrder([FromRoute] Guid id, [FromBody] UpdateWorkOrderRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateWorkOrderCommand(id, targetTenantId, request.CompletedQuantity, request.ScrapQuantity, request.Status);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(true, "Work order updated successfully."));
    }

    [HttpDelete("work-orders/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,ProductionManager")]
    public async Task<IActionResult> DeleteWorkOrder([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteWorkOrderCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(true, "Work order cancelled/removed successfully."));
    }

    [HttpGet("boms")]
    [HttpGet("bom")]
    public async Task<IActionResult> GetBoms([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBillsOfMaterialsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<BillOfMaterial>>.Ok(result.Value));
    }

    [HttpPost("boms")]
    [HttpPost("bom")]
    [Authorize(Roles = "Admin,SuperAdmin,ProductionManager")]
    public async Task<IActionResult> CreateBom([FromBody] CreateBillOfMaterialCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Bill of Material (BOM) created successfully."));
    }

    [HttpGet("inspections")]
    public async Task<IActionResult> GetInspections([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetQualityInspectionsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<QualityInspection>>.Ok(result.Value));
    }

    [HttpPost("inspections")]
    [Authorize(Roles = "Admin,SuperAdmin,QualityInspector,ProductionManager")]
    public async Task<IActionResult> RecordInspection([FromBody] RecordQualityInspectionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Quality inspection logged successfully."));
    }
}

public record UpdateWorkOrderRequest(int CompletedQuantity, int ScrapQuantity, string Status);
