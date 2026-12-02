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
    getSalesOrderById: builder.query<SalesOrderItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/sales/orders/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['SalesOrder'],
    }),
    createSalesOrder: builder.mutation<{ success: boolean; data: string; message: string }, CreateSalesOrderRequest>({
      query: (body) => ({
        url: '/sales/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SalesOrder'],
    }),
    updateSalesOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, UpdateSalesOrderRequest>({
      query: ({ id, ...body }) => ({
        url: `/sales/orders/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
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
    getQuotations: builder.query<SalesQuotationItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/sales/quotations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createQuotation: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      customerId: string;
      quotationNumber: string;
      totalAmount: number;
      validUntil?: string;
    }>({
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
    getSalesReturnsList: builder.query<any[], void>({
      query: () => '/sales/returns',
      transformResponse: (res: any) => res?.data || [],
    }),
    createSalesReturnRecord: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales/returns', method: 'POST', body }),
    }),
  }),
});

export const {
  useGetSalesOrdersQuery,
  useGetSalesOrderByIdQuery,
  useCreateSalesOrderMutation,
  useUpdateSalesOrderMutation,
  useDeleteSalesOrderMutation,
  useGetQuotationsQuery,
  useCreateQuotationMutation,
  useGetDeliveryChallansQuery,
  useCreateDeliveryChallanMutation,
  useGetDeliverySchedulesQuery,
  useCreateDeliveryScheduleMutation,
  useGetSalesCollectionsDueSummaryQuery,
  useGetSalesCollectionsQuery,
  useCreateSalesCollectionMutation,
  useGetFieldCollectionsQuery,
  useCreateFieldCollectionMutation,
  useDepositFieldCollectionsMutation,
  useGetSalesTargetsQuery,
  useCreateSalesTargetMutation,
  useUpdateSalesTargetMutation,
  useGetSalesReturnsListQuery,
  useCreateSalesReturnRecordMutation,
} = salesApi;
