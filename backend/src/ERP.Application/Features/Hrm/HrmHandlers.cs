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
