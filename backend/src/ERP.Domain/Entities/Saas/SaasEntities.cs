using ERP.Domain.Common;

namespace ERP.Domain.Entities.Saas;

public class SubscriptionPlan : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public decimal MonthlyFee { get; set; }
    public decimal AnnualFee { get; set; }
    public int MaxUsers { get; set; } = 50;
    public int MaxStorageGb { get; set; } = 200;
    public string? FeaturesJson { get; set; }
}

public class TenantSubscription : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid PlanId { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string BillingCycle { get; set; } = "Annual"; // Monthly, Annual
    public string Status { get; set; } = "Active"; // Trial, Active, Overdue, Cancelled
    public decimal MonthlyRecurringRevenue { get; set; }
}

public class ApiKey : BaseEntity
{
    public Guid TenantId { get; set; }
    public string KeyPrefix { get; set; } = string.Empty;
    public string HashedSecret { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Scopes { get; set; } = "read,write";
    public int RateLimitPerMin { get; set; } = 600;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class WebhookSubscription : BaseEntity
{
    public Guid TenantId { get; set; }
    public string TargetUrl { get; set; } = string.Empty;
    public string SubscribedEvents { get; set; } = "order.created,invoice.paid";
    public string SecretToken { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

