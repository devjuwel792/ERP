using ERP.Domain.Common;

namespace ERP.Domain.Entities.Organization;

public class Branch : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? ManagerName { get; set; }
    public bool IsHeadquarters { get; set; } = false;
    public string BranchType { get; set; } = "Branch"; // Headquarters, RetailShowroom, CorporateOffice, RegionalHub, DepotWarehouse
    public bool IsActive { get; set; } = true;
}

