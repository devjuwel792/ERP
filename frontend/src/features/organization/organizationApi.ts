import { baseApi } from '../../services/baseApi';

export interface Company {
  id: string;
  name: string;
  code: string;
  taxNumber?: string;
  currencyCode: string;
  isActive: boolean;
}

export interface CreateCompanyRequest {
  tenantId: string;
  name: string;
  code: string;
  taxNumber?: string;
  currencyCode?: string;
}

export interface UpdateCompanyRequest {
  tenantId: string;
  id: string;
  name: string;
  taxNumber?: string;
  currencyCode?: string;
  isActive: boolean;
  updatedBy: string;
}

export const organizationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCompanies: builder.query<Company[], void>({
      query: () => '/companies',
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Company']
    }),
    getCompanyById: builder.query<Company, string>({
      query: (id) => `/companies/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Company']
    }),
    createCompany: builder.mutation<{ success: boolean; data: string; message: string }, CreateCompanyRequest>({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body
      }),
      invalidatesTags: ['Company']
    }),
    updateCompany: builder.mutation<{ success: boolean; data: boolean; message: string }, UpdateCompanyRequest>({
      query: ({ id, ...body }) => ({
        url: `/companies/${id}`,
        method: 'PUT',
        body: { id, ...body }
      }),
      invalidatesTags: ['Company']
    }),
    deleteCompany: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/companies/${id}`,
        method: 'DELETE',
        params: { tenantId, deletedBy }
      }),
      invalidatesTags: ['Company']
    })
  })
});

export const {
  useGetCompaniesQuery,
  useGetCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation
} = organizationApi;

