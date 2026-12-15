import { baseApi } from '../../services/baseApi';

export interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  location: string;
  capacity?: number;
  isActive: boolean;
}

export interface StockBalanceItem {
  id: string;
  productCode: string;
  productName: string;
  warehouseName: string;
  quantityOnHand: number;
  unitOfMeasure: string;
  safetyStock: number;
}

export interface StockTransferItem {
  id: string;
  transferNumber: string;
  fromWarehouse: string;
  toWarehouse: string;
  productName: string;
  quantity: number;
  status: string;
}

export const inventoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInventoryWarehouses: builder.query<WarehouseItem[], { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/warehouses',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Warehouse'],
    }),
    getInventoryWarehouseById: builder.query<WarehouseItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/warehouses/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Warehouse'],
    }),
    createInventoryWarehouse: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      branchId?: string;
      name: string;
      code: string;
      location?: string;
    }>({
      query: (body) => ({
        url: '/warehouses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Warehouse'],
    }),
    updateInventoryWarehouse: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      name?: string;
      location?: string;
      isActive?: boolean;
    }>({
      query: ({ id, ...body }) => ({
        url: `/warehouses/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Warehouse'],
    }),
    deleteInventoryWarehouse: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/warehouses/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Warehouse'],
    }),
    getStockBalances: builder.query<StockBalanceItem[], { tenantId?: string; warehouseId?: string } | void>({
      query: (params) => ({
        url: '/inventory/stock-balances',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Inventory'],
    }),
    getStockTransfers: builder.query<StockTransferItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/inventory/transfers',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Inventory'],
    }),
    createStockTransfer: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      fromWarehouseId: string;
      toWarehouseId: string;
      productId: string;
      quantity: number;
    }>({
      query: (body) => ({
        url: '/inventory/transfers',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Inventory'],
    }),
    createStockAdjustment: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      warehouseId: string;
      productId: string;
      adjustmentQuantity: number;
      reason: string;
    }>({
      query: (body) => ({
        url: '/inventory/adjustments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Inventory'],
    }),
    getWarehouseBins: builder.query<any[], { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/inventory/warehouses/${id}/bins`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
  }),
});

export const {
  useGetInventoryWarehousesQuery: useGetWarehousesQuery,
  useGetInventoryWarehouseByIdQuery: useGetWarehouseByIdQuery,
  useCreateInventoryWarehouseMutation: useCreateWarehouseMutation,
  useUpdateInventoryWarehouseMutation: useUpdateWarehouseMutation,
  useDeleteInventoryWarehouseMutation: useDeleteWarehouseMutation,
  useGetStockBalancesQuery,
  useGetStockTransfersQuery,
  useCreateStockTransferMutation,
  useCreateStockAdjustmentMutation,
  useGetWarehouseBinsQuery,
} = inventoryApi;

