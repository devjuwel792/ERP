using ERP.Domain.Common;

namespace ERP.Domain.Entities.Sales;

public class SalesOrder : TenantEntity
{
    public Guid CustomerId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public DateTime? DeliveryDate { get; set; }
    public decimal SubTotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Confirmed";
}

public class SalesOrderLine : BaseEntity
{
    public Guid SalesOrderId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal DiscountPercent { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalLineAmount { get; set; }
}

public class DeliveryOrder : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public Guid SalesOrderId { get; set; }
    public string DoNumber { get; set; } = string.Empty;
    public DateTime DispatchDate { get; set; } = DateTime.UtcNow;
    public string? Carrier { get; set; }
    public string? TrackingNumber { get; set; }
    public string Status { get; set; } = "Dispatched";
    public string? ProofOfDeliveryNotes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Guid CreatedBy { get; set; }
}

public class DeliveryOrderLine : BaseEntity
{
    public Guid DeliveryOrderId { get; set; }
    public Guid ProductId { get; set; }
    public int ShippedQuantity { get; set; } = 1;
}
