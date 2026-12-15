import { baseApi } from '../../services/baseApi';

export interface PurchaseOrderViewItem {
  id: string;
  poNumber: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string;
  totalAmount: number;
  matchStatus: 'Matched' | 'QuantityDiscrepancy' | 'PendingGRN';
  poQty: number;
  grnQty: number;
  billAmount: number;
  notes: string;
}

// --- RFQ & ADVANCE COMPARATIVE STATEMENT TYPES ---
export interface RfqListItem {
  id: string;
  tenantId: string;
  companyId: string;
  branchId?: string;
  rfqCode: string;
  requisitionId?: string;
  requisitionNo?: string;
  rfqType: string;
  rfqDate: string;
  expectedDate?: string;
  tenderOpenDateTime?: string;
  submissionDateTime?: string;
  urgency: string;
  currency: string;
  minimumSupplier: number;
  shippingAddress?: string;
  purpose?: string;
  termsAndConditions?: string;
  acceptanceCriteria?: string;
  status: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  office: string;
  itemType: string;
  itemsCount: number;
  suppliersCount: number;
  createdAt: string;
}

export interface RfqItemDetail {
  id: string;
  rfqId: string;
  productId: string;
  productVariantId?: string;
  variantName?: string;
  productName: string;
  productCode: string;
  sku: string;
  quantity: number;
  uom: string;
  brand?: string;
  specification?: string;
  description?: string;
}

export interface RfqSupplierDetail {
  id: string;
  supplierId: string;
  supplierName: string;
  email?: string;
  phone?: string;
  address?: string;
  responseStatus?: string;
}

export interface RfqDetail extends RfqListItem {
  items: RfqItemDetail[];
  suppliers: RfqSupplierDetail[];
}

export interface RfqDropdownItem {
  id: string;
  rfqCode: string;
  office: string;
  itemType: string;
  rfqType: string;
  rfqDate: string;
  expectedDate?: string;
  itemsCount: number;
}

export interface CreateRfqLinePayload {
  productId: string;
  productVariantId?: string;
  variantName?: string;
  quantity: number;
  uom?: string;
  brand?: string;
  specification?: string;
  description?: string;
}

export interface CreateRfqPayload {
  companyId?: string;
  branchId?: string;
  requisitionId?: string;
  rfqCode?: string;
  rfqType?: string;
  rfqDate?: string;
  expectedDate?: string;
  tenderOpenDateTime?: string;
  submissionDateTime?: string;
  urgency?: string;
  currency?: string;
  minimumSupplier?: number;
  shippingAddress?: string;
  purpose?: string;
  termsAndConditions?: string;
  acceptanceCriteria?: string;
  office?: string;
  itemType?: string;
  supplierIds?: string[];
  items?: CreateRfqLinePayload[];
}

export interface AdvanceCsListItem {
  rfqId: string;
  rfqCode: string;
  office: string;
  rfqDate: string;
  expectedReceiveDate: string;
  rfqStatus: string;
  csStatus: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  reviewComment?: string;
  quotationsCount: number;
  itemsCount: number;
  requestedBy: string;
}

export interface AdvanceCsSupplierColumn {
  supplierId: string;
  supplierName: string;
  quotationId: string;
  quotationNo: string;
  quotationDate: string;
  deliveryTerms?: string;
  leadTimeDays: number;
  totalAmount: number;
}

export interface AdvanceCsBid {
  supplierId: string;
  supplierName: string;
  quotationId: string;
  quotationItemId: string;
  unitPrice: number;
  discountRate: number;
  discountAmount: number;
  isDiscountFixedTk: boolean;
  taxRate: number;
  taxAmount: number;
  totalPrice: number;
  negotiatedRate: number;
  negotiatedTotal: number;
  isAwarded: boolean;
  isLowestPrice: boolean;
  deliveryTerms?: string;
  leadTimeDays: number;
}

export interface AdvanceCsMatrixRow {
  productId: string;
  productName: string;
  productCode: string;
  imageUrl?: string;
  variantName?: string;
  uom: string;
  quantity: number;
  description?: string;
  bids: AdvanceCsBid[];
}

export interface AdvanceCsMatrix {
  rfqId: string;
  csId?: string;
  rfqCode: string;
  rfqDate: string;
  office: string;
  requestedBy: string;
  csStatus: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  reviewComment?: string;
  currency: string;
  purpose?: string;
  suppliers: AdvanceCsSupplierColumn[];
  items: AdvanceCsMatrixRow[];
}

export interface SaveAdvanceCsPayload {
  rfqId: string;
  csStatus?: string;
  reviewComment?: string;
  items?: Array<{
    quotationItemId: string;
    negotiatedRate: number;
    negotiatedTotal: number;
    isAwarded: boolean;
  }>;
}

export interface CreatePoFromCsPayload {
  rfqId: string;
  supplierId: string;
}

export interface ComparativeStatementItem {
  id: string;
  tenantId: string;
  companyId: string;
  rfqId: string;
  csNumber: string;
  rfqCode: string;
  office: string;
  status: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  reviewComment?: string;
  approvedByName: string;
  approvedAt?: string;
  createdAt: string;
  suppliersCount: number;
  itemsCount: number;
}

export interface CreatePurchaseOrderRequest {
  tenantId: string;
  companyId: string;
  supplierId: string;
  poNumber: string;
  rfqId?: string;
  rfqCode?: string;
  csId?: string;
  csNumber?: string;
  requisitionId?: string;
  requisitionNo?: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  orderDate: string;
  totalAmount: number;
}

export interface UpdatePurchaseOrderRequest {
  tenantId: string;
  id: string;
  status: string;
  totalAmount: number;
  updatedBy: string;
}

export interface PurchaseRequisitionItem {
  id: string;
  requisitionNumber: string;
  departmentName?: string;
  requestedBy: string;
  status: string;
  estimatedTotal: number;
}

export interface GoodsReceivedNoteItem {
  id: string;
  grnNumber: string;
  purchaseOrderId: string;
  receivedDate: string;
  status: string;
}

// --- PURCHASE REQUISITION TYPES (100% REPLICATED) ---
export interface PurchaseRequisitionLineItem {
  id: string;
  requisitionId: string;
  productId: string;
  productVariantId?: string;
  variantName?: string;
  quantity: number;
  estimatedPrice: number;
  totalEstimated: number;
  unitId?: string;
  unitName: string;
  note?: string;
  productName: string;
  productCode: string;
  sku: string;
}

export interface PurchaseRequisitionRow {
  id: string;
  tenantId: string;
  companyId: string;
  branchId?: string;
  branchName?: string;
  departmentId?: string;
  departmentName: string;
  warehouseId?: string;
  warehouseName: string;
  requisitionNo: string;
  requestedBy?: string;
  requesterName: string;
  requisitionDate: string;
  requiredDate?: string;
  priority: string;
  referenceNumber?: string;
  status: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  totalEstimated: number;
  totalQty: number;
  note?: string;
  rejectionReason?: string;
  itemsCount: number;
  createdAt: string;
}

export interface PurchaseRequisitionKpi {
  totalRequisitions: number;
  totalEstimated: number;
  urgentCount: number;
  highCount: number;
  pendingCount: number;
  approvedCount: number;
}

export interface PurchaseRequisitionListResponse {
  items: PurchaseRequisitionRow[];
  kpi: PurchaseRequisitionKpi;
  totalCount?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
}

export interface PurchaseRequisitionDetail extends PurchaseRequisitionRow {
  items: PurchaseRequisitionLineItem[];
}

export interface CreatePurchaseRequisitionLinePayload {
  productId: string;
  productVariantId?: string;
  quantity: number;
  estimatedPrice: number;
  unitId?: string;
  note?: string;
}

export interface CreatePurchaseRequisitionPayload {
  companyId?: string;
  branchId?: string;
  departmentId?: string;
  department?: string;
  warehouseId?: string;
  requisitionNo?: string;
  requisitionDate?: string;
  requiredDate?: string;
  priority?: string;
  referenceNumber?: string;
  status?: string;
  note?: string;
  items?: CreatePurchaseRequisitionLinePayload[];
}

export interface PurchaseRequisitionDropdownItem {
  id: string;
  requisitionNo: string;
  department: string;
  requiredDate?: string;
  totalEstimated: number;
}

// --- SUPPLIER QUOTATION TYPES (100% REPLICATED) ---
export interface SupplierQuotationLineItem {
  id: string;
  quotationId: string;
  productId: string;
  productVariantId?: string;
  variantName?: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  taxAmount: number;
  discountRate: number;
  discountAmount: number;
  totalPrice: number;
  remarks?: string;
  productName: string;
  productCode: string;
  sku: string;
  unitId?: string;
  unitName: string;
}

export interface SupplierQuotationRow {
  id: string;
  tenantId: string;
  companyId: string;
  quotationNo: string;
  rfqId?: string;
  rfqCode?: string;
  csId?: string;
  csNumber?: string;
  requisitionId?: string;
  requisitionNo?: string;
  supplierId: string;
  supplierName: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;
  quotationDate: string;
  validUntil?: string;
  currency: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  deliveryLocation?: string;
  leadTimeDays: number;
  subTotal: number;
  shippingCharges: number;
  freightCharges: number;
  vatAmount: number;
  otherCharges: number;
  totalAmount: number;
  totalQty: number;
  status: string;
  supplierNotes?: string;
  itemsCount: number;
  createdAt: string;
}

export interface SupplierQuotationKpi {
  totalQuotations: number;
  totalAmount: number;
  pendingQuotations: number;
  selectedQuotations: number;
}

export interface SupplierQuotationListResponse {
  items: SupplierQuotationRow[];
  kpi: SupplierQuotationKpi;
}

export interface SupplierQuotationDetail extends SupplierQuotationRow {
  items: SupplierQuotationLineItem[];
}

export interface CreateSupplierQuotationLinePayload {
  productId: string;
  productVariantId?: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  taxAmount: number;
  discountRate: number;
  discountAmount: number;
  totalPrice: number;
  remarks?: string;
  unitId?: string;
}

export interface CreateSupplierQuotationPayload {
  companyId?: string;
  quotationNo?: string;
  rfqId?: string;
  requisitionId?: string;
  supplierId: string;
  quotationDate?: string;
  validUntil?: string;
  currency?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  deliveryLocation?: string;
  leadTimeDays?: number;
  subTotal: number;
  shippingCharges: number;
  freightCharges: number;
  vatAmount: number;
  otherCharges: number;
  totalAmount: number;
  supplierNotes?: string;
  items?: CreateSupplierQuotationLinePayload[];
}

// --- DIRECT PURCHASES (BILLS & INVOICES) INTERFACES ---
export interface PurchaseListItem {
  id: string;
  tenantId: string;
  companyId: string;
  branchId?: string;
  warehouseId?: string;
  supplierId: string;
  purchaseOrderId?: string;
  poNumber?: string;
  goodsReceivedNoteId?: string;
  grnNumber?: string;
  invoiceNo: string;
  purchaseDate: string;
  subTotal: number;
  totalDiscount: number;
  totalTax: number;
  shippingCost: number;
  grandTotal: number;
  totalQty: number;
  purchaseStatus: string;
  paymentStatus: string;
  paidAmount: number;
  dueAmount: number;
  notes?: string;
  documentUrl?: string;
  createdAt: string;
  supplierName: string;
  supplierPhone?: string;
  warehouseName: string;
  branchName: string;
  itemCount: number;
}

export interface PurchaseKpi {
  totalPurchases: number;
  totalGrandTotal: number;
  totalPaid: number;
  totalDue: number;
  completedCount: number;
  pendingCount: number;
  inProgressCount: number;
}

export interface PurchaseListResponse {
  items: PurchaseListItem[];
  kpi: PurchaseKpi;
}

export interface PurchaseItemDetail {
  id: string;
  tenantId: string;
  purchaseId: string;
  warehouseId?: string;
  productId: string;
  productVariantId?: string;
  quantity: number;
  unitCost: number;
  unitId?: string;
  discountType: string;
  discountValue: number;
  totalDiscount: number;
  taxType: string;
  taxValue: number;
  totalTax: number;
  total: number;
  batchNumber?: string;
  expiryDate?: string;
  isWarranty: boolean;
  warrantyMonths: number;
  productName: string;
  productCode: string;
  sku: string;
  unitName: string;
  warehouseName: string;
}

export interface PurchasePaymentRecord {
  id: string;
  tenantId: string;
  purchaseId: string;
  supplierId: string;
  paymentMethod: string;
  paymentDate: string;
  amount: number;
  referenceNo?: string;
  note?: string;
  createdAt: string;
}

export interface PurchaseDetail extends PurchaseListItem {
  supplierEmail?: string;
  supplierAddress?: string;
  items: PurchaseItemDetail[];
  payments: PurchasePaymentRecord[];
}

// --- EXTENDED ENTERPRISE PROCUREMENT TYPES (PHASES 8-14) ---
// --- PURCHASE ORDER (100% REPLICATED FROM E-COMMERCE & INVENTORY SYSTEM) ---
export interface PurchaseOrderListItem {
  id: string;
  tenantId: string;
  companyId: string;
  branchId: string;
  branchName?: string;
  createdBy?: string;
  createdByName?: string;
  warehouseId?: string;
  supplierId: string;
  supplierName: string;
  supplierPhone?: string;
  supplierEmail?: string;
  poNumber: string;
  rfqId?: string;
  rfqCode?: string;
  csId?: string;
  csNumber?: string;
  requisitionId?: string;
  requisitionNo?: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  orderDate: string;
  expectedDeliveryDate?: string;
  subTotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCost: number;
  totalAmount: number;
  status: string;
  itemsCount: number;
  totalOrderedQty: number;
  totalReceivedQty: number;
  notes?: string;
  termsAndConditions?: string;
  createdAt: string;
}

export interface PurchaseOrderKpi {
  totalOrders: number;
  draftCount: number;
  sentCount: number;
  partialCount: number;
  completedCount: number;
  cancelledCount: number;
  totalValue: number;
}

export interface PurchaseOrderListResponse {
  items: PurchaseOrderListItem[];
  kpi: PurchaseOrderKpi;
}

export interface PurchaseOrderLineItem {
  id: string;
  purchaseOrderId: string;
  productId: string;
  productVariantId?: string;
  variantName?: string;
  productName: string;
  sku: string;
  imageUrl?: string;
  quantity: number;
  unitPrice: number;
  unitId?: string;
  unitName?: string;
  discountAmount: number;
  taxAmount: number;
  taxPercent: number;
  totalLineAmount: number;
  receivedQuantity: number;
  remainingQuantity: number;
  notes?: string;
}

export interface PurchaseOrderDetail extends PurchaseOrderListItem {
  supplierAddress?: string;
  lines: PurchaseOrderLineItem[];
}

export interface CreatePurchaseOrderFullPayload {
  companyId?: string;
  branchId?: string;
  supplierId: string;
  poNumber?: string;
  orderDate?: string;
  expectedDeliveryDate?: string;
  requisitionId?: string;
  rfqId?: string;
  csId?: string;
  subTotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCost: number;
  totalAmount: number;
  status?: string;
  notes?: string;
  termsAndConditions?: string;
  lines: {
    productId: string;
    quantity: number;
    unitPrice: number;
    unitId?: string;
    discountAmount: number;
    taxAmount: number;
    taxPercent: number;
    totalLineAmount: number;
    notes?: string;
  }[];
}

// --- PURCHASE PAYMENTS INTERFACES ---
export interface PurchasePaymentVoucher {
  id: string;
  tenantId: string;
  purchaseId: string;
  invoiceNo: string;
  purchaseDate: string;
  supplierId: string;
  supplierName: string;
  paymentMethod: string;
  paymentDate: string;
  amount: number;
  referenceNo?: string;
  note?: string;
  invoiceGrandTotal: number;
  invoicePaidAmount: number;
  invoiceDueAmount: number;
  invoicePaymentStatus: string;
  createdAt: string;
}

export interface PurchasePaymentsListResponse {
  items: PurchasePaymentVoucher[];
  kpi: {
    totalInvoiced: number;
    totalPaid: number;
    totalDue: number;
    totalVouchers: number;
  };
}

export interface DueInvoiceItem {
  id: string;
  invoiceNo: string;
  purchaseDate: string;
  supplierId: string;
  supplierName: string;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: string;
}

export interface SupplierDueSummaryItem {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  mobileNo: string;
  totalAmount: number;
  returnAmount: number;
  paymentAmount: number;
  dueAmount: number;
  billsCount: number;
}

export interface CreateStandalonePaymentPayload {
  purchaseId: string;
  supplierId?: string;
  amount: number;
  paymentMethod?: string;
  paymentDate?: string;
  referenceNo?: string;
  note?: string;
}

export interface GrnLineItem {
  id: string;
  tenantId: string;
  goodsReceivedNoteId: string;
  purchaseOrderItemId?: string;
  productId: string;
  productVariantId?: string;
  variantName?: string;
  productName: string;
  sku: string;
  isSerialProduct?: boolean;
  unitId?: string;
  unitName?: string;
  orderedQuantity: number;
  deliveredQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  taxType?: 'percentage' | 'fixed';
  taxValue?: number;
  isTaxInclusive?: boolean;
  lineTotal?: number;
  batchNumber?: string;
  lotNumber?: string;
  manufacturingDate?: string;
  expiryDate?: string;
  isWarranty?: boolean;
  warrantyPeriodMonths?: number;
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  serialNumbers?: string[];
  storageLocation?: string;
  remarks?: string;
  createdAt: string;
}

export interface GrnHeaderItem {
  id: string;
  tenantId: string;
  companyId: string;
  branchId: string;
  warehouseId: string;
  warehouseName: string;
  supplierId?: string;
  supplierName: string;
  purchaseOrderId?: string;
  poNumber: string;
  rfqId?: string;
  rfqCode?: string;
  csId?: string;
  csNumber?: string;
  requisitionId?: string;
  requisitionNo?: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  grnNumber: string;
  challanNumber?: string;
  supplierInvoiceNo?: string;
  receivedDate: string;
  receivedBy: string;
  receivedByName?: string;
  totalReceivedQty: number;
  totalAcceptedQty: number;
  totalRejectedQty: number;
  inspectionStatus: string;
  status: string;
  subTotal?: number;
  discountType?: string;
  discountValue?: number;
  totalDiscount?: number;
  totalTax?: number;
  shippingCost?: number;
  grandTotal?: number;
  paidAmount?: number;
  dueAmount?: number;
  paymentStatus?: string;
  notes?: string;
  createdAt: string;
  lines?: GrnLineItem[];
}

export interface ThreeWayMatchItem {
  id: string;
  tenantId: string;
  companyId: string;
  purchaseOrderId: string;
  poNumber: string;
  rfqId?: string;
  rfqCode?: string;
  csId?: string;
  csNumber?: string;
  requisitionId?: string;
  requisitionNo?: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  rejectionReason?: string;
  goodsReceivedNoteId?: string;
  grnNumber: string;
  purchaseBillId: string;
  billNumber: string;
  supplierName: string;
  matchStatus: string;
  poQuantity: number;
  grnQuantity: number;
  invoicedQuantity: number;
  poUnitCost: number;
  invoicedUnitCost: number;
  poTotalAmount: number;
  invoicedTotalAmount: number;
  varianceAmount: number;
  toleranceAllowed: number;
  isVarianceApproved: boolean;
  auditNotes?: string;
  createdAt: string;
}

export interface SupplierEvaluationItem {
  id: string;
  tenantId: string;
  companyId: string;
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  evaluationPeriod: string;
  qualityScore: number;
  deliveryScore: number;
  pricingScore: number;
  complianceScore: number;
  overallRating: number;
  status: string;
  evaluatorName: string;
  remarks?: string;
  createdAt: string;
}

export interface ImportLcItem {
  id: string;
  tenantId: string;
  companyId: string;
  lcNumber: string;
  bankName: string;
  supplierId: string;
  supplierName: string;
  issueDate: string;
  expiryDate: string;
  amount: number;
  currency: string;
  status: string;
  notes?: string;
  createdAt: string;
}

export interface ProcurementDashboardSummary {
  totalPurchaseThisMonth: number;
  totalPurchaseThisYear: number;
  pendingRequisitions: number;
  pendingPurchaseOrders: number;
  pendingApprovals: number;
  totalSupplierOutstanding: number;
  totalGoodsReceivedQty: number;
  purchaseReturnValue: number;
  monthlySpendTrend: { month: string; amount: number }[];
  categoryDistribution: { category: string; percentage: number; total: number }[];
}

export interface ApprovalWorkflowItem {
  id: string;
  tenantId: string;
  companyId: string;
  workflowName: string;
  workflowCode: string;
  transactionType: string;
  approvalMode: string;
  minAmount: number;
  maxAmount: number;
  requiredApprovals: number;
  isActive: boolean;
  createdAt: string;
  steps: {
    id: string;
    workflowId: string;
    stepNumber: number;
    approverRole: string;
    timeoutHours: number;
    isMandatory: boolean;
  }[];
}

export interface ApprovalDelegationItem {
  id: string;
  tenantId: string;
  originalApproverId: string;
  originalApproverName: string;
  delegateUserId: string;
  delegateUserName: string;
  startDate: string;
  endDate: string;
  reason?: string;
  status: string;
  createdAt: string;
}

export interface CreatePurchaseItemPayload {
  productId: string;
  productVariantId?: string;
  warehouseId?: string;
  quantity: number;
  unitCost: number;
  unitId?: string;
  discountType?: string;
  discountValue: number;
  totalDiscount: number;
  taxType?: string;
  taxValue: number;
  totalTax: number;
  total: number;
  batchNumber?: string;
  lotNumber?: string;
  manufacturingDate?: string;
  expiryDate?: string;
  isWarranty: boolean;
  warrantyMonths: number;
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  serialNumbers?: string[];
  storageLocationId?: string;
  storageLocation?: string;
}

export interface CreatePurchasePaymentPayload {
  paymentMethod?: string;
  paymentDate?: string;
  amount: number;
  referenceNo?: string;
  note?: string;
}

export interface CreatePurchasePayload {
  companyId?: string;
  branchId?: string;
  warehouseId?: string;
  supplierId: string;
  purchaseOrderId?: string;
  goodsReceivedNoteId?: string;
  invoiceNo?: string;
  purchaseDate?: string;
  subTotal: number;
  totalDiscount: number;
  totalTax: number;
  shippingCost: number;
  grandTotal: number;
  totalQty: number;
  purchaseStatus?: string;
  notes?: string;
  documentUrl?: string;
  items?: CreatePurchaseItemPayload[];
  payment?: CreatePurchasePaymentPayload;
  payments?: CreatePurchasePaymentPayload[];
}

export interface UpdatePurchasePayload {
  supplierId: string;
  warehouseId?: string;
  purchaseOrderId?: string;
  goodsReceivedNoteId?: string;
  purchaseDate?: string;
  subTotal: number;
  totalDiscount: number;
  totalTax: number;
  shippingCost: number;
  grandTotal: number;
  totalQty: number;
  notes?: string;
  items?: CreatePurchaseItemPayload[];
}

export interface RecordPaymentPayload {
  supplierId?: string;
  paymentMethod?: string;
  paymentDate?: string;
  amount: number;
  referenceNo?: string;
  note?: string;
}

export interface SupplierItem {
  id: string;
  tenantId: string;
  companyId: string;
  code: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  taxNumber?: string;
  creditLimit: number;
  creditDays: number;
  balance: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateSupplierPayload {
  code: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  taxNumber?: string;
  creditLimit?: number;
  companyId?: string;
}

export interface UpdateSupplierPayload {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  creditLimit?: number;
  isActive: boolean;
}

export const purchasingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Purchases (Bills / Direct Invoices)
    getPurchases: builder.query<PurchaseListResponse, {
      tenantId?: string;
      companyId?: string;
      search?: string;
      status?: string;
      paymentStatus?: string;
      supplierId?: string;
      warehouseId?: string;
      fromDate?: string;
      toDate?: string;
    } | void>({
      query: (params) => ({
        url: '/purchasing/purchases',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || { items: [], kpi: { totalPurchases: 0, totalGrandTotal: 0, totalPaid: 0, totalDue: 0, completedCount: 0, pendingCount: 0, inProgressCount: 0 } },
      providesTags: ['Purchase'],
    }),
    getPurchaseById: builder.query<PurchaseDetail, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/purchases/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['Purchase'],
    }),
    createPurchase: builder.mutation<{ success: boolean; data: string; message: string }, CreatePurchasePayload>({
      query: (body) => ({
        url: '/purchasing/purchases',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'Inventory', 'Supplier', 'PurchasePayment', 'PurchaseOrder'],
    }),
    updatePurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: UpdatePurchasePayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/purchases/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Purchase', 'Supplier', 'PurchasePayment'],
    }),
    deletePurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/purchases/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Purchase', 'Supplier', 'PurchasePayment'],
    }),
    hardDeletePurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/purchases/${id}/permanent`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Purchase', 'Supplier', 'PurchasePayment'],
    }),
    recordPurchasePayment: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: RecordPaymentPayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/purchases/${id}/payments`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Purchase', 'PurchasePayment', 'Supplier'],
    }),
    updatePurchaseStatus: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `/purchasing/purchases/${id}/status`,
        method: 'POST',
        body: { status },
      }),
      invalidatesTags: ['Purchase', 'Inventory', 'Supplier'],
    }),
    completePurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/purchases/${id}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['Purchase', 'Inventory'],
    }),
    cancelPurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/purchases/${id}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: ['Purchase', 'Supplier', 'PurchasePayment'],
    }),

    // Suppliers
    getSuppliers: builder.query<SupplierItem[], { tenantId?: string; companyId?: string; search?: string } | void>({
      query: (params) => ({
        url: '/purchasing/suppliers',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['Supplier'],
    }),
    createSupplier: builder.mutation<{ success: boolean; data: string; message: string }, CreateSupplierPayload>({
      query: (body) => ({
        url: '/suppliers',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Supplier', 'Purchase'],
    }),
    updateSupplier: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: UpdateSupplierPayload }>({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Supplier', 'Purchase'],
    }),
    deleteSupplier: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/suppliers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Supplier', 'Purchase'],
    }),

    // Purchase Orders (100% Replicated from e-commerce & inventory system)
    getPurchaseOrders: builder.query<PurchaseOrderViewItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/orders',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data?.items || response?.data || response || [],
      providesTags: ['PurchaseOrder'],
    }),
    getPurchaseOrdersList: builder.query<PurchaseOrderListResponse, {
      tenantId?: string;
      companyId?: string;
      search?: string;
      status?: string;
      supplierId?: string;
      branchId?: string;
      createdBy?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      pageSize?: number;
    } | void>({
      query: (params) => ({
        url: '/purchasing/orders',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || { items: [], kpi: { totalOrders: 0, draftCount: 0, sentCount: 0, partialCount: 0, completedCount: 0, cancelledCount: 0, totalValue: 0 } },
      providesTags: ['PurchaseOrder'],
    }),
    getPurchaseOrderById: builder.query<PurchaseOrderViewItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/orders/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['PurchaseOrder'],
    }),
    getPurchaseOrderFullById: builder.query<PurchaseOrderDetail, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/orders/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['PurchaseOrder'],
    }),
    getPurchaseOrderRemainingLines: builder.query<PurchaseOrderLineItem[], { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/orders/${id}/remaining-lines`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['PurchaseOrder'],
    }),
    createPurchaseOrder: builder.mutation<{ success: boolean; data: string; message: string }, CreatePurchaseOrderRequest>({
      query: (body) => ({
        url: '/purchasing/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    createPurchaseOrderFull: builder.mutation<{ success: boolean; data: string; message: string }, CreatePurchaseOrderFullPayload>({
      query: (body) => ({
        url: '/purchasing/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    updatePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, UpdatePurchaseOrderRequest>({
      query: ({ id, ...body }) => ({
        url: `/purchasing/orders/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    updatePurchaseOrderFull: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string } & CreatePurchaseOrderFullPayload>({
      query: ({ id, ...body }) => ({
        url: `/purchasing/orders/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    sendPurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/orders/${id}/send`,
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    completePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/orders/${id}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    cancelPurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/orders/${id}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    approvePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/orders/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    rejectPurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/purchasing/orders/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    deletePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/purchasing/orders/${id}`,
        method: 'DELETE',
        params: { tenantId, deletedBy },
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    hardDeletePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/orders/${id}/permanent`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),
    deletePurchaseOrderFull: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/orders/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PurchaseOrder', 'Purchase'],
    }),

    // --- PURCHASE PAYMENTS & VOUCHERS ---
    getPurchasePayments: builder.query<PurchasePaymentsListResponse, {
      tenantId?: string;
      search?: string;
      supplierId?: string;
      paymentMethod?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      pageSize?: number;
    } | void>({
      query: (params) => ({
        url: '/purchasing/payments',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || { items: [], kpi: { totalInvoiced: 0, totalPaid: 0, totalDue: 0, totalVouchers: 0 } },
      providesTags: ['PurchasePayment', 'Purchase'],
    }),
    getDueInvoices: builder.query<DueInvoiceItem[], { supplierId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/payments/due-invoices',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['PurchasePayment', 'Purchase'],
    }),
    getSupplierDues: builder.query<SupplierDueSummaryItem[], { search?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/purchasing/payments/supplier-dues',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['PurchasePayment', 'Purchase'],
    }),
    createPurchasePayment: builder.mutation<{ success: boolean; data: boolean; message: string }, CreateStandalonePaymentPayload>({
      query: (body) => ({
        url: '/purchasing/payments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchasePayment', 'Purchase', 'Supplier'],
    }),
    deletePurchasePayment: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/payments/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['PurchasePayment', 'Purchase', 'Supplier'],
    }),
    getPurchasePaymentById: builder.query<PurchasePaymentVoucher, string>({
      query: (id) => `/purchasing/payments/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['PurchasePayment', 'Purchase'],
    }),
    // --- PURCHASE REQUISITIONS (100% REPLICATED) ---
    getPurchaseRequisitionsList: builder.query<PurchaseRequisitionListResponse, {
      tenantId?: string;
      companyId?: string;
      search?: string;
      priority?: string;
      status?: string;
      departmentId?: string;
      warehouseId?: string;
      branchId?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      pageSize?: number;
    } | void>({
      query: (params) => ({
        url: '/purchasing/requisitions',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || { items: [], kpi: { totalRequisitions: 0, totalEstimated: 0, urgentCount: 0, highCount: 0, pendingCount: 0, approvedCount: 0 } },
      providesTags: ['PurchaseRequisition'],
    }),
    getPurchaseRequisitionById: builder.query<PurchaseRequisitionDetail, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/requisitions/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['PurchaseRequisition'],
    }),
    createPurchaseRequisitionFull: builder.mutation<{ success: boolean; data: string; message: string }, CreatePurchaseRequisitionPayload>({
      query: (body) => ({
        url: '/purchasing/requisitions',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    updatePurchaseRequisitionFull: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: CreatePurchaseRequisitionPayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/requisitions/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    deletePurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/requisitions/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    hardDeletePurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/requisitions/${id}/permanent`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    importPurchaseRequisitions: builder.mutation<{ success: boolean; data: any; message: string }, { requisitions?: any[]; flatItems?: any[]; tenantId?: string }>({
      query: ({ tenantId, ...body }) => ({
        url: '/purchasing/requisitions/import',
        method: 'POST',
        params: { tenantId },
        body,
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    importPurchaseRequisitionsExcel: builder.mutation<{ success: boolean; data: any; message: string }, { file: File; tenantId?: string }>({
      query: ({ file, tenantId }) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: '/purchasing/requisitions/import-excel',
          method: 'POST',
          params: { tenantId },
          body: formData,
        };
      },
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    getPurchaseRequisitionPrintVoucher: builder.query<any, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/requisitions/${id}/print`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data,
    }),
    approvePurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/requisitions/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    rejectPurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/purchasing/requisitions/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['PurchaseRequisition', 'Purchase'],
    }),
    getPurchaseRequisitionsDropdown: builder.query<PurchaseRequisitionDropdownItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/requisitions/dropdown',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['PurchaseRequisition'],
    }),

    // --- SUPPLIER QUOTATIONS (100% REPLICATED) ---
    getSupplierQuotationsList: builder.query<SupplierQuotationListResponse, {
      tenantId?: string;
      companyId?: string;
      search?: string;
      status?: string;
      supplierId?: string;
      requisitionId?: string;
      rfqId?: string;
      fromDate?: string;
      toDate?: string;
      page?: number;
      pageSize?: number;
    } | void>({
      query: (params) => ({
        url: '/purchasing/quotations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || { items: [], kpi: { totalQuotations: 0, totalAmount: 0, pendingQuotations: 0, selectedQuotations: 0 } },
      providesTags: ['SupplierQuotation'],
    }),
    getSupplierQuotationById: builder.query<SupplierQuotationDetail, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/quotations/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['SupplierQuotation'],
    }),
    createSupplierQuotationFull: builder.mutation<{ success: boolean; data: string; message: string }, CreateSupplierQuotationPayload>({
      query: (body) => ({
        url: '/purchasing/quotations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),
    updateSupplierQuotationFull: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: CreateSupplierQuotationPayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/quotations/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),
    deleteSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/quotations/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),
    hardDeleteSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/quotations/${id}/permanent`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),
    importSupplierQuotationsExcel: builder.mutation<{ success: boolean; data: any; message: string }, { file: File; tenantId?: string }>({
      query: ({ file, tenantId }) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: '/purchasing/quotations/import-excel',
          method: 'POST',
          params: { tenantId },
          body: formData,
        };
      },
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),
    selectSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/quotations/${id}/select`,
        method: 'POST',
      }),
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),
    rejectSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/quotations/${id}/reject`,
        method: 'POST',
      }),
      invalidatesTags: ['SupplierQuotation', 'Purchase'],
    }),

    // Legacy GRN & 3-way match
    getGoodsReceivedNotes: builder.query<GoodsReceivedNoteItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/grn',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createGoodsReceivedNote: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      purchaseOrderId: string;
      grnNumber: string;
    }>({
      query: (body) => ({
        url: '/purchasing/grn',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder', 'Inventory'],
    }),
    deleteGrn: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/grn/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder'],
    }),
    hardDeleteGrn: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/grn/${id}/permanent`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder'],
    }),
    approveGrn: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/grn/${id}/approve`,
        method: 'POST',
        params: { tenantId },
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder', 'Inventory'],
    }),
    audit3WayMatch: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      tenantId?: string;
      purchaseOrderId: string;
      grnId: string;
      invoiceId: string;
    }>({
      query: (body) => ({
        url: '/purchasing/3-way-match/audit',
        method: 'POST',
        body,
      }),
    }),

    // --- RFQ ENDPOINTS ---
    getRfqs: builder.query<RfqListItem[], { search?: string; itemType?: string; status?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/purchasing/rfqs',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    getRfqById: builder.query<RfqDetail, string>({
      query: (id) => `/purchasing/rfqs/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase'],
    }),
    getRfqsDropdown: builder.query<RfqDropdownItem[], void>({
      query: () => '/purchasing/rfqs/dropdown',
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    createRfq: builder.mutation<{ success: boolean; data: string; message: string }, CreateRfqPayload>({
      query: (body) => ({
        url: '/purchasing/rfqs',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase'],
    }),
    updateRfq: builder.mutation<{ success: boolean; message: string }, { id: string; body: CreateRfqPayload }>({
      query: ({ id, body }) => ({
        url: `/purchasing/rfqs/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Purchase'],
    }),
    deleteRfq: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/rfqs/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Purchase'],
    }),
    approveRfq: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/rfqs/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['Purchase'],
    }),
    rejectRfq: builder.mutation<{ success: boolean; message: string }, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/purchasing/rfqs/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Purchase'],
    }),
    closeRfq: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/rfqs/${id}/close`,
        method: 'POST',
      }),
      invalidatesTags: ['Purchase'],
    }),

    // --- ADVANCE COMPARATIVE STATEMENT (ACS) ENDPOINTS ---
    getAdvanceComparativeStatements: builder.query<AdvanceCsListItem[], { search?: string; office?: string; rfqStatus?: string; csStatus?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/purchasing/advance-comparative-statement',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    getAdvanceCsMatrix: builder.query<AdvanceCsMatrix, string>({
      query: (rfqId) => `/purchasing/advance-comparative-statement/${rfqId}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase'],
    }),
    saveAdvanceCs: builder.mutation<{ success: boolean; message: string }, SaveAdvanceCsPayload>({
      query: (body) => ({
        url: '/purchasing/advance-comparative-statement/save',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase'],
    }),
    createPoFromCs: builder.mutation<{ success: boolean; data: string; message: string }, CreatePoFromCsPayload>({
      query: (body) => ({
        url: '/purchasing/advance-comparative-statement/create-po',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder', 'SupplierQuotation'],
    }),
    approveComparativeStatement: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/comparative-statements/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['Purchase'],
    }),
    rejectComparativeStatement: builder.mutation<{ success: boolean; message: string }, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/purchasing/comparative-statements/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Purchase'],
    }),
    deleteComparativeStatement: builder.mutation<{ success: boolean; message: string }, string>({
      query: (rfqId) => ({
        url: `/purchasing/advance-comparative-statement/${rfqId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Purchase'],
    }),
    getComparativeStatements: builder.query<ComparativeStatementItem[], { search?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/purchasing/comparative-statements',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),

    // Dashboard Summary & Workflow Metrics (Phase 14)
    getProcurementDashboardSummary: builder.query<ProcurementDashboardSummary, { tenantId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/dashboard/summary',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase', 'PurchaseOrder', 'PurchaseRequisition', 'SupplierQuotation', 'PurchasePayment', 'Supplier'],
    }),
    getProcurementReportsDashboard: builder.query<{ kpi: Record<string, number>; charts: Record<string, any[]> }, void>({
      query: () => '/purchasing/reports/dashboard',
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase', 'PurchaseOrder', 'PurchasePayment', 'Supplier'],
    }),
    getPurchasingWorkflowMetrics: builder.query<Record<string, number>, void>({
      query: () => '/purchasing/workflow/metrics',
      transformResponse: (response: any) => response?.data || response || {},
      providesTags: ['Purchase', 'PurchaseOrder', 'PurchaseRequisition', 'SupplierQuotation', 'PurchasePayment'],
    }),

    // Goods Received Notes (GRN) (Phase 8)
    getGrnList: builder.query<GrnHeaderItem[], { tenantId?: string; search?: string; status?: string; inspectionStatus?: string; supplierId?: string; warehouseId?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/purchasing/grn',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    getGrnDetails: builder.query<GrnHeaderItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/grn/${id}`,
        params: tenantId ? { tenantId } : {},
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase'],
    }),
    createGrnFull: builder.mutation<any, any>({
      query: (body) => ({
        url: '/purchasing/grn',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder', 'Inventory'],
    }),
    updateGrn: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({
        url: `/purchasing/grn/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Purchase', 'PurchaseOrder', 'Inventory'],
    }),

    // Three-Way Matching (Phase 9)
    getThreeWayMatches: builder.query<ThreeWayMatchItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/bills/3-way-match',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    approveMatchVariance: builder.mutation<any, { id: string }>({
      query: (body) => ({
        url: '/purchasing/bills/match-approve',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase'],
    }),

    // Supplier Performance & Evaluation (Phase 13)
    getSupplierEvaluations: builder.query<SupplierEvaluationItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/suppliers/evaluations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    createSupplierEvaluation: builder.mutation<any, any>({
      query: (body) => ({
        url: '/purchasing/suppliers/evaluations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase'],
    }),

    // Import Procurement (LC) (Phase 8 / 14)
    getImportLcs: builder.query<ImportLcItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/imports/lcs',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    createImportLc: builder.mutation<any, any>({
      query: (body) => ({
        url: '/purchasing/imports/lcs',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase'],
    }),

    // Configurable Approval Workflows & Delegations (Phase 12)
    getApprovalWorkflows: builder.query<ApprovalWorkflowItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/approvals/workflows',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    createApprovalWorkflow: builder.mutation<any, any>({
      query: (body) => ({
        url: '/approvals/workflows',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'Workflow'],
    }),
    getApprovalDelegations: builder.query<ApprovalDelegationItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/approvals/delegations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase', 'Workflow'],
    }),
    createApprovalDelegation: builder.mutation<any, any>({
      query: (body) => ({
        url: '/approvals/delegations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'Workflow'],
    }),

    // --- PURCHASE RETURNS ---
    getPurchaseReturns: builder.query<PurchaseReturnHeaderItem[], {
      tenantId?: string;
      search?: string;
      status?: string;
      returnType?: string;
      supplierId?: string;
      fromDate?: string;
      toDate?: string;
    } | void>({
      query: (params) => ({
        url: '/purchasing/returns',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Purchase'],
    }),
    getPurchaseReturnById: builder.query<PurchaseReturnDetailsItem, string>({
      query: (id) => `/purchasing/returns/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase'],
    }),
    createPurchaseReturn: builder.mutation<{ success: boolean; data: string; message: string }, CreatePurchaseReturnPayload>({
      query: (body) => ({
        url: '/purchasing/returns',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Purchase', 'Inventory', 'Supplier'],
    }),
    approvePurchaseReturn: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/returns/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['Purchase', 'Inventory', 'Supplier'],
    }),
    rejectPurchaseReturn: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/purchasing/returns/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['Purchase'],
    }),
    deletePurchaseReturn: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/returns/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Purchase'],
    }),

    // --- ENTERPRISE PURCHASE REPORTS ENGINE ---
    getPurchaseReport: builder.query<PurchaseReportResult, {
      reportKey: string;
      fromDate?: string;
      toDate?: string;
      branchId?: string;
      warehouseId?: string;
      supplierId?: string;
      departmentId?: string;
      categoryId?: string;
      status?: string;
      paymentStatus?: string;
      search?: string;
    }>({
      query: ({ reportKey, ...params }) => ({
        url: `/purchasing/reports/${reportKey}`,
        params,
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Purchase', 'PurchaseOrder', 'PurchaseRequisition', 'SupplierQuotation', 'PurchasePayment', 'Supplier'],
    }),
  }),
});

export const {
  useGetPurchasesQuery,
  useGetPurchaseByIdQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useDeletePurchaseMutation,
  useHardDeletePurchaseMutation,
  useRecordPurchasePaymentMutation,
  useUpdatePurchaseStatusMutation,
  useCompletePurchaseMutation,
  useCancelPurchaseMutation,
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useGetPurchaseOrdersQuery,
  useGetPurchaseOrdersListQuery,
  useGetPurchaseOrderByIdQuery,
  useGetPurchaseOrderFullByIdQuery,
  useGetPurchaseOrderRemainingLinesQuery,
  useCreatePurchaseOrderMutation,
  useCreatePurchaseOrderFullMutation,
  useUpdatePurchaseOrderMutation,
  useUpdatePurchaseOrderFullMutation,
  useSendPurchaseOrderMutation,
  useCompletePurchaseOrderMutation,
  useCancelPurchaseOrderMutation,
  useApprovePurchaseOrderMutation,
  useRejectPurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
  useHardDeletePurchaseOrderMutation,
  useDeletePurchaseOrderFullMutation,
  useGetPurchasePaymentsQuery,
  useGetDueInvoicesQuery,
  useGetSupplierDuesQuery,
  useCreatePurchasePaymentMutation,
  useDeletePurchasePaymentMutation,
  useGetPurchasePaymentByIdQuery,
  useGetPurchaseRequisitionsListQuery,
  useGetPurchaseRequisitionByIdQuery,
  useCreatePurchaseRequisitionFullMutation,
  useUpdatePurchaseRequisitionFullMutation,
  useDeletePurchaseRequisitionMutation,
  useHardDeletePurchaseRequisitionMutation,
  useImportPurchaseRequisitionsMutation,
  useImportPurchaseRequisitionsExcelMutation,
  useGetPurchaseRequisitionPrintVoucherQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetSupplierQuotationsListQuery,
  useGetSupplierQuotationByIdQuery,
  useCreateSupplierQuotationFullMutation,
  useUpdateSupplierQuotationFullMutation,
  useDeleteSupplierQuotationMutation,
  useHardDeleteSupplierQuotationMutation,
  useImportSupplierQuotationsExcelMutation,
  useSelectSupplierQuotationMutation,
  useRejectSupplierQuotationMutation,
  useGetGoodsReceivedNotesQuery,
  useCreateGoodsReceivedNoteMutation,
  useDeleteGrnMutation,
  useHardDeleteGrnMutation,
  useApproveGrnMutation,
  useAudit3WayMatchMutation,
  // RFQ Hooks
  useGetRfqsQuery,
  useGetRfqByIdQuery,
  useGetRfqsDropdownQuery,
  useCreateRfqMutation,
  useUpdateRfqMutation,
  useDeleteRfqMutation,
  useApproveRfqMutation,
  useRejectRfqMutation,
  useCloseRfqMutation,
  // ACS & CS Hooks
  useGetAdvanceComparativeStatementsQuery,
  useGetAdvanceCsMatrixQuery,
  useSaveAdvanceCsMutation,
  useCreatePoFromCsMutation,
  useApproveComparativeStatementMutation,
  useRejectComparativeStatementMutation,
  useDeleteComparativeStatementMutation,
  useGetComparativeStatementsQuery,
  // Extended Modules Hooks (Phases 8-14)
  useGetProcurementDashboardSummaryQuery,
  useGetProcurementReportsDashboardQuery,
  useGetPurchasingWorkflowMetricsQuery,
  useGetGrnListQuery,
  useGetGrnDetailsQuery,
  useCreateGrnFullMutation,
  useUpdateGrnMutation,
  useGetThreeWayMatchesQuery,
  useApproveMatchVarianceMutation,
  useGetSupplierEvaluationsQuery,
  useCreateSupplierEvaluationMutation,
  useGetImportLcsQuery,
  useCreateImportLcMutation,
  useGetApprovalWorkflowsQuery,
  useCreateApprovalWorkflowMutation,
  useGetApprovalDelegationsQuery,
  useCreateApprovalDelegationMutation,
  // Purchase Returns
  useGetPurchaseReturnsQuery,
  useGetPurchaseReturnByIdQuery,
  useCreatePurchaseReturnMutation,
  useApprovePurchaseReturnMutation,
  useRejectPurchaseReturnMutation,
  useDeletePurchaseReturnMutation,
  useGetPurchaseReportQuery,
} = purchasingApi;

export interface PurchaseReportColumn {
  key: string;
  label: string;
  align: string;
  format: string;
}

export interface PurchaseReportResult {
  reportKey: string;
  title: string;
  category: string;
  columns: PurchaseReportColumn[];
  rows: Array<Record<string, any>>;
  summary: Record<string, any>;
  totalCount: number;
}

export interface PurchaseReturnItemDetail {
  id: string;
  returnId: string;
  productId: string;
  productVariantId?: string;
  productName: string;
  sku: string;
  variantName?: string;
  unitId?: string;
  unitName: string;
  quantity: number;
  unitCost: number;
  totalAmount: number;
  reason?: string;
  batchNumber?: string;
  lotNumber?: string;
  expiryDate?: string;
  serialNumbers: string[];
}

export interface PurchaseReturnHeaderItem {
  id: string;
  tenantId: string;
  companyId: string;
  returnNumber: string;
  purchaseOrderId?: string;
  purchaseId?: string;
  goodsReceivedNoteId?: string;
  warehouseId?: string;
  warehouseName?: string;
  poNumber?: string;
  purchaseInvoiceNo?: string;
  grnNumber?: string;
  supplierId: string;
  supplierName?: string;
  returnDate: string;
  returnType: string;
  totalAmount: number;
  status: string;
  approvalStatus: string;
  rejectionReason?: string;
  notes?: string;
  itemsCount: number;
  createdAt: string;
}

export interface PurchaseReturnDetailsItem extends PurchaseReturnHeaderItem {
  items: PurchaseReturnItemDetail[];
}

export interface CreatePurchaseReturnPayload {
  returnNumber?: string;
  purchaseOrderId?: string;
  purchaseId?: string;
  goodsReceivedNoteId?: string;
  warehouseId?: string;
  supplierId: string;
  returnDate?: string;
  returnType: string;
  totalAmount: number;
  status?: string;
  notes?: string;
  items: Array<{
    productId: string;
    productVariantId?: string;
    unitId?: string;
    quantity: number;
    unitCost: number;
    totalAmount: number;
    reason?: string;
    batchNumber?: string;
    lotNumber?: string;
    expiryDate?: string;
    serialNumbers?: string[];
  }>;
}
