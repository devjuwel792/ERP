import { baseApi } from '../../services/baseApi';

export interface BranchVariantPricingItem {
  variantId: string;
  productId: string;
  variantName: string;
  sku: string;
  barcode?: string;
  basePrice: number;
  costPrice: number;
  customPrice?: number | null;
  effectivePrice: number;
  isAvailable: boolean;
  isHidden: boolean;
  isOverridden: boolean;
  currentStock: number;
  overrideUpdatedAt?: string;
}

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
  isHidden: boolean;
  isOverridden: boolean;
  stockOnHand: number;
  imageUrl?: string;
  overrideUpdatedAt?: string;
  variants?: BranchVariantPricingItem[];
}

export interface GetBranchPricingParams {
  branchId: string;
  categoryId?: string;
  statusFilter?: 'ALL' | 'AVAILABLE' | 'SOLDOUT' | 'OVERRIDDEN' | 'HIDDEN';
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

    // Product-level mutations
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

    toggleBranchVisibility: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      productId: string;
      isHidden: boolean;
    }>({
      query: ({ branchId, productId, isHidden }) => ({
        url: `/branch-pricing/${branchId}/toggle-visibility`,
        method: 'POST',
        body: { productId, isHidden },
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

    // Variant / Attribute-level mutations
    overrideBranchVariantPrice: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      variantId: string;
      customPrice: number | null;
    }>({
      query: ({ branchId, variantId, customPrice }) => ({
        url: `/branch-pricing/${branchId}/variants/${variantId}/override-price`,
        method: 'POST',
        body: { customPrice },
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    toggleBranchVariantAvailability: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      variantId: string;
      isAvailable: boolean;
    }>({
      query: ({ branchId, variantId, isAvailable }) => ({
        url: `/branch-pricing/${branchId}/variants/${variantId}/toggle-availability`,
        method: 'POST',
        body: { isAvailable },
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    toggleBranchVariantVisibility: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      variantId: string;
      isHidden: boolean;
    }>({
      query: ({ branchId, variantId, isHidden }) => ({
        url: `/branch-pricing/${branchId}/variants/${variantId}/toggle-visibility`,
        method: 'POST',
        body: { isHidden },
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    resetBranchVariantPrice: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      variantId: string;
    }>({
      query: ({ branchId, variantId }) => ({
        url: `/branch-pricing/${branchId}/variants/${variantId}/reset`,
        method: 'DELETE',
      }),
      invalidatesTags: ['BranchPricing'],
    }),

    batchUpdateBranchPricing: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      branchId: string;
      items: Array<{ productId: string; customPrice?: number | null; isAvailable?: boolean; isHidden?: boolean }>;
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
  useToggleBranchVisibilityMutation,
  useResetBranchPriceMutation,
  useOverrideBranchVariantPriceMutation,
  useToggleBranchVariantAvailabilityMutation,
  useToggleBranchVariantVisibilityMutation,
  useResetBranchVariantPriceMutation,
  useBatchUpdateBranchPricingMutation,
} = branchPricingApi;
