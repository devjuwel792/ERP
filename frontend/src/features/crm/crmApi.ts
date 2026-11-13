import { baseApi } from '../../services/baseApi';

export interface LeadItem {
  id: string;
  leadCode?: string;
  name: string;
  companyName: string;
  email: string;
  phone: string;
  status: string;
  source: string;
  estimatedValue: number;
}

export interface OpportunityItem {
  id: string;
  title: string;
  stage: string;
  dealValue: number;
  expectedCloseDate: string;
  leadId?: string;
}

export interface SupportTicketItem {
  id: string;
  ticketNumber: string;
  customerName: string;
  subject: string;
  priority: string;
  category?: string;
  description?: string;
  status: string;
  createdAt: string;
}

export const crmApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLeads: builder.query<LeadItem[], { tenantId?: string; status?: string } | void>({
      query: (params) => ({
        url: '/crm/leads',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Lead'],
    }),
    createLead: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      name: string;
      companyName?: string;
      email?: string;
      phone?: string;
      source?: string;
      estimatedValue?: number;
    }>({
      query: (body) => ({
        url: '/crm/leads',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Lead'],
    }),
    updateLead: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      status?: string;
      estimatedValue?: number;
    }>({
      query: ({ id, ...body }) => ({
        url: `/crm/leads/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Lead'],
    }),
    deleteLead: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/crm/leads/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Lead'],
    }),
    getOpportunities: builder.query<OpportunityItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/crm/opportunities',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Opportunity'],
    }),
    createOpportunity: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      title: string;
      stage?: string;
      dealValue: number;
      expectedCloseDate?: string;
      leadId?: string;
    }>({
      query: (body) => ({
        url: '/crm/opportunities',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Opportunity'],
    }),
    getCrmPipeline: builder.query<any, { tenantId?: string } | void>({
      query: (params) => ({
        url: '/crm/pipeline',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Lead', 'Opportunity'],
    }),
    getSupportTickets: builder.query<SupportTicketItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/support/tickets',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['SupportTicket'],
    }),
    createSupportTicket: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      ticketNumber: string;
      customerName: string;
      subject: string;
      priority: string;
      category?: string;
      description?: string;
      status?: string;
    }>({
      query: (body) => ({
        url: '/support/tickets',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SupportTicket'],
    }),
    updateSupportTicket: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      status?: string;
      priority?: string;
      assignedTo?: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/support/tickets/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['SupportTicket'],
    }),
  }),
});

export const {
  useGetLeadsQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useGetOpportunitiesQuery,
  useCreateOpportunityMutation,
  useGetCrmPipelineQuery,
  useGetSupportTicketsQuery,
  useCreateSupportTicketMutation,
  useUpdateSupportTicketMutation,
} = crmApi;

