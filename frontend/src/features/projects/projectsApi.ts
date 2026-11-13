import { baseApi } from '../../services/baseApi';

export interface ProjectItem {
  id: string;
  projectCode: string;
  projectName: string;
  startDate: string;
  endDate?: string;
  budget: number;
  status: string;
}

export interface ProjectTaskItem {
  id: string;
  projectId: string;
  taskName: string;
  assignedTo?: string;
  progressPercentage: number;
  status: string;
  dueDate?: string;
}

export interface TimesheetItem {
  id: string;
  employeeName: string;
  projectName: string;
  hoursWorked: number;
  date: string;
  status: string;
}

export const projectsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProjects: builder.query<ProjectItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/projects',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
      providesTags: ['Project'],
    }),
    getProjectById: builder.query<ProjectItem, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/projects/${id}`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response,
      providesTags: ['Project'],
    }),
    createProject: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      projectCode: string;
      projectName: string;
      budget: number;
      startDate?: string;
      endDate?: string;
    }>({
      query: (body) => ({
        url: '/projects',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Project'],
    }),
    updateProject: builder.mutation<{ success: boolean; data: boolean; message: string }, {
      id: string;
      tenantId?: string;
      status?: string;
      budget?: number;
      updatedBy?: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/projects/${id}`,
        method: 'PUT',
        body: { id, ...body },
      }),
      invalidatesTags: ['Project'],
    }),
    deleteProject: builder.mutation<{ success: boolean; data: boolean; message: string }, { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/projects/${id}`,
        method: 'DELETE',
        params: { tenantId },
      }),
      invalidatesTags: ['Project'],
    }),
    getProjectTasksTree: builder.query<ProjectTaskItem[], { id: string; tenantId?: string }>({
      query: ({ id, tenantId }) => ({
        url: `/projects/${id}/tasks-tree`,
        params: { tenantId },
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createProjectTask: builder.mutation<{ success: boolean; data: string; message: string }, {
      id: string;
      tenantId?: string;
      taskName: string;
      assignedTo?: string;
      dueDate?: string;
    }>({
      query: ({ id, ...body }) => ({
        url: `/projects/${id}/tasks`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Project'],
    }),
    getTimesheets: builder.query<TimesheetItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/projects/timesheets',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createTimesheet: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      employeeId: string;
      projectId: string;
      hoursWorked: number;
      date?: string;
    }>({
      query: (body) => ({
        url: '/projects/timesheets',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useGetProjectByIdQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useGetProjectTasksTreeQuery,
  useCreateProjectTaskMutation,
  useGetTimesheetsQuery,
  useCreateTimesheetMutation,
} = projectsApi;

