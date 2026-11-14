using ERP.Domain.Common;

namespace ERP.Domain.Entities.Workflows;

#region Approval Engine Core Entities

public class ApprovalWorkflow : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public Guid? DepartmentId { get; set; }
    public string WorkflowCode { get; set; } = string.Empty;
    public string WorkflowName { get; set; } = string.Empty;
    public string TransactionType { get; set; } = "PurchaseRequisition"; // PurchaseRequisition, RequestForQuotation, SupplierQuotation, ComparativeStatement, PurchaseOrder, PurchaseBill, PurchasePayment, PurchaseReturn
    public decimal MinimumAmount { get; set; }
    public decimal MinAmount { get; set; }
    public decimal MaximumAmount { get; set; } = 999999999m;
    public decimal MaxAmount { get; set; } = 999999999m;
    public string CurrencyCode { get; set; } = "BDT";
    public string ApprovalMode { get; set; } = "Sequential"; // Sequential, Parallel, AnyOne, Conditional
    public int RequiredApprovals { get; set; } = 1;
    public bool IsActive { get; set; } = true;
    public DateTime? EffectiveFrom { get; set; } = DateTime.UtcNow;
    public DateTime? EffectiveTo { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ApprovalWorkflowStep : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid WorkflowId { get; set; }
    public int StepNumber { get; set; } = 1;
    public string StepName { get; set; } = string.Empty;
    public string ApproverRole { get; set; } = "DepartmentManager";
    public Guid? ApproverRoleId { get; set; }
    public Guid? ApproverUserId { get; set; }
    public decimal MinimumAmount { get; set; }
    public decimal MaximumAmount { get; set; } = 999999999m;
    public bool IsRequired { get; set; } = true;
    public bool IsMandatory { get; set; } = true;
    public string ApprovalMode { get; set; } = "Sequential";
    public bool AllowDelegation { get; set; } = true;
    public int EscalationAfterHours { get; set; } = 24;
    public int TimeoutHours { get; set; } = 24;
}

public class ApprovalRule : BaseEntity
{
    public Guid WorkflowId { get; set; }
    public string RuleName { get; set; } = string.Empty;
    public string ConditionType { get; set; } = "AmountGreaterThan"; // AmountGreaterThan, DepartmentEquals, PriorityEquals
    public string ConditionOperator { get; set; } = ">";
    public string? ConditionValueJson { get; set; }
    public int TargetStep { get; set; } = 1;
    public int Priority { get; set; } = 1;
    public bool IsActive { get; set; } = true;
}

public class ApprovalAssignment : BaseEntity
{
    public Guid ApprovalRequestId { get; set; }
    public Guid WorkflowStepId { get; set; }
    public Guid ApproverUserId { get; set; }
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
    public DateTime? DueAt { get; set; }
    public string Status { get; set; } = "Pending"; // Pending, Approved, Rejected, Delegated, Escalated
}

public class ApprovalAction : BaseEntity
{
    public Guid ApprovalRequestId { get; set; }
    public Guid? ApprovalAssignmentId { get; set; }
    public Guid ApproverUserId { get; set; }
    public string ActionType { get; set; } = "Approve"; // Approve, Reject, Review, Delegate, Escalate
    public string? PreviousStatus { get; set; }
    public string? NewStatus { get; set; }
    public string? Comments { get; set; }
    public DateTime ActionDate { get; set; } = DateTime.UtcNow;
}

public class ApprovalDelegation : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid OriginalApproverId { get; set; }
    public string? DelegatorName { get; set; }
    public Guid DelegateUserId { get; set; }
    public string? DelegateName { get; set; }
    public string? ScopeModule { get; set; } = "Purchasing";
    public DateTime StartDate { get; set; } = DateTime.UtcNow;
    public DateTime EndDate { get; set; } = DateTime.UtcNow.AddDays(14);
    public string? Reason { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ApprovalEscalation : BaseEntity
{
    public Guid ApprovalRequestId { get; set; }
    public Guid ApprovalAssignmentId { get; set; }
    public Guid EscalatedToUserId { get; set; }
    public string? EscalationReason { get; set; }
    public DateTime EscalatedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Active";
}

public class ApprovalAuditLog : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid ApprovalRequestId { get; set; }
    public Guid UserId { get; set; }
    public string? UserName { get; set; }
    public string Action { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? IPAddress { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

#endregion

#region Legacy Workflow Definitions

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
    public string Action { get; set; } = "Pending";
    public string? ActorName { get; set; }
    public string? Comments { get; set; }
    public DateTime ExecutedAt { get; set; } = DateTime.UtcNow;
}

#endregion
