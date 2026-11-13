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
} = salesApi;
