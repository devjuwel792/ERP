import { baseApi } from '../../services/baseApi';

export interface WorkOrderItem {
  id: string;
  orderNumber: string;
  code?: string;
  productId: string;
  productName?: string;
  bomCode?: string;
  quantityPlanned: number;
  targetUnits?: number;
  quantityProduced: number;
  completedUnits?: number;
  assemblyLine?: string;
  status: string;
  startDate?: string;
  endDate?: string;
}

export interface BomItem {
  id: string;
  bomCode: string;
  productId?: string;
  finishedProduct?: string;
  revision?: string;
  version?: number;
  componentsCount?: number;
  standardUnitCost?: number;
  status?: string;
  lines?: any[];
}

export interface CreateWorkOrderRequest {
  tenantId?: string;
  branchId?: string;
  productId: string;
  orderNumber: string;
  quantityPlanned: number;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export interface CreateBomRequest {
  tenantId?: string;
  productId: string;
  bomCode: string;
  version?: number;
  lines?: Array<{
    rawMaterialProductId: string;
    quantity: number;
    unitOfMeasureId: string;
    scrapPercentage?: number;
  }>;
}

export const manufacturingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWorkOrders: builder.query<WorkOrderItem[], { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/manufacturing/work-orders',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['WorkOrder'],
    }),
    getWorkOrderById: builder.query<WorkOrderItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/manufacturing/work-orders/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['WorkOrder'],
    }),
    createWorkOrder: builder.mutation<{ success: boolean; data: string; message: string }, CreateWorkOrderRequest>({
      query: (body) => ({
        url: '/manufacturing/work-orders',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['WorkOrder'],
    }),
    updateWorkOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; quantityProduced?: number; status?: string; updatedBy?: string }>({
      query: ({ id, ...body }) => ({
        url: `/manufacturing/work-orders/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['WorkOrder'],
    }),
    deleteWorkOrder: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string; deletedBy?: string }>({
      query: ({ id, tenantId, deletedBy }) => ({
        url: `/manufacturing/work-orders/${id}`,
        method: 'DELETE',
        params: { tenantId, deletedBy },
      }),
      invalidatesTags: ['WorkOrder'],
    }),
    getBoms: builder.query<BomItem[], { tenantId?: string; productId?: string } | void>({
      query: (params) => ({
        url: '/manufacturing/boms',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['BOM'],
    }),
    createBom: builder.mutation<{ success: boolean; data: string; message: string }, CreateBomRequest>({
      query: (body) => ({
        url: '/manufacturing/boms',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['BOM'],
    }),
    getIncomingInspections: builder.query<any[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/qms/inspections/incoming',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    getFinalInspections: builder.query<any[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/qms/inspections/final',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    getCapaTickets: builder.query<any[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/qms/capa-tickets',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
  }),
});

export const {
  useGetWorkOrdersQuery,
  useGetWorkOrderByIdQuery,
  useCreateWorkOrderMutation,
  useUpdateWorkOrderMutation,
  useDeleteWorkOrderMutation,
  useGetBomsQuery,
  useCreateBomMutation,
  useGetIncomingInspectionsQuery,
  useGetFinalInspectionsQuery,
  useGetCapaTicketsQuery,
} = manufacturingApi;

