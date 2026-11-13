using ERP.Application.Features.Manufacturing;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class QmsController : ControllerBase
{
    private readonly ISender _sender;

    public QmsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpPost("inspections/incoming")]
    [Authorize(Roles = "Admin,SuperAdmin,QualityInspector")]
    public async Task<IActionResult> RecordIncomingInspection([FromBody] RecordQualityInspectionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command with { Type = "IncomingGRN" }, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Incoming goods QA sampling inspection logged."));
    }

    [HttpPost("inspections/final")]
    [Authorize(Roles = "Admin,SuperAdmin,QualityInspector")]
    public async Task<IActionResult> RecordFinalInspection([FromBody] RecordQualityInspectionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command with { Type = "FinalFinished" }, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Pre-dispatch QA certificate of analysis recorded."));
    }

    [HttpGet("capa-tickets")]
    public IActionResult GetCapaTickets()
    {
        var tickets = new[]
        {
            new { Id = Guid.NewGuid(), TicketNumber = "CAPA-2026-001", RootCause = "Bearing friction overload on Extruder #2", ActionPlan = "Replace synthetic lubricant and fit thermal sensor", Status = "InProgress" },
            new { Id = Guid.NewGuid(), TicketNumber = "CAPA-2026-002", RootCause = "Carton box humidity absorption during transport", ActionPlan = "Enforce waterproof PE shrink wrapping on pallets", Status = "Closed" }
        };

        return Ok(ApiResponse<object>.Ok(tickets));
    }
}

