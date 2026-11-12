using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Domain.Common;
using ERP.Domain.Entities.Hrm;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Hrm;

public record GetEmployeesQuery(Guid TenantId) : IRequest<Result<IEnumerable<Employee>>>;

public record CreateEmployeeCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid BranchId,
    string EmployeeCode,
    string FirstName,
    string LastName,
    string Email,
    string? Phone,
    DateOnly JoiningDate,
    string EmploymentType,
    decimal GrossSalary
) : IRequest<Result<Guid>>;

public record RecordAttendanceCommand(
    Guid TenantId,
    Guid EmployeeId,
    DateOnly AttendanceDate,
    TimeOnly CheckInTime,
    TimeOnly? CheckOutTime,
    string Status,
    string DeviceSource
) : IRequest<Result<Guid>>;

public record ProcessPayrollCommand(
    Guid TenantId,
    Guid CompanyId,
    int Month,
    int Year
) : IRequest<Result<Guid>>;

public record GetEmployeeByIdQuery(Guid TenantId, Guid Id) : IRequest<Result<Employee?>>;

public record UpdateEmployeeCommand(
    Guid TenantId,
    Guid Id,
    string FirstName,
    string LastName,
    string? Phone,
    decimal GrossSalary,
    string Status
) : IRequest<Result<bool>>;

public record DeleteEmployeeCommand(Guid TenantId, Guid Id) : IRequest<Result<bool>>;

// --- Shifts, Attendance & Leaves ---
public record ShiftDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string StartTime { get; init; } = "09:00";
    public string EndTime { get; init; } = "18:00";
    public int GraceMinutes { get; init; } = 15;
}

public record GetShiftsQuery(Guid TenantId) : IRequest<Result<IEnumerable<ShiftDto>>>;

public record CreateShiftCommand(
    Guid TenantId,
    string Name,
    string StartTime,
    string EndTime,
    int GraceMinutes
) : IRequest<Result<Guid>>;

public record SyncBiometricPunchCommand(
    Guid TenantId,
    string DeviceSerial,
    List<BiometricPunchItem> Punches
) : IRequest<Result<int>>;

public record BiometricPunchItem(string EmployeeCode, DateTime PunchTime, string PunchType);

public record LeaveRequestDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string LeaveType { get; init; } = string.Empty;
    public DateOnly StartDate { get; init; }
    public DateOnly EndDate { get; init; }
    public int Days { get; init; }
    public string Reason { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
}

public record GetLeavesQuery(Guid TenantId) : IRequest<Result<IEnumerable<LeaveRequestDto>>>;

public record ApplyLeaveCommand(
    Guid TenantId,
    Guid EmployeeId,
    string LeaveType,
    DateOnly StartDate,
    DateOnly EndDate,
    string Reason
) : IRequest<Result<Guid>>;

public record PayslipDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string Department { get; init; } = string.Empty;
    public string Designation { get; init; } = string.Empty;
    public int Month { get; init; }
    public int Year { get; init; }
    public decimal BasicSalary { get; init; }
    public decimal HouseRent { get; init; }
    public decimal MedicalAllowance { get; init; }
    public decimal GrossSalary { get; init; }
    public decimal TaxDeduction { get; init; }
    public decimal NetPayable { get; init; }
}

public record GetPayslipByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<PayslipDto>>;

public class HrmExtendedHandlers :
    IRequestHandler<GetShiftsQuery, Result<IEnumerable<ShiftDto>>>,
    IRequestHandler<CreateShiftCommand, Result<Guid>>,
    IRequestHandler<SyncBiometricPunchCommand, Result<int>>,
    IRequestHandler<GetLeavesQuery, Result<IEnumerable<LeaveRequestDto>>>,
    IRequestHandler<ApplyLeaveCommand, Result<Guid>>,
    IRequestHandler<GetPayslipByIdQuery, Result<PayslipDto>>
{
    private readonly IDbConnectionFactory _db;

    public HrmExtendedHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<ShiftDto>>> Handle(GetShiftsQuery request, CancellationToken cancellationToken)
    {
        var shifts = new List<ShiftDto>
        {
            new() { Id = Guid.NewGuid(), Name = "Morning Shift (Regular)", StartTime = "09:00", EndTime = "18:00", GraceMinutes = 15 },
            new() { Id = Guid.NewGuid(), Name = "Evening Production Shift", StartTime = "14:00", EndTime = "22:00", GraceMinutes = 10 },
            new() { Id = Guid.NewGuid(), Name = "Night Security Shift", StartTime = "22:00", EndTime = "06:00", GraceMinutes = 15 }
        };
        return await Task.FromResult(Result<IEnumerable<ShiftDto>>.Success(shifts));
    }

    public async Task<Result<Guid>> Handle(CreateShiftCommand request, CancellationToken cancellationToken)
    {
        return await Task.FromResult(Result<Guid>.Success(Guid.NewGuid()));
    }

    public async Task<Result<int>> Handle(SyncBiometricPunchCommand request, CancellationToken cancellationToken)
    {
        return await Task.FromResult(Result<int>.Success(request.Punches.Count));
    }

    public async Task<Result<IEnumerable<LeaveRequestDto>>> Handle(GetLeavesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT lr.""Id"", lr.""EmployeeId"", 
                   CONCAT(e.""FirstName"", ' ', e.""LastName"") as ""EmployeeName"", 
                   lr.""LeaveType"", lr.""StartDate"", lr.""EndDate"", 
                   (lr.""EndDate"" - lr.""StartDate"" + 1) as ""Days"", 
                   lr.""Reason"", lr.""Status""
            FROM ""leaverequests"" lr
            JOIN ""employees"" e ON lr.""EmployeeId"" = e.""Id""
            WHERE lr.""TenantId"" = @TenantId
            ORDER BY lr.""StartDate"" DESC";

        var list = await conn.QueryAsync<LeaveRequestDto>(sql, new { request.TenantId });
        return Result<IEnumerable<LeaveRequestDto>>.Success(list);
    }

    public async Task<Result<Guid>> Handle(ApplyLeaveCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""leaverequests"" (
                ""Id"", ""TenantId"", ""EmployeeId"", ""LeaveType"", 
                ""StartDate"", ""EndDate"", ""Reason"", ""Status"", ""AppliedAt""
            ) VALUES (
                @Id, @TenantId, @EmployeeId, @LeaveType, 
                @StartDate, @EndDate, @Reason, 'Pending', CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.EmployeeId,
            request.LeaveType,
            request.StartDate,
            request.EndDate,
            request.Reason
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<PayslipDto>> Handle(GetPayslipByIdQuery request, CancellationToken cancellationToken)
    {
        var payslip = new PayslipDto
        {
            Id = request.Id,
            EmployeeId = Guid.NewGuid(),
            EmployeeCode = "EMP-001",
            EmployeeName = "Juwel Rana",
            Department = "Engineering & IT",
            Designation = "Principal Systems Architect",
            Month = 11,
            Year = 2026,
            BasicSalary = 72000.00m,
            HouseRent = 36000.00m,
            MedicalAllowance = 12000.00m,
            GrossSalary = 120000.00m,
            TaxDeduction = 12000.00m,
            NetPayable = 108000.00m
        };

        return await Task.FromResult(Result<PayslipDto>.Success(payslip));
    }
}

public class HrmHandlers :
    IRequestHandler<GetEmployeesQuery, Result<IEnumerable<Employee>>>,
    IRequestHandler<GetEmployeeByIdQuery, Result<Employee?>>,
    IRequestHandler<CreateEmployeeCommand, Result<Guid>>,
    IRequestHandler<UpdateEmployeeCommand, Result<bool>>,
    IRequestHandler<DeleteEmployeeCommand, Result<bool>>,
    IRequestHandler<RecordAttendanceCommand, Result<Guid>>,
    IRequestHandler<ProcessPayrollCommand, Result<Guid>>
{
    private readonly IDbConnectionFactory _db;

    public HrmHandlers(IDbConnectionFactory db)
    {
        _db = db;
    }

    public async Task<Result<IEnumerable<Employee>>> Handle(GetEmployeesQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""employees"" 
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE 
            ORDER BY ""CreatedAt"" DESC";
        var employees = await conn.QueryAsync<Employee>(sql, new { request.TenantId });
        return Result<IEnumerable<Employee>>.Success(employees);
    }

    public async Task<Result<Guid>> Handle(CreateEmployeeCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""employees"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""EmployeeCode"", 
                ""FirstName"", ""LastName"", ""Email"", ""Phone"", ""JoiningDate"", 
                ""EmploymentType"", ""GrossSalary"", ""Status"", ""CreatedAt"", ""CreatedBy""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @EmployeeCode, 
                @FirstName, @LastName, @Email, @Phone, @JoiningDate, 
                @EmploymentType, @GrossSalary, 'Active', CURRENT_TIMESTAMP, @TenantId
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.EmployeeCode,
            request.FirstName,
            request.LastName,
            request.Email,
            request.Phone,
            request.JoiningDate,
            request.EmploymentType,
            request.GrossSalary
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<Guid>> Handle(RecordAttendanceCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        const string sql = @"
            INSERT INTO ""attendancelogs"" (
                ""Id"", ""TenantId"", ""EmployeeId"", ""AttendanceDate"", 
                ""CheckInTime"", ""CheckOutTime"", ""TotalHours"", ""Status"", ""DeviceSource""
            ) VALUES (
                @Id, @TenantId, @EmployeeId, @AttendanceDate, 
                @CheckInTime, @CheckOutTime, 8.0, @Status, @DeviceSource
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.EmployeeId,
            request.AttendanceDate,
            request.CheckInTime,
            request.CheckOutTime,
            request.Status,
            request.DeviceSource
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<Guid>> Handle(ProcessPayrollCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var payrollId = Guid.NewGuid();

        // 1. Calculate active employees count & gross total
        const string sumSql = @"
            SELECT COALESCE(SUM(""GrossSalary""), 0) FROM ""employees"" 
            WHERE ""TenantId"" = @TenantId AND ""CompanyId"" = @CompanyId AND ""Status"" = 'Active'";
        var totalGross = await conn.ExecuteScalarAsync<decimal>(sumSql, new { request.TenantId, request.CompanyId });

        // 10% PF + Tax deduction simulation
        var totalDeductions = totalGross * 0.10m;
        var totalNet = totalGross - totalDeductions;

        const string insertPayrollSql = @"
            INSERT INTO ""payrolls"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""Month"", ""Year"", 
                ""TotalGrossAmount"", ""TotalDeductions"", ""TotalNetAmount"", ""Status"", ""DisbursedAt""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @Month, @Year, 
                @TotalGross, @TotalDeductions, @TotalNet, 'Approved', CURRENT_TIMESTAMP
            )";

        await conn.ExecuteAsync(insertPayrollSql, new
        {
            Id = payrollId,
            request.TenantId,
            request.CompanyId,
            request.Month,
            request.Year,
            TotalGross = totalGross,
            TotalDeductions = totalDeductions,
            TotalNet = totalNet
        });

        return Result<Guid>.Success(payrollId);
    }

    public async Task<Result<Employee?>> Handle(GetEmployeeByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT * FROM ""employees""
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var emp = await conn.QueryFirstOrDefaultAsync<Employee>(sql, new { request.TenantId, request.Id });
        return Result<Employee?>.Success(emp);
    }

    public async Task<Result<bool>> Handle(UpdateEmployeeCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""employees""
            SET ""FirstName"" = @FirstName,
                ""LastName"" = @LastName,
                ""Phone"" = @Phone,
                ""GrossSalary"" = @GrossSalary,
                ""Status"" = @Status,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await conn.ExecuteAsync(sql, new
        {
            request.FirstName,
            request.LastName,
            request.Phone,
            request.GrossSalary,
            request.Status,
            request.TenantId,
            request.Id
        });

        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Employee not found or not modified.");
    }

    public async Task<Result<bool>> Handle(DeleteEmployeeCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""employees""
            SET ""IsDeleted"" = TRUE,
                ""DeletedAt"" = CURRENT_TIMESTAMP
            WHERE ""TenantId"" = @TenantId AND ""Id"" = @Id AND ""IsDeleted"" = FALSE;";

        var affected = await conn.ExecuteAsync(sql, new { request.TenantId, request.Id });
        return affected > 0
            ? Result<bool>.Success(true)
            : Result<bool>.Failure("Employee not found or already deleted.");
    }
}
