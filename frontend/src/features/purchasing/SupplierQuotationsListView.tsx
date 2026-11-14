import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Award,
  XCircle,
  Clock,
  CheckCircle,
  Building2,
  Calendar,
  GitCompareArrows,
  Layers,
  Filter,
} from 'lucide-react';
import {
  useGetSupplierQuotationsListQuery,
  useSelectSupplierQuotationMutation,
  useRejectSupplierQuotationMutation,
  useDeleteSupplierQuotationMutation,
  type SupplierQuotationRow,
} from './purchasingApi';

const statusConfig: Record<string, { bg: string; icon: any }> = {
  Selected: { bg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400', icon: Award },
  UnderReview: { bg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400', icon: Clock },
  Pending: { bg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400', icon: Clock },
  Rejected: { bg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400', icon: XCircle },
};

export function SupplierQuotationsListView() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; item: SupplierQuotationRow | null }>({ open: false, item: null });

  const { data, isLoading, refetch } = useGetSupplierQuotationsListQuery({
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const [selectQuotation] = useSelectSupplierQuotationMutation();
  const [rejectQuotation] = useRejectSupplierQuotationMutation();
  const [deleteQuotation] = useDeleteSupplierQuotationMutation();

  const items = data?.items || [];
  const kpi = data?.kpi || {
    totalQuotations: items.length,
    totalAmount: items.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0),
    pendingQuotations: items.filter((i) => i.status === 'Pending' || i.status === 'UnderReview').length,
    selectedQuotations: items.filter((i) => i.status === 'Selected').length,
  };

  const handleAward = async (id: string, quotationNo: string) => {
    if (confirm(`Are you sure you want to award the bid and select Quotation ${quotationNo}?`)) {
      try {
        await selectQuotation(id).unwrap();
        refetch();
      } catch (err: any) {
        alert(err?.data?.message || 'Failed to select quotation');
      }
    }
  };

  const handleReject = async (id: string, quotationNo: string) => {
    if (confirm(`Are you sure you want to reject Quotation ${quotationNo}?`)) {
      try {
        await rejectQuotation(id).unwrap();
        refetch();
      } catch (err: any) {
        alert(err?.data?.message || 'Failed to reject quotation');
      }
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;
    try {
      await deleteQuotation({ id: deleteModal.item.id }).unwrap();
      setDeleteModal({ open: false, item: null });
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to delete quotation');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <FileSpreadsheet className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Supplier Quotations (RFQ Bids)
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Vendor price submissions, commercial terms, side-by-side comparison & bid awards.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/quotations/compare')}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 rounded-xl text-sm font-semibold transition-colors"
          >
            <GitCompareArrows className="w-4 h-4" /> Compare Quotations
          </button>
          <button
            onClick={() => navigate('/purchasing/quotations/create')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" /> Log Quotation
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Quotations
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {kpi.totalQuotations}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Bid Value
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              ৳{Number(kpi.totalAmount || 0).toLocaleString()}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Pending Evaluation
            </p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {kpi.pendingQuotations}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Selected / Awarded
            </p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
              {kpi.selectedQuotations}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by quotation #, supplier, PR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="UnderReview">Under Review</option>
            <option value="Selected">Selected / Awarded</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm">Loading supplier quotations...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <FileSpreadsheet className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              No Supplier Quotations Found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Start by logging supplier bids against requisitions to evaluate proposals.
            </p>
            <button
              onClick={() => navigate('/purchasing/quotations/create')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Log Quotation
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Quotation No</th>
                  <th className="py-4 px-6">Supplier</th>
                  <th className="py-4 px-6">Requisition Reference</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Items</th>
                  <th className="py-4 px-6">Lead Time</th>
                  <th className="py-4 px-6">Total Amount</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {items.map((row) => {
                  const sBadge = statusConfig[row.status] || statusConfig.Pending;
                  const StatusIcon = sBadge.icon;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <button
                          onClick={() => navigate(`/purchasing/quotations/${row.id}`)}
                          className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1.5"
                        >
                          <FileSpreadsheet className="w-4 h-4 text-slate-400" />
                          {row.quotationNo}
                        </button>
                        <span className="text-xs text-slate-400 block mt-0.5">
                          Currency: {row.currency || 'BDT'}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {row.supplierName}
                        </div>
                        {row.supplierPhone && (
                          <span className="text-xs text-slate-400 block mt-0.5">
                            {row.supplierPhone}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs font-mono font-medium">
                          {row.requisitionNo || 'PR-DIRECT'}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {row.quotationDate ? new Date(row.quotationDate).toLocaleDateString() : '-'}
                        </div>
                        {row.validUntil && (
                          <span className="text-xs text-slate-400 block mt-0.5">
                            Valid to: {new Date(row.validUntil).toLocaleDateString()}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg text-xs font-semibold">
                          {row.itemsCount || 1} line{row.itemsCount > 1 ? 's' : ''}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-slate-600 dark:text-slate-300 font-medium">
                        {row.leadTimeDays || 7} days
                      </td>

                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                        ৳{Number(row.totalAmount || 0).toLocaleString()}
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${sBadge.bg}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5" />
                          {row.status}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/purchasing/quotations/${row.id}`)}
                            title="View Voucher"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => navigate(`/purchasing/quotations/${row.id}/edit`)}
                            title="Edit Quotation"
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {row.status !== 'Selected' && (
                            <button
                              onClick={() => handleAward(row.id, row.quotationNo)}
                              title="Award & Select Bid"
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors"
                            >
                              <Award className="w-4 h-4" />
                            </button>
                          )}

                          {row.status !== 'Rejected' && (
                            <button
                              onClick={() => handleReject(row.id, row.quotationNo)}
                              title="Reject Bid"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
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

      {/* Delete Confirmation Modal */}
      {deleteModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <Trash2 className="w-6 h-6" />
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Delete Quotation?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Are you sure you want to delete supplier quotation{' '}
              <strong className="text-slate-900 dark:text-white">
                {deleteModal.item?.quotationNo}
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
                Delete Quotation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupplierQuotationsListView;
