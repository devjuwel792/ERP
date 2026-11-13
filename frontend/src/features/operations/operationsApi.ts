import { baseApi } from '../../services/baseApi';

export interface VehicleItem {
  id: string;
  registrationNumber: string;
  vehicleType: string;
  driverName: string;
  fuelCapacity: number;
  currentOdometer: number;
  status: string;
}

export interface TripSheetItem {
  id: string;
  tripNumber: string;
  vehicleId: string;
  origin: string;
  destination: string;
  departureTime: string;
  status: string;
}

export interface PreventiveScheduleItem {
  id: string;
  machineCode: string;
  machineName: string;
  intervalDays: number;
  nextServiceDate: string;
  status: string;
}

export interface DmsFileItem {
  id: string;
  fileName: string;
  category: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

export const operationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVehicles: builder.query<VehicleItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/logistics/vehicles',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    getTripSheets: builder.query<TripSheetItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/logistics/trip-sheets',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    createTripSheet: builder.mutation<{ success: boolean; data: string; message: string }, {
      tenantId?: string;
      tripNumber: string;
      vehicleId: string;
      origin: string;
      destination: string;
      departureTime?: string;
    }>({
      query: (body) => ({
        url: '/logistics/trip-sheets',
        method: 'POST',
        body,
      }),
    }),
    getPreventiveSchedules: builder.query<PreventiveScheduleItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/cmms/preventive-schedules',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
    getDmsFiles: builder.query<DmsFileItem[], { tenantId?: string } | void>({
      query: (params) => ({
        url: '/dms/files',
        params: params || {},
      }),
      transformResponse: (response: any) => response?.data || response || [],
    }),
  }),
});

export const {
  useGetVehiclesQuery,
  useGetTripSheetsQuery,
  useCreateTripSheetMutation,
  useGetPreventiveSchedulesQuery,
  useGetDmsFilesQuery,
} = operationsApi;

