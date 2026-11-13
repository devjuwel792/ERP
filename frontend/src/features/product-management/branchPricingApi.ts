import { baseApi } from '../../services/baseApi';

export interface BranchProductPricingItem {
  productId: string;
  productName: string;
  productCode: string;
  sku: string;
  barcode?: string;
  categoryId: string;
  categoryName: string;
  unitName: string;
  baseSalePrice: number;
  purchasePrice: number;
  customPrice?: number | null;
  effectivePrice: number;
  isAvailable: boolean;
  isOverridden: boolean;
  stockOnHand: number;
  imageUrl?: string;
  overrideUpdatedAt?: string;
}

export interface GetBranchPricingParams {
  branchId: string;
  categoryId?: string;
  statusFilter?: 'ALL' | 'AVAILABLE' | 'SOLDOUT' | 'OVERRIDDEN';
  search?: string;
}

export const branchPricingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBranchPricing: builder.query<BranchProductPricingItem[], GetBranchPricingParams>({
      query: ({ branchId, ...params }) => ({
        url: `/branch-pricing/${branchId}`,
        params: {
          categoryId: params.categoryId || undefined,
          statusFilter: params.statusFilter || undefined,
          search: params.search || undefined,
        },
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['BranchPricing'],
    }),

    overrideBranchPrice: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      productId: string;
      customPrice: number | null;
    }>({
      query: ({ branchId, productId, customPrice }) => ({
        url: `/branch-pricing/${branchId}/override-price`,
        method: 'POST',
        body: { productId, customPrice },
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    toggleBranchAvailability: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      productId: string;
      isAvailable: boolean;
    }>({
      query: ({ branchId, productId, isAvailable }) => ({
        url: `/branch-pricing/${branchId}/toggle-availability`,
        method: 'POST',
        body: { productId, isAvailable },
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    resetBranchPrice: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      productId: string;
    }>({
      query: ({ branchId, productId }) => ({
        url: `/branch-pricing/${branchId}/reset/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    batchUpdateBranchPricing: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      items: Array<{ productId: string; customPrice?: number | null; isAvailable?: boolean }>;
    }>({
      query: ({ branchId, items }) => ({
        url: `/branch-pricing/${branchId}/batch`,
        method: 'POST',
        body: { items },
      }),
      invalidatesTags: ['BranchPricing'],
    }),
  }),
});

export const {
  useGetBranchPricingQuery,
  useOverrideBranchPriceMutation,
  useToggleBranchAvailabilityMutation,
  useResetBranchPriceMutation,
  useBatchUpdateBranchPricingMutation,
} = branchPricingApi;

