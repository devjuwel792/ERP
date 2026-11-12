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
    [HttpGet("home-summary")]
    [HttpGet("/api/v1/analytics/executive-kpis")]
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

    [HttpGet("widget-catalog")]
    public IActionResult GetWidgetCatalog()
    {
        var widgets = new[]
        {
            new { Id = "w-kpi-revenue", Title = "Total Gross Revenue", Category = "Finance", DefaultWidth = 3, DefaultHeight = 2 },
            new { Id = "w-kpi-working-capital", Title = "Working Capital Ratio", Category = "Finance", DefaultWidth = 3, DefaultHeight = 2 },
            new { Id = "w-chart-sales-funnel", Title = "Sales Deal Velocity", Category = "Sales", DefaultWidth = 6, DefaultHeight = 4 },
            new { Id = "w-gauge-oee", Title = "Overall Equipment Effectiveness (OEE)", Category = "Manufacturing", DefaultWidth = 4, DefaultHeight = 3 },
            new { Id = "w-table-pending-po", Title = "Pending 3-Way Matches", Category = "Purchasing", DefaultWidth = 6, DefaultHeight = 4 },
            new { Id = "w-stat-headcount", Title = "Staff Headcount & Attendance", Category = "HRM", DefaultWidth = 3, DefaultHeight = 2 }
        };

        return Ok(ApiResponse<object>.Ok(widgets));
    }
}

