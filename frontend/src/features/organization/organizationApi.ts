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

export const organizationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCompanies: builder.query<Company[], void>({
      query: () => '/companies',
      providesTags: ['Company']
    }),
    createCompany: builder.mutation<{ success: boolean; data: string; message: string }, CreateCompanyRequest>({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body
      }),
      invalidatesTags: ['Company']
    })
  })
});

export const { useGetCompaniesQuery, useCreateCompanyMutation } = organizationApi;

