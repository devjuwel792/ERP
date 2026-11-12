import { baseApi } from '../../services/baseApi';
import type { ProductItem } from './ProductsList';

export interface CreateProductRequest {
  tenantId: string;
  companyId: string;
  code: string;
  sku: string;
  name: string;
  purchasePrice: number;
  salePrice: number;
  minStock: number;
}

export interface UpdateProductRequest {
  tenantId: string;
  id: string;
  name: string;
  purchasePrice: number;
  salePrice: number;
  minStock: number;
  reorderPoint: number;
  isActive: boolean;
  updatedBy: string;
}

export const productsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductItem[], { tenantId?: string; companyId?: string }>({
      query: (params) => ({
        url: '/products',
        params,
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Product'],
    }),
    getProductById: builder.query<ProductItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/products/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Product'],
    }),
    createProduct: builder.mutation<{ success: boolean; data: string; message: string }, CreateProductRequest>({
      query: (body) => ({
        url: '/products',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation<{ success: boolean; data: boolean; message: string }, UpdateProductRequest>({
      query: ({ id, ...body }) => ({
        url: `/products/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Product'],
    }),
    deleteProduct: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/products/${id}`,
        method: 'DELETE',
        params: { tenantId, deletedBy },
      }),
      invalidatesTags: ['Product'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} = productsApi;

