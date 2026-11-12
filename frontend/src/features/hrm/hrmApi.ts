import { baseApi } from '../../services/baseApi';
import type { EmployeeRecord } from './HrmView';

export interface CreateEmployeeRequest {
  tenantId: string;
  companyId: string;
  code: string;
  name: string;
  department: string;
  designation: string;
  phone: string;
  grossSalary: number;
}

export const hrmApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEmployees: builder.query<EmployeeRecord[], { tenantId?: string; companyId?: string }>({
      query: (params) => ({
        url: '/hrm/employees',
        params,
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Employee'],
    }),
    createEmployee: builder.mutation<{ success: boolean; data: string; message: string }, CreateEmployeeRequest>({
      query: (body) => ({
        url: '/hrm/employees',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Employee'],
    }),
  }),
});

export const { useGetEmployeesQuery, useCreateEmployeeMutation } = hrmApi;

