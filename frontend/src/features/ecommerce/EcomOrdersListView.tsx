import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, DollarSign, CheckCircle2, Clock, Search, Plus, Loader2 } from 'lucide-react';
import { useGetEcommerceOrdersQuery, useUpdateEcommerceOrderStatusMutation } from './ecommerceApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { EcomAddEditSaleView } from './EcomAddEditSaleView';

export function EcomOrdersListView() {
  const navigate = useNavigate();
  const toast = useToast();
  const { confirm } = useConfirm();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { data: orders = [], isLoading, refetch } = useGetEcommerceOrdersQuery();
  const [updateStatus] = useUpdateEcommerceOrderStatusMutation();

  const filtered = orders.filter((o: any) => {
    const matchSearch =
      !search ||
      (o.orderNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (o.customerName || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === 'all' || (o.fulfillmentStatus || '').toLowerCase() === statusFilter.toLowerCase();
    return matchSearch && matchStatus;
  });

  const totalRevenue = orders.reduce((s: number, o: any) => s + (Number(o.totalAmount) || 0), 0);
  const deliveredCount = orders.filter((o: any) => (o.fulfillmentStatus || '').toLowerCase() === 'delivered').length;
  const pendingCount = orders.filter((o: any) => (o.fulfillmentStatus || '').toLowerCase() === 'pending').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">All Orders</h1>
          <p className="text-xs text-slate-500">Manage customer e-commerce orders and track fulfillment</p>
        </div>
        <button
          onClick={() => setCreateModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Order
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Total Orders</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{orders.length}</p>
          </div>
          <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-600">
            <Package className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Total Revenue</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">৳{totalRevenue.toLocaleString()}</p>
          </div>
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-full text-emerald-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Delivered</p>
            <p className="text-xl font-bold text-emerald-600">{deliveredCount}</p>
          </div>
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-full text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Pending</p>
            <p className="text-xl font-bold text-amber-600">{pendingCount}</p>
          </div>
          <div className="p-2.5 bg-amber-50 dark:bg-amber-900/20 rounded-full text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search order # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-3 py-2.5">Order #</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Channel</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5 text-center">Payment</th>
                  <th className="px-3 py-2.5 text-center">Fulfillment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((o: any) => (
                  <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-semibold text-indigo-600">{o.orderNumber}</td>
                    <td className="px-3 py-2.5">{o.customerName || 'Guest'}</td>
                    <td className="px-3 py-2.5">{o.channel || 'Web'}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold">৳{Number(o.totalAmount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-center">{o.paymentStatus}</td>
                    <td className="px-3 py-2.5 text-center">
                      <select
                        value={o.fulfillmentStatus || 'Pending'}
                        onChange={async (e) => {
                          const nextStatus = e.target.value;
                          const ok = await confirm({
                            title: 'Update Order Status',
                            message: `Change order ${o.orderNumber} status to ${nextStatus}?`,
                            confirmText: 'Update',
                          });
                          if (!ok) return;
                          await updateStatus({ id: o.id, fulfillmentStatus: nextStatus }).unwrap();
                          toast.success('Order status updated.');
                          refetch();
                        }}
                        className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px]"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-6xl max-h-[92vh] overflow-y-auto p-5 shadow-2xl">
            <EcomAddEditSaleView
              isModal
              onClose={() => setCreateModalOpen(false)}
              onSuccess={() => {
                setCreateModalOpen(false);
                refetch();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
