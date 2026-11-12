using ERP.Domain.Common;

namespace ERP.Domain.Entities.Purchasing;

public class PurchaseOrder : TenantEntity
{
    public Guid SupplierId { get; set; }
    public string PoNumber { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public DateTime? ExpectedDeliveryDate { get; set; }
    public decimal SubTotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Approved";
}

public class PurchaseOrderLine : BaseEntity
{
    public Guid PurchaseOrderId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal TotalLineAmount { get; set; }
    public int ReceivedQuantity { get; set; }
}

public class PurchaseRequisition : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string PrNumber { get; set; } = string.Empty;
    public string Department { get; set; } = string.Empty;
    public DateOnly RequiredDate { get; set; }
    public string Status { get; set; } = "Approved"; // Draft, Submitted, Approved, Rejected
    public decimal TotalEstimatedCost { get; set; }
    public string? Notes { get; set; }
}

public class PurchaseRequisitionLine : BaseEntity
{
    public Guid PurchaseRequisitionId { get; set; }
    public Guid ProductId { get; set; }
    public int Quantity { get; set; } = 1;
    public decimal EstimatedUnitPrice { get; set; }
    public decimal EstimatedTotalAmount { get; set; }
}

public class GoodsReceivedNote : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public Guid PurchaseOrderId { get; set; }
    public string GrnNumber { get; set; } = string.Empty;
    public string? ChallanNumber { get; set; }
    public DateTime ReceivedDate { get; set; } = DateTime.UtcNow;
    public Guid WarehouseId { get; set; }
    public Guid ReceivedBy { get; set; }
    public string Status { get; set; } = "Received"; // Received, Inspected, Accepted, Rejected
}

public class GoodsReceivedNoteLine : BaseEntity
{
    public Guid GoodsReceivedNoteId { get; set; }
    public Guid ProductId { get; set; }
    public int ReceivedQuantity { get; set; }
    public int AcceptedQuantity { get; set; }
    public int RejectedQuantity { get; set; }
    public string? Remarks { get; set; }
}
