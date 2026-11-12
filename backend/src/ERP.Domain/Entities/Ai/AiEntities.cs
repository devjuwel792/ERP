using ERP.Domain.Common;

namespace ERP.Domain.Entities.Ai;

public class AiQueryLog : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid UserId { get; set; }
    public string PromptQuery { get; set; } = string.Empty;
    public string GeneratedSqlOrSummary { get; set; } = string.Empty;
    public bool AnomalyFlag { get; set; } = false;
    public string? AnomalyDetails { get; set; }
    public bool HumanApproved { get; set; } = false;
    public DateTime ExecutedAt { get; set; } = DateTime.UtcNow;
}

