import { baseApi } from '../../services/baseApi';

export interface EcommerceOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  channel: string;
  totalAmount: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  itemsCount: number;
}

export const ecommerceApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEcommerceOrders: builder.query<EcommerceOrderItem[], { tenantId?: string; channel?: string } | void>({
      query: (params) => ({
        url: '/ecommerce/orders',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Ecommerce'],
    }),
    createEcommerceOrder: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      orderNumber: string;
      customerName: string;
      channel: string;
      totalAmount: number;
      paymentStatus: string;
      fulfillmentStatus: string;
      itemsCount: number;
    }>({
      query: (body) => ({
        url: '/ecommerce/orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Ecommerce'],
    }),
    updateEcommerceOrderStatus: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      fulfillmentStatus: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/ecommerce/orders/${id}/status`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Ecommerce'],
    }),
  }),
});

export const {
  useGetEcommerceOrdersQuery,
  useCreateEcommerceOrderMutation,
  useUpdateEcommerceOrderStatusMutation,
} = ecommerceApi;

