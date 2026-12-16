import React, { useState } from 'react';
import { DollarSign, CheckCircle2, FileText, Plus, X } from 'lucide-react';
import { useGetCodSettlementsQuery, useReconcileCodMutation } from './courierApi';
import { useToast } from '../../context/ToastContext';

export function CodSettlementsView() {
  const toast = useToast();
  const { data: codList = [], isLoading, refetch } = useGetCodSettlementsQuery();
  const [reconcileCod] = useReconcileCodMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [provider, setProvider] = useState('Steadfast');
  const [totalShipments, setTotalShipments] = useState(15);
  const [totalCodCollected, setTotalCodCollected] = useState(35000);
  const [totalDeliveryCharge, setTotalDeliveryCharge] = useState(1950);
  const [reference, setReference] = useState('EBL Bank Transfer #99812');

  const netAmount = totalCodCollected - totalDeliveryCharge;

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await reconcileCod({
        provider,
        totalShipments,
        totalCodCollected,
        totalDeliveryCharge,
        netSettlementAmount: netAmount,
        reference,
      }).unwrap();
      setIsModalOpen(false);
      refetch();
      toast.success('COD settlement reconciled successfully!');
    } catch {
      toast.error('Failed to reconcile COD settlement.');
    }
  };

  const totalCollectedSum = codList.reduce((s, c) => s + Number(c.totalCodCollected || 0), 0);
  const totalNetSum = codList.reduce((s, c) => s + Number(c.netSettlementAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Finance & Accounts</span>
            <span>•</span>
            <span>COD Reconciliation</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Courier COD Settlements
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Reconcile cash-on-delivery collections, delivery charges, and net bank remittances from courier partners.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          New Settlement Record
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total COD Collected</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">৳{totalCollectedSum.toLocaleString()}</h3>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Remittance</p>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">৳{totalNetSum.toLocaleString()}</h3>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Settlement No</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Shipments</th>
                <th className="py-3 px-4">COD Collected</th>
                <th className="py-3 px-4">Delivery Charge</th>
                <th className="py-3 px-4">Net Remittance</th>
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">Loading COD settlements...</td>
                </tr>
              ) : codList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">No COD settlements recorded.</td>
                </tr>
              ) : (
                codList.map((c: any) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">{c.settlementNumber}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${c.provider === 'Pathao' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                        {c.provider}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{c.settlementDate}</td>
                    <td className="py-3 px-4 font-medium">{c.totalShipments}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">৳{Number(c.totalCodCollected || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 text-rose-600">-৳{Number(c.totalDeliveryCharge || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-emerald-600">৳{Number(c.netSettlementAmount || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{c.reference}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600">
                        {c.status}
                      </span>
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
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Reconcile COD Settlement</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReconcile} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Provider *</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <option value="Steadfast">Steadfast Courier</option>
                  <option value="Pathao">Pathao Courier</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Total Shipments</label>
                  <input
                    type="number"
                    value={totalShipments}
                    onChange={(e) => setTotalShipments(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Total COD Collected (৳)</label>
                  <input
                    type="number"
                    value={totalCodCollected}
                    onChange={(e) => setTotalCodCollected(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Delivery Charges (৳)</label>
                  <input
                    type="number"
                    value={totalDeliveryCharge}
                    onChange={(e) => setTotalDeliveryCharge(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Net Remittance (৳)</label>
                  <input
                    type="number"
                    disabled
                    value={netAmount}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-emerald-600"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Bank Reference / TXN ID *</label>
                <input
                  type="text"
                  required
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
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
                  Save Settlement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
