import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  History,
  FileText,
  AlertCircle,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  MessageSquare,
} from 'lucide-react';

export function ApprovalsCenterView() {
  const { confirm } = useConfirm();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [loading, setLoading] = useState(false);
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [historyItems, setHistoryItems] = useState<any[]>([]);
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Reject modal
  const [rejectingItem, setRejectingItem] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [pendingRes, historyRes] = await Promise.allSettled([
        apiClient.get('/approvals/pending'),
        apiClient.get('/approvals/history'),
      ]);

      if (pendingRes.status === 'fulfilled' && Array.isArray(pendingRes.value)) {
        setPendingItems(pendingRes.value);
      }
      if (historyRes.status === 'fulfilled' && Array.isArray(historyRes.value)) {
        setHistoryItems(historyRes.value);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async (item: any) => {
    const confirmed = await confirm({
      title: 'Approve Request?',
      message: `Are you sure you want to approve ${item.documentType} #${item.documentNumber}?`,
      type: 'success',
      confirmText: 'Yes, Approve',
      cancelText: 'Cancel',
      identifier: item.documentNumber,
    });
    if (!confirmed) return;

    try {
      await apiClient.post('/approvals/decision', {
        documentId: item.documentId,
        documentType: item.documentType,
        documentNumber: item.documentNumber,
        decision: 'Approve',
        comments: 'Approved via Universal Standard Approval Center',
      });
      toast.success(`${item.documentType} #${item.documentNumber} approved successfully`);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve request');
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingItem) return;
    try {
      await apiClient.post('/approvals/decision', {
        documentId: rejectingItem.documentId,
        documentType: rejectingItem.documentType,
        documentNumber: rejectingItem.documentNumber,
        decision: 'Reject',
        comments: rejectReason || 'Rejected by reviewer',
      });
      toast.warning(`${rejectingItem.documentType} #${rejectingItem.documentNumber} rejected`);
      setRejectingItem(null);
      setRejectReason('');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject request');
    }
  };

  const filteredPending = pendingItems.filter((item) => {
    const matchesModule = moduleFilter === 'ALL' || item.module === moduleFilter;
    const matchesSearch =
      item.documentNumber?.toLowerCase().includes(search.toLowerCase()) ||
      item.documentType?.toLowerCase().includes(search.toLowerCase()) ||
      item.summary?.toLowerCase().includes(search.toLowerCase());
    return matchesModule && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </span>
            Standard Approvals Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Universal Maker-Checker review pipeline: verify and authorize requisitions, orders, transfers, returns & waste logs.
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
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Awaiting Decision</span>
            <h3 className="text-2xl font-black text-amber-600 mt-1">{pendingItems.length}</h3>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/60 text-amber-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Audited History</span>
            <h3 className="text-2xl font-black text-indigo-600 mt-1">{historyItems.length}</h3>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 rounded-xl">
            <History className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Approval SLA</span>
            <h3 className="text-2xl font-black text-emerald-600 mt-1">99.4%</h3>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'pending'
              ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          Pending Approvals ({pendingItems.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'history'
              ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
          Approval Audit Trail
        </button>
      </div>

      {/* Content */}
      {activeTab === 'pending' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-4 p-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search document # or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500">Filter Module:</span>
              <select
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="ALL">All Modules</option>
                <option value="Procurement">Procurement (PR/PO/Return)</option>
                <option value="Sales">Sales (Return/Warranty)</option>
                <option value="Inventory">Inventory (Transfer/Waste)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Document #</th>
                  <th className="px-6 py-4">Document Type</th>
                  <th className="px-6 py-4">Module</th>
                  <th className="px-6 py-4">Amount / Cost</th>
                  <th className="px-6 py-4">Summary / Notes</th>
                  <th className="px-6 py-4">Submitted</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredPending.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white font-mono text-xs">
                      {item.documentNumber}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400">
                        {item.documentType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs font-medium">{item.module}</td>
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                      {item.totalAmount > 0 ? `${Number(item.totalAmount).toLocaleString()} BDT` : '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate">
                      {item.summary || 'Standard review request'}
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleApprove(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => setRejectingItem(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredPending.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                      <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500 opacity-60" />
                      No pending approval requests. All business documents are up to date!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Audit Trail of Approved & Rejected Documents
            </span>
            <span className="text-xs text-slate-400">Total Entries: {historyItems.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Document #</th>
                  <th className="px-6 py-4">Document Type</th>
                  <th className="px-6 py-4">Decision</th>
                  <th className="px-6 py-4">Audited By</th>
                  <th className="px-6 py-4">Decision Remarks</th>
                  <th className="px-6 py-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {historyItems.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {h.documentNumber}
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-xs">{h.documentType}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          h.action === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                        }`}
                      >
                        {h.action === 'Approved' ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                        {h.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-xs font-medium">
                      {h.actionByName || 'Enterprise Reviewer'}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">{h.comments || '—'}</td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(h.actionAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {historyItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      No approval history records logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <XCircle className="w-6 h-6" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Reject {rejectingItem.documentType}
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Please enter the official reason for rejecting document #{rejectingItem.documentNumber}:
            </p>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Budget ceiling exceeded, quotation missing vendor warranty..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

