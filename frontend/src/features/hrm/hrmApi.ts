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

export interface UpdateEmployeeRequest {
  tenantId: string;
  id: string;
  firstName: string;
  lastName: string;
  phone?: string;
  grossSalary: number;
  status: string;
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
    getEmployeeById: builder.query<EmployeeRecord, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/hrm/employees/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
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
    updateEmployee: builder.mutation<{ success: boolean; data: boolean; message: string }, UpdateEmployeeRequest>({
      query: ({ id, ...body }) => ({
        url: `/hrm/employees/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Employee'],
    }),
    deleteEmployee: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/hrm/employees/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Employee'],
    }),
  }),
});

export const {
  useGetEmployeesQuery,
  useGetEmployeeByIdQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
} = hrmApi;

