using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Projects;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Projects;

public record GetProjectsQuery(Guid TenantId) : IRequest<Result<IEnumerable<Project>>>;

public record GetProjectByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<Project>>;

public record CreateProjectCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal Budget
) : IRequest<Result<Guid>>;

public record UpdateProjectCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    decimal Budget,
    decimal ActualCost,
    string Status
) : IRequest<Result<bool>>;

public record DeleteProjectCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public record GetProjectTasksQuery(Guid ProjectId, Guid TenantId) : IRequest<Result<IEnumerable<ProjectTaskDto>>>;

public record ProjectTaskDto
{
    public Guid Id { get; init; }
    public Guid ProjectId { get; init; }
    public string Title { get; init; } = string.Empty;
    public string? AssignedTo { get; init; }
    public string Priority { get; init; } = string.Empty;
    public int EstimatedHours { get; init; }
    public int ActualHours { get; init; }
    public string Status { get; init; } = string.Empty;
    public DateOnly? DueDate { get; init; }
}

public record CreateProjectTaskCommand(
    Guid TenantId,
    Guid ProjectId,
    string Title,
    string AssignedTo,
    string Priority,
    int EstimatedHours,
    DateOnly DueDate
) : IRequest<Result<Guid>>;

public record UpdateProjectTaskCommand(
    Guid Id,
    Guid TenantId,
    int ActualHours,
    string Status
) : IRequest<Result<bool>>;

public class ProjectHandlers :
    IRequestHandler<GetProjectsQuery, Result<IEnumerable<Project>>>,
    IRequestHandler<GetProjectByIdQuery, Result<Project>>,
    IRequestHandler<CreateProjectCommand, Result<Guid>>,
    IRequestHandler<UpdateProjectCommand, Result<bool>>,
    IRequestHandler<DeleteProjectCommand, Result<bool>>,
    IRequestHandler<GetProjectTasksQuery, Result<IEnumerable<ProjectTaskDto>>>,
    IRequestHandler<CreateProjectTaskCommand, Result<Guid>>,
    IRequestHandler<UpdateProjectTaskCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;

    public ProjectHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<Project>>> Handle(GetProjectsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""projects"" 
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""StartDate"" DESC";
        var projects = await conn.QueryAsync<Project>(sql, new { request.TenantId });
        return Result<IEnumerable<Project>>.Success(projects);
    }

    public async Task<Result<Project>> Handle(GetProjectByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""projects"" 
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";
        var project = await conn.QueryFirstOrDefaultAsync<Project>(sql, new { request.Id, request.TenantId });
        if (project == null)
            return Result<Project>.Failure("Project not found");

        return Result<Project>.Success(project);
    }

    public async Task<Result<Guid>> Handle(CreateProjectCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""projects"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", 
                ""StartDate"", ""EndDate"", ""Budget"", ""ActualCost"", ""Status"", ""CreatedAt"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, 
                @StartDate, @EndDate, @Budget, 0.00, 'Active', CURRENT_TIMESTAMP, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Code,
            request.Name,
            request.StartDate,
            request.EndDate,
            request.Budget
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateProjectCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""projects""
            SET ""Name"" = @Name,
                ""Budget"" = @Budget,
                ""ActualCost"" = @ActualCost,
                ""Status"" = @Status,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.Budget,
            request.ActualCost,
            request.Status
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Project not found");
    }

    public async Task<Result<bool>> Handle(DeleteProjectCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""projects""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Project not found");
    }

    public async Task<Result<IEnumerable<ProjectTaskDto>>> Handle(GetProjectTasksQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""ProjectId"", ""Title"", ""AssignedTo"", ""Priority"", 
                   ""EstimatedHours"", ""ActualHours"", ""Status"", ""DueDate""
            FROM ""projecttasks""
            WHERE ""ProjectId"" = @ProjectId AND ""TenantId"" = @TenantId
            ORDER BY ""DueDate"" ASC";

        var tasks = await conn.QueryAsync<ProjectTaskDto>(sql, new { request.ProjectId, request.TenantId });
        return Result<IEnumerable<ProjectTaskDto>>.Success(tasks);
    }

    public async Task<Result<Guid>> Handle(CreateProjectTaskCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""projecttasks"" (
                ""Id"", ""TenantId"", ""ProjectId"", ""Title"", ""AssignedTo"", 
                ""Priority"", ""EstimatedHours"", ""ActualHours"", ""Status"", ""DueDate""
            ) VALUES (
                @Id, @TenantId, @ProjectId, @Title, @AssignedTo, 
                @Priority, @EstimatedHours, 0, 'InProgress', @DueDate
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.ProjectId,
            request.Title,
            request.AssignedTo,
            request.Priority,
            request.EstimatedHours,
            request.DueDate
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateProjectTaskCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""projecttasks""
            SET ""ActualHours"" = @ActualHours,
                ""Status"" = @Status
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.ActualHours,
            request.Status
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Task not found");
    }
}
