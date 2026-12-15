import { baseApi } from '../../services/baseApi';

export interface UserItem {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  role?: string;
  createdAt?: string;
}

export interface RoleItem {
  id: string;
  name: string;
  description: string;
  isSystemRole: boolean;
}

export interface PermissionMatrixItem {
  moduleName: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
}

export const securityApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSecurityUsers: builder.query<UserItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/users',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['User'],
    }),
    getSecurityUserById: builder.query<UserItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/users/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['User'],
    }),
    createSecurityUser: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      username: string;
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    }>({
      query: (body) => ({
        url: '/users',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['User'],
    }),
    updateSecurityUser: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      firstName?: string;
      lastName?: string;
      isActive?: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/users/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['User'],
    }),
    deleteSecurityUser: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/users/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['User'],
    }),
    getSecurityRoles: builder.query<RoleItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/security/roles',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Role'],
    }),
    createSecurityRole: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      description?: string;
    }>({
      query: (body) => ({
        url: '/security/roles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Role'],
    }),
    getSecurityRolePermissions: builder.query<PermissionMatrixItem[], { roleId: string; tenantId?: string }>({
      query: ({ roleId, tenantId }) => ({
        url: `/security/roles/${roleId}/permissions`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    updateSecurityRolePermissions: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      roleId: string;
      tenantId?: string;
      permissions: PermissionMatrixItem[];
    }>({
      query: ({ roleId, ...body }) => ({
        url: `/security/roles/${roleId}/permissions`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Role'],
    }),
  }),
});

export const {
  useGetSecurityUsersQuery: useGetUsersQuery,
  useGetSecurityUserByIdQuery: useGetUserByIdQuery,
  useCreateSecurityUserMutation: useCreateUserMutation,
  useUpdateSecurityUserMutation: useUpdateUserMutation,
  useDeleteSecurityUserMutation: useDeleteUserMutation,
  useGetSecurityRolesQuery: useGetRolesQuery,
  useCreateSecurityRoleMutation: useCreateRoleMutation,
  useGetSecurityRolePermissionsQuery: useGetRolePermissionsQuery,
  useUpdateSecurityRolePermissionsMutation: useUpdateRolePermissionsMutation,
} = securityApi;

