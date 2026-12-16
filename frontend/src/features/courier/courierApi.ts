import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const courierApi = createApi({
  reducerPath: 'courierApi',
  baseQuery: fetchBaseQuery({ baseUrl: '/api/v1/couriers' }),
  tagTypes: ['Shipments', 'Accounts', 'Cod', 'Returns'],
  endpoints: (builder) => ({
    getAccounts: builder.query<any[], void>({
      query: () => '/accounts',
      providesTags: ['Accounts'],
    }),
    saveAccount: builder.mutation<any, any>({
      query: (body) => ({ url: '/accounts', method: 'POST', body }),
      invalidatesTags: ['Accounts'],
    }),
    updateAccount: builder.mutation<any, { id: string; [key: string]: any }>({
      query: ({ id, ...body }) => ({ url: `/accounts/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Accounts'],
    }),
    testAccountConnection: builder.mutation<any, string>({
      query: (id) => ({ url: `/accounts/${id}/test`, method: 'POST' }),
    }),
    getShipments: builder.query<{ items: any[]; kpi: any }, { search?: string; provider?: string; status?: string }>({
      query: (params) => ({ url: '/shipments', params }),
      providesTags: ['Shipments'],
    }),
    getShipmentById: builder.query<any, string>({
      query: (id) => `/shipments/${id}`,
      providesTags: ['Shipments'],
    }),
    createShipment: builder.mutation<any, any>({
      query: (body) => ({ url: '/shipments', method: 'POST', body }),
      invalidatesTags: ['Shipments'],
    }),
    bookShipment: builder.mutation<any, string>({
      query: (id) => ({ url: `/shipments/${id}/book`, method: 'POST' }),
      invalidatesTags: ['Shipments'],
    }),
    cancelShipment: builder.mutation<any, string>({
      query: (id) => ({ url: `/shipments/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['Shipments'],
    }),
    getPathaoCities: builder.query<any[], void>({
      query: () => '/pathao/cities',
    }),
    getPathaoZones: builder.query<any[], string | number>({
      query: (cityId) => `/pathao/zones?city_id=${cityId}`,
    }),
    getPathaoAreas: builder.query<any[], string | number>({
      query: (zoneId) => `/pathao/areas?zone_id=${zoneId}`,
    }),
    getCodSettlements: builder.query<any[], void>({
      query: () => '/cod',
      providesTags: ['Cod'],
    }),
    reconcileCod: builder.mutation<any, any>({
      query: (body) => ({ url: '/cod/reconcile', method: 'POST', body }),
      invalidatesTags: ['Cod'],
    }),
    getReturns: builder.query<any[], void>({
      query: () => '/returns',
      providesTags: ['Returns'],
    }),
    createReturn: builder.mutation<any, any>({
      query: (body) => ({ url: '/returns', method: 'POST', body }),
      invalidatesTags: ['Returns'],
    }),
    receiveReturnAtWarehouse: builder.mutation<any, string>({
      query: (id) => ({ url: `/returns/${id}/receive`, method: 'POST' }),
      invalidatesTags: ['Returns'],
    }),
  }),
});

export const {
  useGetAccountsQuery,
  useSaveAccountMutation,
  useUpdateAccountMutation,
  useTestAccountConnectionMutation,
  useGetShipmentsQuery,
  useGetShipmentByIdQuery,
  useCreateShipmentMutation,
  useBookShipmentMutation,
  useCancelShipmentMutation,
  useGetPathaoCitiesQuery,
  useGetPathaoZonesQuery,
  useGetPathaoAreasQuery,
  useGetCodSettlementsQuery,
  useReconcileCodMutation,
  useGetReturnsQuery,
  useCreateReturnMutation,
  useReceiveReturnAtWarehouseMutation,
} = courierApi;
