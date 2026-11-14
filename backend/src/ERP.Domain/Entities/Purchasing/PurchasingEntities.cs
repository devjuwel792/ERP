using ERP.Domain.Common;

namespace ERP.Domain.Entities.Purchasing;

#region 1. Supplier Management Entities

public class Supplier : TenantEntity
{
    public string SupplierCode { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string SupplierType { get; set; } = "Manufacturer"; // Manufacturer, Wholesaler, Distributor, Importer, ServiceProvider
    public string? ContactPerson { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? AlternativePhone { get; set; }
    public string? Website { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? Country { get; set; } = "Bangladesh";
    public string? TaxIdentificationNumber { get; set; }
    public string? VATRegistrationNumber { get; set; }
    public string? RegistrationNumber { get; set; }
    public Guid? PaymentTermsId { get; set; }
    public decimal CreditLimit { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public string? BankName { get; set; }
    public string? BankAccountName { get; set; }
    public string? BankAccountNumber { get; set; }
    public string? BankBranch { get; set; }
    public string Status { get; set; } = "Active"; // Active, Inactive, Blacklisted, UnderReview
    public bool IsVerified { get; set; } = true;
}

public class SupplierCategory : BaseEntity
{
    public Guid TenantId { get; set; }
    public string CategoryCode { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public class SupplierDocument : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid SupplierId { get; set; }
    public string DocumentType { get; set; } = "TradeLicense"; // TradeLicense, TaxCertificate, VATRegistration, BankSolvency, QualityCertificate
    public string FileName { get; set; } = string.Empty;
    public string FilePath { get; set; } = string.Empty;
    public DateTime? ExpiryDate { get; set; }
    public string VerificationStatus { get; set; } = "Verified";
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}

public class SupplierEvaluation : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid SupplierId { get; set; }
    public string? EvaluationPeriod { get; set; }
    public DateTime EvaluationDate { get; set; } = DateTime.UtcNow;
    public decimal QualityScore { get; set; } // 0 - 100
    public decimal PriceScore { get; set; } // 0 - 100
    public decimal DeliveryScore { get; set; } // 0 - 100
    public decimal ServiceScore { get; set; } // 0 - 100
    public decimal TotalScore { get; set; } // 0 - 100
    public Guid? EvaluatedBy { get; set; }
    public string? EvaluatorName { get; set; }
    public string? Remarks { get; set; }
    public string Status { get; set; } = "Active";
}

#endregion

#region 2. Purchase Requisition Entities

public class PurchaseRequisition : AuditableEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public Guid? DepartmentId { get; set; }
    public string Department { get; set; } = string.Empty;
    public Guid? RequesterId { get; set; }
    public Guid? CostCenterId { get; set; }
    public Guid? ProjectId { get; set; }
    public Guid? WarehouseId { get; set; }
    public string PrNumber { get; set; } = string.Empty;
    public DateTime RequisitionDate { get; set; } = DateTime.UtcNow;
    public DateOnly RequiredDate { get; set; }
    public string Priority { get; set; } = "Normal"; // Low, Normal, High, Urgent
    public string Purpose { get; set; } = string.Empty;
    public string? Remarks { get; set; }
    public string? Notes { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public decimal Subtotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal VATAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal OtherCharges { get; set; }
    public decimal GrandTotal { get; set; }
    public decimal TotalEstimatedCost { get; set; }
    public int TotalQty { get; set; }
    public string Status { get; set; } = "Pending"; // Draft, Submitted, Pending, Approved, Rejected, ConvertedToRFQ, ConvertedToPO, Cancelled
    public Guid? ApprovalRequestId { get; set; }
    public string? RequestType { get; set; } = "Employee";
    public string? RequestedEntityName { get; set; }
    public string? BuyerName { get; set; }
    public string? BuyerOffice { get; set; }
    public string? Method { get; set; } = "Purchase Order Method";
    public decimal Budget { get; set; }
    public string? Office { get; set; }
    public string? Section { get; set; }
    public string? InventoryType { get; set; } = "Inventory Item";
    public Guid? RequestedBy { get; set; }
}

public class PurchaseRequisitionItem : BaseEntity
{
    public Guid PurchaseRequisitionId { get; set; }
    public Guid ProductId { get; set; }
    public string? ItemCode { get; set; }
    public string? Description { get; set; }
    public decimal Quantity { get; set; } = 1;
    public Guid? UnitId { get; set; }
    public decimal EstimatedUnitPrice { get; set; }
    public decimal Discount { get; set; }
    public decimal VAT { get; set; }
    public decimal Tax { get; set; }
    public decimal EstimatedTotal { get; set; }
    public decimal AvailableStockSnapshot { get; set; }
    public decimal FulfilledQuantity { get; set; }
    public string? Remarks { get; set; }
    public decimal Rate { get; set; }
    public decimal CurrentStock { get; set; }
    public decimal Shortage { get; set; }
    public string? Notes { get; set; }
}

public class PurchaseRequisitionAttachment : BaseEntity
{
    public Guid RequisitionId { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FilePath { get; set; } = string.Empty;
    public string? FileType { get; set; }
    public Guid UploadedBy { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}

public class PurchaseRequisitionHistory : BaseEntity
{
    public Guid RequisitionId { get; set; }
    public string Action { get; set; } = string.Empty; // Created, Submitted, Reviewed, Approved, Rejected, Cancelled
    public string? PreviousStatus { get; set; }
    public string? NewStatus { get; set; }
    public Guid UserId { get; set; }
    public string? Comments { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

#endregion

#region 3. Request For Quotation (RFQ) Entities

public class RequestForQuotation : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string RfqNumber { get; set; } = string.Empty;
    public string RfqCode { get; set; } = string.Empty;
    public Guid? RequisitionId { get; set; }
    public string RfqType { get; set; } = "Open Method"; // Open Method, Close Method
    public DateTime RfqDate { get; set; } = DateTime.UtcNow;
    public DateTime? SubmissionDeadline { get; set; }
    public DateTime? ExpectedDate { get; set; }
    public DateTime? TenderOpenDateTime { get; set; }
    public DateTime? SubmissionDateTime { get; set; }
    public DateTime? RequiredDeliveryDate { get; set; }
    public string? DeliveryLocation { get; set; }
    public string? ShippingAddress { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public string Currency { get; set; } = "BDT";
    public string? PaymentTerms { get; set; }
    public string? DeliveryTerms { get; set; }
    public string Urgency { get; set; } = "Normal";
    public int MinimumSupplier { get; set; } = 3;
    public string? Purpose { get; set; }
    public string? TermsAndConditions { get; set; }
    public string? AcceptanceCriteria { get; set; }
    public string Status { get; set; } = "Approved"; // Draft, Published, Open, Closed, Cancelled
    public string? Office { get; set; }
    public string? ItemType { get; set; } = "Inventory Item";
    public Guid? CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class RFQSupplier : BaseEntity
{
    public Guid RfqId { get; set; }
    public Guid SupplierId { get; set; }
    public DateTime InvitationDate { get; set; } = DateTime.UtcNow;
    public DateTime? ResponseDate { get; set; }
    public string ResponseStatus { get; set; } = "Invited"; // Invited, Submitted, Declined, Awaiting
    public string? Remarks { get; set; }
}

public class RFQItem : BaseEntity
{
    public Guid RfqId { get; set; }
    public Guid ProductId { get; set; }
    public string? Description { get; set; }
    public decimal RequiredQuantity { get; set; } = 1;
    public decimal Quantity { get; set; } = 1;
    public string? Uom { get; set; } = "PCS";
    public Guid? UnitId { get; set; }
    public string? Brand { get; set; }
    public string? Specification { get; set; }
    public string? TechnicalSpecification { get; set; }
    public string? Remarks { get; set; }
}

#endregion

#region 4. Supplier Quotation Entities

public class SupplierQuotation : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string QuotationNumber { get; set; } = string.Empty;
    public Guid? RfqId { get; set; }
    public Guid? RequisitionId { get; set; }
    public Guid SupplierId { get; set; }
    public string? SupplierReferenceNumber { get; set; }
    public DateTime QuotationDate { get; set; } = DateTime.UtcNow;
    public DateTime? ValidUntil { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public string Currency { get; set; } = "BDT";
    public decimal ExchangeRate { get; set; } = 1.0m;
    public decimal Subtotal { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal VATAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal ShippingCharges { get; set; }
    public decimal FreightCharges { get; set; }
    public decimal OtherCharges { get; set; }
    public decimal GrandTotal { get; set; }
    public int DeliveryDays { get; set; } = 7;
    public int LeadTimeDays { get; set; } = 7;
    public int TotalQty { get; set; }
    public string? PaymentTerms { get; set; }
    public string? DeliveryTerms { get; set; }
    public string? DeliveryLocation { get; set; }
    public string? WarrantyTerms { get; set; }
    public string Status { get; set; } = "UnderReview"; // UnderReview, Selected, Rejected, Revised
    public string? Notes { get; set; }
    public string? Office { get; set; }
    public string? ItemType { get; set; } = "Inventory Item";
    public string? Urgency { get; set; } = "Normal";
    public Guid? CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SupplierQuotationItem : BaseEntity
{
    public Guid QuotationId { get; set; }
    public Guid? RFQItemId { get; set; }
    public Guid ProductId { get; set; }
    public decimal Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal DiscountRate { get; set; }
    public decimal DiscountAmount { get; set; }
    public bool IsDiscountFixedTk { get; set; } = false;
    public decimal TaxRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal VAT { get; set; }
    public decimal Tax { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TotalPrice { get; set; }
    public decimal NegotiatedRate { get; set; }
    public decimal NegotiatedTotal { get; set; }
    public bool IsAwarded { get; set; } = false;
    public int DeliveryDays { get; set; } = 7;
    public Guid? UnitId { get; set; }
    public string? Remarks { get; set; }
}

public class SupplierQuotationRevision : BaseEntity
{
    public Guid QuotationId { get; set; }
    public int RevisionNumber { get; set; } = 1;
    public string? PreviousDataJson { get; set; }
    public string? RevisedDataJson { get; set; }
    public string? RevisionReason { get; set; }
    public Guid RevisedBy { get; set; }
    public DateTime RevisedAt { get; set; } = DateTime.UtcNow;
}

#endregion

#region 5. Comparative Statement Entities

public class ComparativeStatement : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string CSNumber { get; set; } = string.Empty;
    public string CsNumber { get; set; } = string.Empty;
    public Guid? RequisitionId { get; set; }
    public Guid RfqId { get; set; }
    public Guid? PreparedBy { get; set; }
    public DateTime EvaluationDate { get; set; } = DateTime.UtcNow;
    public Guid? RecommendedSupplierId { get; set; }
    public Guid? RecommendedQuotationId { get; set; }
    public string? SelectionReason { get; set; }
    public string? ReviewComment { get; set; }
    public string Status { get; set; } = "Under Review"; // Under Review, Approved, Rejected, PO_Generated
    public Guid? ApprovalRequestId { get; set; }
    public Guid? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ComparativeStatementItem : BaseEntity
{
    public Guid ComparativeStatementId { get; set; }
    public Guid ItemId { get; set; }
    public Guid SupplierQuotationId { get; set; }
    public Guid SupplierId { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TotalPrice { get; set; }
    public int DeliveryDays { get; set; }
    public decimal QualityScore { get; set; }
    public bool TechnicalCompliance { get; set; } = true;
    public bool CommercialCompliance { get; set; } = true;
    public string? EvaluationRemarks { get; set; }
}

public class SupplierSelectionEvaluation : BaseEntity
{
    public Guid ComparativeStatementId { get; set; }
    public Guid SupplierId { get; set; }
    public decimal PriceScore { get; set; }
    public decimal QualityScore { get; set; }
    public decimal DeliveryScore { get; set; }
    public decimal PaymentScore { get; set; }
    public decimal TechnicalScore { get; set; }
    public decimal TotalScore { get; set; }
    public string? Recommendation { get; set; }
    public Guid EvaluatedBy { get; set; }
}

#endregion

#region 6. Purchase Order Entities

public class PurchaseOrder : TenantEntity
{
    public string PONumber { get; set; } = string.Empty;
    public string PoNumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public Guid? RequisitionId { get; set; }
    public Guid? RFQId { get; set; }
    public Guid? ComparativeStatementId { get; set; }
    public Guid? QuotationId { get; set; }
    public DateTime PODate { get; set; } = DateTime.UtcNow;
    public DateTime OrderDate { get; set; } = DateTime.UtcNow;
    public DateTime? ExpectedDeliveryDate { get; set; }
    public Guid? WarehouseId { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public decimal ExchangeRate { get; set; } = 1.0m;
    public string? PaymentTerms { get; set; }
    public int CreditDays { get; set; } = 30;
    public decimal Subtotal { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal VATAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal OtherCharges { get; set; }
    public decimal GrandTotal { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal AdvanceAmount { get; set; }
    public string Status { get; set; } = "Approved"; // Draft, Submitted, PendingApproval, Approved, PartiallyReceived, Completed, Cancelled
    public Guid? ApprovalRequestId { get; set; }
    public Guid? ApprovedBy { get; set; }
    public DateTime? ApprovedAt { get; set; }
}

public class PurchaseOrderItem : BaseEntity
{
    public Guid PurchaseOrderId { get; set; }
    public Guid ProductId { get; set; }
    public string? Description { get; set; }
    public decimal Quantity { get; set; } = 1;
    public decimal ReceivedQuantity { get; set; }
    public decimal AcceptedQuantity { get; set; }
    public decimal RejectedQuantity { get; set; }
    public decimal BilledQuantity { get; set; }
    public Guid? UnitId { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Discount { get; set; }
    public decimal VAT { get; set; }
    public decimal Tax { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TotalLineAmount { get; set; }
    public DateTime? ExpectedDeliveryDate { get; set; }
    public string? Remarks { get; set; }
}

public class PurchaseOrderAmendment : BaseEntity
{
    public Guid PurchaseOrderId { get; set; }
    public int AmendmentNumber { get; set; } = 1;
    public string? PreviousDataJson { get; set; }
    public string? NewDataJson { get; set; }
    public string? AmendmentReason { get; set; }
    public Guid? ApprovalRequestId { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Approved";
}

#endregion

#region 7. Goods Receiving (GRN) Entities

public class GoodsReceivedNote : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string GRNNumber { get; set; } = string.Empty;
    public string GrnNumber { get; set; } = string.Empty;
    public Guid PurchaseOrderId { get; set; }
    public Guid SupplierId { get; set; }
    public Guid WarehouseId { get; set; }
    public DateTime GRNDate { get; set; } = DateTime.UtcNow;
    public DateTime ReceivedDate { get; set; } = DateTime.UtcNow;
    public string? SupplierInvoiceNumber { get; set; }
    public string? SupplierInvoiceNo { get; set; }
    public string? DeliveryChallanNumber { get; set; }
    public string? ChallanNumber { get; set; }
    public Guid ReceivedBy { get; set; }
    public string? ReceivedByName { get; set; }
    public Guid? InspectedBy { get; set; }
    public decimal TotalReceivedQty { get; set; }
    public decimal TotalAcceptedQty { get; set; }
    public decimal TotalRejectedQty { get; set; }
    public string InspectionStatus { get; set; } = "Passed"; // Pending, InProgress, Passed, PartialPass, Rejected
    public string Status { get; set; } = "Completed"; // Draft, Received, Completed, PartiallyAccepted, Rejected
    public string? Remarks { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class GoodsReceivedNoteItem : BaseEntity
{
    public Guid GoodsReceivedNoteId { get; set; }
    public Guid? PurchaseOrderItemId { get; set; }
    public Guid ProductId { get; set; }
    public decimal OrderedQuantity { get; set; }
    public decimal PreviouslyReceivedQuantity { get; set; }
    public decimal ReceivedQuantity { get; set; }
    public decimal AcceptedQuantity { get; set; }
    public decimal RejectedQuantity { get; set; }
    public decimal DamagedQuantity { get; set; }
    public string? BatchNumber { get; set; }
    public string? LotNumber { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public Guid? StorageLocationId { get; set; }
    public string InspectionStatus { get; set; } = "Passed";
    public string? Remarks { get; set; }
}

public class PurchaseInspection : BaseEntity
{
    public Guid GRNId { get; set; }
    public Guid? GRNItemId { get; set; }
    public DateTime InspectionDate { get; set; } = DateTime.UtcNow;
    public Guid InspectorId { get; set; }
    public decimal AcceptedQuantity { get; set; }
    public decimal RejectedQuantity { get; set; }
    public string InspectionStatus { get; set; } = "Passed";
    public string? InspectionNotes { get; set; }
}

#endregion

#region 8. Purchase Bill & Payment Entities

public class PurchaseBill : TenantEntity
{
    public string BillNumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public Guid? PurchaseOrderId { get; set; }
    public string? SupplierInvoiceNumber { get; set; }
    public DateTime InvoiceDate { get; set; } = DateTime.UtcNow;
    public DateTime? DueDate { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public decimal Subtotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal VATAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal OtherCharges { get; set; }
    public decimal GrandTotal { get; set; }
    public decimal PaidAmount { get; set; }
    public decimal OutstandingAmount { get; set; }
    public string MatchingStatus { get; set; } = "Matched"; // Unmatched, Matched, PriceDiscrepancy, QuantityDiscrepancy, ManuallyApproved
    public string Status { get; set; } = "Approved"; // PendingApproval, Approved, PartiallyPaid, Paid, Cancelled
    public Guid? ApprovalRequestId { get; set; }
}

public class PurchaseBillItem : BaseEntity
{
    public Guid PurchaseBillId { get; set; }
    public Guid? PurchaseOrderItemId { get; set; }
    public Guid? GRNItemId { get; set; }
    public Guid ProductId { get; set; }
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal VAT { get; set; }
    public decimal Tax { get; set; }
    public decimal TotalAmount { get; set; }
}

public class PurchaseBillMatch : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid? PurchaseBillId { get; set; }
    public Guid PurchaseOrderId { get; set; }
    public Guid? GoodsReceivedNoteId { get; set; }
    public decimal OrderedQuantity { get; set; }
    public decimal ReceivedQuantity { get; set; }
    public decimal InvoicedQuantity { get; set; }
    public decimal OrderedAmount { get; set; }
    public decimal ReceivedAmount { get; set; }
    public decimal InvoicedAmount { get; set; }
    public decimal QuantityVariance { get; set; }
    public decimal AmountVariance { get; set; }
    public decimal PoUnitCost { get; set; }
    public decimal InvoicedUnitCost { get; set; }
    public decimal PoTotalAmount { get; set; }
    public decimal InvoicedTotalAmount { get; set; }
    public decimal VarianceAmount { get; set; }
    public decimal ToleranceAllowed { get; set; } = 5.0m;
    public bool IsVarianceApproved { get; set; } = true;
    public string MatchStatus { get; set; } = "Matched"; // Matched, QuantityVariance, PriceDiscrepancy, Exception
    public string? ExceptionReason { get; set; }
    public string? AuditNotes { get; set; }
}

public class PurchasePayment : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string PaymentNumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    public string PaymentMethod { get; set; } = "BankTransfer"; // BankTransfer, Cheque, Cash, Card
    public Guid? BankAccountId { get; set; }
    public string CurrencyCode { get; set; } = "BDT";
    public decimal ExchangeRate { get; set; } = 1.0m;
    public decimal PaymentAmount { get; set; }
    public string? ReferenceNumber { get; set; }
    public string Status { get; set; } = "Paid"; // Draft, PendingApproval, Paid, Cancelled
    public Guid? ApprovalRequestId { get; set; }
    public string? VoucherNumber { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PurchasePaymentAllocation : BaseEntity
{
    public Guid PurchasePaymentId { get; set; }
    public Guid PurchaseBillId { get; set; }
    public decimal AllocatedAmount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

#endregion

#region 9. Purchase Return Entities

public class PurchaseReturn : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid BranchId { get; set; }
    public string ReturnNumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public Guid? PurchaseOrderId { get; set; }
    public Guid? GRNId { get; set; }
    public Guid? PurchaseBillId { get; set; }
    public DateTime ReturnDate { get; set; } = DateTime.UtcNow;
    public Guid WarehouseId { get; set; }
    public string ReturnReason { get; set; } = "TransitDamage"; // TransitDamage, QualityFailure, SpecificationMismatch, ExcessDelivery
    public decimal ReturnAmount { get; set; }
    public string Status { get; set; } = "Approved"; // Draft, PendingApproval, Approved, Settled, Cancelled
    public Guid? ApprovalRequestId { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PurchaseReturnItem : BaseEntity
{
    public Guid PurchaseReturnId { get; set; }
    public Guid? GRNItemId { get; set; }
    public Guid ProductId { get; set; }
    public decimal ReturnQuantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TotalAmount { get; set; }
    public string? ReturnReason { get; set; }
    public string? InspectionStatus { get; set; }
}

#endregion

#region 10. Import Letters of Credit (LC)

public class ImportLC : BaseEntity
{
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public string LcNumber { get; set; } = string.Empty;
    public string BankName { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public DateTime IssueDate { get; set; } = DateTime.UtcNow;
    public DateTime ExpiryDate { get; set; } = DateTime.UtcNow.AddDays(90);
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public string Status { get; set; } = "Active";
    public string? Notes { get; set; }
}

#endregion
