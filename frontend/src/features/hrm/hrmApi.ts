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

export interface ShiftItem {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
}

export interface LeaveItem {
  id: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: string;
  reason?: string;
}

export const hrmApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getEmployees: builder.query<EmployeeRecord[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/hrm/employees',
        params: params || {},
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
    getShifts: builder.query<ShiftItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/hrm/shifts',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createShift: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      startTime: string;
      endTime: string;
      graceMinutes?: number;
    }>({
      query: (body) => ({
        url: '/hrm/shifts',
        method: 'POST',
        body,
      }),
    }),
    syncBiometricPunch: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      biometricDeviceId: string;
      rawPunchesCount: number;
    }>({
      query: (body) => ({
        url: '/hrm/attendance/sync',
        method: 'POST',
        body,
      }),
    }),
    getLeaves: builder.query<LeaveItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/hrm/leaves',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    applyLeave: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      employeeId: string;
      leaveType: string;
      startDate: string;
      endDate: string;
      reason?: string;
    }>({
      query: (body) => ({
        url: '/hrm/leaves',
        method: 'POST',
        body,
      }),
    }),
    getPayslipById: builder.query<any, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/hrm/payslips/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
  }),
});

export const {
  useGetEmployeesQuery,
  useGetEmployeeByIdQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
  useGetShiftsQuery,
  useCreateShiftMutation,
  useSyncBiometricPunchMutation,
  useGetLeavesQuery,
  useApplyLeaveMutation,
  useGetPayslipByIdQuery,
} = hrmApi;
