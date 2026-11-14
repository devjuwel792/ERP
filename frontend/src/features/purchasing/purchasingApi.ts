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
    getRequisitions: builder.query<PurchaseRequisitionItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/purchasing/requisitions',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createRequisition: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      companyId?: string;
      departmentId?: string;
      departmentName?: string;
      requestedBy?: string;
      requisitionNumber: string;
      estimatedTotal: number;
      notes?: string;
    }>({
      query: (body) => ({
        url: '/purchasing/requisitions',
        method: 'POST',
        body,
      }),
    }),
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
  useGetRequisitionsQuery,
  useCreateRequisitionMutation,
  useGetGoodsReceivedNotesQuery,
  useCreateGoodsReceivedNoteMutation,
  useAudit3WayMatchMutation,
} = purchasingApi;
