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

    [HttpGet("consignments")]
    public async Task<IActionResult> GetConsignments([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetConsignmentsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<Consignment>>.Ok(result.Value));
    }

    [HttpPost("consignments")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager")]
    public async Task<IActionResult> CreateConsignment([FromBody] CreateConsignmentCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Consignment dispatched successfully."));
    }

    [HttpPost("tickets")]
    [Authorize(Roles = "Admin,SuperAdmin,SupportAgent,Customer")]
    public async Task<IActionResult> CreateTicket([FromBody] CreateSupportTicketCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Support ticket opened successfully."));
    }

    [HttpPost("documents")]
    [Authorize(Roles = "Admin,SuperAdmin,DocumentController")]
    public async Task<IActionResult> UploadDocument([FromBody] UploadDocumentMetadataCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Document indexed in DMS vault successfully."));
    }
}

