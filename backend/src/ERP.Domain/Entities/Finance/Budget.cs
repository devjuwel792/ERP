using ERP.Domain.Common;

namespace ERP.Domain.Entities.Finance;

public class Budget : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string FiscalYear { get; set; } = "2026-2027";
    public string PeriodType { get; set; } = "Annual"; // Annual, Quarterly, Monthly
    public string? Department { get; set; }
    public string? CostCenterCode { get; set; }
    public decimal TotalAllocated { get; set; }
    public decimal TotalUtilized { get; set; }
    public string Status { get; set; } = "Approved"; // Draft, Approved, Locked
}

public class BudgetLine : BaseEntity
{
    public Guid BudgetId { get; set; }
    public string AccountCode { get; set; } = string.Empty;
    public decimal AllocatedAmount { get; set; }
    public decimal UtilizedAmount { get; set; }
    public decimal VarianceAmount { get; set; }
    public string? Notes { get; set; }
}

