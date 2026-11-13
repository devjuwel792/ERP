import { baseApi } from '../../services/baseApi';

export interface PosSaleItem {
  id: string;
  receiptNumber: string;
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
}

export interface PosShiftItem {
  id: string;
  cashierName: string;
  openingCash: number;
  closingCash: number;
  totalSales: number;
  status: string;
}

export const posApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTodaySales: builder.query<PosSaleItem[], { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/pos/register/today',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['PosSale'],
    }),
    getTerminals: builder.query<any[], { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/pos/terminals',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    checkoutPosOrder: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      branchId?: string;
      totalAmount: number;
      paymentMethod: string;
      items: Array<{ productId: string; quantity: number; unitPrice: number }>;
    }>({
      query: (body) => ({
        url: '/pos/terminal/checkout',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PosSale'],
    }),
    getPosShifts: builder.query<PosShiftItem[], { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/pos/shifts',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    startShift: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      cashierId?: string;
      openingCash: number;
    }>({
      query: (body) => ({
        url: '/pos/shifts/start',
        method: 'POST',
        body,
      }),
    }),
    reconcileShift: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      shiftId: string;
      closingCash: number;
    }>({
      query: (body) => ({
        url: '/pos/shifts/reconcile',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetTodaySalesQuery,
  useGetTerminalsQuery,
  useCheckoutPosOrderMutation,
  useGetPosShiftsQuery,
  useStartShiftMutation,
  useReconcileShiftMutation,
} = posApi;

