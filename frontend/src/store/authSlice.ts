import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface User {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  tenantId: string;
  companyId: string;
  branchId?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  currentBranchId: string | null;
  isAuthenticated: boolean;
}

const savedUserStr = localStorage.getItem('erp_user');
let initialUser: User | null = null;
if (savedUserStr) {
  try {
    initialUser = JSON.parse(savedUserStr);
  } catch {
    initialUser = null;
  }
}

const initialState: AuthState = {
  user: initialUser,
  accessToken: localStorage.getItem('erp_access_token'),
  refreshToken: localStorage.getItem('erp_refresh_token'),
  currentBranchId: localStorage.getItem('erp_branch_id'),
  isAuthenticated: !!localStorage.getItem('erp_access_token')
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: User; accessToken: string; refreshToken: string; branchId?: string }>
    ) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.currentBranchId = action.payload.branchId || null;
      state.isAuthenticated = true;

      localStorage.setItem('erp_user', JSON.stringify(action.payload.user));
      localStorage.setItem('erp_access_token', action.payload.accessToken);
      localStorage.setItem('erp_refresh_token', action.payload.refreshToken);
      if (action.payload.branchId) {
        localStorage.setItem('erp_branch_id', action.payload.branchId);
      }
    },
    setCurrentBranch: (state, action: PayloadAction<string>) => {
      state.currentBranchId = action.payload;
      localStorage.setItem('erp_branch_id', action.payload);
    },
    logOut: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.currentBranchId = null;
      state.isAuthenticated = false;

      localStorage.removeItem('erp_user');
      localStorage.removeItem('erp_access_token');
      localStorage.removeItem('erp_refresh_token');
      localStorage.removeItem('erp_branch_id');
    }
  }
});

export const { setCredentials, setCurrentBranch, logOut } = authSlice.actions;
export default authSlice.reducer;
