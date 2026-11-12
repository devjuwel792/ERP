using ERP.Application.Features.Sales;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class SalesController : ControllerBase
{
    private readonly ISender _sender;

    public SalesController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");

        var result = await _sender.Send(new GetSalesOrdersQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<SalesOrderDto>>.Ok(result.Value));
    }

    [HttpGet("orders/{id:guid}")]
    public async Task<IActionResult> GetOrderById(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSalesOrderByIdQuery(targetTenantId, id), cancellationToken);
        if (result.Value == null)
        {
            return NotFound(ApiResponse<SalesOrderDto?>.Fail("Sales order not found."));
        }

        return Ok(ApiResponse<SalesOrderDto>.Ok(result.Value));
    }

    [HttpPost("orders")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateSalesOrderCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Sales order created successfully."));
    }

    [HttpPut("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateOrder(Guid id, [FromBody] UpdateSalesOrderCommand command, CancellationToken cancellationToken)
    {
        if (id != command.Id)
        {
            return BadRequest(ApiResponse<bool>.Fail("Route ID does not match command ID."));
        }

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Sales order updated successfully."));
    }

    [HttpDelete("orders/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] Guid? tenantId, [FromQuery] Guid? deletedBy, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetDeletedBy = deletedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

        var result = await _sender.Send(new DeleteSalesOrderCommand(targetTenantId, id, targetDeletedBy), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Sales order cancelled and deleted successfully."));
    }

    [HttpGet("quotations")]
    public async Task<IActionResult> GetQuotations([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSalesQuotationsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<SalesQuotationDto>>.Ok(result.Value));
    }

    [HttpPost("quotations")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateQuotation([FromBody] CreateSalesQuotationCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Sales quotation registered successfully."));
    }

    [HttpGet("challans")]
    public async Task<IActionResult> GetChallans([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetDeliveryChallansQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<DeliveryChallanDto>>.Ok(result.Value));
    }

    [HttpPost("challans")]
    [Authorize(Roles = "Admin,SuperAdmin,LogisticsManager,SalesManager")]
    public async Task<IActionResult> CreateChallan([FromBody] CreateDeliveryChallanCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Delivery challan dispatched."));
    }
}

