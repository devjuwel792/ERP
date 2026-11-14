using ERP.Domain.Common;

namespace ERP.Domain.Entities.Organization;

public class CompanySettings : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string FunctionalCurrency { get; set; } = "BDT";
    public string CurrencySymbol { get; set; } = "৳";
    public string TimeZone { get; set; } = "Asia/Dhaka";
    public string DateFormat { get; set; } = "DD/MM/YYYY";
    public int FiscalYearStart { get; set; } = 7;
    public int FiscalYearEnd { get; set; } = 6;
    public string InventoryCostingMethod { get; set; } = "FIFO";
    public string InvoicePrefix { get; set; } = "INV-";
    public string PoPrefix { get; set; } = "PO-";
    public string ChallanPrefix { get; set; } = "DC-";
    public int StartingSequence { get; set; } = 1;
    public bool AllowMultiBranch { get; set; } = true;
    public bool EnforceMfa { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}

