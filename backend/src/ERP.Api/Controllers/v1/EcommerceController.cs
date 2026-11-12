using ERP.Application.Features.Ecommerce;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class EcommerceController : ControllerBase
{
    private readonly ISender _sender;

    public EcommerceController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetEcommerceOrdersQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<EcommerceOrderDto>>.Ok(result.Value));
    }

    [HttpGet("orders/{id}")]
    public async Task<IActionResult> GetOrderById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetEcommerceOrderByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<EcommerceOrderDto>.Fail(result.Error!));

        return Ok(ApiResponse<EcommerceOrderDto>.Ok(result.Value));
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,EcommerceManager")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateEcommerceOrderCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Omnichannel order recorded successfully."));
    }

    [HttpPut("orders/{id}/status")]
    [Authorize(Roles = "Admin,SuperAdmin,EcommerceManager")]
    public async Task<IActionResult> UpdateOrderStatus([FromRoute] Guid id, [FromBody] UpdateEcommerceOrderStatusRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateEcommerceOrderStatusCommand(id, targetTenantId, request.PaymentStatus, request.FulfillmentStatus);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Ecommerce fulfillment status updated successfully."));
    }

    [HttpDelete("orders/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,EcommerceManager")]
    public async Task<IActionResult> DeleteOrder([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteEcommerceOrderCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Ecommerce order cancelled/removed successfully."));
    }
}

public record UpdateEcommerceOrderStatusRequest(string PaymentStatus, string FulfillmentStatus);

