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

