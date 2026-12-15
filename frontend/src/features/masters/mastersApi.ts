import { baseApi } from '../../services/baseApi';

export interface BusinessPartnerItem {
  id: string;
  name: string;
  code: string;
  email?: string;
  phone?: string;
  taxNumber?: string;
  creditLimit: number;
  type: number; // 1 = Customer, 2 = Supplier
  isActive: boolean;
}

export interface CategoryItem {
  id: string;
  name: string;
  code: string;
  description?: string;
}

export interface UomItem {
  id: string;
  code: string;
  name: string;
}

export const mastersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCustomers: builder.query<BusinessPartnerItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/customers',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createCustomer: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      code: string;
      email?: string;
      phone?: string;
      creditLimit?: number;
    }>({
      query: (body) => ({
        url: '/customers',
        method: 'POST',
        body,
      }),
    }),
    updateCustomer: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      name?: string;
      email?: string;
      phone?: string;
      creditLimit?: number;
    }>({
      query: ({ id, ...body }) => ({
        url: `/customers/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
    }),
    deleteCustomer: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/customers/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
    }),
    getMasterSuppliers: builder.query<BusinessPartnerItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/suppliers',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createMasterSupplier: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      code: string;
      email?: string;
      phone?: string;
    }>({
      query: (body) => ({
        url: '/suppliers',
        method: 'POST',
        body,
      }),
    }),
    updateMasterSupplier: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      name?: string;
      email?: string;
      phone?: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/suppliers/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
    }),
    deleteMasterSupplier: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/suppliers/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
    }),
    getProductCategories: builder.query<CategoryItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/masters/categories',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createProductCategory: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      code: string;
      description?: string;
    }>({
      query: (body) => ({
        url: '/masters/categories',
        method: 'POST',
        body,
      }),
    }),
    getUnitsOfMeasure: builder.query<UomItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/masters/uom',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createUnitOfMeasure: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      code: string;
      name: string;
    }>({
      query: (body) => ({
        url: '/masters/uom',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
  useGetMasterSuppliersQuery: useGetSuppliersQuery,
  useCreateMasterSupplierMutation: useCreateSupplierMutation,
  useUpdateMasterSupplierMutation: useUpdateSupplierMutation,
  useDeleteMasterSupplierMutation: useDeleteSupplierMutation,
  useGetProductCategoriesQuery,
  useCreateProductCategoryMutation,
  useGetUnitsOfMeasureQuery,
  useCreateUnitOfMeasureMutation,
} = mastersApi;

