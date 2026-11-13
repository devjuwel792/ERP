using ERP.Application.Features.Security;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class SecurityController : ControllerBase
{
    private readonly ISender _sender;

    public SecurityController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("roles")]
    public async Task<IActionResult> GetRoles([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetSecurityRolesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<SecurityRoleDto>>.Ok(result.Value));
    }

    [HttpPost("roles")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> CreateRole([FromBody] CreateSecurityRoleRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new CreateSecurityRoleCommand(targetTenantId, request.RoleName, request.Description);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Security role created successfully."));
    }

    [HttpGet("roles/{roleName}/permissions")]
    public async Task<IActionResult> GetRolePermissions([FromRoute] string roleName, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetRolePermissionsQuery(roleName, targetTenantId), cancellationToken);
        return Ok(ApiResponse<RolePermissionMatrixDto>.Ok(result.Value));
    }

    [HttpPut("roles/{roleName}/permissions")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> UpdateRolePermissions([FromRoute] string roleName, [FromBody] List<ModulePermissionDto> permissions, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateRolePermissionsCommand(roleName, targetTenantId, permissions);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Role permission matrix saved successfully."));
    }
}

public record CreateSecurityRoleRequest(string RoleName, string Description);

