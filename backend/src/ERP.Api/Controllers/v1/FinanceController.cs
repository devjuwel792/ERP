using ERP.Application.Features.Finance;
using ERP.Application.Features.Finance.Assets;
using ERP.Application.Features.Finance.JournalEntries.Commands.CreateJournalEntry;
using ERP.Domain.Entities.Finance;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class FinanceController : ControllerBase
{
    private readonly ISender _sender;

    public FinanceController(ISender sender)
    {
        _sender = sender;
    }

    // --- Chart of Accounts ---
    [HttpGet("chart-of-accounts")]
    [HttpGet("coa")]
    public async Task<IActionResult> GetChartOfAccounts([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetChartOfAccountsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<ChartOfAccount>>.Ok(result.Value));
    }

    [HttpPost("chart-of-accounts")]
    [HttpPost("coa")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> CreateChartOfAccount([FromBody] CreateChartOfAccountCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "General ledger account created successfully."));
    }

    // --- Journal Entries ---
    [HttpGet("journal-entries")]
    [HttpGet("journals")]
    public async Task<IActionResult> GetJournalEntries([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetJournalEntriesQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<JournalEntryDto>>.Ok(result.Value));
    }

    [HttpGet("journal-entries/{id}")]
    [HttpGet("journals/{id}")]
    public async Task<IActionResult> GetJournalEntryById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetJournalEntryByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<JournalEntryDetailDto>.Fail(result.Error!));

        return Ok(ApiResponse<JournalEntryDetailDto>.Ok(result.Value));
    }

    [HttpPost("journal-entries")]
    [HttpPost("journals")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> CreateJournalEntry([FromBody] CreateJournalEntryCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Journal entry created successfully."));
    }

    // --- Financial Reports ---
    [HttpGet("reports/general-ledger")]
    public async Task<IActionResult> GetGeneralLedger([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, [FromQuery] DateOnly? fromDate, [FromQuery] DateOnly? toDate, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetGeneralLedgerQuery(targetTenantId, targetCompanyId, fromDate, toDate), cancellationToken);
        return Ok(ApiResponse<IEnumerable<GeneralLedgerEntryDto>>.Ok(result.Value));
    }

    [HttpGet("reports/trial-balance")]
    public async Task<IActionResult> GetTrialBalance([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetTrialBalanceQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<TrialBalanceRowDto>>.Ok(result.Value));
    }

    [HttpGet("reports/balance-sheet")]
    public async Task<IActionResult> GetBalanceSheet([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBalanceSheetQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<FinancialReportStatementDto>.Ok(result.Value));
    }

    [HttpGet("reports/profit-and-loss")]
    public async Task<IActionResult> GetProfitAndLoss([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetProfitAndLossQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<FinancialReportStatementDto>.Ok(result.Value));
    }

    [HttpGet("reports/cash-flow")]
    public async Task<IActionResult> GetCashFlow([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetCashFlowQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<FinancialReportStatementDto>.Ok(result.Value));
    }

    // --- Budgets ---
    [HttpGet("budgets")]
    public async Task<IActionResult> GetBudgets([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBudgetsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<Budget>>.Ok(result.Value));
    }

    [HttpGet("budgets/{id}")]
    public async Task<IActionResult> GetBudgetById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetBudgetByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<Budget>.Fail(result.Error!));

        return Ok(ApiResponse<Budget>.Ok(result.Value));
    }

    [HttpPost("budgets")]
    [Authorize(Roles = "Admin,SuperAdmin,FinanceManager")]
    public async Task<IActionResult> CreateBudget([FromBody] CreateBudgetCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Department budget registered successfully."));
    }

    [HttpPut("budgets/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,FinanceManager")]
    public async Task<IActionResult> UpdateBudget([FromRoute] Guid id, [FromBody] UpdateBudgetRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateBudgetCommand(id, targetTenantId, request.Name, request.TotalAllocated, request.TotalUtilized, request.Status);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Budget updated successfully."));
    }

    [HttpDelete("budgets/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,FinanceManager")]
    public async Task<IActionResult> DeleteBudget([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteBudgetCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Budget removed successfully."));
    }

    // --- Fixed Assets ---
    [HttpGet("fixed-assets")]
    public async Task<IActionResult> GetFixedAssets([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetFixedAssetsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<FixedAsset>>.Ok(result.Value));
    }

    [HttpGet("fixed-assets/{id}")]
    public async Task<IActionResult> GetFixedAssetById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetFixedAssetByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<FixedAsset>.Fail(result.Error!));

        return Ok(ApiResponse<FixedAsset>.Ok(result.Value));
    }

    [HttpPost("fixed-assets")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> CreateFixedAsset([FromBody] CreateFixedAssetCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Fixed asset enrolled in asset register."));
    }

    [HttpPut("fixed-assets/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> UpdateFixedAsset([FromRoute] Guid id, [FromBody] UpdateFixedAssetRequest request, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new UpdateFixedAssetCommand(id, targetTenantId, request.Name, request.Status);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Fixed asset updated successfully."));
    }

    [HttpDelete("fixed-assets/{id}")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> DeleteFixedAsset([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var command = new DeleteFixedAssetCommand(id, targetTenantId);
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "Fixed asset decommissioned/removed successfully."));
    }

    [HttpPost("assets/depreciate")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> RunDepreciation([FromBody] RunMonthlyDepreciationCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<DepreciationResultDto>.Fail(result.Error!));

        return Ok(ApiResponse<DepreciationResultDto>.Ok(result.Value, "Monthly depreciation processed and posted to General Ledger."));
    }
}

public record UpdateBudgetRequest(string Name, decimal TotalAllocated, decimal TotalUtilized, string Status);
public record UpdateFixedAssetRequest(string Name, string Status);
