using FluentValidation;

namespace ERP.Application.Features.Finance.JournalEntries.Commands.CreateJournalEntry;

public class CreateJournalEntryCommandValidator : AbstractValidator<CreateJournalEntryCommand>
{
    public CreateJournalEntryCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.CompanyId).NotEmpty();
        RuleFor(x => x.BranchId).NotEmpty();
        RuleFor(x => x.Lines).NotEmpty().WithMessage("A journal entry must contain at least two lines.");
        RuleFor(x => x.Lines)
            .Must(lines => lines.Count >= 2)
            .WithMessage("A journal entry must have at least one debit and one credit line.");
        RuleFor(x => x.Lines)
            .Must(lines => lines.Sum(l => l.Debit) == lines.Sum(l => l.Credit) && lines.Sum(l => l.Debit) > 0)
            .WithMessage("Total Debits must equal Total Credits and be greater than 0 (Double-entry principle).");
    }
}

