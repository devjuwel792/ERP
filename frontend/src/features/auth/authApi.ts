import { baseApi } from '../../services/baseApi';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
  };
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, { emailOrUsername: string; password?: string; tenantId?: string }>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    requestPhoneOtp: builder.mutation<{ success: boolean; data: string; message: string }, { phoneNumber: string }>({
      query: (body) => ({
        url: '/auth/login/phone/otp-request',
        method: 'POST',
        body,
      }),
    }),
    verifyPhoneOtp: builder.mutation<LoginResponse, { phoneNumber: string; code: string }>({
      query: (body) => ({
        url: '/auth/login/phone/otp-verify',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    verifyTwoFactor: builder.mutation<LoginResponse, { userId: string; code: string }>({
      query: (body) => ({
        url: '/auth/2fa/verify',
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response?.data || response,
    }),
    forgotPassword: builder.mutation<{ success: boolean; data: string; message: string }, { email: string }>({
      query: (body) => ({
        url: '/auth/password/forgot',
        method: 'POST',
        body,
      }),
    }),
    resetPassword: builder.mutation<{ success: boolean; data: boolean; message: string }, { resetToken: string; newPassword: string }>({
      query: (body) => ({
        url: '/auth/password/reset',
        method: 'POST',
        body,
      }),
    }),
    switchCompany: builder.mutation<{ success: boolean; data: any; message: string }, { companyId: string }>({
      query: (body) => ({
        url: '/auth/switch-company',
        method: 'POST',
        body,
      }),
    }),
    switchBranch: builder.mutation<{ success: boolean; data: any; message: string }, { branchId: string }>({
      query: (body) => ({
        url: '/auth/switch-branch',
        method: 'POST',
        body,
      }),
    }),
    getActiveSessions: builder.query<any[], void>({
      query: () => '/auth/sessions',
      transformResponse: (response: any) => response?.data || response || [],
    }),
    getLoginHistory: builder.query<any[], void>({
      query: () => '/auth/login-history',
      transformResponse: (response: any) => response?.data || response || [],
    }),
  }),
});

export const {
  useLoginMutation,
  useRequestPhoneOtpMutation,
  useVerifyPhoneOtpMutation,
  useVerifyTwoFactorMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useSwitchCompanyMutation,
  useSwitchBranchMutation,
  useGetActiveSessionsQuery,
  useGetLoginHistoryQuery,
} = authApi;

