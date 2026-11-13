import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import {
  Trash2,
  AlertOctagon,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  Clock,
  Check,
  X,
  Warehouse,
  FileText,
} from 'lucide-react';

export function WasteManagementView() {
  const [loading, setLoading] = useState(false);
  const [wastes, setWastes] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    wasteNumber: `WST-${Date.now().toString().slice(-6)}`,
    warehouseId: '44444444-4444-4444-4444-444444444444',
    totalAmount: 2500,
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/inventory/wastes');
      if (Array.isArray(res)) setWastes(res);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateWaste = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/inventory/wastes', formData);
      setShowModal(false);
      setFormData({
        wasteNumber: `WST-${Date.now().toString().slice(-6)}`,
        warehouseId: '44444444-4444-4444-4444-444444444444',
        totalAmount: 2500,
        notes: '',
      });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleApprove = async (id: string) => {
    if (!window.confirm('Approve waste log? Damaged items will be permanently written off from inventory.')) return;
    try {
      await apiClient.post(`/inventory/wastes/${id}/approve`);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
              <Trash2 className="w-6 h-6" />
            </span>
            Waste & Scrap Loss Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Report damaged stock, shrinkage, expired items, and process inventory write-offs via standard review.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Report Damaged Stock
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search waste # or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
            />
          </div>
          <span className="text-xs text-slate-400">Total Waste Reports: {wastes.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-4">Waste Log #</th>
                <th className="px-6 py-4">Warehouse</th>
                <th className="px-6 py-4">Loss Value</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Reported By</th>
                <th className="px-6 py-4">Reason / Notes</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {wastes.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-xs text-slate-900 dark:text-white">
                    {w.wasteNumber}
                  </td>
                  <td className="px-6 py-4 text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Warehouse className="w-4 h-4 text-slate-400" />
                    {w.warehouseName || 'Central Distribution Hub'}
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                    {Number(w.totalAmount).toLocaleString()} BDT
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        w.status === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                      }`}
                    >
                      {w.status === 'Approved' ? <CheckCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {w.status || 'Reported'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">{w.reportedByName || 'Warehouse Supervisor'}</td>
                  <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate">{w.notes || 'Damage log'}</td>
                  <td className="px-6 py-4 text-slate-400 text-xs">
                    {new Date(w.wasteDate || w.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {w.status !== 'Approved' && (
                      <button
                        onClick={() => handleApprove(w.id)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                      >
                        <Check className="w-3 h-3" /> Approve Write-off
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {wastes.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    No waste or damaged stock logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Report Damaged Stock</h3>
            <form onSubmit={handleCreateWaste} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Waste Reference #
                </label>
                <input
                  type="text"
                  required
                  value={formData.wasteNumber}
                  onChange={(e) => setFormData({ ...formData, wasteNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Estimated Loss Value (BDT)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.totalAmount}
                  onChange={(e) => setFormData({ ...formData, totalAmount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Damage Cause & Investigation Notes *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Water leak during monsoon storage in Bay B2..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-xs"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

