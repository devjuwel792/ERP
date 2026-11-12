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
}

