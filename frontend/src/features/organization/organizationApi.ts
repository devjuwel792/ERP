import { baseApi } from '../../services/baseApi';

export interface Company {
  id: string;
  name: string;
  code: string;
  taxNumber?: string;
  currencyCode: string;
  isActive: boolean;
}

export interface BranchItem {
  id: string;
  companyId: string;
  name: string;
  code: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  managerName?: string;
  isHeadquarters?: boolean;
  branchType?: 'Headquarters' | 'RetailShowroom' | 'CorporateOffice' | 'RegionalHub' | 'DepotWarehouse' | 'FactoryPlant' | string;
  isActive: boolean;
}

export interface DepartmentItem {
  id: string;
  branchId?: string;
  name: string;
  code: string;
  managerName?: string;
  isActive: boolean;
}

export interface DesignationItem {
  id: string;
  departmentId?: string;
  title: string;
  code: string;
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
    createCompany: builder.mutation<{ success: boolean; data: string; message: string }, { tenantId?: string; name: string; code: string; taxNumber?: string; currencyCode?: string }>({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body
      }),
      invalidatesTags: ['Company']
    }),
    updateCompany: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; name: string; taxNumber?: string; currencyCode?: string; isActive?: boolean; updatedBy?: string }>({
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
    }),
    getBranches: builder.query<BranchItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/branches',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Branch'],
    }),
    createBranch: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      companyId?: string;
      name: string;
      code: string;
      address?: string;
      city?: string;
      phone?: string;
      email?: string;
      managerName?: string;
      isHeadquarters?: boolean;
      branchType?: string;
    }>({
      query: (body) => ({
        url: '/branches',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Branch'],
    }),
    updateBranch: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      name: string;
      address?: string;
      city?: string;
      phone?: string;
      email?: string;
      managerName?: string;
      isHeadquarters?: boolean;
      branchType?: string;
      isActive: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/branches/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Branch'],
    }),
    deleteBranch: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/branches/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Branch'],
    }),
    getDepartments: builder.query<DepartmentItem[], { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/departments',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createDepartment: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      branchId?: string;
      name: string;
      code: string;
    }>({
      query: (body) => ({
        url: '/departments',
        method: 'POST',
        body,
      }),
    }),
    getOrgStructureTree: builder.query<any, { tenantId?: string } | void>({
      query: (params) => ({
        url: '/organization/structure-tree',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getDesignations: builder.query<DesignationItem[], { tenantId?: string; departmentId?: string } | void>({
      query: (params) => ({
        url: '/organization/designations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
  })
});

export const {
  useGetCompaniesQuery,
  useGetCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
  useGetBranchesQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useDeleteBranchMutation,
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useGetOrgStructureTreeQuery,
  useGetDesignationsQuery,
} = organizationApi;
