using ERP.Application.Features.Projects;
using ERP.Domain.Entities.Projects;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly ISender _sender;

    public ProjectsController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet]
    public async Task<IActionResult> GetProjects([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetProjectsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<Project>>.Ok(result.Value));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetProjectById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetProjectByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<Project>.Fail(result.Error!));

        return Ok(ApiResponse<Project>.Ok(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,SuperAdmin,ProjectManager")]
    public async Task<IActionResult> CreateProject([FromBody] CreateProjectCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Project registered successfully."));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,ProjectManager")]
    public async Task<IActionResult> UpdateProject([FromRoute] Guid id, [FromBody] UpdateProjectRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateProjectCommand(id, targetTenantId, request.Name, request.Budget, request.ActualCost, request.Status);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Project updated successfully."));
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,ProjectManager")]
    public async Task<IActionResult> DeleteProject([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteProjectCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Project archived/removed successfully."));
    }

    [HttpGet("{projectId}/tasks")]
    [HttpGet("{projectId}/tasks-tree")]
    public async Task<IActionResult> GetProjectTasks([FromRoute] Guid projectId, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetProjectTasksQuery(projectId, targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<ProjectTaskDto>>.Ok(result.Value));
    }

    [HttpGet("timesheets")]
    public IActionResult GetTimesheets()
    {
        var timesheets = new[]
        {
            new { Id = Guid.NewGuid(), ProjectCode = "PRJ-DAPPER-01", EmployeeName = "Juwel Rana", WeekEnding = "2026-11-15", HoursWorked = 40, Billable = true, Status = "Approved" },
            new { Id = Guid.NewGuid(), ProjectCode = "PRJ-POWERSYNC-02", EmployeeName = "Tanvir Ahmed", WeekEnding = "2026-11-15", HoursWorked = 38, Billable = true, Status = "Submitted" }
        };
        return Ok(ApiResponse<object>.Ok(timesheets));
    }

    [HttpPost("tasks")]
    [Authorize(Roles = "Admin,SuperAdmin,ProjectManager,TeamLead")]
    public async Task<IActionResult> CreateTask([FromBody] CreateProjectTaskCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Project task assigned successfully."));
    }

    [HttpPut("tasks/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,ProjectManager,TeamLead")]
    public async Task<IActionResult> UpdateTask([FromRoute] Guid id, [FromBody] UpdateProjectTaskRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateProjectTaskCommand(id, targetTenantId, request.ActualHours, request.Status);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Project task updated successfully."));
    }
}

public record UpdateProjectRequest(string Name, decimal Budget, decimal ActualCost, string Status);
public record UpdateProjectTaskRequest(int ActualHours, string Status);
