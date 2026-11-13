using ERP.Application.Features.Masters;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly ISender _sender;

    public CustomersController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<IActionResult> GetCustomers([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBusinessPartnersQuery(targetTenantId, companyId, 1), cancellationToken);
        return Ok(ApiResponse<IEnumerable<BusinessPartnerDto>>.Ok(result.Value));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetCustomerById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBusinessPartnerByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<BusinessPartnerDto>.Fail(result.Error!));

        return Ok(ApiResponse<BusinessPartnerDto>.Ok(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> CreateCustomer([FromBody] CreateCustomerRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = request.CompanyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new CreateBusinessPartnerCommand(
            targetTenantId, targetCompanyId, request.Code, request.Name, 1,
            request.Email, request.Phone, request.Address, request.TaxNumber, request.CreditLimit
        );

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Customer profile registered."));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> UpdateCustomer([FromRoute] Guid id, [FromBody] UpdateCustomerRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateBusinessPartnerCommand(id, targetTenantId, request.Name, request.Email, request.Phone, request.Address, request.CreditLimit, request.IsActive);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Customer updated successfully."));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,SalesManager")]
    public async Task<IActionResult> DeleteCustomer([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteBusinessPartnerCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Customer removed successfully."));
    }
}

public record CreateCustomerRequest(Guid? CompanyId, string Code, string Name, string? Email, string? Phone, string? Address, string? TaxNumber, decimal CreditLimit);
public record UpdateCustomerRequest(string Name, string? Email, string? Phone, string? Address, decimal CreditLimit, bool IsActive);

