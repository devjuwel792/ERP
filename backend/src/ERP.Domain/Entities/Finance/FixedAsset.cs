using ERP.Domain.Common;

namespace ERP.Domain.Entities.Finance;

public class FixedAsset : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string AssetTag { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public DateTime PurchaseDate { get; set; }
    public decimal PurchaseCost { get; set; }
    public decimal SalvageValue { get; set; }
    public int UsefulLifeMonths { get; set; } = 60;
    public string DepreciationMethod { get; set; } = "StraightLine"; // "StraightLine", "ReducingBalance"
    public decimal AccumulatedDepreciation { get; set; }
    public decimal BookValue { get; set; }
    public Guid AssetAccountId { get; set; }
    public Guid DepreciationExpenseAccountId { get; set; }
    public Guid AccumulatedDepreciationAccountId { get; set; }
    public string Status { get; set; } = "Active";
}

public class PosShift : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid TerminalId { get; set; }
    public Guid CashierId { get; set; }
    public DateTime OpenedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAt { get; set; }
    public decimal OpeningCash { get; set; }
    public decimal? ClosingCash { get; set; }
    public decimal CalculatedCash { get; set; }
    public decimal CashDifference { get; set; }
    public string Status { get; set; } = "Open"; // "Open", "Closed"
}

