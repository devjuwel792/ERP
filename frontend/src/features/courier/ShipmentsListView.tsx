import React, { useState } from 'react';
import { Truck, Search, Plus, Printer, CheckCircle2, XCircle, ExternalLink, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGetShipmentsQuery, useBookShipmentMutation, useCancelShipmentMutation } from './courierApi';
import { useToast } from '../../context/ToastContext';

export function ShipmentsListView() {
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('all');
  const [status, setStatus] = useState('all');

  const { data: shipmentsData, isLoading, refetch } = useGetShipmentsQuery({ search, provider, status });
  const [bookShipment] = useBookShipmentMutation();
  const [cancelShipment] = useCancelShipmentMutation();

  const shipments = shipmentsData?.items || [];

  const handleBook = async (id: string) => {
    try {
      await bookShipment(id).unwrap();
      toast.success('Shipment successfully booked with courier API!');
      refetch();
    } catch {
      toast.error('Failed to book shipment.');
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this shipment?')) return;
    try {
      await cancelShipment(id).unwrap();
      toast.success('Shipment cancelled successfully.');
      refetch();
    } catch {
      toast.error('Failed to cancel shipment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Logistics</span>
            <span>•</span>
            <span>Pathao & Steadfast Dispatches</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Courier Shipments & Waybills
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track, book, print courier labels, and monitor consignment delivery lifecycle.
          </p>
        </div>
        <button
          onClick={() => navigate('/courier/shipments/create')}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Create Shipment
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by tracking code, order #, customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="all">All Providers</option>
          <option value="Pathao">Pathao Courier</option>
          <option value="Steadfast">Steadfast Courier</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100"
        >
          <option value="all">All Statuses</option>
          <option value="BookingConfirmed">Booking Confirmed</option>
          <option value="InTransit">In Transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Shipments Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Tracking / Consignment</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Order Ref</th>
                <th className="py-3 px-4">Customer Details</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">COD (৳)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">Loading shipments...</td>
                </tr>
              ) : shipments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">No shipments found matching filters.</td>
                </tr>
              ) : (
                shipments.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono">
                      <p className="font-bold text-indigo-600">{s.trackingCode}</p>
                      <span className="text-[10px] text-slate-400">ID: {s.consignmentId}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.provider === 'Pathao' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                        {s.provider}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{s.orderNumber}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{s.customerName}</p>
                      <span className="text-[11px] text-slate-400">{s.phone}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <p>{s.city} – {s.zone}</p>
                      <span className="text-[10px] text-slate-400 truncate max-w-[150px] inline-block">{s.address}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">৳{Number(s.codAmount || 0).toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                        s.status === 'Delivered' ? 'bg-emerald-500/10 text-emerald-600' :
                        s.status === 'InTransit' ? 'bg-blue-500/10 text-blue-600' :
                        s.status === 'Cancelled' ? 'bg-rose-500/10 text-rose-600' :
                        'bg-amber-500/10 text-amber-600'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {s.status === 'Draft' && (
                        <button
                          onClick={() => handleBook(s.id)}
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded text-[11px] font-semibold hover:bg-indigo-100"
                        >
                          Book API
                        </button>
                      )}
                      <button
                        onClick={() => window.print()}
                        title="Print Label"
                        className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      {s.status !== 'Cancelled' && s.status !== 'Delivered' && (
                        <button
                          onClick={() => handleCancel(s.id)}
                          title="Cancel Shipment"
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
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
