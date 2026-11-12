using ERP.Domain.Common;

namespace ERP.Domain.Entities.Collaboration;

public class CompanyAnnouncement : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string Priority { get; set; } = "Normal"; // Normal, Important, Urgent
    public string? TargetDepartment { get; set; }
    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ExpiresAt { get; set; }
}

public class CalendarEvent : BaseEntity
{
    public Guid TenantId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string EventType { get; set; } = "CorporateMeeting";
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string? Location { get; set; }
    public string? OrganizerEmail { get; set; }
}

public class ResourceBooking : BaseEntity
{
    public Guid TenantId { get; set; }
    public string ResourceName { get; set; } = string.Empty;
    public string BookedBy { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string? Purpose { get; set; }
    public string Status { get; set; } = "Confirmed";
}

