using ERP.Domain.Common;

namespace ERP.Domain.Entities.Pos;

public class PosTerminal : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string TerminalCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

public class PosSale : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public Guid TerminalId { get; set; }
    public string ReceiptNumber { get; set; } = string.Empty;
    public DateTime SaleDate { get; set; } = DateTime.UtcNow;
    public decimal SubTotal { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal ChangeAmount { get; set; }
    public string PaymentMethod { get; set; } = "Cash";
}

public class PosCounter : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid BranchId { get; set; }
    public string CounterName { get; set; } = string.Empty;
    public string CounterCode { get; set; } = string.Empty;
    public Guid? TerminalId { get; set; }
    public string PrinterName { get; set; } = "EPSON-TM-T82III";
    public string DefaultPaymentMethod { get; set; } = "CASH";
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public class CounterCashMovement : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CounterId { get; set; }
    public Guid? ShiftId { get; set; }
    public string MovementType { get; set; } = string.Empty; // cash_in, cash_out, expense, adjustment
    public decimal Amount { get; set; }
    public string? Reason { get; set; }
    public Guid PerformedBy { get; set; }
}


