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

export const purchasingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
