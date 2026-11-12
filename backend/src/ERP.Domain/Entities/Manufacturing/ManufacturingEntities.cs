using ERP.Domain.Common;

namespace ERP.Domain.Entities.Manufacturing;

public class BillOfMaterial : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid ProductId { get; set; }
    public string BomCode { get; set; } = string.Empty;
    public string Version { get; set; } = "1.0";
    public int BatchSize { get; set; } = 1;
    public decimal TotalCost { get; set; }
    public bool IsActive { get; set; } = true;
}

public class BomItem : BaseEntity
{
    public Guid BomId { get; set; }
    public Guid ComponentProductId { get; set; }
    public decimal Quantity { get; set; } = 1.0000m;
    public decimal UnitCost { get; set; }
    public decimal ScrapPercentage { get; set; }
}

public class WorkOrder : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public Guid BomId { get; set; }
    public Guid TargetProductId { get; set; }
    public int TargetQuantity { get; set; } = 100;
    public int CompletedQuantity { get; set; }
    public int ScrapQuantity { get; set; }
    public DateTime StartDate { get; set; } = DateTime.UtcNow;
    public DateTime DueDate { get; set; }
    public string Status { get; set; } = "InProduction"; // Released, InProduction, Completed, Closed
}

public class QualityInspection : BaseEntity
{
    public Guid TenantId { get; set; }
    public string InspectionNumber { get; set; } = string.Empty;
    public string Type { get; set; } = "IncomingGRN"; // IncomingGRN, InProcess, FinalFinished
    public Guid ProductId { get; set; }
    public int SampleSize { get; set; } = 10;
    public int PassedQuantity { get; set; } = 10;
    public int FailedQuantity { get; set; }
    public string Status { get; set; } = "Passed"; // Passed, Conditional, Rejected
    public string Inspector { get; set; } = string.Empty;
    public DateTime InspectedAt { get; set; } = DateTime.UtcNow;
    public string? Remarks { get; set; }
}

public class MaintenanceOrder : BaseEntity
{
    public Guid TenantId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string MachineCode { get; set; } = string.Empty;
    public string MachineName { get; set; } = string.Empty;
    public string Type { get; set; } = "Preventive"; // Preventive, Breakdown, Calibration
    public DateOnly ScheduledDate { get; set; }
    public DateOnly? CompletedDate { get; set; }
    public string Technician { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public decimal DowntimeHours { get; set; }
    public string Status { get; set; } = "Completed"; // Scheduled, InProgress, Completed
}

