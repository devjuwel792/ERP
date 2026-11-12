using ERP.Domain.Common;

namespace ERP.Domain.Entities.Organization;

public class Company : AuditableEntity
{
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? TaxNumber { get; set; }
    public string? CurrencyCode { get; set; } = "BDT";
    public bool IsActive { get; set; } = true;

    private readonly List<Branch> _branches = new();
    public IReadOnlyCollection<Branch> Branches => _branches.AsReadOnly();

    public void AddBranch(Branch branch)
    {
        _branches.Add(branch);
    }
}

