import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/authSlice';
import { baseApi } from '../services/baseApi';
import { courierApi } from '../features/courier/courierApi';
import { inventoryTransferApi } from '../features/inventory-transfer/inventoryTransferApi';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [baseApi.reducerPath]: baseApi.reducer,
    [courierApi.reducerPath]: courierApi.reducer,
    [inventoryTransferApi.reducerPath]: inventoryTransferApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware, courierApi.middleware, inventoryTransferApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

