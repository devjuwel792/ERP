import { baseApi } from '../../services/baseApi';

export interface EcomSaleListItem {
  id: string;
  invoice_no: string;
  customer_id?: string;
  customer_name?: string;
  warehouse_id?: string;
  warehouse_name?: string;
  sale_date: string;
  sale_to: string;
  sub_total: number;
  total_discount: number;
  total_tax: number;
  shipping_cost: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: string;
  sales_status: string;
  notes?: string;
}

export interface EcomSalesListResponse {
  success: boolean;
  data: EcomSaleListItem[];
  total: number;
  page: number;
  totalPage: number;
  isNextPage: boolean;
  isPrevPage: boolean;
}

export interface EcomSalesCartItem {
  id: string;
  cart_number: string;
  customer_id?: string;
  customer_name?: string;
  warehouse_id?: string;
  warehouse_name?: string;
  status: string;
  sub_total: number;
  discount_amount: number;
  tax_amount: number;
  grand_total: number;
  items_count: number;
  notes?: string;
  created_at: string;
}

export interface EcomWarrantyClaimItem {
  id: string;
  claim_number: string;
  warranty_id: string;
  claim_date: string;
  description: string;
  status: string;
  approval_status: string;
  resolution?: string;
  serial_number?: string;
  product_name?: string;
}

export const ecommerceSalesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // ── Sales ──
    getEcomSales: builder.query<EcomSalesListResponse, { search?: string; status?: string; page?: number; limit?: number } | void>({
      query: (params) => ({
        url: '/ecommerce/sales',
        params: params || {},
      }),
    }),
    getEcomSaleById: builder.query<any, string>({
      query: (id) => `/ecommerce/sales/${id}`,
      transformResponse: (res: any) => res?.data || res,
    }),
    createEcomSale: builder.mutation<{ success: boolean; data: string; message: string }, any>({
      query: (body) => ({
        url: '/ecommerce/sales',
        method: 'POST',
        body,
      }),
    }),
    updateEcomSale: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; body: any }>({
      query: ({ id, body }) => ({
        url: `/ecommerce/sales/${id}`,
        method: 'PUT',
        body,
      }),
    }),
    completeEcomSale: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/sales/${id}/complete`,
        method: 'POST',
      }),
    }),
    cancelEcomSale: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/sales/${id}/cancel`,
        method: 'POST',
      }),
    }),
    deleteEcomSale: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/sales/${id}`,
        method: 'DELETE',
      }),
    }),
    hardDeleteEcomSale: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/sales/${id}/permanent`,
        method: 'DELETE',
      }),
    }),

    // ── Sales Carts ──
    getEcomSalesCarts: builder.query<{ success: boolean; data: EcomSalesCartItem[]; total: number; page: number; totalPage: number }, { search?: string; status?: string; page?: number; limit?: number } | void>({
      query: (params) => ({
        url: '/ecommerce/sales-carts',
        params: params || {},
      }),
    }),
    getEcomSalesCartById: builder.query<any, string>({
      query: (id) => `/ecommerce/sales-carts/${id}`,
      transformResponse: (res: any) => res?.data || res,
    }),
    createEcomSalesCart: builder.mutation<{ success: boolean; data: string; message: string }, any>({
      query: (body) => ({
        url: '/ecommerce/sales-carts',
        method: 'POST',
        body,
      }),
    }),
    updateEcomSalesCart: builder.mutation<{ success: boolean; message: string }, { id: string; body: any }>({
      query: ({ id, body }) => ({
        url: `/ecommerce/sales-carts/${id}`,
        method: 'PUT',
        body,
      }),
    }),
    checkoutEcomSalesCart: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/sales-carts/${id}/checkout`,
        method: 'POST',
      }),
    }),
    deleteEcomSalesCart: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/sales-carts/${id}`,
        method: 'DELETE',
      }),
    }),

    // ── Warranty Claims ──
    getEcomWarrantyClaims: builder.query<{ success: boolean; data: EcomWarrantyClaimItem[]; total: number; page: number; totalPage: number }, { search?: string; status?: string; page?: number; limit?: number } | void>({
      query: (params) => ({
        url: '/ecommerce/warranty-claims',
        params: params || {},
      }),
    }),
    getEcomWarrantyClaimById: builder.query<EcomWarrantyClaimItem, string>({
      query: (id) => `/ecommerce/warranty-claims/${id}`,
      transformResponse: (res: any) => res?.data || res,
    }),
    updateEcomWarrantyClaim: builder.mutation<{ success: boolean; message: string }, { id: string; body: any }>({
      query: ({ id, body }) => ({
        url: `/ecommerce/warranty-claims/${id}`,
        method: 'PUT',
        body,
      }),
    }),
    deleteEcomWarrantyClaim: builder.mutation<{ success: boolean; message: string }, string>({
      query: (id) => ({
        url: `/ecommerce/warranty-claims/${id}`,
        method: 'DELETE',
      }),
    }),

    // ── Sale Returns & Warranties (from SalesController) ──
    getEcomSaleReturns: builder.query<any[], void>({
      query: () => '/sales/returns',
      transformResponse: (res: any) => res?.data || res || [],
    }),
    createEcomSaleReturn: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales/returns', method: 'POST', body }),
    }),
    updateEcomSaleReturn: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/sales/returns/${id}`, method: 'PUT', body }),
    }),
    deleteEcomSaleReturn: builder.mutation<any, string>({
      query: (id) => ({ url: `/sales/returns/${id}`, method: 'DELETE' }),
    }),
    approveEcomSaleReturn: builder.mutation<any, { id: string }>({
      query: ({ id }) => ({ url: `/sales/returns/${id}/approve`, method: 'POST' }),
    }),
    rejectEcomSaleReturn: builder.mutation<any, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({ url: `/sales/returns/${id}/reject`, method: 'POST', body: { reason } }),
    }),
    getEcomWarranties: builder.query<any[], void>({
      query: () => '/sales/warranties',
      transformResponse: (res: any) => res?.data || res || [],
    }),
    createEcomWarrantyClaim: builder.mutation<any, any>({
      query: (body) => ({ url: '/sales/warranties/claims', method: 'POST', body }),
    }),
  }),
});

export const {
  useGetEcomSalesQuery,
  useGetEcomSaleByIdQuery,
  useCreateEcomSaleMutation,
  useUpdateEcomSaleMutation,
  useCompleteEcomSaleMutation,
  useCancelEcomSaleMutation,
  useDeleteEcomSaleMutation,
  useHardDeleteEcomSaleMutation,
  useGetEcomSalesCartsQuery,
  useGetEcomSalesCartByIdQuery,
  useCreateEcomSalesCartMutation,
  useUpdateEcomSalesCartMutation,
  useCheckoutEcomSalesCartMutation,
  useDeleteEcomSalesCartMutation,
  useGetEcomWarrantyClaimsQuery,
  useGetEcomWarrantyClaimByIdQuery,
  useUpdateEcomWarrantyClaimMutation,
  useDeleteEcomWarrantyClaimMutation,
  useGetEcomSaleReturnsQuery,
  useCreateEcomSaleReturnMutation,
  useUpdateEcomSaleReturnMutation,
  useDeleteEcomSaleReturnMutation,
  useApproveEcomSaleReturnMutation,
  useRejectEcomSaleReturnMutation,
  useGetEcomWarrantiesQuery,
  useCreateEcomWarrantyClaimMutation,
} = ecommerceSalesApi;
