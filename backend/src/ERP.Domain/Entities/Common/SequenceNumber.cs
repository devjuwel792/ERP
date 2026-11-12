using ERP.Domain.Common;

namespace ERP.Domain.Entities.Common;

public class SequenceNumber : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string DocumentType { get; set; } = string.Empty; // INV, PO, PR, SO, JV
    public string Prefix { get; set; } = string.Empty;
    public string? Suffix { get; set; }
    public int CurrentNumber { get; set; } = 0;
    public int PaddingZeros { get; set; } = 5;
    public string ResetFrequency { get; set; } = "Yearly"; // None, Yearly, Monthly
    public int LastYear { get; set; } = DateTime.UtcNow.Year;

    public string GenerateNextNumber()
    {
        CurrentNumber++;
        var numberStr = CurrentNumber.ToString().PadLeft(PaddingZeros, '0');
        return $"{Prefix}{LastYear}-{numberStr}{(string.IsNullOrEmpty(Suffix) ? "" : "-" + Suffix)}";
    }
}

