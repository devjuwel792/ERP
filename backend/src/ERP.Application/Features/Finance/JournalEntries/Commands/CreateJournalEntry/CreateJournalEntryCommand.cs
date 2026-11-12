using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Finance.JournalEntries.Commands.CreateJournalEntry;

public record JournalLineDto(
    Guid AccountId,
    decimal Debit,
    decimal Credit,
    string? Memo
);

public record CreateJournalEntryCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    DateOnly EntryDate,
    string? Reference,
    string? Description,
    List<JournalLineDto> Lines
) : IRequest<Result<Guid>>;

