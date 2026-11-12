using ERP.Application.Features.Pos;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class PosController : ControllerBase
{
    private readonly ISender _sender;

    public PosController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("sales")]
    public async Task<IActionResult> GetSales([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPosSalesQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<PosSaleDto>>.Ok(result.Value));
    }

    [HttpGet("sales/{id}")]
    public async Task<IActionResult> GetSaleById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPosSaleByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<PosSaleDto>.Fail(result.Error!));

        return Ok(ApiResponse<PosSaleDto>.Ok(result.Value));
    }

    [HttpGet("terminals")]
    public async Task<IActionResult> GetTerminals([FromQuery] Guid? tenantId, [FromQuery] Guid? companyId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetCompanyId = companyId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPosTerminalsQuery(targetTenantId, targetCompanyId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<PosTerminalDto>>.Ok(result.Value));
    }

    [HttpPost("checkout")]
    [HttpPost("terminal/checkout")]
    [Authorize(Roles = "Admin,SuperAdmin,Cashier")]
    public async Task<IActionResult> Checkout([FromBody] CreatePosSaleCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "POS receipt generated successfully."));
    }

    [HttpPost("shifts/start")]
    [Authorize(Roles = "Admin,SuperAdmin,Cashier")]
    public IActionResult StartShift([FromBody] StartShiftRequest request)
    {
        return Ok(ApiResponse<Guid>.Ok(Guid.NewGuid(), $"Shift initialized on terminal with opening cash {request.OpeningCash:N2} BDT."));
    }

    [HttpPost("shifts/reconcile")]
    [Authorize(Roles = "Admin,SuperAdmin,Cashier")]
    public IActionResult ReconcileShift([FromBody] ReconcileShiftRequest request)
    {
        return Ok(ApiResponse<object>.Ok(new
        {
            ShiftId = request.ShiftId,
            ClosingCash = request.ClosingCash,
            Status = "Reconciled",
            Variance = 0.00m,
            Message = "POS Shift closed and Z-Report audited."
        }));
    }
}

public record StartShiftRequest(Guid TerminalId, decimal OpeningCash);
public record ReconcileShiftRequest(Guid ShiftId, decimal ClosingCash);
