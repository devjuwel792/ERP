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
    createProduct: builder.mutation<{ success: boolean; data: string; message: string }, CreateProductRequest>({
      query: (body) => ({
        url: '/products',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Product'],
    }),
  }),
});

export const { useGetProductsQuery, useCreateProductMutation } = productsApi;

