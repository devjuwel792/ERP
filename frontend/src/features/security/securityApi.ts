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
    getUsers: builder.query<UserItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/users',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['User'],
    }),
    getUserById: builder.query<UserItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/users/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['User'],
    }),
    createUser: builder.mutation<{ success: boolean; data: string; message: string }, {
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
    updateUser: builder.mutation<{ success: boolean; data: boolean; message: string }, {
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
    deleteUser: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/users/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['User'],
    }),
    getRoles: builder.query<RoleItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/security/roles',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Role'],
    }),
    createRole: builder.mutation<{ success: boolean; data: string; message: string }, {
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
    getRolePermissions: builder.query<PermissionMatrixItem[], { roleId: string; tenantId?: string }>({
      query: ({ roleId, tenantId }) => ({
        url: `/security/roles/${roleId}/permissions`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    updateRolePermissions: builder.mutation<{ success: boolean; data: boolean; message: string }, {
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
  useGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useGetRolesQuery,
  useCreateRoleMutation,
  useGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
} = securityApi;

