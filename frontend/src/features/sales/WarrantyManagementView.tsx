import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import {
  ShieldAlert,
  ShieldCheck,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  Clock,
  Check,
  X,
  FileText,
  AlertTriangle,
} from 'lucide-react';

export function WarrantyManagementView() {
  const [activeTab, setActiveTab] = useState<'warranties' | 'claims'>('warranties');
  const [loading, setLoading] = useState(false);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  // Claim modal
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimForm, setClaimForm] = useState({
    warrantyId: '',
    claimNumber: `CLM-${Date.now().toString().slice(-6)}`,
    customerIssue: '',
    resolution: 'Under QA technical inspection',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [wRes, cRes] = await Promise.allSettled([
        apiClient.get('/sales/warranties'),
        apiClient.get('/sales/warranties/claims'),
      ]);

      if (wRes.status === 'fulfilled' && Array.isArray(wRes.value)) setWarranties(wRes.value);
      if (cRes.status === 'fulfilled' && Array.isArray(cRes.value)) setClaims(cRes.value);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/sales/warranties/claims', claimForm);
      setShowClaimModal(false);
      setClaimForm({
        warrantyId: '',
        claimNumber: `CLM-${Date.now().toString().slice(-6)}`,
        customerIssue: '',
        resolution: 'Under QA technical inspection',
      });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleApproveClaim = async (claimId: string) => {
    if (!window.confirm('Approve warranty claim and issue service / replacement RMA?')) return;
    try {
      await apiClient.post(`/sales/warranties/claims/${claimId}/approve`);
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
            <span className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-6 h-6" />
            </span>
            Warranty & RMA Claims
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Serial-tracked product warranties, claims verification, and standard authorization workflows.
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
            onClick={() => {
              if (warranties.length > 0) {
                setClaimForm({ ...claimForm, warrantyId: warranties[0].id });
              }
              setShowClaimModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            File Warranty Claim
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('warranties')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'warranties'
              ? 'border-amber-600 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Active Warranties ({warranties.length})
        </button>

        <button
          onClick={() => setActiveTab('claims')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'claims'
              ? 'border-amber-600 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Warranty Claims ({claims.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'warranties' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search serial # or product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>
            <span className="text-xs text-slate-400">Total Warranties: {warranties.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Serial Number</th>
                  <th className="px-6 py-4">Product Name</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Period</th>
                  <th className="px-6 py-4">Validity</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {warranties.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-xs text-slate-900 dark:text-white">
                      {w.serialNumber || 'SN-GEN-001'}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                      {w.productName || 'Apex Mens Derby Leather Shoes'}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">
                      {w.customerName || 'Retail Customer'}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">
                      {w.periodMonths} Months
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(w.validStartDate).toLocaleDateString()} – {new Date(w.validEndDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <CheckCircle className="w-3.5 h-3.5" />
                        {w.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                ))}
                {warranties.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      No warranty records logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'claims' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Warranty Claims & Damage Diagnostics
            </span>
            <span className="text-xs text-slate-400">Total Claims: {claims.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Claim #</th>
                  <th className="px-6 py-4">Serial #</th>
                  <th className="px-6 py-4">Customer Reported Issue</th>
                  <th className="px-6 py-4">Resolution Status</th>
                  <th className="px-6 py-4">Claim Date</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {claims.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-xs text-slate-900 dark:text-white">
                      {c.claimNumber}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">
                      {c.serialNumber || 'SN-2026-APX-001'}
                    </td>
                    <td className="px-6 py-4 text-slate-800 dark:text-slate-200 text-xs max-w-sm">
                      {c.customerIssue}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          c.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                        }`}
                      >
                        {c.status === 'Approved' ? <CheckCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        {c.status || 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(c.claimDate || c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {c.status !== 'Approved' && (
                        <button
                          onClick={() => handleApproveClaim(c.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                        >
                          <Check className="w-3 h-3" /> Approve RMA
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {claims.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      No warranty claims filed.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Submit Warranty Claim</h3>
            <form onSubmit={handleCreateClaim} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Claim Reference #
                </label>
                <input
                  type="text"
                  required
                  value={claimForm.claimNumber}
                  onChange={(e) => setClaimForm({ ...claimForm, claimNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Target Product Warranty
                </label>
                <select
                  value={claimForm.warrantyId}
                  onChange={(e) => setClaimForm({ ...claimForm, warrantyId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                >
                  {warranties.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.productName} ({w.serialNumber || 'SN-Default'})
                    </option>
                  ))}
                  {warranties.length === 0 && (
                    <option value="war11111-1111-1111-1111-777777777777">SN-2026-APX-001 (Apex Premier)</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Customer Issue & Defect Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={claimForm.customerIssue}
                  onChange={(e) => setClaimForm({ ...claimForm, customerIssue: e.target.value })}
                  placeholder="Describe failure symptoms, broken components, or operating issues..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs"
                >
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

