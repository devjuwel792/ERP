using ERP.Domain.Common;

namespace ERP.Domain.Entities.Hrm;

public class Department : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? ManagerName { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Designation : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Grade { get; set; } = "L1";
    public decimal BaseSalary { get; set; }
}

public class Employee : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public Guid? DepartmentId { get; set; }
    public Guid? DesignationId { get; set; }
    public string EmployeeCode { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public DateOnly JoiningDate { get; set; }
    public string EmploymentType { get; set; } = "Permanent"; // Permanent, Contract, Probation
    public decimal GrossSalary { get; set; }
    public string Status { get; set; } = "Active"; // Active, OnLeave, Resigned, Terminated
}

public class AttendanceLog : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid EmployeeId { get; set; }
    public DateOnly AttendanceDate { get; set; }
    public TimeOnly? CheckInTime { get; set; }
    public TimeOnly? CheckOutTime { get; set; }
    public decimal TotalHours { get; set; } = 8.00m;
    public string Status { get; set; } = "Present"; // Present, Late, HalfDay, Absent
    public string DeviceSource { get; set; } = "Biometric"; // Biometric, MobileGPS, Web
}

public class LeaveRequest : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid EmployeeId { get; set; }
    public string LeaveType { get; set; } = "Annual"; // Annual, Casual, Sick, Maternity
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public int TotalDays { get; set; } = 1;
    public string? Reason { get; set; }
    public string Status { get; set; } = "Approved"; // Pending, Approved, Rejected
    public Guid? ApprovedBy { get; set; }
}

public class Payroll : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public int Month { get; set; }
    public int Year { get; set; }
    public decimal TotalGrossAmount { get; set; }
    public decimal TotalDeductions { get; set; }
    public decimal TotalNetAmount { get; set; }
    public string Status { get; set; } = "Approved"; // Draft, Approved, Disbursed
    public DateTime? DisbursedAt { get; set; }
}

public class PayrollItem : BaseEntity
{
    public Guid PayrollId { get; set; }
    public Guid EmployeeId { get; set; }
    public decimal BasicSalary { get; set; }
    public decimal HouseRent { get; set; }
    public decimal MedicalAllowance { get; set; }
    public decimal SpecialAllowance { get; set; }
    public decimal TaxDeduction { get; set; }
    public decimal ProvidentFund { get; set; }
    public decimal NetSalary { get; set; }
}

public class PerformanceReview : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid EmployeeId { get; set; }
    public string ReviewPeriod { get; set; } = "2026-Q1";
    public decimal KpiScore { get; set; } = 85.00m;
    public string Rating { get; set; } = "Exceeds Expectations";
    public string? Feedback { get; set; }
    public string Status { get; set; } = "Completed";
}

public class TrainingCourse : BaseEntity
{
    public Guid TenantId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "Technical";
    public int DurationHours { get; set; } = 16;
    public string? Instructor { get; set; }
    public string Status { get; set; } = "Active";
}

