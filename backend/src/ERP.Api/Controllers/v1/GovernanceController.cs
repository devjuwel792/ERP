using ERP.Application.Features.Governance;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class GovernanceController : ControllerBase
{
    private readonly ISender _sender;

    public GovernanceController(ISender sender)
    {
        _sender = sender;
    }

    // --- Risk Register ---
    [HttpGet("risks")]
    public async Task<IActionResult> GetRisks([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetRisksQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<RiskDto>>.Ok(result.Value));
    }

    [HttpGet("risks/{id}")]
    public async Task<IActionResult> GetRiskById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetRiskByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<RiskDto>.Fail(result.Error!));

        return Ok(ApiResponse<RiskDto>.Ok(result.Value));
    }

    [HttpPost("risks")]
    [Authorize(Roles = "Admin,SuperAdmin,RiskManager")]
    public async Task<IActionResult> CreateRisk([FromBody] CreateRiskCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Risk logged into enterprise risk register."));
    }

    [HttpPut("risks/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,RiskManager")]
    public async Task<IActionResult> UpdateRisk([FromRoute] Guid id, [FromBody] UpdateRiskRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateRiskCommand(id, targetTenantId, request.RiskTitle, request.Probability, request.Impact, request.MitigationPlan, request.Status);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Risk register item updated successfully."));
    }

    [HttpDelete("risks/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,RiskManager")]
    public async Task<IActionResult> DeleteRisk([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteRiskCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Risk record removed successfully."));
    }

    // --- Compliance Records ---
    [HttpGet("compliance")]
    public async Task<IActionResult> GetCompliance([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetComplianceRecordsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<ComplianceRecordDto>>.Ok(result.Value));
    }

    [HttpPost("compliance")]
    [Authorize(Roles = "Admin,SuperAdmin,ComplianceOfficer")]
    public async Task<IActionResult> CreateComplianceRecord([FromBody] CreateComplianceRecordCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Compliance standard audit recorded successfully."));
    }
}

public record UpdateRiskRequest(string RiskTitle, int Probability, int Impact, string? MitigationPlan, string Status);

