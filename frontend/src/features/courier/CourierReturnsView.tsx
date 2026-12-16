import React, { useState } from 'react';
import { RotateCcw, PackageCheck, Plus, X, CheckCircle2 } from 'lucide-react';
import { useGetReturnsQuery, useCreateReturnMutation, useReceiveReturnAtWarehouseMutation } from './courierApi';
import { useToast } from '../../context/ToastContext';

export function CourierReturnsView() {
  const toast = useToast();
  const { data: returnsList = [], isLoading, refetch } = useGetReturnsQuery();
  const [createReturn] = useCreateReturnMutation();
  const [receiveReturn] = useReceiveReturnAtWarehouseMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [trackingCode, setTrackingCode] = useState('PTH-2026-999');
  const [provider, setProvider] = useState('Pathao');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('Customer refused delivery');

  const handleReceive = async (id: string) => {
    try {
      await receiveReturn(id).unwrap();
      toast.success('Return received into warehouse inventory!');
      refetch();
    } catch {
      toast.error('Failed to process warehouse receiving.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createReturn({
        trackingCode,
        provider,
        customerName: customerName || 'Valued Customer',
        phone: phone || '+8801800000000',
        reason,
        returnCharge: 50,
      }).unwrap();
      setIsModalOpen(false);
      refetch();
      toast.success('Courier return logged successfully.');
    } catch {
      toast.error('Failed to log return.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Inventory & Logistics</span>
            <span>•</span>
            <span>RMA & Reverse Logistics</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Courier Return Management (RMA)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track failed deliveries, customer refusals, and verify returned items before receiving back into warehouse stock.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Log Courier Return
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Return Number</th>
                <th className="py-3 px-4">Tracking Code</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Return Charge</th>
                <th className="py-3 px-4">Warehouse Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">Loading returns...</td>
                </tr>
              ) : returnsList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">No courier returns logged.</td>
                </tr>
              ) : (
                returnsList.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">{r.returnNumber}</td>
                    <td className="py-3 px-4 font-mono">{r.trackingCode}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${r.provider === 'Pathao' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                        {r.provider}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{r.customerName}</p>
                      <span className="text-[11px] text-slate-400">{r.phone}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.reason}</td>
                    <td className="py-3 px-4 text-rose-600 font-medium">৳{r.returnCharge}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                        r.warehouseReceived ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'
                      }`}>
                        {r.warehouseReceived ? 'Received & Restocked' : 'Pending Warehouse Check'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {!r.warehouseReceived && (
                        <button
                          onClick={() => handleReceive(r.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 hover:bg-emerald-100 font-semibold rounded-xl text-xs ml-auto"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          Receive to Stock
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Log Courier Return</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Provider *</label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="Pathao">Pathao Courier</option>
                    <option value="Steadfast">Steadfast Courier</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tracking Code *</label>
                  <input
                    type="text"
                    required
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Customer Phone *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Return Reason *</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all"
                >
                  Log Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
