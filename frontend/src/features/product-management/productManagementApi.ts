import { baseApi } from '../../services/baseApi';

// ============================================================
// TYPES
// ============================================================

export interface BrandItem {
  id: string;
  name: string;
  code?: string;
  slug?: string;
  logoUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  code?: string;
  slug?: string;
  parentId?: string;
  parentName?: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AttributeValueItem {
  id: string;
  attributeId: string;
  value: string;
  hexColor?: string;
  isActive: boolean;
}

export interface AttributeItem {
  id: string;
  name: string;
  code?: string;
  isActive: boolean;
  values?: AttributeValueItem[];
  createdAt: string;
}

export interface UnitItem {
  id: string;
  name: string;
  symbol: string;
  baseUnitId?: string;
  baseUnitName?: string;
  conversionFactor: number;
  conversionOperator: string;
  isActive: boolean;
  createdAt: string;
}

export interface ProductVariantItem {
  id?: string;
  productId?: string;
  variantName: string;
  sku: string;
  barcode?: string;
  price: number;
  costPrice: number;
  currentStock: number;
  isActive?: boolean;
}

export interface ProductSerialItem {
  id: string;
  productId?: string;
  variantId?: string;
  variantName?: string;
  serialNumber: string;
  imei?: string;
  batchNumber?: string;
  status: string;
  warrantyMonths?: number;
  notes?: string;
  createdAt?: string;
}

export interface ProductEnhancedItem {
  id: string;
  code: string;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  shortDescription?: string;
  slug?: string;
  categoryId?: string;
  categoryName?: string;
  brandId?: string;
  brandName?: string;
  unitId?: string;
  unitSymbol?: string;
  purchaseUnitId?: string;
  purchaseUnitSymbol?: string;
  productType?: 'unmanufactured' | 'manufactured';
  isSerialProduct?: boolean;
  warrantyMonths?: number;
  taxRate?: number;
  purchasePrice: number;
  salePrice: number;
  standardCost: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  publishStatus: string;
  manageStock: boolean;
  soldIndividually: boolean;
  lowStockThreshold: number;
  quantity: number;
  imageUrl?: string;
  galleryUrls?: string[];
  isActive: boolean;
  createdAt: string;
  variants?: ProductVariantItem[];
  serialNumbers?: ProductSerialItem[];
}

export interface DropdownItem {
  id: string;
  name: string;
  code?: string;
  sku?: string;
  barcode?: string;
  price?: number;
  salePrice?: number;
  costPrice?: number;
  taxRate?: number;
  unitId?: string;
  unitSymbol?: string;
  productType?: string;
  isSerialProduct?: boolean;
  quantity?: number;
  warrantyMonths?: number;
  variants?: ProductVariantItem[];
}

export interface KitSerialRecord {
  id: string;
  serialNumber: string;
  batchNumber?: string;
  status: string;
  notes?: string;
}

export interface ProductBundleComponentItem {
  id: string;
  productId: string;
  productName?: string;
  sku?: string;
  barcode?: string;
  variantId?: string;
  variantName?: string;
  unitId?: string;
  unitSymbol?: string;
  conversionFactor?: number;
  quantity: number;
  unitPrice: number;
  costPrice?: number;
  isSerialProduct?: boolean;
  serialNumbers?: string[];
}

export interface ProductBundleItem {
  id: string;
  bundleCode: string;
  sku?: string;
  barcode?: string;
  name: string;
  description?: string;
  unitId?: string;
  unitSymbol?: string;
  categoryId?: string;
  categoryName?: string;
  brandId?: string;
  brandName?: string;
  bundlePrice: number;
  discountPercent: number;
  taxRate?: number;
  warrantyMonths?: number;
  stockQuantity?: number;
  isSerialProduct?: boolean;
  kitSerialNumbers?: KitSerialRecord[];
  imageUrl?: string;
  validFrom?: string;
  validTo?: string;
  notes?: string;
  isActive: boolean;
  itemCount?: number;
  componentsTotal?: number;
  totalCost?: number;
  hasVariants?: boolean;
  hasSerials?: boolean;
  assignedSerialCount?: number;
  createdAt?: string;
  items?: ProductBundleComponentItem[];
}

export interface BrandDropdownItem extends DropdownItem {
  logoUrl?: string;
}

export interface CategoryDropdownItem extends DropdownItem {
  parentId?: string;
}

export interface UnitDropdownItem extends DropdownItem {
  symbol: string;
  baseUnitId?: string | null;
  conversionFactor?: number;
  conversionOperator?: string;
}

export interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  tenantId?: string;
  companyId?: string;
}

// ============================================================
// API
// ============================================================

export const productManagementApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({

    // ----------------------------
    // BRANDS
    // ----------------------------
    getBrands: builder.query<PagedResponse<BrandItem>, PaginationParams | void>({
      query: (params) => ({
        url: '/product-management/brands',
        params: params || {},
      }),
      transformResponse: (response: any) => ({
        data: response?.data?.data || response?.data || [],
        total: response?.data?.total ?? 0,
        page: response?.data?.page ?? 1,
        limit: response?.data?.limit ?? 20,
        totalPages: response?.data?.totalPages ?? 1,
        hasNext: response?.data?.hasNext ?? false,
        hasPrev: response?.data?.hasPrev ?? false,
      }),
      providesTags: ['Brand'],
    }),

    getBrandsDropdown: builder.query<BrandDropdownItem[], void>({
      query: () => ({ url: '/product-management/brands/dropdown' }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['Brand'],
    }),

    getBrandById: builder.query<BrandItem, string>({
      query: (id) => ({ url: `/product-management/brands/${id}` }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['Brand'],
    }),

    createBrand: builder.mutation<{ id: string }, { name: string; code?: string; logoUrl?: string }>({
      query: (body) => ({
        url: '/product-management/brands',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => ({ id: response?.data }),
      invalidatesTags: ['Brand'],
    }),

    updateBrand: builder.mutation<boolean, { id: string; name?: string; code?: string; logoUrl?: string; isActive?: boolean }>({
      query: ({ id, ...body }) => ({
        url: `/product-management/brands/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Brand'],
    }),

    deleteBrand: builder.mutation<boolean, string>({
      query: (id) => ({
        url: `/product-management/brands/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Brand'],
    }),

    updateBrandStatus: builder.mutation<boolean, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/product-management/brands/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['Brand'],
    }),

    // ----------------------------
    // CATEGORIES
    // ----------------------------
    getCategories: builder.query<PagedResponse<CategoryItem>, PaginationParams | void>({
      query: (params) => ({
        url: '/product-management/categories',
        params: params || {},
      }),
      transformResponse: (response: any) => ({
        data: response?.data?.data || response?.data || [],
        total: response?.data?.total ?? 0,
        page: response?.data?.page ?? 1,
        limit: response?.data?.limit ?? 20,
        totalPages: response?.data?.totalPages ?? 1,
        hasNext: response?.data?.hasNext ?? false,
        hasPrev: response?.data?.hasPrev ?? false,
      }),
      providesTags: ['ProductCategory'],
    }),

    getCategoriesDropdown: builder.query<CategoryDropdownItem[], void>({
      query: () => ({ url: '/product-management/categories/dropdown' }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['ProductCategory'],
    }),

    getCategoryById: builder.query<CategoryItem, string>({
      query: (id) => ({ url: `/product-management/categories/${id}` }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['ProductCategory'],
    }),

    createCategory: builder.mutation<{ id: string }, { name: string; code?: string; description?: string; imageUrl?: string; parentId?: string }>({
      query: (body) => ({
        url: '/product-management/categories',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => ({ id: response?.data }),
      invalidatesTags: ['ProductCategory'],
    }),

    updateCategory: builder.mutation<boolean, { id: string; name?: string; code?: string; description?: string; imageUrl?: string; parentId?: string; isActive?: boolean }>({
      query: ({ id, ...body }) => ({
        url: `/product-management/categories/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ProductCategory'],
    }),

    deleteCategory: builder.mutation<boolean, string>({
      query: (id) => ({
        url: `/product-management/categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ProductCategory'],
    }),

    updateCategoryStatus: builder.mutation<boolean, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/product-management/categories/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['ProductCategory'],
    }),

    // ----------------------------
    // ATTRIBUTES
    // ----------------------------
    getAttributes: builder.query<PagedResponse<AttributeItem>, PaginationParams | void>({
      query: (params) => ({
        url: '/product-management/attributes',
        params: params || {},
      }),
      transformResponse: (response: any) => ({
        data: response?.data?.data || response?.data || [],
        total: response?.data?.total ?? 0,
        page: response?.data?.page ?? 1,
        limit: response?.data?.limit ?? 20,
        totalPages: response?.data?.totalPages ?? 1,
        hasNext: response?.data?.hasNext ?? false,
        hasPrev: response?.data?.hasPrev ?? false,
      }),
      providesTags: ['ProductAttribute'],
    }),

    getAttributesDropdown: builder.query<DropdownItem[], void>({
      query: () => ({ url: '/product-management/attributes/dropdown' }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['ProductAttribute'],
    }),

    getAttributeById: builder.query<AttributeItem, string>({
      query: (id) => ({ url: `/product-management/attributes/${id}` }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['ProductAttribute', 'AttributeValue'],
    }),

    createAttribute: builder.mutation<{ id: string }, { name: string; code?: string }>({
      query: (body) => ({
        url: '/product-management/attributes',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => ({ id: response?.data }),
      invalidatesTags: ['ProductAttribute'],
    }),

    updateAttribute: builder.mutation<boolean, { id: string; name?: string; code?: string; isActive?: boolean }>({
      query: ({ id, ...body }) => ({
        url: `/product-management/attributes/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ProductAttribute'],
    }),

    deleteAttribute: builder.mutation<boolean, string>({
      query: (id) => ({
        url: `/product-management/attributes/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ProductAttribute'],
    }),

    updateAttributeStatus: builder.mutation<boolean, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/product-management/attributes/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['ProductAttribute'],
    }),

    getAttributeValues: builder.query<AttributeValueItem[], string>({
      query: (attributeId) => ({ url: `/product-management/attributes/${attributeId}/values` }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['ProductAttribute', 'AttributeValue'],
    }),

    addAttributeValue: builder.mutation<{ id: string }, { attributeId: string; value: string; hexColor?: string }>({
      query: ({ attributeId, ...body }) => ({
        url: `/product-management/attributes/${attributeId}/values`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => ({ id: response?.data }),
      invalidatesTags: ['ProductAttribute', 'AttributeValue'],
    }),

    updateAttributeValue: builder.mutation<boolean, { attributeId: string; valueId: string; value?: string; hexColor?: string; isActive?: boolean }>({
      query: ({ attributeId, valueId, ...body }) => ({
        url: `/product-management/attributes/${attributeId}/values/${valueId}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['ProductAttribute', 'AttributeValue'],
    }),

    deleteAttributeValue: builder.mutation<boolean, { attributeId: string; valueId: string }>({
      query: ({ attributeId, valueId }) => ({
        url: `/product-management/attributes/${attributeId}/values/${valueId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ProductAttribute', 'AttributeValue'],
    }),

    // ----------------------------
    // UNITS
    // ----------------------------
    getUnits: builder.query<PagedResponse<UnitItem>, PaginationParams | void>({
      query: (params) => ({
        url: '/product-management/units',
        params: params || {},
      }),
      transformResponse: (response: any) => ({
        data: response?.data?.data || response?.data || [],
        total: response?.data?.total ?? 0,
        page: response?.data?.page ?? 1,
        limit: response?.data?.limit ?? 20,
        totalPages: response?.data?.totalPages ?? 1,
        hasNext: response?.data?.hasNext ?? false,
        hasPrev: response?.data?.hasPrev ?? false,
      }),
      providesTags: ['Unit'],
    }),

    getUnitsDropdown: builder.query<UnitDropdownItem[], { search?: string } | void>({
      query: (params) => ({
        url: '/product-management/units/dropdown',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['Unit'],
    }),

    getUnitById: builder.query<UnitItem, string>({
      query: (id) => ({ url: `/product-management/units/${id}` }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['Unit'],
    }),

    createUnit: builder.mutation<{ id: string }, { name: string; symbol: string; baseUnitId?: string; conversionFactor?: number; conversionOperator?: string }>({
      query: (body) => ({
        url: '/product-management/units',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => ({ id: response?.data }),
      invalidatesTags: ['Unit'],
    }),

    updateUnit: builder.mutation<boolean, { id: string; name?: string; symbol?: string; baseUnitId?: string; conversionFactor?: number; conversionOperator?: string; isActive?: boolean }>({
      query: ({ id, ...body }) => ({
        url: `/product-management/units/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Unit'],
    }),

    deleteUnit: builder.mutation<boolean, string>({
      query: (id) => ({
        url: `/product-management/units/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Unit'],
    }),

    updateUnitStatus: builder.mutation<boolean, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/product-management/units/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['Unit'],
    }),

    // ----------------------------
    // PRODUCTS (ENHANCED)
    // ----------------------------
    getProductsEnhanced: builder.query<
      PagedResponse<ProductEnhancedItem>,
      (PaginationParams & { status?: string; categoryId?: string; brandId?: string; productType?: string }) | void
    >({
      query: (params) => ({
        url: '/product-management/products',
        params: params || {},
      }),
      transformResponse: (response: any) => ({
        data: response?.data?.data || response?.data || [],
        total: response?.data?.total ?? 0,
        page: response?.data?.page ?? 1,
        limit: response?.data?.limit ?? 20,
        totalPages: response?.data?.totalPages ?? 1,
        hasNext: response?.data?.hasNext ?? false,
        hasPrev: response?.data?.hasPrev ?? false,
      }),
      providesTags: ['Product'],
    }),

    getProductByIdEnhanced: builder.query<ProductEnhancedItem, string>({
      query: (id) => ({ url: `/product-management/products/${id}` }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['Product'],
    }),

    getProductsDropdown: builder.query<DropdownItem[], { search?: string; productType?: string } | void>({
      query: (params) => ({
        url: '/product-management/products/dropdown',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['Product'],
    }),
    getProductTypes: builder.query<string[], void>({
      query: () => ({ url: '/product-management/products/types' }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: ['Product'],
    }),

    getProductVariants: builder.query<Array<{
      id: string;
      productId: string;
      variantName: string;
      sku: string;
      barcode?: string;
      price: number;
      costPrice: number;
      currentStock: number;
      isActive: boolean;
    }>, string>({
      query: (productId) => ({ url: `/product-management/products/${productId}/variants` }),
      transformResponse: (response: any) => response?.data || [],
      providesTags: (_res, _err, productId) => [{ type: 'Product', id: `VARIANTS_${productId}` }],
    }),

    createProductVariant: builder.mutation<{
      id: string;
      productId: string;
      variantName: string;
      sku: string;
      barcode?: string;
      price: number;
      costPrice: number;
      currentStock: number;
      isActive: boolean;
    }, {
      productId: string;
      variantName: string;
      sku?: string;
      barcode?: string;
      price?: number;
      costPrice?: number;
      currentStock?: number;
    }>({
      query: ({ productId, ...body }) => ({
        url: `/product-management/products/${productId}/variants`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response?.data,
      invalidatesTags: (_res, _err, { productId }) => [
        { type: 'Product', id: `VARIANTS_${productId}` },
        'Product',
        'BranchPricing',
      ],
    }),

    updateProductVariant: builder.mutation<
      ProductVariantItem,
      {
        productId: string;
        variantId: string;
        variantName?: string;
        sku?: string;
        barcode?: string;
        price?: number;
        costPrice?: number;
        currentStock?: number;
        isActive?: boolean;
      }
    >({
      query: ({ productId, variantId, ...body }) => ({
        url: `/product-management/products/${productId}/variants/${variantId}`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: any) => response?.data,
      invalidatesTags: (_res, _err, { productId }) => [
        { type: 'Product', id: `VARIANTS_${productId}` },
        'Product',
        'BranchPricing',
      ],
    }),

    deleteProductVariant: builder.mutation<boolean, { productId: string; variantId: string }>({
      query: ({ productId, variantId }) => ({
        url: `/product-management/products/${productId}/variants/${variantId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_res, _err, { productId }) => [
        { type: 'Product', id: `VARIANTS_${productId}` },
        'Product',
        'BranchPricing',
      ],
    }),

    getProductByBarcode: builder.query<ProductEnhancedItem, string>({
      query: (barcode) => ({ url: `/product-management/products/barcode/${barcode}` }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['Product'],
    }),

    updateProductStatus: builder.mutation<boolean, { id: string; publishStatus: string }>({
      query: ({ id, publishStatus }) => ({
        url: `/product-management/products/${id}/status`,
        method: 'PATCH',
        body: { publishStatus },
      }),
      invalidatesTags: ['Product'],
    }),

    createBulkProducts: builder.mutation<{ id: string }[], {
      products: Array<{
        code?: string; sku: string; name: string; barcode?: string; slug?: string;
        description?: string; shortDescription?: string;
        categoryId?: string; categoryName?: string; brandId?: string; brandName?: string;
        unitId?: string; unitSymbol?: string;
        productType?: 'unmanufactured' | 'manufactured';
        purchasePrice: number; salePrice: number; standardCost?: number;
        minStock?: number; maxStock?: number; reorderPoint?: number;
        taxRate?: number; warrantyMonths?: number; imageUrl?: string;
        publishStatus?: string; manageStock?: boolean; soldIndividually?: boolean;
        lowStockThreshold?: number; quantity?: number;
        isSerialProduct?: boolean;
      }>;
    }>({
      query: (body) => ({
        url: '/product-management/products/bulk',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => (response?.data || []).map((id: string) => ({ id })),
      invalidatesTags: ['Product', 'BranchPricing'],
    }),

    createProductEnhanced: builder.mutation<{ id: string }, {
      code: string; sku: string; name: string; barcode?: string; slug?: string;
      description?: string; shortDescription?: string;
      categoryId?: string; brandId?: string; unitId?: string; purchaseUnitId?: string;
      productType?: 'unmanufactured' | 'manufactured';
      isSerialProduct?: boolean; warrantyMonths?: number; taxRate?: number;
      purchasePrice?: number; salePrice?: number; standardCost?: number;
      minStock?: number; maxStock?: number; reorderPoint?: number;
      publishStatus?: string; manageStock?: boolean; soldIndividually?: boolean;
      lowStockThreshold?: number; quantity?: number; isActive?: boolean;
      imageUrl?: string; galleryUrls?: string[];
      variants?: Array<{
        id?: string;
        variantName: string;
        sku: string;
        barcode?: string;
        price: number;
        costPrice: number;
        currentStock: number;
        isActive?: boolean;
      }>;
      serialNumbers?: Array<Partial<ProductSerialItem> & { serialNumber: string }>;
    }>({
      query: (body) => ({
        url: '/product-management/products',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => ({ id: response?.data }),
      invalidatesTags: ['Product', 'BranchPricing'],
    }),

    updateProductEnhanced: builder.mutation<boolean, {
      id: string; name?: string; code?: string; sku?: string; barcode?: string; slug?: string;
      description?: string; shortDescription?: string;
      categoryId?: string; brandId?: string; unitId?: string; purchaseUnitId?: string;
      productType?: 'unmanufactured' | 'manufactured';
      isSerialProduct?: boolean; warrantyMonths?: number; taxRate?: number;
      purchasePrice?: number; salePrice?: number; standardCost?: number;
      minStock?: number; maxStock?: number; reorderPoint?: number;
      publishStatus?: string; manageStock?: boolean; soldIndividually?: boolean;
      lowStockThreshold?: number; quantity?: number; isActive?: boolean;
      imageUrl?: string; galleryUrls?: string[];
      variants?: Array<{
        id?: string;
        variantName: string;
        sku: string;
        barcode?: string;
        price: number;
        costPrice: number;
        currentStock: number;
        isActive?: boolean;
      }>;
      serialNumbers?: Array<Partial<ProductSerialItem> & { serialNumber: string }>;
    }>({
      query: ({ id, ...body }) => ({
        url: `/product-management/products/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Product', 'BranchPricing'],
    }),

    deleteProductEnhanced: builder.mutation<boolean, string>({
      query: (id) => ({
        url: `/product-management/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product', 'BranchPricing'],
    }),

    // Product Serial Numbers / IMEI Registry
    getProductSerials: builder.query<ProductSerialItem[], string>({
      query: (productId) => `/product-management/products/${productId}/serials`,
      transformResponse: (res: any) => res?.data || [],
      providesTags: (_res, _err, productId) => [{ type: 'Product', id: `SERIALS_${productId}` }],
    }),
    addProductSerials: builder.mutation<ProductSerialItem[], { productId: string; serialNumbers: Array<Partial<ProductSerialItem> & { serialNumber: string }> }>({
      query: ({ productId, serialNumbers }) => ({
        url: `/product-management/products/${productId}/serials`,
        method: 'POST',
        body: { serialNumbers },
      }),
      transformResponse: (res: any) => res?.data || [],
      invalidatesTags: (_res, _err, { productId }) => [{ type: 'Product', id: `SERIALS_${productId}` }, 'Product'],
    }),
    updateProductSerial: builder.mutation<ProductSerialItem, { productId: string; serialId: string; body: Partial<ProductSerialItem> }>({
      query: ({ productId, serialId, body }) => ({
        url: `/product-management/products/${productId}/serials/${serialId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_res, _err, { productId }) => [{ type: 'Product', id: `SERIALS_${productId}` }],
    }),
    deleteProductSerial: builder.mutation<boolean, { productId: string; serialId: string }>({
      query: ({ productId, serialId }) => ({
        url: `/product-management/products/${productId}/serials/${serialId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_res, _err, { productId }) => [{ type: 'Product', id: `SERIALS_${productId}` }],
    }),

    // Product Extras (QR Code, Structured Specs, Documents)
    getProductExtras: builder.query<{ id: string; qrCode?: string; specificationsJson?: string; documentsJson?: string }, string>({
      query: (id) => `/product-management/products/${id}/extras`,
      transformResponse: (res: any) => res?.data || res,
      providesTags: (_res, _err, id) => [{ type: 'Product', id: `EXTRAS_${id}` }],
    }),
    saveProductExtras: builder.mutation<boolean, { id: string; qrCode?: string; specificationsJson?: string; documentsJson?: string }>({
      query: ({ id, ...body }) => ({
        url: `/product-management/products/${id}/extras`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [{ type: 'Product', id: `EXTRAS_${id}` }, 'Product'],
    }),

    // Product Bundles / Kits
    getProductBundles: builder.query<ProductBundleItem[], { search?: string } | void>({
      query: (params) => ({ url: '/product-management/bundles', params: params || {} }),
      transformResponse: (res: any) => res?.data || [],
      providesTags: ['ProductBundle'],
    }),
    getProductBundleById: builder.query<any, string>({
      query: (id) => `/product-management/bundles/${id}`,
      transformResponse: (res: any) => res?.data || res,
      providesTags: (_res, _err, id) => [{ type: 'ProductBundle', id }, 'ProductBundle'],
    }),
    createProductBundle: builder.mutation<any, any>({
      query: (body) => ({ url: '/product-management/bundles', method: 'POST', body }),
      invalidatesTags: ['ProductBundle'],
    }),
    updateProductBundle: builder.mutation<any, { id: string; body: any }>({
      query: ({ id, body }) => ({ url: `/product-management/bundles/${id}`, method: 'PUT', body }),
      invalidatesTags: (_res, _err, { id }) => [{ type: 'ProductBundle', id }, 'ProductBundle'],
    }),
    toggleBundleStatus: builder.mutation<boolean, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/product-management/bundles/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: (_res, _err, { id }) => [{ type: 'ProductBundle', id }, 'ProductBundle'],
    }),
    deleteProductBundle: builder.mutation<any, string>({
      query: (id) => ({ url: `/product-management/bundles/${id}`, method: 'DELETE' }),
      invalidatesTags: ['ProductBundle'],
    }),

    // Workflow Guide Live Metrics
    getProductWorkflowMetrics: builder.query<Record<string, number>, void>({
      query: () => '/product-management/workflow/metrics',
      transformResponse: (res: any) => res?.data || {},
      providesTags: ['Product', 'ProductCategory', 'Brand', 'Unit', 'ProductAttribute', 'ProductBundle'],
    }),
  }),
  overrideExisting: false,
});

export const {
  // Brands
  useGetBrandsQuery,
  useGetBrandsDropdownQuery,
  useGetBrandByIdQuery,
  useCreateBrandMutation,
  useUpdateBrandMutation,
  useDeleteBrandMutation,
  useUpdateBrandStatusMutation,
  // Categories
  useGetCategoriesQuery,
  useGetCategoriesDropdownQuery,
  useGetCategoryByIdQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryStatusMutation,
  // Attributes
  useGetAttributesQuery,
  useGetAttributesDropdownQuery,
  useGetAttributeByIdQuery,
  useCreateAttributeMutation,
  useUpdateAttributeMutation,
  useDeleteAttributeMutation,
  useUpdateAttributeStatusMutation,
  useGetAttributeValuesQuery,
  useAddAttributeValueMutation,
  useUpdateAttributeValueMutation,
  useDeleteAttributeValueMutation,
  // Units
  useGetUnitsQuery,
  useGetUnitsDropdownQuery,
  useGetUnitByIdQuery,
  useCreateUnitMutation,
  useUpdateUnitMutation,
  useDeleteUnitMutation,
  useUpdateUnitStatusMutation,
  // Products
  useGetProductsEnhancedQuery,
  useGetProductByIdEnhancedQuery,
  useGetProductsDropdownQuery,
  useGetProductTypesQuery,
  useGetProductVariantsQuery,
  useCreateProductVariantMutation,
  useUpdateProductVariantMutation,
  useDeleteProductVariantMutation,
  useGetProductByBarcodeQuery,
  useLazyGetProductByBarcodeQuery,
  useUpdateProductStatusMutation,
  useCreateBulkProductsMutation,
  useCreateProductEnhancedMutation,
  useUpdateProductEnhancedMutation,
  useDeleteProductEnhancedMutation,
  useGetProductSerialsQuery,
  useAddProductSerialsMutation,
  useUpdateProductSerialMutation,
  useDeleteProductSerialMutation,
  useGetProductExtrasQuery,
  useSaveProductExtrasMutation,
  useGetProductBundlesQuery,
  useGetProductBundleByIdQuery,
  useCreateProductBundleMutation,
  useUpdateProductBundleMutation,
  useToggleBundleStatusMutation,
  useDeleteProductBundleMutation,
  useGetProductWorkflowMetricsQuery,
} = productManagementApi;
