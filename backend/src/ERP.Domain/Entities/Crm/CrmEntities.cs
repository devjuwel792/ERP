using ERP.Domain.Common;

namespace ERP.Domain.Entities.Crm;

public class CrmLead : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? CompanyName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string Source { get; set; } = "Direct";
    public string Status { get; set; } = "New"; // New, Contacted, Qualified, Won, Lost
    public decimal EstimatedValue { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid CreatedBy { get; set; }
}

public class CrmOpportunity : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public Guid? LeadId { get; set; }
    public Guid? CustomerId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Stage { get; set; } = "Qualified"; // New, Contacted, Qualified, Proposal, Won, Lost
    public decimal Probability { get; set; } = 50.00m;
    public decimal ExpectedRevenue { get; set; }
    public DateOnly? ExpectedCloseDate { get; set; }
    public string? LostReason { get; set; }
}

public class MarketingCampaign : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Channel { get; set; } = "Email";
    public decimal Budget { get; set; }
    public decimal ActualCost { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid CreatedBy { get; set; }
}
