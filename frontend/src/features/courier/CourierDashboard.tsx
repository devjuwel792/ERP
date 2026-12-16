import React from 'react';
import { Truck, PackageCheck, Clock, RotateCcw, Plus, Settings, DollarSign, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGetShipmentsQuery, useGetCodSettlementsQuery, useGetReturnsQuery } from './courierApi';

export function CourierDashboard() {
  const navigate = useNavigate();
  const { data: shipmentsData, isLoading } = useGetShipmentsQuery({});
  const { data: codData } = useGetCodSettlementsQuery();
  const { data: returnsData } = useGetReturnsQuery();

  const shipments = shipmentsData?.items || [];
  const kpi = shipmentsData?.kpi || { total: 0, inTransit: 0, delivered: 0, returned: 0 };
  const codList = codData || [];
  const returnsList = returnsData || [];

  const totalCodCollected = codList.reduce((s, c) => s + Number(c.totalCodCollected || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Logistics & E-Commerce</span>
            <span>•</span>
            <span>Pathao & Steadfast Integration</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Courier Management Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage parcel bookings, live courier tracking, COD reconciliation, and return pickups in real-time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/courier/accounts')}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all"
          >
            <Settings className="w-4 h-4" />
            API Accounts
          </button>
          <button
            onClick={() => navigate('/courier/shipments/create')}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            Book Shipment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Bookings</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{kpi.total}</h3>
            <span className="text-[11px] text-emerald-600 font-medium mt-1 inline-block">Active Dispatches</span>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">In-Transit Parcels</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{kpi.inTransit}</h3>
            <span className="text-[11px] text-blue-600 font-medium mt-1 inline-block">On the way</span>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Delivered & Collected</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{kpi.delivered}</h3>
            <span className="text-[11px] text-emerald-600 font-medium mt-1 inline-block">৳{totalCodCollected.toLocaleString()} COD</span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Returns & RMA</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{returnsList.length}</h3>
            <span className="text-[11px] text-rose-600 font-medium mt-1 inline-block">Needs Warehouse Inspection</span>
          </div>
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 rounded-xl">
            <RotateCcw className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Recent Shipments Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Courier Shipments</h3>
            <p className="text-xs text-slate-500">Live dispatch status across Pathao & Steadfast</p>
          </div>
          <button
            onClick={() => navigate('/courier/shipments')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            View All Shipments <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Tracking Code</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Order Ref</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">COD Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">Loading shipments...</td>
                </tr>
              ) : shipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">No shipments found.</td>
                </tr>
              ) : (
                shipments.slice(0, 5).map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 cursor-pointer" onClick={() => navigate(`/courier/shipments`)}>
                    <td className="py-3 px-4 font-mono font-semibold text-indigo-600">{s.trackingCode}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.provider === 'Pathao' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                        {s.provider}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">{s.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{s.customerName}</p>
                      <span className="text-[11px] text-slate-400">{s.phone}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{s.city} ({s.zone})</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">৳{Number(s.codAmount || 0).toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                        s.status === 'Delivered' ? 'bg-emerald-500/10 text-emerald-600' :
                        s.status === 'InTransit' ? 'bg-blue-500/10 text-blue-600' :
                        'bg-amber-500/10 text-amber-600'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
