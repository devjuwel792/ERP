import { baseApi } from '../../services/baseApi';
import type { SystemModuleItem } from './ModulesMarketplace';

export const modulesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getModules: builder.query<SystemModuleItem[], void>({
      query: () => '/modules',
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Module'],
    }),
    toggleModule: builder.mutation<{ success: boolean; isEnabled: boolean }, { moduleKey: string; isEnabled: boolean }>({
      query: ({ moduleKey, isEnabled }) => ({
        url: `/modules/${moduleKey}/toggle`,
        method: 'POST',
        body: { isEnabled },
      }),
      invalidatesTags: ['Module'],
    }),
    uploadModuleBundle: builder.mutation<{ success: boolean; message: string; moduleKey: string }, FormData>({
      query: (formData) => ({
        url: '/modules/upload',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Module'],
    }),
  }),
});

export const { useGetModulesQuery, useToggleModuleMutation, useUploadModuleBundleMutation } = modulesApi;

