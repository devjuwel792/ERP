using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Workflows;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Workflows;

public record GetWorkflowDefinitionsQuery(Guid TenantId) : IRequest<Result<IEnumerable<WorkflowDefinition>>>;

public record CreateWorkflowDefinitionCommand(
    Guid TenantId,
    string Name,
    string TriggerEvent,
    string StepsJson
) : IRequest<Result<Guid>>;

public record ExecuteWorkflowActionCommand(
    Guid TenantId,
    Guid WorkflowId,
    Guid EntityId,
    string CurrentStep,
    string Action,
    string ActorName,
    string? Comments
) : IRequest<Result<Guid>>;

public class WorkflowHandlers :
    IRequestHandler<GetWorkflowDefinitionsQuery, Result<IEnumerable<WorkflowDefinition>>>,
    IRequestHandler<CreateWorkflowDefinitionCommand, Result<Guid>>,
    IRequestHandler<ExecuteWorkflowActionCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public WorkflowHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<WorkflowDefinition>>> Handle(GetWorkflowDefinitionsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""workflowdefinitions"" 
            WHERE ""TenantId"" = @TenantId 
            ORDER BY ""CreatedAt"" DESC";
        var list = await conn.QueryAsync<WorkflowDefinition>(sql, new { request.TenantId });
        return Result<IEnumerable<WorkflowDefinition>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(CreateWorkflowDefinitionCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""workflowdefinitions"" (
                ""Id"", ""TenantId"", ""Name"", ""TriggerEvent"", ""StepsJson"", 
                ""IsActive"", ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @Name, @TriggerEvent, @StepsJson::jsonb, 
                TRUE, CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.Name,
            request.TriggerEvent,
            request.StepsJson
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<Guid>> Handle(ExecuteWorkflowActionCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""workflowexecutionlogs"" (
                ""Id"", ""WorkflowId"", ""TenantId"", ""EntityId"", ""CurrentStep"", 
                ""Action"", ""ActorName"", ""Comments"", ""ExecutedAt""
            ) VALUES (
                @Id, @WorkflowId, @TenantId, @EntityId, @CurrentStep, 
                @Action, @ActorName, @Comments, CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.WorkflowId,
            request.TenantId,
            request.EntityId,
            request.CurrentStep,
            request.Action,
            request.ActorName,
            request.Comments
        });

        return Result<Guid>.Success(id);
    }
}

