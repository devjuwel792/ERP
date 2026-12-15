import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { Mutex } from 'async-mutex';
import type { RootState } from '../app/store';
import { setCredentials, logOut } from '../store/authSlice';

const mutex = new Mutex();

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || '/api/v1',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    const branchId = (getState() as RootState).auth.currentBranchId;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (branchId) headers.set('X-Branch-Id', branchId);
    return headers;
  }
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  await mutex.waitForUnlock();
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshToken = (api.getState() as RootState).auth.refreshToken;
        if (refreshToken) {
          const refreshResult = await baseQuery(
            {
              url: '/auth/refresh-token',
              method: 'POST',
              body: { refreshToken }
            },
            api,
            extraOptions
          );

          if (refreshResult.data) {
            api.dispatch(setCredentials(refreshResult.data as any));
            result = await baseQuery(args, api, extraOptions);
          } else {
            api.dispatch(logOut());
          }
        } else {
          api.dispatch(logOut());
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'baseApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'User', 'Role', 'Company', 'Branch', 'Product', 'Account',
    'Journal', 'Invoice', 'PurchaseOrder', 'Inventory', 'Payroll', 'Workflow',
    'Module', 'SalesOrder', 'Employee', 'WorkOrder', 'BOM', 'Budget',
    'FixedAsset', 'Lead', 'Opportunity', 'Project', 'PosSale', 'Consignment',
    'SupportTicket', 'Warehouse', 'Contract', 'Risk', 'Ecommerce',
    'Brand', 'ProductCategory', 'ProductAttribute', 'AttributeValue', 'Unit',
    'PosCounter', 'PosMovement', 'BranchPricing', 'Purchase', 'Supplier',
    'PurchaseRequisition', 'SupplierQuotation', 'PurchasePayment', 'ProductBundle'
  ],
  endpoints: () => ({})
});
