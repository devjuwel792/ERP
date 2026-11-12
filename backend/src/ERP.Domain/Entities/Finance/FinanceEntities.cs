using ERP.Domain.Common;

namespace ERP.Domain.Entities.Finance;

public enum AccountType
{
    Asset = 1,
    Liability = 2,
    Equity = 3,
    Income = 4,
    Expense = 5
}

public class ChartOfAccount : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public AccountType Type { get; set; }
    public Guid? ParentId { get; set; }
    public bool IsHeader { get; set; } = false;
    public bool IsActive { get; set; } = true;
    public decimal CurrentBalance { get; set; } = 0;
}

public class JournalEntry : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string EntryNumber { get; set; } = string.Empty;
    public DateOnly EntryDate { get; set; }
    public string? Reference { get; set; }
    public string? Description { get; set; }
    public bool IsPosted { get; set; } = false;
    public DateTimeOffset? PostedAt { get; set; }

    private readonly List<JournalLine> _lines = new();
    public IReadOnlyCollection<JournalLine> Lines => _lines.AsReadOnly();

    public void AddLine(Guid accountId, decimal debit, decimal credit, string? memo = null)
    {
        _lines.Add(new JournalLine
        {
            JournalEntryId = Id,
            AccountId = accountId,
            Debit = debit,
            Credit = credit,
            Memo = memo
        });
    }

    public bool ValidateBalanced()
    {
        var totalDebit = _lines.Sum(l => l.Debit);
        var totalCredit = _lines.Sum(l => l.Credit);
        return totalDebit == totalCredit && totalDebit > 0;
    }
}

public class JournalLine : BaseEntity
{
    public Guid JournalEntryId { get; set; }
    public Guid AccountId { get; set; }
    public decimal Debit { get; set; } = 0;
    public decimal Credit { get; set; } = 0;
    public string? Memo { get; set; }
}

