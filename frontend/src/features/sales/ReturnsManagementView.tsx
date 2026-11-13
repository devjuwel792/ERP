import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import {
  RotateCcw,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Check,
  X,
  FileText,
  User,
  Building2,
} from 'lucide-react';

export function ReturnsManagementView() {
  const [activeTab, setActiveTab] = useState<'sales' | 'purchase'>('sales');
  const [loading, setLoading] = useState(false);
  const [salesReturns, setSalesReturns] = useState<any[]>([]);
  const [purchaseReturns, setPurchaseReturns] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  // New return modal
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    returnNumber: `RET-${Date.now().toString().slice(-6)}`,
    partnerId: '33333333-3333-3333-3333-333333333333',
    returnType: 'refund',
    totalAmount: 1500,
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.allSettled([
        apiClient.get('/sales/returns'),
        apiClient.get('/purchasing/returns'),
      ]);

      if (sRes.status === 'fulfilled' && Array.isArray(sRes.value)) setSalesReturns(sRes.value);
      if (pRes.status === 'fulfilled' && Array.isArray(pRes.value)) setPurchaseReturns(pRes.value);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeTab === 'sales') {
        await apiClient.post('/sales/returns', {
          returnNumber: formData.returnNumber,
          customerId: formData.partnerId,
          returnType: formData.returnType,
          totalRefund: formData.totalAmount,
          notes: formData.notes,
        });
      } else {
        await apiClient.post('/purchasing/returns', {
          returnNumber: formData.returnNumber,
          supplierId: formData.partnerId,
          returnType: formData.returnType,
          totalAmount: formData.totalAmount,
          notes: formData.notes,
        });
      }
      setShowModal(false);
      setFormData({
        returnNumber: `RET-${Date.now().toString().slice(-6)}`,
        partnerId: '33333333-3333-3333-3333-333333333333',
        returnType: 'refund',
        totalAmount: 1500,
        notes: '',
      });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleApprove = async (id: string, isSales: boolean) => {
    if (!window.confirm('Approve this return request? Stock and refund vouchers will be processed.')) return;
    try {
      if (isSales) {
        await apiClient.post(`/sales/returns/${id}/approve`);
      } else {
        await apiClient.post(`/purchasing/returns/${id}/approve`);
      }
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
            <span className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <RotateCcw className="w-6 h-6" />
            </span>
            Returns & Exchanges Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Standard workflow for Customer Sales Returns (refund/exchange) and Supplier Purchase Returns with inventory reversal.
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
            className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New {activeTab === 'sales' ? 'Customer Return' : 'Supplier Return'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('sales')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'sales'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          Customer Sales Returns ({salesReturns.length})
        </button>

        <button
          onClick={() => setActiveTab('purchase')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'purchase'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ArrowUpRight className="w-4 h-4 text-blue-500" />
          Supplier Purchase Returns ({purchaseReturns.length})
        </button>
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search return # or partner..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
            />
          </div>
          <span className="text-xs text-slate-400">
            Total Records: {activeTab === 'sales' ? salesReturns.length : purchaseReturns.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-4">Return #</th>
                <th className="px-6 py-4">{activeTab === 'sales' ? 'Customer' : 'Supplier'}</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Approval Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {(activeTab === 'sales' ? salesReturns : purchaseReturns).map((ret) => (
                <tr key={ret.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white font-mono text-xs">
                    {ret.returnNumber}
                  </td>
                  <td className="px-6 py-4 text-slate-900 dark:text-white flex items-center gap-2">
                    {activeTab === 'sales' ? <User className="w-3.5 h-3.5 text-slate-400" /> : <Building2 className="w-3.5 h-3.5 text-slate-400" />}
                    {ret.customerName || ret.supplierName || 'Business Partner'}
                  </td>
                  <td className="px-6 py-4 capitalize text-xs">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {ret.returnType}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                    {Number(ret.totalRefund || ret.totalAmount || 0).toLocaleString()} BDT
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        ret.status === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : ret.status === 'Rejected'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                      }`}
                    >
                      {ret.status === 'Approved' ? <CheckCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {ret.status || 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400 text-xs">
                    {new Date(ret.returnDate || ret.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {ret.status !== 'Approved' && ret.status !== 'Rejected' && (
                      <button
                        onClick={() => handleApprove(ret.id, activeTab === 'sales')}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                      >
                        <Check className="w-3 h-3" /> Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {(activeTab === 'sales' ? salesReturns : purchaseReturns).length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    No return records found. Click "New Return" to initiate.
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
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Create {activeTab === 'sales' ? 'Customer Sales Return' : 'Supplier Purchase Return'}
            </h3>
            <form onSubmit={handleCreateReturn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Return Tracking #
                </label>
                <input
                  type="text"
                  required
                  value={formData.returnNumber}
                  onChange={(e) => setFormData({ ...formData, returnNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Return Type
                </label>
                <select
                  value={formData.returnType}
                  onChange={(e) => setFormData({ ...formData, returnType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                >
                  <option value="refund">Cash / Bank Refund</option>
                  <option value="exchange">Stock Item Exchange</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Total Value (BDT)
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
                  Reason & Technical Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Defective manufacturing stitch, sizing mismatch..."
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
                  className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
                >
                  Submit Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

