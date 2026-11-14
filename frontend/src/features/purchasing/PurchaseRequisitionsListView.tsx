import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Building2,
  Calendar,
  Layers,
  ArrowUpDown,
  Filter,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionsListQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useDeletePurchaseRequisitionMutation,
  type PurchaseRequisitionRow,
} from './purchasingApi';

const priorityConfig: Record<string, { bg: string; text: string; border: string }> = {
  Urgent: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-800' },
  High: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
  Medium: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800' },
  Low: { bg: 'bg-slate-50 dark:bg-slate-900', text: 'text-slate-700 dark:text-slate-400', border: 'border-slate-200 dark:border-slate-700' },
};

const statusConfig: Record<string, { bg: string }> = {
  Approved: { bg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400' },
  Pending: { bg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400' },
  Draft: { bg: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400' },
  Rejected: { bg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400' },
  Completed: { bg: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400' },
};

export function PurchaseRequisitionsListView() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Modal states
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; item: PurchaseRequisitionRow | null }>({ open: false, item: null });
  const [rejectModal, setRejectModal] = useState<{ open: boolean; id: string | null; reason: string }>({ open: false, id: null, reason: '' });

  const { data, isLoading, refetch } = useGetPurchaseRequisitionsListQuery({
    search: search || undefined,
    priority: priorityFilter !== 'all' ? priorityFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const [approveRequisition] = useApprovePurchaseRequisitionMutation();
  const [rejectRequisition] = useRejectPurchaseRequisitionMutation();
  const [deleteRequisition] = useDeletePurchaseRequisitionMutation();

  const items = data?.items || [];
  const kpi = data?.kpi || {
    totalRequisitions: items.length,
    totalEstimated: items.reduce((acc, curr) => acc + (curr.totalEstimated || 0), 0),
    urgentCount: items.filter((i) => i.priority === 'Urgent').length,
    highCount: items.filter((i) => i.priority === 'High').length,
    pendingCount: items.filter((i) => i.status === 'Pending').length,
    approvedCount: items.filter((i) => i.status === 'Approved').length,
  };

  const handleApprove = async (id: string) => {
    try {
      await approveRequisition(id).unwrap();
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to approve requisition');
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectModal.id) return;
    try {
      await rejectRequisition({ id: rejectModal.id, reason: rejectModal.reason }).unwrap();
      setRejectModal({ open: false, id: null, reason: '' });
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to reject requisition');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;
    try {
      await deleteRequisition({ id: deleteModal.item.id }).unwrap();
      setDeleteModal({ open: false, item: null });
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to delete requisition');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileText className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Purchase Requisitions
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Departmental procurement indents, budget estimates, and approval workflows.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/requisitions/create')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add Requisition
          </button>
        </div>
      </div>

      {/* KPI 4-Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Requisitions
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {kpi.totalRequisitions}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Estimated Cost
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              ৳{Number(kpi.totalEstimated || 0).toLocaleString()}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Urgent Priority
            </p>
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
              {kpi.urgentCount}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Approved Indents
            </p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
              {kpi.approvedCount}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by PR #, note, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Priority:
            </span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Draft">Draft</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
            <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm">Loading purchase requisitions...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              No Purchase Requisitions Found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Get started by creating your first purchase requisition for procurement workflow.
            </p>
            <button
              onClick={() => navigate('/purchasing/requisitions/create')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Requisition
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Requisition No</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Priority</th>
                  <th className="py-4 px-6">Department</th>
                  <th className="py-4 px-6">Items</th>
                  <th className="py-4 px-6">Estimated Cost</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Note</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {items.map((row) => {
                  const pBadge = priorityConfig[row.priority] || priorityConfig.Medium;
                  const sBadge = statusConfig[row.status] || statusConfig.Pending;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <button
                          onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                          className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1.5"
                        >
                          <FileText className="w-4 h-4 text-slate-400" />
                          {row.requisitionNo}
                        </button>
                        {row.referenceNumber && (
                          <span className="text-xs text-slate-400 block mt-0.5">
                            Ref: {row.referenceNumber}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {row.requisitionDate ? new Date(row.requisitionDate).toLocaleDateString() : '-'}
                        </div>
                        {row.requiredDate && (
                          <span className="text-xs text-slate-400 block mt-0.5">
                            Due: {new Date(row.requiredDate).toLocaleDateString()}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${pBadge.bg} ${pBadge.text} ${pBadge.border}`}
                        >
                          {row.priority || 'Medium'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-700 dark:text-slate-300 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {row.departmentName || 'General Operations'}
                        </div>
                        <span className="text-xs text-slate-400 block mt-0.5">
                          By: {row.requesterName || 'Admin'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg text-xs font-semibold">
                          {row.itemsCount || 1} line{row.itemsCount > 1 ? 's' : ''}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-900 dark:text-white">
                        ৳{Number(row.totalEstimated || 0).toLocaleString()}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${sBadge.bg}`}
                        >
                          {row.status === 'Approved' ? (
                            <CheckCircle className="w-3.5 h-3.5" />
                          ) : row.status === 'Rejected' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {row.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                        {row.note || '-'}
                      </td>
                      <td className="py-4 px-6 text-right relative">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                            title="View Indent Voucher"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => navigate(`/purchasing/requisitions/${row.id}/edit`)}
                            title="Edit Requisition"
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Quick Approval / Rejection buttons */}
                          {row.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(row.id)}
                                title="Approve Requisition"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setRejectModal({ open: true, id: row.id, reason: '' })}
                                title="Reject Requisition"
                                className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          <button
                            onClick={() => setDeleteModal({ open: true, item: row })}
                            title="Delete"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Confirmation Modal */}
      {rejectModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <XCircle className="w-6 h-6" />
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Reject Purchase Requisition
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Please specify the reason for rejecting this procurement requisition.
            </p>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Rejection Reason
              </label>
              <textarea
                value={rejectModal.reason}
                onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
                placeholder="e.g. Budget exceeded or duplicate items requested..."
                rows={3}
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRejectModal({ open: false, id: null, reason: '' })}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRejectConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold shadow-xs"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <Trash2 className="w-6 h-6" />
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Delete Requisition?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Are you sure you want to delete purchase requisition{' '}
              <strong className="text-slate-900 dark:text-white">
                {deleteModal.item?.requisitionNo}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, item: null })}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold shadow-xs"
              >
                Delete Requisition
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default PurchaseRequisitionsListView;
