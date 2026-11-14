import { baseApi } from '../../services/baseApi';

export interface Company {
  id: string;
  tenantId?: string;
  name: string;
  code: string;
  taxNumber?: string;
  currencyCode?: string;
  isActive: boolean;
  branchCount?: number;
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

export interface WarehouseItem {
  id: string;
  companyId: string;
  branchId: string;
  code: string;
  name: string;
  address?: string;
  isActive: boolean;
}

export interface UserItem {
  id: string;
  companyId?: string;
  branchId?: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: string;
  isActive: boolean;
  createdAt?: string;
}

export interface RoleItem {
  roleName: string;
  description: string;
  userCount: number;
  isSystemRole: boolean;
}

export interface ModulePermissionItem {
  moduleKey: string;
  moduleName: string;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canHardDelete?: boolean;
  canExport?: boolean;
  canImport?: boolean;
  canPrint?: boolean;
  canDetailsView?: boolean;
}

export interface RolePermissionMatrixItem {
  roleName: string;
  permissions: ModulePermissionItem[];
}

export interface PosCounterItem {
  id: string;
  tenantId?: string;
  branchId: string;
  branchName?: string;
  branchCode?: string;
  counterName: string;
  counterCode: string;
  terminalId?: string;
  printerName: string;
  defaultPaymentMethod: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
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
    // --- COMPANIES ---
    getCompanies: builder.query<Company[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/companies',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Company'],
    }),
    getCompanyById: builder.query<Company, string>({
      query: (id) => `/companies/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Company'],
    }),
    createCompany: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      code: string;
      taxNumber?: string;
      currencyCode?: string;
    }>({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body: {
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
          name: body.name,
          code: body.code,
          taxNumber: body.taxNumber || '',
          currencyCode: body.currencyCode || 'BDT',
        },
      }),
      invalidatesTags: ['Company'],
    }),
    updateCompany: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      name: string;
      taxNumber?: string;
      currencyCode?: string;
      isActive: boolean;
      updatedBy?: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/companies/${id}`,
        method: 'PUT',
        body: {
          id,
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
          name: body.name,
          taxNumber: body.taxNumber,
          currencyCode: body.currencyCode || 'BDT',
          isActive: body.isActive,
          updatedBy: body.updatedBy || '00000000-0000-0000-0000-000000000001',
        },
      }),
      invalidatesTags: ['Company'],
    }),
    deleteCompany: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/companies/${id}`,
        method: 'DELETE',
        params: {
          tenantId: tenantId || '00000000-0000-0000-0000-000000000001',
          deletedBy: deletedBy || '00000000-0000-0000-0000-000000000001',
        },
      }),
      invalidatesTags: ['Company'],
    }),

    // --- BRANCHES ---
    getBranches: builder.query<BranchItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/branches',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Branch'],
    }),
    getBranchById: builder.query<BranchItem, string>({
      query: (id) => `/branches/${id}`,
      transformResponse: (response: any) => response?.data || response,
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

    // --- WAREHOUSES ---
    getWarehouses: builder.query<WarehouseItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/warehouses',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Warehouse'],
    }),
    getWarehouseById: builder.query<WarehouseItem, string>({
      query: (id) => `/warehouses/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Warehouse'],
    }),
    createWarehouse: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      companyId?: string;
      branchId?: string;
      code: string;
      name: string;
      address?: string;
    }>({
      query: (body) => ({
        url: '/warehouses',
        method: 'POST',
        body: {
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
          companyId: body.companyId || '11111111-1111-1111-1111-111111111111',
          branchId: body.branchId || '22222222-2222-2222-2222-222222222222',
          code: body.code,
          name: body.name,
          address: body.address || '',
        },
      }),
      invalidatesTags: ['Warehouse'],
    }),
    updateWarehouse: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      name: string;
      address?: string;
      isActive: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/warehouses/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Warehouse'],
    }),
    deleteWarehouse: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/warehouses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Warehouse'],
    }),

    // --- USERS ---
    getUsers: builder.query<UserItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/users',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['User'],
    }),
    getUserById: builder.query<UserItem, string>({
      query: (id) => `/users/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['User'],
    }),
    createUser: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      companyId?: string;
      branchId?: string;
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phoneNumber?: string;
      role: string;
    }>({
      query: (body) => ({
        url: '/users',
        method: 'POST',
        body: {
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
          companyId: body.companyId || '11111111-1111-1111-1111-111111111111',
          branchId: body.branchId,
          email: body.email,
          password: body.password,
          firstName: body.firstName,
          lastName: body.lastName,
          phoneNumber: body.phoneNumber || '',
          role: body.role || 'Staff',
        },
      }),
      invalidatesTags: ['User'],
    }),
    updateUser: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      firstName: string;
      lastName: string;
      phoneNumber?: string;
      role: string;
      isActive: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/users/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['User'],
    }),
    deleteUser: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),

    // --- ROLES & PERMISSIONS ---
    getRoles: builder.query<RoleItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/security/roles',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Role'],
    }),
    createRole: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      tenantId?: string;
      roleName: string;
      description?: string;
    }>({
      query: (body) => ({
        url: '/security/roles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Role'],
    }),
    getRolePermissions: builder.query<RolePermissionMatrixItem, string>({
      query: (roleName) => `/security/roles/${encodeURIComponent(roleName)}/permissions`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Role'],
    }),
    updateRolePermissions: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      roleName: string;
      permissions: ModulePermissionItem[];
    }>({
      query: ({ roleName, permissions }) => ({
        url: `/security/roles/${encodeURIComponent(roleName)}/permissions`,
        method: 'PUT',
        body: permissions,
      }),
      invalidatesTags: ['Role'],
    }),

    // --- POS COUNTERS ---
    getCounters: builder.query<PosCounterItem[], { branchId?: string } | void>({
      query: (params) => ({
        url: '/pos/counters',
        params: params?.branchId ? { branchId: params.branchId } : {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['PosCounter'],
    }),
    getCounterById: builder.query<PosCounterItem, string>({
      query: (id) => `/pos/counters/${id}`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['PosCounter'],
    }),
    createCounter: builder.mutation<{ success: boolean; data: string; message: string }, {
      branchId: string;
      counterName: string;
      counterCode: string;
      printerName?: string;
      defaultPaymentMethod?: string;
      description?: string;
    }>({
      query: (body) => ({
        url: '/pos/counters',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PosCounter'],
    }),
    updateCounter: builder.mutation<{ success: boolean; data: boolean; message: string }, {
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
    deleteCounter: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/pos/counters/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['PosCounter'],
    }),

    // --- DEPARTMENTS & TREE ---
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
  }),
});

export const {
  useGetCompaniesQuery,
  useGetCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
  useGetBranchesQuery,
  useGetBranchByIdQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useDeleteBranchMutation,
  useGetWarehousesQuery,
  useGetWarehouseByIdQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useDeleteWarehouseMutation,
  useGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useGetRolesQuery,
  useCreateRoleMutation,
  useGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
  useGetCountersQuery,
  useGetCounterByIdQuery,
  useCreateCounterMutation,
  useUpdateCounterMutation,
  useDeleteCounterMutation,
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useGetOrgStructureTreeQuery,
  useGetDesignationsQuery,
} = organizationApi;
