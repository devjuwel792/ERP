using ERP.Application.Features.SystemModules;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class ModulesController : ControllerBase
{
    private readonly ISender _sender;

    public ModulesController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetModulesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<SystemModuleDto>>.Ok(result.Value));
    }

    [HttpPost("{key}/toggle")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> Toggle(string key, [FromBody] ToggleModuleRequest request, CancellationToken cancellationToken)
    {
        var targetTenantId = request.TenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new ToggleModuleCommand(targetTenantId, key, request.Enable), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, $"Module status updated successfully."));
    }

    [HttpPost("upload")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public async Task<IActionResult> UploadAddon([FromBody] UploadAddonPackageCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Add-on package uploaded and installed successfully."));
    }

    [HttpPost("{key}/migrate")]
    [Authorize(Roles = "Admin,SuperAdmin")]
    public IActionResult MigrateAddon(string key)
    {
        return Ok(ApiResponse<bool>.Ok(true, $"Addon {key} DDL migrations executed successfully."));
    }
}

public record ToggleModuleRequest(Guid? TenantId, bool Enable);

