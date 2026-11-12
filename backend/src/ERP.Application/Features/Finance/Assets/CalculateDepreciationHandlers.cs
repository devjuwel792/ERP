using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Finance;
using ERP.Domain.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Finance.Assets;

public record DepreciationResultDto
{
    public int AssetsProcessed { get; init; }
    public decimal TotalDepreciationPosted { get; init; }
    public Guid JournalEntryId { get; init; }
    public string EntryNumber { get; init; } = string.Empty;
}

public record RunMonthlyDepreciationCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    DateTime PeriodDate,
    Guid CreatedBy
) : IRequest<Result<DepreciationResultDto>>;

public class RunMonthlyDepreciationCommandHandler : IRequestHandler<RunMonthlyDepreciationCommand, Result<DepreciationResultDto>>
{
    private readonly IDbConnectionFactory _connectionFactory;
    private readonly IUnitOfWork _unitOfWork;

    public RunMonthlyDepreciationCommandHandler(IDbConnectionFactory connectionFactory, IUnitOfWork unitOfWork)
    {
        _connectionFactory = connectionFactory;
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<DepreciationResultDto>> Handle(RunMonthlyDepreciationCommand request, CancellationToken cancellationToken)
    {
        using var connection = _connectionFactory.CreateConnection();

        var sql = @"
            SELECT * FROM ""fixedassets""
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId AND ""Status"" = 'Active' AND ""BookValue"" > ""SalvageValue"";";

        var assets = (await connection.QueryAsync<FixedAsset>(sql, new { request.TenantId, request.CompanyId })).ToList();

        if (assets.Count == 0)
        {
            return Result<DepreciationResultDto>.Success(new DepreciationResultDto
            {
                AssetsProcessed = 0,
                TotalDepreciationPosted = 0,
                JournalEntryId = Guid.Empty,
                EntryNumber = "NONE"
            });
        }

        decimal totalDepreciation = 0;
        var entryNumber = $"DEP-{request.PeriodDate:yyyyMM}-{Random.Shared.Next(1000, 9999)}";

        var journalEntry = new JournalEntry
        {
            TenantId = request.TenantId,
            CompanyId = request.CompanyId,
            BranchId = request.BranchId,
            EntryNumber = entryNumber,
            EntryDate = DateOnly.FromDateTime(request.PeriodDate),
            Reference = "MONTHLY-DEPRECIATION-RUN",
            Description = $"Automated monthly fixed asset depreciation run for {request.PeriodDate:MMMM yyyy}",
            IsPosted = true,
            PostedAt = DateTime.UtcNow,
            CreatedBy = request.CreatedBy
        };

        var entryRepo = _unitOfWork.Repository<JournalEntry>();
        await entryRepo.AddAsync(journalEntry, cancellationToken);

        var lineRepo = _unitOfWork.Repository<JournalLine>();

        foreach (var asset in assets)
        {
            decimal monthlyAmount = 0;
            if (asset.DepreciationMethod == "StraightLine")
            {
                monthlyAmount = (asset.PurchaseCost - asset.SalvageValue) / Math.Max(1, asset.UsefulLifeMonths);
            }
            else
            {
                monthlyAmount = (asset.BookValue * 2) / Math.Max(1, asset.UsefulLifeMonths);
            }

            var maxPossible = asset.BookValue - asset.SalvageValue;
            if (monthlyAmount > maxPossible) monthlyAmount = maxPossible;

            if (monthlyAmount <= 0) continue;

            totalDepreciation += monthlyAmount;

            // Debit Depreciation Expense
            await lineRepo.AddAsync(new JournalLine
            {
                JournalEntryId = journalEntry.Id,
                AccountId = asset.DepreciationExpenseAccountId,
                Debit = monthlyAmount,
                Credit = 0,
                Memo = $"Depreciation for asset {asset.AssetTag} ({asset.Name})"
            }, cancellationToken);

            // Credit Accumulated Depreciation
            await lineRepo.AddAsync(new JournalLine
            {
                JournalEntryId = journalEntry.Id,
                AccountId = asset.AccumulatedDepreciationAccountId,
                Debit = 0,
                Credit = monthlyAmount,
                Memo = $"Accumulated depreciation for {asset.AssetTag}"
            }, cancellationToken);

            // Update Asset Book Value in database
            var updateAssetSql = @"
                UPDATE ""fixedassets""
                SET ""AccumulatedDepreciation"" = ""AccumulatedDepreciation"" + @MonthlyAmount,
                    ""BookValue"" = ""BookValue"" - @MonthlyAmount
                WHERE ""Id"" = @Id;";
            await connection.ExecuteAsync(updateAssetSql, new { MonthlyAmount = monthlyAmount, asset.Id });
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<DepreciationResultDto>.Success(new DepreciationResultDto
        {
            AssetsProcessed = assets.Count,
            TotalDepreciationPosted = totalDepreciation,
            JournalEntryId = journalEntry.Id,
            EntryNumber = entryNumber
        });
    }
}
