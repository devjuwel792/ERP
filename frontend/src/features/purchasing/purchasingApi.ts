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

export const purchasingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPurchaseOrders: builder.query<PurchaseOrderViewItem[], { tenantId?: string; companyId?: string }>({
      query: (params) => ({
        url: '/purchasing/orders',
        params,
      }),
      transformResponse: (response: any) => response?.data || response || [],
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
  }),
});

export const { useGetPurchaseOrdersQuery, useCreatePurchaseOrderMutation } = purchasingApi;

