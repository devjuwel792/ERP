import { baseApi } from '../../services/baseApi';

export interface HomeSummaryMetrics {
  activeEmployees: number;
  openSalesOrders: number;
  pendingWorkOrders: number;
  lowStockItemsCount: number;
  monthlyRevenue: number;
  systemHealth: string;
}

export interface ExecutiveKpiMetrics {
  totalRevenue: number;
  grossMargin: number;
  operatingExpenses: number;
  netProfit: number;
  ebitda: number;
  burnRateMonthly: number;
  runwayMonths: number;
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getHomeSummary: builder.query<HomeSummaryMetrics, { tenantId?: string; branchId?: string } | void>({
      query: (params) => ({
        url: '/dashboards/home-summary',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getExecutiveKpis: builder.query<ExecutiveKpiMetrics, { tenantId?: string } | void>({
      query: (params) => ({
        url: '/analytics/executive-kpis',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getWidgetCatalog: builder.query<any[], void>({
      query: () => '/dashboards/widget-catalog',
      transformResponse: (response: any) => response?.data || response || [],
    }),
  }),
});

export const {
  useGetHomeSummaryQuery,
  useGetExecutiveKpisQuery,
  useGetWidgetCatalogQuery,
} = dashboardApi;

