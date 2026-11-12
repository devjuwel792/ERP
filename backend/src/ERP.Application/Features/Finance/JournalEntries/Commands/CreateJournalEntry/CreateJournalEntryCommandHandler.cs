using ERP.Domain.Entities.Finance;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Finance.JournalEntries.Commands.CreateJournalEntry;

public class CreateJournalEntryCommandHandler : IRequestHandler<CreateJournalEntryCommand, Result<Guid>>
{
    private readonly IUnitOfWork _uow;

    public CreateJournalEntryCommandHandler(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<Result<Guid>> Handle(CreateJournalEntryCommand request, CancellationToken cancellationToken)
    {
        var journal = new JournalEntry
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            EntryDate = request.EntryDate,
            Reference = request.Reference,
            Description = request.Description,
            EntryNumber = $"JV-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}"
        };

        foreach (var line in request.Lines)
        {
            journal.AddLine(line.AccountId, line.Debit, line.Credit, line.Memo);
        }

        if (!journal.ValidateBalanced())
        {
            return Result<Guid>.Failure("Unbalanced journal entry. Debits must equal Credits.");
        }

        await _uow.Repository<JournalEntry>().AddAsync(journal, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);

        return Result<Guid>.Success(journal.Id);
    }
}

