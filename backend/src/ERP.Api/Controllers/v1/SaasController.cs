using ERP.Application.Features.Saas;
using ERP.Domain.Entities.Compliance;
using ERP.Domain.Entities.Saas;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class SaasController : ControllerBase
{
    private readonly ISender _sender;

    public SaasController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPlans(CancellationToken cancellationToken)
    {
        var result = await _sender.Send(new GetSubscriptionPlansQuery(), cancellationToken);
        return Ok(ApiResponse<IEnumerable<SubscriptionPlan>>.Ok(result.Value));
    }

    [HttpGet("subscription")]
    public async Task<IActionResult> GetSubscription([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetTenantSubscriptionQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<TenantSubscription?>.Ok(result.Value));
    }

    [HttpGet("risks")]
    public async Task<IActionResult> GetRisks([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetRiskRegistersQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<RiskRegister>>.Ok(result.Value));
    }

    [HttpPost("api-keys")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> CreateApiKey([FromBody] CreateApiKeyCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "API key generated successfully."));
    }
}

