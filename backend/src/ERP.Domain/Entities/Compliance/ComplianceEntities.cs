using ERP.Domain.Common;

namespace ERP.Domain.Entities.Compliance;

public class RiskRegister : BaseEntity
{
    public Guid TenantId { get; set; }
    public string RiskTitle { get; set; } = string.Empty;
    public string Category { get; set; } = "Financial";
    public int Probability { get; set; } = 3;
    public int Impact { get; set; } = 4;
    public int RiskScore { get; set; } = 12;
    public string? MitigationPlan { get; set; }
    public string Owner { get; set; } = string.Empty;
    public string Status { get; set; } = "Mitigating";
}

public class ComplianceRecord : BaseEntity
{
    public Guid TenantId { get; set; }
    public string StandardName { get; set; } = string.Empty;
    public string AuditPeriod { get; set; } = "2026-Annual";
    public decimal ComplianceScore { get; set; } = 98.50m;
    public string Status { get; set; } = "Certified";
    public DateOnly NextAuditDate { get; set; }
}

public class CustomField : BaseEntity
{
    public Guid TenantId { get; set; }
    public string EntityName { get; set; } = string.Empty;
    public string FieldName { get; set; } = string.Empty;
    public string FieldLabel { get; set; } = string.Empty;
    public string FieldType { get; set; } = "Text";
    public bool IsRequired { get; set; } = false;
    public string? DefaultValue { get; set; }
}

