using ERP.Domain.Common;

namespace ERP.Domain.Entities.System;

public class SystemModule : BaseEntity
{
    public Guid TenantId { get; set; }
    public string ModuleKey { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Feature"; // "Core", "Feature", "Addon"
    public bool IsRequired { get; set; }
    public bool IsInstalled { get; set; } = true;
    public bool IsEnabled { get; set; } = true;
    public string Version { get; set; } = "1.0.0";
    public string Author { get; set; } = "Enterprise Core Team";
    public string? Icon { get; set; }
    public string? Description { get; set; }
    public DateTime InstalledAt { get; set; } = DateTime.UtcNow;
}

