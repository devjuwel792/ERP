using ERP.Domain.Common;

namespace ERP.Domain.Entities.SupportAndLegal;

public class SupportTicket : BaseEntity
{
    public Guid TenantId { get; set; }
    public string TicketNumber { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string? CustomerEmail { get; set; }
    public string Priority { get; set; } = "Medium"; // Urgent, High, Medium, Low
    public string Channel { get; set; } = "Email"; // Email, WebPortal, WhatsApp
    public string? AssignedTo { get; set; }
    public string Status { get; set; } = "Open"; // Open, InProgress, Resolved, Closed
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }
}

public class ContractAgreement : BaseEntity
{
    public Guid TenantId { get; set; }
    public string ContractNumber { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string PartnerName { get; set; } = string.Empty;
    public string Type { get; set; } = "CustomerSLA"; // CustomerSLA, VendorSupply, Employment, NDA
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal TotalValue { get; set; }
    public string Status { get; set; } = "Active"; // Draft, Active, Expired
    public bool AutoRenew { get; set; }
}

public class DmsDocument : BaseEntity
{
    public Guid TenantId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Folder { get; set; } = "General";
    public string FileName { get; set; } = string.Empty;
    public int FileSizeKb { get; set; } = 512;
    public string Version { get; set; } = "1.0";
    public string? OcrTags { get; set; }
    public string UploadedBy { get; set; } = string.Empty;
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Active";
}

