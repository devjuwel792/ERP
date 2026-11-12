using ERP.Application.Features.Contracts;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class ContractsController : ControllerBase
{
    private readonly ISender _sender;

    public ContractsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<IActionResult> GetContracts([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetContractsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<ContractDto>>.Ok(result.Value));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetContractById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetContractByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<ContractDto>.Fail(result.Error!));

        return Ok(ApiResponse<ContractDto>.Ok(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,SuperAdmin,LegalOfficer")]
    public async Task<IActionResult> CreateContract([FromBody] CreateContractCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Legal contract agreement registered successfully."));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,LegalOfficer")]
    public async Task<IActionResult> UpdateContract([FromRoute] Guid id, [FromBody] UpdateContractRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateContractCommand(id, targetTenantId, request.Title, request.Status, request.TotalValue, request.AutoRenew);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Contract agreement updated successfully."));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,LegalOfficer")]
    public async Task<IActionResult> DeleteContract([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteContractCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Contract record voided/removed successfully."));
    }
}

public record UpdateContractRequest(string Title, string Status, decimal TotalValue, bool AutoRenew);

