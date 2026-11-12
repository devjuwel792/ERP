namespace ERP.Domain.Common;

public abstract class TenantEntity : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? BranchId { get; set; }
}

