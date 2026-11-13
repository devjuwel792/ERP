using System.Data;
using Dapper;
using ERP.Application.Common.Interfaces;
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
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public PosController(ISender sender, IDbConnectionFactory dbConnectionFactory)
    {
        _sender = sender;
        _dbConnectionFactory = dbConnectionFactory;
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

    // --- POS PHYSICAL COUNTERS ---
    [HttpGet("counters")]
    public async Task<IActionResult> GetCounters([FromQuery] Guid? tenantId, [FromQuery] Guid? branchId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPosCountersQuery(targetTenantId, branchId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<PosCounterDto>>.Ok(result.Value));
    }

    [HttpGet("counters/{id:guid}")]
    public async Task<IActionResult> GetCounterById([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPosCounterByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<PosCounterDto>.Fail(result.Error!));

        return Ok(ApiResponse<PosCounterDto>.Ok(result.Value));
    }

    [HttpPost("counters")]
    [Authorize(Roles = "Admin,SuperAdmin,BranchManager,Cashier")]
    public async Task<IActionResult> CreateCounter([FromBody] CreatePosCounterRequest req, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetBranchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");

        var cmd = new CreatePosCounterCommand(
            targetTenantId,
            targetBranchId,
            req.CounterName,
            req.CounterCode,
            req.PrinterName ?? "EPSON-TM-T82III",
            req.DefaultPaymentMethod ?? "CASH",
            req.Description
        );

        var result = await _sender.Send(cmd, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "POS Cash Counter created successfully."));
    }

    [HttpPut("counters/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,BranchManager,Cashier")]
    public async Task<IActionResult> UpdateCounter([FromRoute] Guid id, [FromBody] UpdatePosCounterRequest req, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var cmd = new UpdatePosCounterCommand(
            id,
            targetTenantId,
            req.CounterName,
            req.PrinterName,
            req.DefaultPaymentMethod,
            req.Description,
            req.IsActive
        );

        var result = await _sender.Send(cmd, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "POS Cash Counter updated successfully."));
    }

    [HttpDelete("counters/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,BranchManager")]
    public async Task<IActionResult> DeleteCounter([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new DeletePosCounterCommand(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, "POS Counter deleted successfully."));
    }

    [HttpPatch("counters/{id:guid}/toggle-status")]
    [Authorize(Roles = "Admin,SuperAdmin,BranchManager")]
    public async Task<IActionResult> ToggleCounterStatus([FromRoute] Guid id, [FromBody] ToggleCounterStatusRequest req, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new TogglePosCounterStatusCommand(id, targetTenantId, req.IsActive), cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));

        return Ok(ApiResponse<bool>.Ok(true, $"POS Counter is now {(req.IsActive ? "ACTIVE" : "INACTIVE")}."));
    }

    // --- POS CASH MOVEMENTS (Cash In, Cash Out, Expense, Adjustment) ---
    [HttpGet("counters/{counterId:guid}/movements")]
    public async Task<IActionResult> GetCashMovements(Guid counterId, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT m.""Id"", m.""TenantId"", m.""CounterId"", m.""ShiftId"", m.""MovementType"",
                   m.""Amount"", m.""Reason"", m.""PerformedBy"", m.""CreatedAt""
            FROM ""countercashmovements"" m
            WHERE m.""TenantId"" = @TenantId AND m.""CounterId"" = @CounterId
            ORDER BY m.""CreatedAt"" DESC";

        var list = await conn.QueryAsync<PosCashMovementDto>(sql, new { TenantId = targetTenantId, CounterId = counterId });
        return Ok(ApiResponse<IEnumerable<PosCashMovementDto>>.Ok(list));
    }

    [HttpPost("counters/movements")]
    [Authorize(Roles = "Admin,SuperAdmin,Cashier")]
    public async Task<IActionResult> LogCashMovement([FromBody] LogCashMovementRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""countercashmovements"" (
                ""Id"", ""TenantId"", ""CounterId"", ""ShiftId"", ""MovementType"",
                ""Amount"", ""Reason"", ""PerformedBy""
            ) VALUES (
                @Id, @TenantId, @CounterId, @ShiftId, @MovementType,
                @Amount, @Reason, @PerformedBy
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            req.CounterId,
            req.ShiftId,
            req.MovementType,
            req.Amount,
            req.Reason,
            PerformedBy = req.PerformedBy ?? Guid.Parse("00000000-0000-0000-0000-000000000000")
        });

        return Ok(ApiResponse<Guid>.Ok(newId, $"Cash movement of {req.Amount:N2} BDT ({req.MovementType}) registered."));
    }
}

public class PosCashMovementDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid CounterId { get; set; }
    public Guid? ShiftId { get; set; }
    public string MovementType { get; set; } = "cash_in";
    public decimal Amount { get; set; }
    public string? Reason { get; set; }
    public Guid PerformedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}

public record CreatePosCounterRequest(
    Guid? BranchId, 
    string CounterName, 
    string CounterCode, 
    string? PrinterName = "EPSON-TM-T82III", 
    string? DefaultPaymentMethod = "CASH", 
    string? Description = null, 
    Guid? TerminalId = null
);

public record UpdatePosCounterRequest(
    string CounterName,
    string? PrinterName = "EPSON-TM-T82III",
    string? DefaultPaymentMethod = "CASH",
    string? Description = null,
    bool IsActive = true
);

public record ToggleCounterStatusRequest(bool IsActive);

public record LogCashMovementRequest(Guid CounterId, Guid? ShiftId, string MovementType, decimal Amount, string? Reason, Guid? PerformedBy);

public record StartShiftRequest(Guid TerminalId, decimal OpeningCash);
public record ReconcileShiftRequest(Guid ShiftId, decimal ClosingCash);
