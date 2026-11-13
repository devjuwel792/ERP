using ERP.Application.Features.Organizations;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class OrganizationController : ControllerBase
{
    private readonly ISender _sender;

    public OrganizationController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("structure-tree")]
    public async Task<IActionResult> GetStructureTree([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetOrgStructureTreeQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<OrgStructureNode>>.Ok(result.Value));
    }

    [HttpGet("org-chart")]
    public async Task<IActionResult> GetOrgChart([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        return await GetStructureTree(tenantId, cancellationToken);
    }

    [HttpGet("designations")]
    public async Task<IActionResult> GetDesignations([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetDesignationsQuery(targetTenantId, companyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<DesignationDto>>.Ok(result.Value));
    }

    [HttpPost("designations")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> CreateDesignation([FromBody] CreateDesignationCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Designation title and salary scale created."));
    }
}

