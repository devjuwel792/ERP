import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../../app/store';

const unwrap = <T>(res: any): T => (res && typeof res === 'object' && 'data' in res ? res.data : res) as T;

export interface TransferFilterParams {
  tab?: string;
  search?: string;
  status?: string;
  fromOffice?: string;
  fromWarehouse?: string;
  toOffice?: string;
  toWarehouse?: string;
  requestTo?: string;
  fromDate?: string;
  toDate?: string;
}

export const inventoryTransferApi = createApi({
  reducerPath: 'inventoryTransferApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/v1',
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state?.auth?.accessToken;
      const branchId = state?.auth?.currentBranchId;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      if (branchId) headers.set('X-Branch-Id', branchId);
      return headers;
    },
  }),
  tagTypes: ['TransferRequests', 'Transfers', 'TransferReturns', 'TransferLookups'],
  endpoints: (builder) => ({
    getTransferRequests: builder.query<any[], TransferFilterParams | void>({
      query: (params) => ({ url: '/inventory/transfer-requests', params: params || {} }),
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferRequests'],
    }),
    getTransferRequestById: builder.query<any, string>({
      query: (id) => `/inventory/transfer-requests/${id}`,
      transformResponse: (res: any) => unwrap<any>(res),
      providesTags: ['TransferRequests'],
    }),
    createTransferRequest: builder.mutation<any, any>({
      query: (body) => ({ url: '/inventory/transfer-requests', method: 'POST', body }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['TransferRequests', 'TransferLookups'],
    }),
    approveTransferRequest: builder.mutation<any, string>({
      query: (id) => ({ url: `/inventory/transfer-requests/${id}/approve`, method: 'POST' }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['TransferRequests', 'Transfers'],
    }),
    rejectTransferRequest: builder.mutation<any, string>({
      query: (id) => ({ url: `/inventory/transfer-requests/${id}/reject`, method: 'POST' }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['TransferRequests'],
    }),
    issueTransferRequest: builder.mutation<
      any,
      {
        id: string;
        transferDate?: string;
        narration?: string;
        loadingTime?: string;
        issuedBy?: string;
        itemIssues?: Array<{ itemId?: string; productId?: string; issueQty: number; remarks?: string }>;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/inventory/transfer-requests/${id}/issue`,
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['TransferRequests', 'Transfers', 'TransferLookups'],
    }),
    getTransfers: builder.query<any[], TransferFilterParams | void>({
      query: (params) => ({ url: '/inventory/transfers', params: params || {} }),
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['Transfers'],
    }),
    getTransferById: builder.query<any, string>({
      query: (id) => `/inventory/transfers/${id}`,
      transformResponse: (res: any) => unwrap<any>(res),
      providesTags: ['Transfers'],
    }),
    directTransferOut: builder.mutation<any, any>({
      query: (body) => ({ url: '/inventory/transfers/direct-out', method: 'POST', body }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['Transfers', 'TransferLookups'],
    }),
    receiveTransfer: builder.mutation<
      any,
      {
        id: string;
        receiveAll: boolean;
        receiveDate: string;
        receiverName?: string;
        itemReceives?: Array<{ itemId?: string; productId?: string; receiveQty: number; remarks?: string }>;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/inventory/transfers/${id}/receive`,
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['Transfers', 'TransferRequests', 'TransferLookups'],
    }),
    returnTransfer: builder.mutation<
      any,
      {
        id: string;
        returnDate?: string;
        reason: string;
        createdBy?: string;
        itemReturns: Array<{ itemId?: string; productId?: string; returnQty: number; remarks?: string }>;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/inventory/transfers/${id}/return`,
        method: 'POST',
        body,
      }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['Transfers', 'TransferReturns', 'TransferLookups'],
    }),
    getTransferReturns: builder.query<any[], TransferFilterParams | void>({
      query: (params) => ({ url: '/inventory/transfer-returns', params: params || {} }),
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferReturns'],
    }),
    approveTransferReturn: builder.mutation<any, string>({
      query: (id) => ({ url: `/inventory/transfer-returns/${id}/approve`, method: 'POST' }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['TransferReturns', 'Transfers', 'TransferLookups'],
    }),
    rejectTransferReturn: builder.mutation<any, string>({
      query: (id) => ({ url: `/inventory/transfer-returns/${id}/reject`, method: 'POST' }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['TransferReturns', 'Transfers'],
    }),
    uploadTransfersSpreadsheet: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: '/inventory/transfers/upload',
        method: 'POST',
        body: formData,
      }),
      transformResponse: (res: any) => unwrap<any>(res),
      invalidatesTags: ['Transfers', 'TransferLookups'],
    }),
    // Real ERP master lookups
    getTransferOffices: builder.query<any[], void>({
      query: () => '/branches',
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferLookups'],
    }),
    getTransferWarehouses: builder.query<any[], void>({
      query: () => '/warehouses',
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferLookups'],
    }),
    getTransferProducts: builder.query<any[], void>({
      query: () => '/products',
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferLookups'],
    }),
    getTransferStockBalances: builder.query<any[], void>({
      query: () => '/inventory/stock-balances',
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferLookups'],
    }),
    getTransferEmployees: builder.query<any[], void>({
      query: () => '/hrm/employees',
      transformResponse: (res: any) => unwrap<any[]>(res) || [],
      providesTags: ['TransferLookups'],
    }),
  }),
});

export const {
  useGetTransferRequestsQuery,
  useGetTransferRequestByIdQuery,
  useCreateTransferRequestMutation,
  useApproveTransferRequestMutation,
  useRejectTransferRequestMutation,
  useIssueTransferRequestMutation,
  useGetTransfersQuery,
  useGetTransferByIdQuery,
  useDirectTransferOutMutation,
  useReceiveTransferMutation,
  useReturnTransferMutation,
  useGetTransferReturnsQuery,
  useApproveTransferReturnMutation,
  useRejectTransferReturnMutation,
  useUploadTransfersSpreadsheetMutation,
  useGetTransferOfficesQuery,
  useGetTransferWarehousesQuery,
  useGetTransferProductsQuery,
  useGetTransferStockBalancesQuery,
  useGetTransferEmployeesQuery,
} = inventoryTransferApi;
