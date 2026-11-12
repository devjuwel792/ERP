using ERP.Domain.Common;

namespace ERP.Domain.Entities.Workflows;

public class WorkflowDefinition : BaseEntity
{
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string TriggerEvent { get; set; } = string.Empty;
    public string? ConditionsJson { get; set; }
    public string StepsJson { get; set; } = "[]";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid CreatedBy { get; set; }
}

public class WorkflowExecutionLog : BaseEntity
{
    public Guid WorkflowId { get; set; }
    public Guid TenantId { get; set; }
    public Guid EntityId { get; set; }
    public string CurrentStep { get; set; } = string.Empty;
    public string Action { get; set; } = "Pending"; // Pending, Approved, Rejected, AutoEscalated
    public string? ActorName { get; set; }
    public string? Comments { get; set; }
    public DateTime ExecutedAt { get; set; } = DateTime.UtcNow;
}

