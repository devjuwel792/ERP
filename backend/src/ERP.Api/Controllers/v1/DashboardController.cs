using ERP.Application.Features.Dashboard.Queries;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly ISender _sender;

    public DashboardController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("executive-overview")]
    public async Task<IActionResult> GetExecutiveOverview([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");

        var result = await _sender.Send(new GetExecutiveDashboardQuery(targetTenantId, targetCompanyId), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<ExecutiveDashboardDto>.Fail(result.Error!));
        }

        return Ok(ApiResponse<ExecutiveDashboardDto>.Ok(result.Value));
    }
}

