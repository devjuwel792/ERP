using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Projects;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Projects;

public record GetProjectsQuery(Guid TenantId) : IRequest<Result<IEnumerable<Project>>>;

public record CreateProjectCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal Budget
) : IRequest<Result<Guid>>;

public record CreateProjectTaskCommand(
    Guid TenantId,
    Guid ProjectId,
    string Title,
    string AssignedTo,
    string Priority,
    int EstimatedHours,
    DateOnly DueDate
) : IRequest<Result<Guid>>;

public class ProjectHandlers :
    IRequestHandler<GetProjectsQuery, Result<IEnumerable<Project>>>,
    IRequestHandler<CreateProjectCommand, Result<Guid>>,
    IRequestHandler<CreateProjectTaskCommand, Result<Guid>>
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
            WHERE ""TenantId"" = @TenantId 
            ORDER BY ""StartDate"" DESC";
        var projects = await conn.QueryAsync<Project>(sql, new { request.TenantId });
        return Result<IEnumerable<Project>>.Success(projects);
    }

    public async Task<Result<Guid>> Handle(CreateProjectCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""projects"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", 
                ""StartDate"", ""EndDate"", ""Budget"", ""ActualCost"", ""Status""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, 
                @StartDate, @EndDate, @Budget, 0.00, 'Active'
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
}
