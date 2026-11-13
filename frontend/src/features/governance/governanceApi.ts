import { baseApi } from '../../services/baseApi';

export interface RiskItem {
  id: string;
  riskCode: string;
  riskTitle: string;
  category: string;
  severity: string;
  likelihood: string;
  status: string;
}

export interface ComplianceItem {
  id: string;
  auditName: string;
  framework: string;
  auditDate: string;
  score: number;
  status: string;
}

export const governanceApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRisks: builder.query<RiskItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/governance/risks',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Risk'],
    }),
    createRisk: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      riskCode: string;
      riskTitle: string;
      category: string;
      severity: string;
      likelihood: string;
    }>({
      query: (body) => ({
        url: '/governance/risks',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Risk'],
    }),
    updateRisk: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      status: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/governance/risks/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Risk'],
    }),
    getComplianceAudits: builder.query<ComplianceItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/governance/compliance',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createComplianceAudit: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      auditName: string;
      framework: string;
      score: number;
      status: string;
    }>({
      query: (body) => ({
        url: '/governance/compliance',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetRisksQuery,
  useCreateRiskMutation,
  useUpdateRiskMutation,
  useGetComplianceAuditsQuery,
  useCreateComplianceAuditMutation,
} = governanceApi;

