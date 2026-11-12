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
    createSalesOrder: builder.mutation<{ success: boolean; data: string; message: string }, CreateSalesOrderRequest>({
      query: (body) => ({
        url: '/sales/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SalesOrder'],
    }),
  }),
});

export const { useGetSalesOrdersQuery, useCreateSalesOrderMutation } = salesApi;

