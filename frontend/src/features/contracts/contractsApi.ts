import { baseApi } from '../../services/baseApi';

export interface ContractItem {
  id: string;
  contractNumber: string;
  title: string;
  partnerName: string;
  contractType: string;
  value: number;
  startDate: string;
  endDate: string;
  status: string;
}

export const contractsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getContracts: builder.query<ContractItem[], { tenantId?: string; status?: string } | void>({
      query: (params) => ({
        url: '/contracts',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Contract'],
    }),
    getContractById: builder.query<ContractItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/contracts/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Contract'],
    }),
    createContract: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      contractNumber: string;
      title: string;
      partnerName: string;
      contractType: string;
      value: number;
      startDate: string;
      endDate: string;
    }>({
      query: (body) => ({
        url: '/contracts',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Contract'],
    }),
    updateContract: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      title?: string;
      value?: number;
      status?: string;
      endDate?: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/contracts/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Contract'],
    }),
    deleteContract: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/contracts/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Contract'],
    }),
  }),
});

export const {
  useGetContractsQuery,
  useGetContractByIdQuery,
  useCreateContractMutation,
  useUpdateContractMutation,
  useDeleteContractMutation,
} = contractsApi;

