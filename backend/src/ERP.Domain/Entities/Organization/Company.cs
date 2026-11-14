using ERP.Domain.Common;

namespace ERP.Domain.Entities.Organization;

public class Company : AuditableEntity
{
    public Guid TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? TradeName { get; set; }
    public string Code { get; set; } = string.Empty;
    public string? TaxNumber { get; set; }
    public string? BinVatNumber { get; set; }
    public string? RegistrationNumber { get; set; }
    public string? TradeLicenseNo { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Website { get; set; }
    public string? AddressLine1 { get; set; }
    public string? AddressLine2 { get; set; }
    public string? City { get; set; }
    public string? Division { get; set; }
    public string? PostalCode { get; set; }
    public string? Country { get; set; } = "Bangladesh";
    public string? LogoUrl { get; set; }
    public string? DarkLogoUrl { get; set; }
    public string? SealUrl { get; set; }
    public string? SignatureUrl { get; set; }
    public string? CurrencyCode { get; set; } = "BDT";
    public bool IsActive { get; set; } = true;

    private readonly List<Branch> _branches = new();
    public IReadOnlyCollection<Branch> Branches => _branches.AsReadOnly();

    public void AddBranch(Branch branch)
    {
        _branches.Add(branch);
    }
}
