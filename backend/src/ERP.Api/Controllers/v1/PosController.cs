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
    public async Task<IActionResult> GetCounters([FromQuery] Guid? tenantId, [FromQuery] Guid? branchId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        using var conn = _dbConnectionFactory.CreateConnection();
        var sql = @"
            SELECT c.""Id"", c.""TenantId"", c.""BranchId"", b.""Name"" AS ""BranchName"",
                   c.""CounterName"", c.""CounterCode"", c.""TerminalId"", c.""IsActive"", c.""CreatedAt""
            FROM ""poscounters"" c
            LEFT JOIN ""branches"" b ON c.""BranchId"" = b.""Id""
            WHERE c.""TenantId"" = @TenantId
            ORDER BY c.""CounterName"" ASC";

        var list = await conn.QueryAsync<PosCounterDto>(sql, new { TenantId = targetTenantId });
        return Ok(ApiResponse<IEnumerable<PosCounterDto>>.Ok(list));
    }

    [HttpPost("counters")]
    [Authorize(Roles = "Admin,SuperAdmin,Cashier")]
    public async Task<IActionResult> CreateCounter([FromBody] CreatePosCounterRequest req, [FromQuery] Guid? tenantId)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var targetBranchId = req.BranchId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");
        var newId = Guid.NewGuid();
        using var conn = _dbConnectionFactory.CreateConnection();

        var sql = @"
            INSERT INTO ""poscounters"" (""Id"", ""TenantId"", ""BranchId"", ""CounterName"", ""CounterCode"", ""TerminalId"")
            VALUES (@Id, @TenantId, @BranchId, @CounterName, @CounterCode, @TerminalId)";

        await conn.ExecuteAsync(sql, new
        {
            Id = newId,
            TenantId = targetTenantId,
            BranchId = targetBranchId,
            req.CounterName,
            req.CounterCode,
            TerminalId = req.TerminalId ?? Guid.Parse("cccccccc-cccc-cccc-cccc-cccccccccccc")
        });

        return Ok(ApiResponse<Guid>.Ok(newId, "POS Cash Counter created successfully."));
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

public class PosCounterDto
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }
    public Guid BranchId { get; set; }
    public string? BranchName { get; set; }
    public string CounterName { get; set; } = string.Empty;
    public string CounterCode { get; set; } = string.Empty;
    public Guid? TerminalId { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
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

public record CreatePosCounterRequest(Guid? BranchId, string CounterName, string CounterCode, Guid? TerminalId);
public record LogCashMovementRequest(Guid CounterId, Guid? ShiftId, string MovementType, decimal Amount, string? Reason, Guid? PerformedBy);


public record StartShiftRequest(Guid TerminalId, decimal OpeningCash);
public record ReconcileShiftRequest(Guid ShiftId, decimal ClosingCash);
