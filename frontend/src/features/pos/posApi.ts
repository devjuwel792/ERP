import { baseApi } from '../../services/baseApi';

export interface PosCounterItem {
  id: string;
  tenantId: string;
  branchId: string;
  branchName: string;
  branchCode: string;
  counterName: string;
  counterCode: string;
  terminalId?: string;
  printerName: string;
  defaultPaymentMethod: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface PosCashMovementItem {
  id: string;
  tenantId: string;
  counterId: string;
  shiftId?: string;
  movementType: 'cash_in' | 'cash_out' | 'expense' | 'adjustment';
  amount: number;
  reason?: string;
  performedBy: string;
  createdAt: string;
}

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
    // --- COUNTERS (HQ & Branch) ---
    getPosCounters: builder.query<PosCounterItem[], { branchId?: string } | void>({
      query: (params) => ({
        url: '/pos/counters',
        params: params?.branchId ? { branchId: params.branchId } : {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['PosCounter'],
    }),

    getPosCounterById: builder.query<PosCounterItem, string>({
      query: (id) => `/pos/counters/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: (_result, _error, id) => [{ type: 'PosCounter', id }],
    }),

    createPosCounter: builder.mutation<{ success: boolean; data: string; message: string }, {
      branchId: string;
      counterName: string;
      counterCode: string;
      printerName?: string;
      defaultPaymentMethod?: string;
      description?: string;
      terminalId?: string;
    }>({
      query: (body) => ({
        url: '/pos/counters',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PosCounter'],
    }),

    updatePosCounter: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      counterName: string;
      printerName?: string;
      defaultPaymentMethod?: string;
      description?: string;
      isActive: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/pos/counters/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['PosCounter'],
    }),

    deletePosCounter: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/pos/counters/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PosCounter'],
    }),

    toggleCounterStatus: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/pos/counters/${id}/toggle-status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['PosCounter'],
    }),

    // --- CASH MOVEMENTS ---
    getCashMovements: builder.query<PosCashMovementItem[], string>({
      query: (counterId) => `/pos/counters/${counterId}/movements`,
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['PosMovement'],
    }),

    logCashMovement: builder.mutation<{ success: boolean; data: string; message: string }, {
      counterId: string;
      movementType: string;
      amount: number;
      reason?: string;
      shiftId?: string;
    }>({
      query: (body) => ({
        url: '/pos/counters/movements',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PosMovement'],
    }),

    // --- SALES & SHIFTS ---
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
  useGetPosCountersQuery: useGetCountersQuery,
  useGetPosCounterByIdQuery: useGetCounterByIdQuery,
  useCreatePosCounterMutation: useCreateCounterMutation,
  useUpdatePosCounterMutation: useUpdateCounterMutation,
  useDeletePosCounterMutation: useDeleteCounterMutation,
  useToggleCounterStatusMutation,
  useGetCashMovementsQuery,
  useLogCashMovementMutation,
  useGetTodaySalesQuery,
  useGetTerminalsQuery,
  useCheckoutPosOrderMutation,
  useGetPosShiftsQuery,
  useStartShiftMutation,
  useReconcileShiftMutation,
} = posApi;
