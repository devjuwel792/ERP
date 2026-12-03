import { baseApi } from '../../services/baseApi';
import type { SalesOrderItem } from './SalesOrdersList';

export interface CreateSalesOrderRequest {
  tenantId: string;
  companyId: string;
  customerId: string;
  orderNumber: string;
  orderDate: string;
  totalAmount: number;
}

export interface UpdateSalesOrderRequest {
  tenantId: string;
  id: string;
  status: string;
  totalAmount: number;
  updatedBy: string;
}

export interface SalesQuotationItem {
  id: string;
  quotationNumber: string;
  customerName: string;
  validUntil: string;
  totalAmount: number;
  status: string;
}

export interface DeliveryChallanItem {
  id: string;
  challanNumber: string;
  salesOrderId: string;
  customerName?: string;
  dispatchDate: string;
  vehicleNumber?: string;
  status: string;
}

export const salesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSalesOrders: builder.query<SalesOrderItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/sales/orders',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['SalesOrder'],
    }),
    getSalesOrderById: builder.query<{ order: any; items: any[] }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/sales/orders/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['SalesOrder'],
    }),
    createSalesOrder: builder.mutation<{ success: boolean; data: string; message: string }, any>({
      query: (body) => ({
        url: '/sales/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SalesOrder'],
    }),
    updateSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; [key: string]: any }>({
      query: ({ id, ...body }) => ({
        url: `/sales/orders/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['SalesOrder'],
    }),
    approveSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({ url: `/sales/orders/${id}/approve`, method: 'POST' }),
      invalidatesTags: ['SalesOrder'],
    }),
    processSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({ url: `/sales/orders/${id}/process`, method: 'POST' }),
      invalidatesTags: ['SalesOrder'],
    }),
    deliverSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({ url: `/sales/orders/${id}/deliver`, method: 'POST' }),
      invalidatesTags: ['SalesOrder'],
    }),
    cancelSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({ url: `/sales/orders/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['SalesOrder'],
    }),
    invoiceSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({ url: `/sales/orders/${id}/invoice`, method: 'POST' }),
      invalidatesTags: ['SalesOrder'],
    }),
    deleteSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/sales/orders/${id}`,
        method: 'DELETE',
        params: { tenantId, deletedBy },
      }),
      invalidatesTags: ['SalesOrder'],
    }),
    hardDeleteSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({ url: `/sales/orders/${id}/permanent`, method: 'DELETE' }),
      invalidatesTags: ['SalesOrder'],
    }),
    getQuotations: builder.query<any[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/sales/quotations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    getQuotationById: builder.query<{ quotation: any; items: any[] }, string>({
      query: (id) => `/sales/quotations/${id}`,
      transformResponse: (response: any) => response?.data || response,
    }),
    createQuotation: builder.mutation<{ success: boolean; data: string; message: string }, any>({
      query: (body) => ({
        url: '/sales/quotations',
        method: 'POST',
        body,
      }),
    }),
    getDeliveryChallans: builder.query<DeliveryChallanItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/sales/challans',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createDeliveryChallan: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      salesOrderId: string;
      challanNumber: string;
      vehicleNumber?: string;
    }>({
      query: (body) => ({
        url: '/sales/challans',
        method: 'POST',
        body,
      }),
    }),
    getDeliverySchedules: builder.query<any[], { search?: string; status?: string } | void>({
      query: (params) => ({ url: '/sales-mgmt/delivery-schedules', params: params || {} }),
      transformResponse: (res: any) => res?.data || [],
    }),
    createDeliverySchedule: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales-mgmt/delivery-schedules', method: 'POST', body }),
    }),
    getSalesCollectionsDueSummary: builder.query<any[], { search?: string } | void>({
      query: (params) => ({ url: '/sales-mgmt/collections/due-summary', params: params || {} }),
      transformResponse: (res: any) => res?.data || [],
    }),
    getSalesCollections: builder.query<any[], { search?: string; isAdvance?: boolean } | void>({
      query: (params) => ({ url: '/sales-mgmt/collections', params: params || {} }),
      transformResponse: (res: any) => res?.data || [],
    }),
    createSalesCollection: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales-mgmt/collections', method: 'POST', body }),
    }),
    getFieldCollections: builder.query<any[], { search?: string; collectionType?: string } | void>({
      query: (params) => ({ url: '/sales-mgmt/field-collections', params: params || {} }),
      transformResponse: (res: any) => res?.data || [],
    }),
    createFieldCollection: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales-mgmt/field-collections', method: 'POST', body }),
    }),
    depositFieldCollections: builder.mutation<any, { ids: string[]; depositBankAccNo?: string }>({
      query: (body) => ({ url: '/sales-mgmt/field-collections/deposit', method: 'POST', body }),
    }),
    getSalesTargets: builder.query<any[], { targetType?: string } | void>({
      query: (params) => ({ url: '/sales-mgmt/targets', params: params || {} }),
      transformResponse: (res: any) => res?.data || [],
    }),
    createSalesTarget: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales-mgmt/targets', method: 'POST', body }),
    }),
    updateSalesTarget: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales-mgmt/targets/${id}`, method: 'PUT', body }),
    }),
    deleteSalesTarget: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales-mgmt/targets/${id}`, method: 'DELETE' }),
    }),
    updateQuotation: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales/quotations/${id}`, method: 'PUT', body }),
    }),
    deleteQuotation: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/quotations/${id}`, method: 'DELETE' }),
    }),
    hardDeleteQuotation: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/quotations/${id}/permanent`, method: 'DELETE' }),
    }),
    approveQuotation: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/quotations/${id}/approve`, method: 'POST' }),
    }),
    updateDeliveryChallan: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales/challans/${id}`, method: 'PUT', body }),
    }),
    deleteDeliveryChallan: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/challans/${id}`, method: 'DELETE' }),
    }),
    updateDeliverySchedule: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales-mgmt/delivery-schedules/${id}`, method: 'PUT', body }),
    }),
    deleteDeliverySchedule: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales-mgmt/delivery-schedules/${id}`, method: 'DELETE' }),
    }),
    updateSalesCollection: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales-mgmt/collections/${id}`, method: 'PUT', body }),
    }),
    deleteSalesCollection: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales-mgmt/collections/${id}`, method: 'DELETE' }),
    }),
    updateFieldCollection: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales-mgmt/field-collections/${id}`, method: 'PUT', body }),
    }),
    deleteFieldCollection: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales-mgmt/field-collections/${id}`, method: 'DELETE' }),
    }),
    getSalesReturnsList: builder.query<any[], void>({
      query: () => '/sales/returns',
      transformResponse: (res: any) => res?.data || [],
    }),
    createSalesReturnRecord: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales/returns', method: 'POST', body }),
    }),
    updateSalesReturnRecord: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales/returns/${id}`, method: 'PUT', body }),
    }),
    deleteSalesReturnRecord: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/returns/${id}`, method: 'DELETE' }),
    }),
    updateWarrantyClaimRecord: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales/warranties/claims/${id}`, method: 'PUT', body }),
    }),
    deleteWarrantyClaimRecord: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/warranties/claims/${id}`, method: 'DELETE' }),
    }),
  }),
});

export const {
  useGetSalesOrdersQuery,
  useGetSalesOrderByIdQuery,
  useCreateSalesOrderMutation,
  useUpdateSalesOrderMutation,
  useApproveSalesOrderMutation,
  useProcessSalesOrderMutation,
  useDeliverSalesOrderMutation,
  useCancelSalesOrderMutation,
  useInvoiceSalesOrderMutation,
  useDeleteSalesOrderMutation,
  useHardDeleteSalesOrderMutation,
  useGetQuotationsQuery,
  useGetQuotationByIdQuery,
  useCreateQuotationMutation,
  useUpdateQuotationMutation,
  useDeleteQuotationMutation,
  useHardDeleteQuotationMutation,
  useApproveQuotationMutation,
  useGetDeliveryChallansQuery,
  useCreateDeliveryChallanMutation,
  useUpdateDeliveryChallanMutation,
  useDeleteDeliveryChallanMutation,
  useGetDeliverySchedulesQuery,
  useCreateDeliveryScheduleMutation,
  useUpdateDeliveryScheduleMutation,
  useDeleteDeliveryScheduleMutation,
  useGetSalesCollectionsDueSummaryQuery,
  useGetSalesCollectionsQuery,
  useCreateSalesCollectionMutation,
  useUpdateSalesCollectionMutation,
  useDeleteSalesCollectionMutation,
  useGetFieldCollectionsQuery,
  useCreateFieldCollectionMutation,
  useUpdateFieldCollectionMutation,
  useDeleteFieldCollectionMutation,
  useDepositFieldCollectionsMutation,
  useGetSalesTargetsQuery,
  useCreateSalesTargetMutation,
  useUpdateSalesTargetMutation,
  useDeleteSalesTargetMutation,
  useGetSalesReturnsListQuery,
  useCreateSalesReturnRecordMutation,
  useUpdateSalesReturnRecordMutation,
  useDeleteSalesReturnRecordMutation,
  useUpdateWarrantyClaimRecordMutation,
  useDeleteWarrantyClaimRecordMutation,
} = salesApi;
