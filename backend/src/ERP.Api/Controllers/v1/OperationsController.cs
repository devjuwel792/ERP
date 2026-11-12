using ERP.Application.Features.Operations;
using ERP.Domain.Entities.Logistics;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class OperationsController : ControllerBase
{
    private readonly ISender _sender;

    public OperationsController(ISender sender)
    {
        _sender = sender;
    }

    // --- Consignments ---
    [HttpGet("consignments")]
    public async Task<IActionResult> GetConsignments([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetConsignmentsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<Consignment>>.Ok(result.Value));
    }

    [HttpGet("consignments/{id}")]
    public async Task<IActionResult> GetConsignmentById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetConsignmentByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<Consignment>.Fail(result.Error!));

        return Ok(ApiResponse<Consignment>.Ok(result.Value));
    }

    [HttpPost("consignments")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager")]
    public async Task<IActionResult> CreateConsignment([FromBody] CreateConsignmentCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Consignment dispatched successfully."));
    }

    [HttpPut("consignments/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager")]
    public async Task<IActionResult> UpdateConsignment([FromRoute] Guid id, [FromBody] UpdateConsignmentRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateConsignmentCommand(id, targetTenantId, request.Status, request.CarrierName);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Consignment tracking updated successfully."));
    }

    [HttpDelete("consignments/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager")]
    public async Task<IActionResult> DeleteConsignment([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteConsignmentCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Consignment cancelled successfully."));
    }

    // --- Support Tickets ---
    [HttpGet("tickets")]
    [HttpGet("/api/v1/support/tickets")]
    public async Task<IActionResult> GetTickets([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSupportTicketsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<SupportTicketDto>>.Ok(result.Value));
    }

    [HttpGet("tickets/{id}")]
    [HttpGet("/api/v1/support/tickets/{id}")]
    public async Task<IActionResult> GetTicketById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSupportTicketByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<SupportTicketDto>.Fail(result.Error!));

        return Ok(ApiResponse<SupportTicketDto>.Ok(result.Value));
    }

    [HttpPost("tickets")]
    [HttpPost("/api/v1/support/tickets")]
    [Authorize(Roles = "Admin,SuperAdmin,SupportAgent,Customer")]
    public async Task<IActionResult> CreateTicket([FromBody] CreateSupportTicketCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Support ticket opened successfully."));
    }

    [HttpPut("tickets/{id}")]
    [HttpPut("/api/v1/support/tickets/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,SupportAgent")]
    public async Task<IActionResult> UpdateTicket([FromRoute] Guid id, [FromBody] UpdateSupportTicketRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateSupportTicketCommand(id, targetTenantId, request.Status, request.AssignedTo);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Support ticket updated successfully."));
    }

    // --- Documents ---
    [HttpGet("documents")]
    [HttpGet("/api/v1/dms/files")]
    public async Task<IActionResult> GetDocuments([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetDocumentsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<DmsDocumentDto>>.Ok(result.Value));
    }

    [HttpPost("documents")]
    [HttpPost("/api/v1/dms/upload")]
    [Authorize(Roles = "Admin,SuperAdmin,DocumentController")]
    public async Task<IActionResult> UploadDocument([FromBody] UploadDocumentMetadataCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Document indexed in DMS vault successfully."));
    }

    // --- Fleet Vehicles ---
    [HttpGet("fleet")]
    [HttpGet("/api/v1/logistics/vehicles")]
    public async Task<IActionResult> GetFleet([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetFleetVehiclesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<FleetVehicleDto>>.Ok(result.Value));
    }

    [HttpPost("fleet")]
    [HttpPost("/api/v1/logistics/vehicles")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager")]
    public async Task<IActionResult> CreateFleetVehicle([FromBody] CreateFleetVehicleCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Fleet vehicle registered successfully."));
    }

    [HttpGet("/api/v1/cmms/preventive-schedules")]
    public IActionResult GetPreventiveSchedules()
    {
        var schedules = new[]
        {
            new PreventiveScheduleDto(Guid.NewGuid(), "EXTRUDER-01", "Continuous Pipe Extruder 50mm", 30, "2026-12-01", "Scheduled"),
            new PreventiveScheduleDto(Guid.NewGuid(), "CNC-MILL-04", "5-Axis CNC Milling Center", 90, "2026-12-15", "Scheduled")
        };
        return Ok(ApiResponse<IEnumerable<PreventiveScheduleDto>>.Ok(schedules));
    }

    [HttpPost("/api/v1/logistics/trip-sheets")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager")]
    public IActionResult CreateTripSheet([FromBody] CreateTripSheetRequest request)
    {
        return Ok(ApiResponse<Guid>.Ok(Guid.NewGuid(), $"Trip sheet {request.TripNumber} created for dispatch."));
    }
}

public record UpdateConsignmentRequest(string Status, string? CarrierName);
public record UpdateSupportTicketRequest(string Status, string? AssignedTo);
public record CreateTripSheetRequest(string TripNumber, Guid VehicleId, string DestinationCity);
public record PreventiveScheduleDto(Guid Id, string MachineCode, string MachineName, int IntervalDays, string NextServiceDate, string Status);
