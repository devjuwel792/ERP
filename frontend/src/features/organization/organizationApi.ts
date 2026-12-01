import { baseApi } from '../../services/baseApi';

export interface Company {
  id: string;
  tenantId?: string;
  name: string;
  tradeName?: string;
  code: string;
  taxNumber?: string;
  binVatNumber?: string;
  registrationNumber?: string;
  tradeLicenseNo?: string;
  email?: string;
  phone?: string;
  website?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  division?: string;
  postalCode?: string;
  country?: string;
  logoUrl?: string;
  darkLogoUrl?: string;
  sealUrl?: string;
  signatureUrl?: string;
  currencyCode?: string;
  isActive: boolean;
  branchCount?: number;
}

export interface CompanySettings {
  id?: string;
  tenantId?: string;
  companyId: string;
  functionalCurrency: string;
  currencySymbol: string;
  timeZone: string;
  dateFormat: string;
  fiscalYearStart: number;
  fiscalYearEnd: number;
  inventoryCostingMethod: string;
  invoicePrefix: string;
  poPrefix: string;
  challanPrefix: string;
  startingSequence: number;
  allowMultiBranch: boolean;
  enforceMfa: boolean;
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

export interface StorageLocationItem {
  id: string;
  tenantId?: string;
  warehouseId: string;
  warehouseName?: string;
  code: string;
  name: string;
  zone?: string;
  aisle?: string;
  rack?: string;
  bin?: string;
  capacity?: number;
  isActive: boolean;
  createdAt?: string;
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
    createCompany: builder.mutation<{ success: boolean; data: string; message: string }, Partial<Company> & { name: string; code: string }>({
      query: (body) => ({
        url: '/companies',
        method: 'POST',
        body: {
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
          name: body.name,
          tradeName: body.tradeName || '',
          code: body.code,
          taxNumber: body.taxNumber || '',
          binVatNumber: body.binVatNumber || '',
          registrationNumber: body.registrationNumber || '',
          tradeLicenseNo: body.tradeLicenseNo || '',
          email: body.email || '',
          phone: body.phone || '',
          website: body.website || '',
          addressLine1: body.addressLine1 || '',
          addressLine2: body.addressLine2 || '',
          city: body.city || '',
          division: body.division || '',
          postalCode: body.postalCode || '',
          country: body.country || 'Bangladesh',
          logoUrl: body.logoUrl || '',
          darkLogoUrl: body.darkLogoUrl || '',
          sealUrl: body.sealUrl || '',
          signatureUrl: body.signatureUrl || '',
          currencyCode: body.currencyCode || 'BDT',
        },
      }),
      invalidatesTags: ['Company'],
    }),
    updateCompany: builder.mutation<{ success: boolean; data: boolean; message: string }, Partial<Company> & { id: string; name: string }>({
      query: ({ id, ...body }) => ({
        url: `/companies/${id}`,
        method: 'PUT',
        body: {
          id,
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
          name: body.name,
          tradeName: body.tradeName || '',
          taxNumber: body.taxNumber || '',
          binVatNumber: body.binVatNumber || '',
          registrationNumber: body.registrationNumber || '',
          tradeLicenseNo: body.tradeLicenseNo || '',
          email: body.email || '',
          phone: body.phone || '',
          website: body.website || '',
          addressLine1: body.addressLine1 || '',
          addressLine2: body.addressLine2 || '',
          city: body.city || '',
          division: body.division || '',
          postalCode: body.postalCode || '',
          country: body.country || 'Bangladesh',
          logoUrl: body.logoUrl || '',
          darkLogoUrl: body.darkLogoUrl || '',
          sealUrl: body.sealUrl || '',
          signatureUrl: body.signatureUrl || '',
          currencyCode: body.currencyCode || 'BDT',
          isActive: body.isActive !== undefined ? body.isActive : true,
          updatedBy: '00000000-0000-0000-0000-000000000001',
        },
      }),
      invalidatesTags: ['Company'],
    }),
    getCompanySettings: builder.query<CompanySettings, string>({
      query: (companyId) => `/companies/${companyId}/settings`,
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Company'],
    }),
    updateCompanySettings: builder.mutation<{ success: boolean; data: boolean; message: string }, CompanySettings>({
      query: (body) => ({
        url: `/companies/${body.companyId}/settings`,
        method: 'PUT',
        body: {
          ...body,
          tenantId: body.tenantId || '00000000-0000-0000-0000-000000000001',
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
    getBranches: builder.query<BranchItem[], { tenantId?: string; companyId?: string; search?: string } | void>({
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
    getWarehouses: builder.query<WarehouseItem[], { tenantId?: string; companyId?: string; search?: string } | void>({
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
    getDepartments: builder.query<DepartmentItem[], { tenantId?: string; branchId?: string; search?: string } | void>({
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

    // --- STORAGE LOCATIONS / BINS ---
    getStorageLocations: builder.query<StorageLocationItem[], { warehouseId?: string; search?: string; activeOnly?: boolean } | void>({
      query: (params) => ({
        url: '/warehouses/storage-locations',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Warehouse'],
    }),
    getStorageLocationsDropdown: builder.query<StorageLocationItem[], { warehouseId?: string } | void>({
      query: (params) => ({
        url: '/warehouses/storage-locations/dropdown',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Warehouse'],
    }),
    createStorageLocation: builder.mutation<{ success: boolean; data: string; message: string }, {
      warehouseId?: string;
      code: string;
      name: string;
      zone?: string;
      aisle?: string;
      rack?: string;
      bin?: string;
      capacity?: number;
      isActive?: boolean;
    }>({
      query: (body) => ({
        url: '/warehouses/storage-locations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Warehouse'],
    }),
    updateStorageLocation: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      warehouseId?: string;
      code: string;
      name: string;
      zone?: string;
      aisle?: string;
      rack?: string;
      bin?: string;
      capacity?: number;
      isActive?: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/warehouses/storage-locations/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Warehouse'],
    }),
    deleteStorageLocation: builder.mutation<{ success: boolean; data: boolean; message: string }, string>({
      query: (id) => ({
        url: `/warehouses/storage-locations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Warehouse'],
    }),
  }),
});

export const {
  useGetCompaniesQuery,
  useGetCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
  useGetCompanySettingsQuery,
  useUpdateCompanySettingsMutation,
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
  useGetStorageLocationsQuery,
  useGetStorageLocationsDropdownQuery,
  useCreateStorageLocationMutation,
  useUpdateStorageLocationMutation,
  useDeleteStorageLocationMutation,
} = organizationApi;
