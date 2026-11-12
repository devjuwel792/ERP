using ERP.Application.Features.Workflows;
using ERP.Domain.Entities.Workflows;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class WorkflowsController : ControllerBase
{
    private readonly ISender _sender;

    public WorkflowsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<IActionResult> GetWorkflows([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetWorkflowDefinitionsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<WorkflowDefinition>>.Ok(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,SuperAdmin,ProcessArchitect")]
    public async Task<IActionResult> CreateWorkflow([FromBody] CreateWorkflowDefinitionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Workflow definition published successfully."));
    }

    [HttpPost("actions")]
    [Authorize(Roles = "Admin,SuperAdmin,DepartmentManager,FinanceDirector")]
    public async Task<IActionResult> ExecuteAction([FromBody] ExecuteWorkflowActionCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Workflow action executed successfully."));
    }
}

