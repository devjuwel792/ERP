import React, { useState } from 'react';
import {
  Globe,
  Ship,
  Plus,
  Building2,
  DollarSign,
  Calendar,
  FileText,
  CheckCircle2,
  XCircle,
  Anchor
} from 'lucide-react';
import {
  useGetImportLcsQuery,
  useCreateImportLcMutation,
  useGetSuppliersQuery
} from './purchasingApi';
import { useToast } from '../../context/ToastContext';

export function ImportProcurementView() {
  const toast = useToast();
  const { data: lcs = [], isLoading, refetch } = useGetImportLcsQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const [createLc, { isLoading: isSubmitting }] = useCreateImportLcMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lcNumber, setLcNumber] = useState('');
  const [bankName, setBankName] = useState('Standard Chartered Bank BD');
  const [supplierId, setSupplierId] = useState('');
  const [amount, setAmount] = useState(50000);
  const [currency, setCurrency] = useState('USD');
  const [notes, setNotes] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createLc({
        lcNumber,
        bankName,
        supplierId: supplierId || suppliers[0]?.id,
        amount,
        currency,
        notes
      }).unwrap();
      setIsModalOpen(false);
      refetch();
      toast.success('Letter of Credit registered successfully.');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to register Letter of Credit.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Global Sourcing</span>
            <span>•</span>
            <span>Trade Finance</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Import Procurement & LC Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            International Letters of Credit (LC), Bill of Lading (BL) tracking, customs clearance, and landed cost computation.
          </p>
        </div>
        <button
          onClick={() => {
            if (suppliers.length > 0) setSupplierId(suppliers[0].id);
            setLcNumber(`LC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Open New Letter of Credit
        </button>
      </div>

      {/* LC Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-full p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            Loading Letters of Credit...
          </div>
        ) : lcs.length === 0 ? (
          <div className="col-span-full p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            No active import Letters of Credit found.
          </div>
        ) : (
          lcs.map((lc) => (
            <div
              key={lc.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    <Anchor className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {lc.lcNumber}
                    </h3>
                    <p className="text-xs text-slate-400">{lc.bankName}</p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 text-xs font-semibold rounded-full ${
                    lc.status === 'ShipmentUnderway'
                      ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                      : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                  }`}
                >
                  {lc.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400">Beneficiary Supplier:</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                    {lc.supplierName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Total LC Value:</span>
                  <p className="font-bold text-indigo-600 dark:text-indigo-400 text-sm mt-0.5">
                    ${lc.amount.toLocaleString()} {lc.currency}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Date of Issue:</span>
                  <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    {new Date(lc.issueDate).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Expiry Date:</span>
                  <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    {new Date(lc.expiryDate).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {lc.notes && (
                <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {lc.notes}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Open LC Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Trade Finance Initiation
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Open Letter of Credit (LC)
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    LC Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={lcNumber}
                    onChange={(e) => setLcNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Issuing Bank *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Overseas Beneficiary Supplier *
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  {suppliers.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Amount *
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="BDT">BDT (৳)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Port of Entry & Description Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. 20 Servers via Chittagong Port, HS Code 8471.50..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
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
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering...' : 'Register LC'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

