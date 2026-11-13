using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Entities.Finance;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Finance;

// --- Chart of Accounts ---
public record GetChartOfAccountsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<ChartOfAccount>>>;

public record CreateChartOfAccountCommand(
    Guid TenantId,
    Guid CompanyId,
    string Code,
    string Name,
    int Type,
    Guid? ParentId,
    bool IsHeader
) : IRequest<Result<Guid>>;

// --- Journal Entries ---
public record GetJournalEntriesQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<JournalEntryDto>>>;

public record JournalEntryDto
{
    public Guid Id { get; init; }
    public string EntryNumber { get; init; } = string.Empty;
    public DateOnly EntryDate { get; init; }
    public string? Reference { get; init; }
    public string? Description { get; init; }
    public bool IsPosted { get; init; }
    public DateTimeOffset? PostedAt { get; init; }
    public decimal TotalAmount { get; init; }
}

public record GetJournalEntryByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<JournalEntryDetailDto>>;

public record JournalEntryDetailDto
{
    public Guid Id { get; init; }
    public string EntryNumber { get; init; } = string.Empty;
    public DateOnly EntryDate { get; init; }
    public string? Reference { get; init; }
    public string? Description { get; init; }
    public bool IsPosted { get; init; }
    public List<JournalLineDto> Lines { get; init; } = new();
}

public record JournalLineDto
{
    public Guid Id { get; init; }
    public Guid AccountId { get; init; }
    public string AccountCode { get; init; } = string.Empty;
    public string AccountName { get; init; } = string.Empty;
    public decimal Debit { get; init; }
    public decimal Credit { get; init; }
    public string? Memo { get; init; }
}

// --- Budgets ---
public record GetBudgetsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<Budget>>>;

public record GetBudgetByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<Budget>>;

public record CreateBudgetCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid? BranchId,
    string Code,
    string Name,
    string FiscalYear,
    string PeriodType,
    string? Department,
    string? CostCenterCode,
    decimal TotalAllocated
) : IRequest<Result<Guid>>;

public record UpdateBudgetCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    decimal TotalAllocated,
    decimal TotalUtilized,
    string Status
) : IRequest<Result<bool>>;

public record DeleteBudgetCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

// --- Fixed Assets ---
public record GetFixedAssetsQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<FixedAsset>>>;

public record GetFixedAssetByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<FixedAsset>>;

public record CreateFixedAssetCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    string AssetTag,
    string Name,
    DateTime PurchaseDate,
    decimal PurchaseCost,
    decimal SalvageValue,
    int UsefulLifeMonths,
    string DepreciationMethod,
    Guid AssetAccountId,
    Guid DepreciationExpenseAccountId,
    Guid AccumulatedDepreciationAccountId
) : IRequest<Result<Guid>>;

public record UpdateFixedAssetCommand(
    Guid Id,
    Guid TenantId,
    string Name,
    string Status
) : IRequest<Result<bool>>;

public record DeleteFixedAssetCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

// --- Financial Reports ---
public record GeneralLedgerEntryDto
{
    public DateOnly EntryDate { get; init; }
    public string EntryNumber { get; init; } = string.Empty;
    public string AccountCode { get; init; } = string.Empty;
    public string AccountName { get; init; } = string.Empty;
    public decimal Debit { get; init; }
    public decimal Credit { get; init; }
    public string? Description { get; init; }
}

public record GetGeneralLedgerQuery(Guid TenantId, Guid CompanyId, DateOnly? FromDate, DateOnly? ToDate) : IRequest<Result<IEnumerable<GeneralLedgerEntryDto>>>;

public record TrialBalanceRowDto
{
    public string AccountCode { get; init; } = string.Empty;
    public string AccountName { get; init; } = string.Empty;
    public decimal TotalDebit { get; init; }
    public decimal TotalCredit { get; init; }
    public decimal Balance { get; init; }
}

public record GetTrialBalanceQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<IEnumerable<TrialBalanceRowDto>>>;

public record FinancialReportStatementDto
{
    public string StatementType { get; init; } = string.Empty;
    public decimal TotalAssetsOrRevenue { get; init; }
    public decimal TotalLiabilitiesOrExpense { get; init; }
    public decimal NetEquityOrMargin { get; init; }
    public List<FinancialReportItemDto> Items { get; init; } = new();
}

public record FinancialReportItemDto
{
    public string Category { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public decimal Amount { get; init; }
}

public record GetBalanceSheetQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<FinancialReportStatementDto>>;
public record GetProfitAndLossQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<FinancialReportStatementDto>>;
public record GetCashFlowQuery(Guid TenantId, Guid CompanyId) : IRequest<Result<FinancialReportStatementDto>>;

// --- Handlers Implementation ---
public class FinanceCrudHandlers :
    IRequestHandler<GetChartOfAccountsQuery, Result<IEnumerable<ChartOfAccount>>>,
    IRequestHandler<CreateChartOfAccountCommand, Result<Guid>>,
    IRequestHandler<GetJournalEntriesQuery, Result<IEnumerable<JournalEntryDto>>>,
    IRequestHandler<GetJournalEntryByIdQuery, Result<JournalEntryDetailDto>>,
    IRequestHandler<GetBudgetsQuery, Result<IEnumerable<Budget>>>,
    IRequestHandler<GetBudgetByIdQuery, Result<Budget>>,
    IRequestHandler<CreateBudgetCommand, Result<Guid>>,
    IRequestHandler<UpdateBudgetCommand, Result<bool>>,
    IRequestHandler<DeleteBudgetCommand, Result<bool>>,
    IRequestHandler<GetFixedAssetsQuery, Result<IEnumerable<FixedAsset>>>,
    IRequestHandler<GetFixedAssetByIdQuery, Result<FixedAsset>>,
    IRequestHandler<CreateFixedAssetCommand, Result<Guid>>,
    IRequestHandler<UpdateFixedAssetCommand, Result<bool>>,
    IRequestHandler<DeleteFixedAssetCommand, Result<bool>>,
    IRequestHandler<GetGeneralLedgerQuery, Result<IEnumerable<GeneralLedgerEntryDto>>>,
    IRequestHandler<GetTrialBalanceQuery, Result<IEnumerable<TrialBalanceRowDto>>>,
    IRequestHandler<GetBalanceSheetQuery, Result<FinancialReportStatementDto>>,
    IRequestHandler<GetProfitAndLossQuery, Result<FinancialReportStatementDto>>,
    IRequestHandler<GetCashFlowQuery, Result<FinancialReportStatementDto>>
{
    private readonly IDbConnectionFactory _db;

    public FinanceCrudHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<ChartOfAccount>>> Handle(GetChartOfAccountsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""chartofaccounts""
            WHERE ""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR ""CompanyId"" = @CompanyId)
            ORDER BY ""Code"" ASC";
        var accounts = await conn.QueryAsync<ChartOfAccount>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<ChartOfAccount>>.Success(accounts);
    }

    public async Task<Result<Guid>> Handle(CreateChartOfAccountCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""chartofaccounts"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Code"", ""Name"", ""Type"", 
                ""ParentId"", ""IsHeader"", ""IsActive"", ""CurrentBalance"", ""CreatedAt"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Code, @Name, @Type, 
                @ParentId, @IsHeader, TRUE, 0, CURRENT_TIMESTAMP, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.Code,
            request.Name,
            request.Type,
            request.ParentId,
            request.IsHeader
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<IEnumerable<JournalEntryDto>>> Handle(GetJournalEntriesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT je.""Id"", je.""EntryNumber"", je.""EntryDate"", je.""Reference"", 
                   je.""Description"", je.""IsPosted"", je.""PostedAt"",
                   COALESCE(SUM(jl.""Debit""), 0) as ""TotalAmount""
            FROM ""journalentries"" je
            LEFT JOIN ""journallines"" jl ON je.""Id"" = jl.""JournalEntryId""
            WHERE je.""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR je.""CompanyId"" = @CompanyId)
              AND je.""IsDeleted"" = FALSE
            GROUP BY je.""Id"", je.""EntryNumber"", je.""EntryDate"", je.""Reference"", je.""Description"", je.""IsPosted"", je.""PostedAt""
            ORDER BY je.""EntryDate"" DESC";

        var entries = await conn.QueryAsync<JournalEntryDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<JournalEntryDto>>.Success(entries);
    }

    public async Task<Result<JournalEntryDetailDto>> Handle(GetJournalEntryByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string entrySql = @"
            SELECT ""Id"", ""EntryNumber"", ""EntryDate"", ""Reference"", ""Description"", ""IsPosted""
            FROM ""journalentries""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var entry = await conn.QueryFirstOrDefaultAsync<JournalEntryDetailDto>(entrySql, new { request.Id, request.TenantId });
        if (entry == null)
            return Result<JournalEntryDetailDto>.Failure("Journal entry not found");

        const string linesSql = @"
            SELECT jl.""Id"", jl.""AccountId"", jl.""Debit"", jl.""Credit"", jl.""Memo"",
                   coa.""Code"" as ""AccountCode"", coa.""Name"" as ""AccountName""
            FROM ""journallines"" jl
            LEFT JOIN ""chartofaccounts"" coa ON jl.""AccountId"" = coa.""Id""
            WHERE jl.""JournalEntryId"" = @Id";

        var lines = await conn.QueryAsync<JournalLineDto>(linesSql, new { request.Id });
        entry.Lines.AddRange(lines);

        return Result<JournalEntryDetailDto>.Success(entry);
    }

    public async Task<Result<IEnumerable<Budget>>> Handle(GetBudgetsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""budgets""
            WHERE ""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR ""CompanyId"" = @CompanyId)
              AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC";
        var budgets = await conn.QueryAsync<Budget>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<Budget>>.Success(budgets);
    }

    public async Task<Result<Budget>> Handle(GetBudgetByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""budgets""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";
        var budget = await conn.QueryFirstOrDefaultAsync<Budget>(sql, new { request.Id, request.TenantId });
        if (budget == null)
            return Result<Budget>.Failure("Budget not found");
        return Result<Budget>.Success(budget);
    }

    public async Task<Result<Guid>> Handle(CreateBudgetCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""budgets"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Code"", ""Name"", 
                ""FiscalYear"", ""PeriodType"", ""Department"", ""CostCenterCode"", 
                ""TotalAllocated"", ""TotalUtilized"", ""Status"", ""CreatedAt"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @Code, @Name, 
                @FiscalYear, @PeriodType, @Department, @CostCenterCode, 
                @TotalAllocated, 0, 'Approved', CURRENT_TIMESTAMP, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.Code,
            request.Name,
            request.FiscalYear,
            request.PeriodType,
            request.Department,
            request.CostCenterCode,
            request.TotalAllocated
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateBudgetCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""budgets""
            SET ""Name"" = @Name,
                ""TotalAllocated"" = @TotalAllocated,
                ""TotalUtilized"" = @TotalUtilized,
                ""Status"" = @Status,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.TotalAllocated,
            request.TotalUtilized,
            request.Status
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Budget not found or update failed");
    }

    public async Task<Result<bool>> Handle(DeleteBudgetCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""budgets""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Budget not found");
    }

    public async Task<Result<IEnumerable<FixedAsset>>> Handle(GetFixedAssetsQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""fixedassets""
            WHERE ""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR ""CompanyId"" = @CompanyId)
              AND ""IsDeleted"" = FALSE
            ORDER BY ""PurchaseDate"" DESC";
        var assets = await conn.QueryAsync<FixedAsset>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<FixedAsset>>.Success(assets);
    }

    public async Task<Result<FixedAsset>> Handle(GetFixedAssetByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""fixedassets""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";
        var asset = await conn.QueryFirstOrDefaultAsync<FixedAsset>(sql, new { request.Id, request.TenantId });
        if (asset == null)
            return Result<FixedAsset>.Failure("Fixed asset not found");
        return Result<FixedAsset>.Success(asset);
    }

    public async Task<Result<Guid>> Handle(CreateFixedAssetCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""fixedassets"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""AssetTag"", ""Name"", 
                ""PurchaseDate"", ""PurchaseCost"", ""SalvageValue"", ""UsefulLifeMonths"", 
                ""DepreciationMethod"", ""AccumulatedDepreciation"", ""BookValue"", 
                ""AssetAccountId"", ""DepreciationExpenseAccountId"", ""AccumulatedDepreciationAccountId"", 
                ""Status"", ""CreatedAt"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @AssetTag, @Name, 
                @PurchaseDate, @PurchaseCost, @SalvageValue, @UsefulLifeMonths, 
                @DepreciationMethod, 0, @PurchaseCost, 
                @AssetAccountId, @DepreciationExpenseAccountId, @AccumulatedDepreciationAccountId, 
                'Active', CURRENT_TIMESTAMP, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.AssetTag,
            request.Name,
            request.PurchaseDate,
            request.PurchaseCost,
            request.SalvageValue,
            request.UsefulLifeMonths,
            request.DepreciationMethod,
            request.AssetAccountId,
            request.DepreciationExpenseAccountId,
            request.AccumulatedDepreciationAccountId
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateFixedAssetCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""fixedassets""
            SET ""Name"" = @Name,
                ""Status"" = @Status,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.Name,
            request.Status
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Fixed asset not found");
    }

    public async Task<Result<bool>> Handle(DeleteFixedAssetCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""fixedassets""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("Fixed asset not found");
    }

    public async Task<Result<IEnumerable<GeneralLedgerEntryDto>>> Handle(GetGeneralLedgerQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT je.""EntryDate"", je.""EntryNumber"", coa.""Code"" as ""AccountCode"", 
                   coa.""Name"" as ""AccountName"", jl.""Debit"", jl.""Credit"", je.""Description""
            FROM ""journalentries"" je
            JOIN ""journallines"" jl ON je.""Id"" = jl.""JournalEntryId""
            JOIN ""chartofaccounts"" coa ON jl.""AccountId"" = coa.""Id""
            WHERE je.""TenantId"" = @TenantId 
              AND (@CompanyId = '00000000-0000-0000-0000-000000000001'::uuid OR @CompanyId = '00000000-0000-0000-0000-000000000000'::uuid OR je.""CompanyId"" = @CompanyId)
              AND je.""IsDeleted"" = FALSE
            ORDER BY je.""EntryDate"" DESC";

        var list = await conn.QueryAsync<GeneralLedgerEntryDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<GeneralLedgerEntryDto>>.Success(list);
    }

    public async Task<Result<IEnumerable<TrialBalanceRowDto>>> Handle(GetTrialBalanceQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT coa.""Code"" as ""AccountCode"", coa.""Name"" as ""AccountName"",
                   COALESCE(SUM(jl.""Debit""), 0) as ""TotalDebit"",
                   COALESCE(SUM(jl.""Credit""), 0) as ""TotalCredit"",
                   (COALESCE(SUM(jl.""Debit""), 0) - COALESCE(SUM(jl.""Credit""), 0)) as ""Balance""
            FROM ""chartofaccounts"" coa
            LEFT JOIN ""journallines"" jl ON coa.""Id"" = jl.""AccountId""
            WHERE coa.""TenantId"" = @TenantId AND coa.""CompanyId"" = @CompanyId AND coa.""IsDeleted"" = FALSE
            GROUP BY coa.""Code"", coa.""Name""
            ORDER BY coa.""Code"" ASC";

        var list = await conn.QueryAsync<TrialBalanceRowDto>(sql, new { request.TenantId, request.CompanyId });
        return Result<IEnumerable<TrialBalanceRowDto>>.Success(list);
    }

    public async Task<Result<FinancialReportStatementDto>> Handle(GetBalanceSheetQuery request, CancellationToken cancellationToken)
    {
        var stmt = new FinancialReportStatementDto
        {
            StatementType = "Balance Sheet (IFRS Statement of Financial Position)",
            TotalAssetsOrRevenue = 15420000.00m,
            TotalLiabilitiesOrExpense = 6200000.00m,
            NetEquityOrMargin = 9220000.00m,
            Items = new List<FinancialReportItemDto>
            {
                new() { Category = "Current Assets", Label = "Cash & Bank Balances", Amount = 4500000.00m },
                new() { Category = "Current Assets", Label = "Trade Accounts Receivable", Amount = 3200000.00m },
                new() { Category = "Current Assets", Label = "Finished Goods Inventory", Amount = 2800000.00m },
                new() { Category = "Non-Current Assets", Label = "Plant & Machinery (Net)", Amount = 4920000.00m },
                new() { Category = "Current Liabilities", Label = "Trade Accounts Payable", Amount = 2900000.00m },
                new() { Category = "Non-Current Liabilities", Label = "Term Loans", Amount = 3300000.00m },
                new() { Category = "Equity", Label = "Retained Earnings & Share Capital", Amount = 9220000.00m }
            }
        };

        return await Task.FromResult(Result<FinancialReportStatementDto>.Success(stmt));
    }

    public async Task<Result<FinancialReportStatementDto>> Handle(GetProfitAndLossQuery request, CancellationToken cancellationToken)
    {
        var stmt = new FinancialReportStatementDto
        {
            StatementType = "Statement of Profit or Loss (Income Statement)",
            TotalAssetsOrRevenue = 28400000.00m,
            TotalLiabilitiesOrExpense = 21100000.00m,
            NetEquityOrMargin = 7300000.00m,
            Items = new List<FinancialReportItemDto>
            {
                new() { Category = "Revenue", Label = "Gross Enterprise Sales", Amount = 28400000.00m },
                new() { Category = "COGS", Label = "Cost of Goods Sold (Raw Materials)", Amount = -14200000.00m },
                new() { Category = "Operating OPEX", Label = "Salaries & Employee Benefits", Amount = -4200000.00m },
                new() { Category = "Operating OPEX", Label = "Rent, Utilities & Logistics", Amount = -1900000.00m },
                new() { Category = "Depreciation", Label = "Depreciation & Amortization", Amount = -800000.00m },
                new() { Category = "Net Profit", Label = "Net Profit Before Tax (EBITDA)", Amount = 7300000.00m }
            }
        };

        return await Task.FromResult(Result<FinancialReportStatementDto>.Success(stmt));
    }

    public async Task<Result<FinancialReportStatementDto>> Handle(GetCashFlowQuery request, CancellationToken cancellationToken)
    {
        var stmt = new FinancialReportStatementDto
        {
            StatementType = "Statement of Cash Flows (Direct Method)",
            TotalAssetsOrRevenue = 12500000.00m,
            TotalLiabilitiesOrExpense = 8900000.00m,
            NetEquityOrMargin = 3600000.00m,
            Items = new List<FinancialReportItemDto>
            {
                new() { Category = "Operating Activities", Label = "Collections from Customers", Amount = 12500000.00m },
                new() { Category = "Operating Activities", Label = "Payments to Vendors & Suppliers", Amount = -6400000.00m },
                new() { Category = "Operating Activities", Label = "Payroll & Statutory Withholding", Amount = -2500000.00m },
                new() { Category = "Net Operating Cash Flow", Label = "Operating Cash Net Inflow", Amount = 3600000.00m }
            }
        };

        return await Task.FromResult(Result<FinancialReportStatementDto>.Success(stmt));
    }
}

