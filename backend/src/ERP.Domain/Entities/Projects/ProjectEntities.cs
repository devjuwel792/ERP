using ERP.Domain.Common;

namespace ERP.Domain.Entities.Projects;

public class Project : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public Guid? CustomerId { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal Budget { get; set; }
    public decimal ActualCost { get; set; }
    public string Status { get; set; } = "Active"; // Planning, Active, OnHold, Completed
}

public class ProjectTask : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? AssignedTo { get; set; }
    public string Priority { get; set; } = "Medium"; // High, Medium, Low
    public int EstimatedHours { get; set; } = 10;
    public int ActualHours { get; set; } = 0;
    public string Status { get; set; } = "InProgress"; // Todo, InProgress, Review, Done
    public DateOnly? DueDate { get; set; }
}

