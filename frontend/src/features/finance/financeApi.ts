import { baseApi } from '../../services/baseApi';

export interface AccountItem {
  id: string;
  accountCode: string;
  accountName: string;
  category: string;
  currentBalance: number;
  isActive: boolean;
  currency?: string;
}

export interface JournalItem {
  id: string;
  voucherNumber: string;
  entryDate: string;
  narration: string;
  totalDebit: number;
  totalCredit: number;
  status: string;
}

export interface BudgetItem {
  id: string;
  fiscalYear: number;
  departmentName?: string;
  allocatedAmount: number;
  spentAmount: number;
  status: string;
}

export interface FixedAssetItem {
  id: string;
  assetCode: string;
  assetName: string;
  purchaseDate: string;
  purchasePrice: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  status: string;
}

export const financeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAccounts: builder.query<AccountItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/finance/coa',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Account'],
    }),
    createAccount: builder.mutation<{ success: boolean; data: string; message: string }, { tenantId?: string; accountCode: string; accountName: string; category: string; currency?: string }>({
      query: (body) => ({
        url: '/finance/coa',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Account'],
    }),
    getJournals: builder.query<JournalItem[], { tenantId?: string; companyId?: string } | void>({
      query: (params) => ({
        url: '/finance/journals',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Journal'],
    }),
    createJournal: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      companyId?: string;
      entryDate?: string;
      narration: string;
      createdBy?: string;
      lines: Array<{ accountId: string; debit: number; credit: number; narration?: string }>;
    }>({
      query: (body) => ({
        url: '/finance/journals',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Journal', 'Account'],
    }),
    getBudgets: builder.query<BudgetItem[], { tenantId?: string; fiscalYear?: number } | void>({
      query: (params) => ({
        url: '/finance/budgets',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Budget'],
    }),
    createBudget: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      departmentId: string;
      fiscalYear: number;
      allocatedAmount: number;
    }>({
      query: (body) => ({
        url: '/finance/budgets',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Budget'],
    }),
    getFixedAssets: builder.query<FixedAssetItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/finance/fixed-assets',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['FixedAsset'],
    }),
    createFixedAsset: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      assetCode: string;
      assetName: string;
      purchasePrice: number;
      purchaseDate?: string;
      depreciationRate?: number;
    }>({
      query: (body) => ({
        url: '/finance/fixed-assets',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FixedAsset'],
    }),
    getGeneralLedger: builder.query<any, { tenantId?: string; accountId?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/finance/reports/general-ledger',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getTrialBalance: builder.query<any, { tenantId?: string; asOfDate?: string } | void>({
      query: (params) => ({
        url: '/finance/reports/trial-balance',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getBalanceSheet: builder.query<any, { tenantId?: string; asOfDate?: string } | void>({
      query: (params) => ({
        url: '/finance/reports/balance-sheet',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getProfitAndLoss: builder.query<any, { tenantId?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/finance/reports/profit-and-loss',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    getCashFlow: builder.query<any, { tenantId?: string; fromDate?: string; toDate?: string } | void>({
      query: (params) => ({
        url: '/finance/reports/cash-flow',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
  }),
});

export const {
  useGetAccountsQuery,
  useCreateAccountMutation,
  useGetJournalsQuery,
  useCreateJournalMutation,
  useGetBudgetsQuery,
  useCreateBudgetMutation,
  useGetFixedAssetsQuery,
  useCreateFixedAssetMutation,
  useGetGeneralLedgerQuery,
  useGetTrialBalanceQuery,
  useGetBalanceSheetQuery,
  useGetProfitAndLossQuery,
  useGetCashFlowQuery,
} = financeApi;

