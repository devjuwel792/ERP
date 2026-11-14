using ERP.Domain.Common;

namespace ERP.Domain.Entities.Workflows;

public enum ApprovalStatus
{
    Draft = 1,
    Pending = 2,
    Approved = 3,
    Rejected = 4,
    RevisionRequested = 5
}

public class ApprovalRequest : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Module { get; set; } = string.Empty; // Sales, Purchase, Finance, HRM
    public string DocumentType { get; set; } = string.Empty; // Invoice, PO, JournalEntry, Leave
    public Guid DocumentId { get; set; }
    public string DocumentNumber { get; set; } = string.Empty;
    public decimal? Amount { get; set; }
    public ApprovalStatus Status { get; set; } = ApprovalStatus.Pending;
    public Guid CurrentApproverId { get; set; }
    public string? Remarks { get; set; }
    public DateTimeOffset? ActionDate { get; set; }

    // Enterprise Approval Engine fields
    public string RequestNumber { get; set; } = string.Empty;
    public string TransactionType { get; set; } = "PurchaseRequisition";
    public Guid TransactionId { get; set; }
    public Guid? WorkflowId { get; set; }
    public Guid RequestedBy { get; set; }
    public decimal RequestedAmount { get; set; }
    public int CurrentStep { get; set; } = 1;
    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
}
