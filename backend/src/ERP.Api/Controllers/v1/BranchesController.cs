using ERP.Application.Features.Organizations;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class BranchesController : ControllerBase
{
    private readonly ISender _sender;

    public BranchesController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<IActionResult> GetBranches([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, [FromQuery] string? search, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBranchesQuery(targetTenantId, companyId, search), cancellationToken);
        return Ok(ApiResponse<IEnumerable<BranchDto>>.Ok(result.Value));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetBranchById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBranchByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<BranchDto>.Fail(result.Error!));

        return Ok(ApiResponse<BranchDto>.Ok(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> CreateBranch([FromBody] CreateBranchRequest req, [FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? req.CompanyId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");
        var command = new CreateBranchCommand(
            targetTenantId,
            targetCompanyId,
            req.Code,
            req.Name,
            req.Address,
            req.City,
            req.Phone,
            req.Email,
            req.ManagerName,
            req.IsHeadquarters ?? false,
            req.BranchType ?? "RetailShowroom"
        );
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Branch created successfully."));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> UpdateBranch([FromRoute] Guid id, [FromBody] UpdateBranchRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateBranchCommand(
            id,
            targetTenantId,
            request.Name,
            request.Address,
            request.City,
            request.Phone,
            request.Email,
            request.ManagerName,
            request.IsHeadquarters,
            request.BranchType,
            request.IsActive
        );
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Branch details updated successfully."));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> DeleteBranch([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteBranchCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Branch archived/removed successfully."));
    }
}

public record CreateBranchRequest(
    Guid? CompanyId,
    string Code,
    string Name,
    string? Address,
    string? City,
    string? Phone,
    string? Email,
    string? ManagerName,
    bool? IsHeadquarters,
    string? BranchType
);

public record UpdateBranchRequest(
    string Name,
    string? Address,
    string? City,
    string? Phone,
    string? Email = null,
    string? ManagerName = null,
    bool? IsHeadquarters = null,
    string? BranchType = null,
    bool IsActive = true
);

