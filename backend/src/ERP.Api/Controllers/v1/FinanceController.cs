using ERP.Application.Features.Finance.JournalEntries.Commands.CreateJournalEntry;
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

    [HttpPost("journal-entries")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> CreateJournalEntry([FromBody] CreateJournalEntryCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Journal entry created successfully."));
    }

    [HttpPost("assets/depreciate")]
    [Authorize(Roles = "Admin,SuperAdmin,Accountant")]
    public async Task<IActionResult> RunDepreciation([FromBody] ERP.Application.Features.Finance.Assets.RunMonthlyDepreciationCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<ERP.Application.Features.Finance.Assets.DepreciationResultDto>.Fail(result.Error!));
        }

        return Ok(ApiResponse<ERP.Application.Features.Finance.Assets.DepreciationResultDto>.Ok(result.Value, "Monthly depreciation processed and posted to General Ledger."));
    }
}

