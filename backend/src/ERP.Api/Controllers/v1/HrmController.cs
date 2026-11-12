using ERP.Application.Features.Hrm;
using ERP.Domain.Entities.Hrm;
using ERP.Shared.Models;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.Api.Controllers.v1;

[ApiController]
[Authorize]
[Route("api/v1/[controller]")]
public class HrmController : ControllerBase
{
    private readonly ISender _sender;

    public HrmController(ISender sender)
    {
        _sender = sender;
    }

    [HttpGet("employees")]
    public async Task<IActionResult> GetEmployees([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetEmployeesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<Employee>>.Ok(result.Value));
    }

    [HttpGet("employees/{id:guid}")]
    public async Task<IActionResult> GetEmployeeById(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetEmployeeByIdQuery(targetTenantId, id), cancellationToken);
        if (result.Value == null)
        {
            return NotFound(ApiResponse<Employee?>.Fail("Employee not found."));
        }

        return Ok(ApiResponse<Employee>.Ok(result.Value));
    }

    [HttpPost("employees")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager")]
    public async Task<IActionResult> CreateEmployee([FromBody] CreateEmployeeCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Employee profile registered successfully."));
    }

    [HttpPut("employees/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager")]
    public async Task<IActionResult> UpdateEmployee(Guid id, [FromBody] UpdateEmployeeCommand command, CancellationToken cancellationToken)
    {
        if (id != command.Id)
        {
            return BadRequest(ApiResponse<bool>.Fail("Route ID does not match command ID."));
        }

        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Employee profile updated successfully."));
    }

    [HttpDelete("employees/{id:guid}")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager")]
    public async Task<IActionResult> DeleteEmployee(Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new DeleteEmployeeCommand(targetTenantId, id), cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<bool>.Fail(result.Error!));
        }

        return Ok(ApiResponse<bool>.Ok(result.Value, "Employee profile deleted successfully."));
    }

    [HttpPost("attendance")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager,Employee")]
    public async Task<IActionResult> RecordAttendance([FromBody] RecordAttendanceCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Attendance punch recorded successfully."));
    }

    [HttpPost("payroll/process")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager,Accountant")]
    public async Task<IActionResult> ProcessPayroll([FromBody] ProcessPayrollCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
        {
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));
        }

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Monthly payroll processed and disbursed successfully."));
    }

    [HttpGet("shifts")]
    public async Task<IActionResult> GetShifts([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetShiftsQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<ShiftDto>>.Ok(result.Value));
    }

    [HttpPost("shifts")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager")]
    public async Task<IActionResult> CreateShift([FromBody] CreateShiftCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Shift schedule registered successfully."));
    }

    [HttpPost("attendance/sync")]
    [Authorize(Roles = "Admin,SuperAdmin,HRManager")]
    public async Task<IActionResult> SyncPunches([FromBody] SyncBiometricPunchCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<int>.Fail(result.Error!));

        return Ok(ApiResponse<int>.Ok(result.Value, "Biometric punches synchronized."));
    }

    [HttpGet("leaves")]
    public async Task<IActionResult> GetLeaves([FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetLeavesQuery(targetTenantId), cancellationToken);
        return Ok(ApiResponse<IEnumerable<LeaveRequestDto>>.Ok(result.Value));
    }

    [HttpPost("leaves")]
    [Authorize]
    public async Task<IActionResult> ApplyLeave([FromBody] ApplyLeaveCommand command, CancellationToken cancellationToken)
    {
        var result = await _sender.Send(command, cancellationToken);
        if (result.IsFailure)
            return BadRequest(ApiResponse<Guid>.Fail(result.Error!));

        return Ok(ApiResponse<Guid>.Ok(result.Value, "Leave application submitted."));
    }

    [HttpGet("payslips/{id:guid}")]
    public async Task<IActionResult> GetPayslip([FromRoute] Guid id, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var targetTenantId = tenantId ?? Guid.Parse("00000000-0000-0000-0000-000000000001");
        var result = await _sender.Send(new GetPayslipByIdQuery(id, targetTenantId), cancellationToken);
        if (result.IsFailure)
            return NotFound(ApiResponse<PayslipDto>.Fail(result.Error!));

        return Ok(ApiResponse<PayslipDto>.Ok(result.Value));
    }
}

