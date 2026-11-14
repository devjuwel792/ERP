import { baseApi } from '../../services/baseApi';
import type { PurchaseOrderViewItem } from './PurchasingView';

export interface CreatePurchaseOrderRequest {
  tenantId: string;
  companyId: string;
  supplierId: string;
  poNumber: string;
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
}

export interface PurchaseRequisitionDetail extends PurchaseRequisitionRow {
  items: PurchaseRequisitionLineItem[];
}

export interface CreatePurchaseRequisitionLinePayload {
  productId: string;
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
  expiryDate?: string;
  isWarranty: boolean;
  warrantyMonths: number;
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
}

export interface UpdatePurchasePayload {
  supplierId: string;
  warehouseId?: string;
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
      invalidatesTags: ['Purchase', 'Inventory'],
    }),
    updatePurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: UpdatePurchasePayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/purchases/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Purchase'],
    }),
    deletePurchase: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/purchases/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Purchase'],
    }),
    recordPurchasePayment: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: RecordPaymentPayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/purchases/${id}/payments`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Purchase'],
    }),
    updatePurchaseStatus: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `/purchasing/purchases/${id}/status`,
        method: 'POST',
        body: { status },
      }),
      invalidatesTags: ['Purchase', 'Inventory'],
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
      invalidatesTags: ['Purchase'],
    }),

    // Suppliers
    getSuppliers: builder.query<SupplierItem[], { tenantId?: string; companyId?: string } | void>({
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
      invalidatesTags: ['Supplier'],
    }),
    updateSupplier: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: UpdateSupplierPayload }>({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Supplier'],
    }),
    deleteSupplier: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/suppliers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Supplier'],
    }),

    // Purchase Orders (Existing CQRS)
    getPurchaseOrders: builder.query<PurchaseOrderViewItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/orders',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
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
    createPurchaseOrder: builder.mutation<{ success: boolean; data: string; message: string }, CreatePurchaseOrderRequest>({
      query: (body) => ({
        url: '/purchasing/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    updatePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, UpdatePurchaseOrderRequest>({
      query: ({ id, ...body }) => ({
        url: `/purchasing/orders/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    deletePurchaseOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/purchasing/orders/${id}`,
        method: 'DELETE',
        params: { tenantId, deletedBy },
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    // --- PURCHASE REQUISITIONS (100% REPLICATED) ---
    getPurchaseRequisitionsList: builder.query<PurchaseRequisitionListResponse, {
      tenantId?: string;
      companyId?: string;
      search?: string;
      priority?: string;
      status?: string;
      departmentId?: string;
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
      invalidatesTags: ['PurchaseRequisition'],
    }),
    updatePurchaseRequisitionFull: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: CreatePurchaseRequisitionPayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/requisitions/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['PurchaseRequisition'],
    }),
    deletePurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/requisitions/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['PurchaseRequisition'],
    }),
    approvePurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/requisitions/${id}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['PurchaseRequisition'],
    }),
    rejectPurchaseRequisition: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/purchasing/requisitions/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['PurchaseRequisition'],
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
      invalidatesTags: ['SupplierQuotation'],
    }),
    updateSupplierQuotationFull: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; data: CreateSupplierQuotationPayload }>({
      query: ({ id, data }) => ({
        url: `/purchasing/quotations/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['SupplierQuotation'],
    }),
    deleteSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/purchasing/quotations/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['SupplierQuotation'],
    }),
    selectSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/quotations/${id}/select`,
        method: 'POST',
      }),
      invalidatesTags: ['SupplierQuotation'],
    }),
    rejectSupplierQuotation: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/purchasing/quotations/${id}/reject`,
        method: 'POST',
      }),
      invalidatesTags: ['SupplierQuotation'],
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
  }),
});

export const {
  useGetPurchasesQuery,
  useGetPurchaseByIdQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useDeletePurchaseMutation,
  useRecordPurchasePaymentMutation,
  useUpdatePurchaseStatusMutation,
  useCompletePurchaseMutation,
  useCancelPurchaseMutation,
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useGetPurchaseOrdersQuery,
  useGetPurchaseOrderByIdQuery,
  useCreatePurchaseOrderMutation,
  useUpdatePurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
  useGetPurchaseRequisitionsListQuery,
  useGetPurchaseRequisitionByIdQuery,
  useCreatePurchaseRequisitionFullMutation,
  useUpdatePurchaseRequisitionFullMutation,
  useDeletePurchaseRequisitionMutation,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetSupplierQuotationsListQuery,
  useGetSupplierQuotationByIdQuery,
  useCreateSupplierQuotationFullMutation,
  useUpdateSupplierQuotationFullMutation,
  useDeleteSupplierQuotationMutation,
  useSelectSupplierQuotationMutation,
  useRejectSupplierQuotationMutation,
  useGetGoodsReceivedNotesQuery,
  useCreateGoodsReceivedNoteMutation,
  useAudit3WayMatchMutation,
} = purchasingApi;
