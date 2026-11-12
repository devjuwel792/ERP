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

public class MarketingCampaign : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Channel { get; set; } = "Email";
    public decimal Budget { get; set; }
    public decimal ActualCost { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Status { get; set; } = "Active";
}

