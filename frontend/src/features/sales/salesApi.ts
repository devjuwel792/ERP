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

export const salesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSalesOrders: builder.query<SalesOrderItem[], { tenantId?: string; companyId?: string }>({
      query: (params) => ({
        url: '/sales/orders',
        params,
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
  }),
});

export const {
  useGetSalesOrdersQuery,
  useGetSalesOrderByIdQuery,
  useCreateSalesOrderMutation,
  useUpdateSalesOrderMutation,
  useDeleteSalesOrderMutation,
} = salesApi;

