using ERP.Domain.Common;

namespace ERP.Domain.Entities.Logistics;

public class FleetVehicle : BaseEntity
{
    public Guid TenantId { get; set; }
    public string RegistrationNumber { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public decimal CapacityTons { get; set; } = 5.0m;
    public string DriverName { get; set; } = string.Empty;
    public string? DriverPhone { get; set; }
    public string FuelType { get; set; } = "Diesel";
    public string Status { get; set; } = "Available"; // Available, OnTrip, Maintenance
}

public class Consignment : BaseEntity
{
    public Guid TenantId { get; set; }
    public string TrackingCode { get; set; } = string.Empty;
    public Guid? SalesOrderId { get; set; }
    public Guid? VehicleId { get; set; }
    public string CarrierName { get; set; } = "Enterprise In-House Fleet";
    public string DestinationCity { get; set; } = string.Empty;
    public string Status { get; set; } = "InTransit"; // Dispatched, InTransit, Delivered
    public DateTime DispatchedAt { get; set; } = DateTime.UtcNow;
    public DateTime? DeliveredAt { get; set; }
}

public class ItAsset : BaseEntity
{
    public Guid TenantId { get; set; }
    public string AssetTag { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Laptop"; // Laptop, Server, Networking, License
    public string? SerialNumber { get; set; }
    public Guid? AssignedEmployeeId { get; set; }
    public DateOnly PurchaseDate { get; set; }
    public DateOnly? WarrantyExpiry { get; set; }
    public string Status { get; set; } = "Assigned"; // InStock, Assigned, InRepair, Retired
}

