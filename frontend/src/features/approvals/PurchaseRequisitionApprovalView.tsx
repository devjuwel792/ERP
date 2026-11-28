import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../services/apiClient';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  ArrowLeft,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
  Building2,
  Calendar,
  AlertTriangle,
} from 'lucide-react';

interface RequisitionRow {
  id: string;
  requisitionCode: string;
  office: string;
  date: string;
  userType: string;
  user: string;
  buyerName: string;
  budget: number;
  remarks: string;
  status: string;
  currentApprovalStep?: number;
  totalApprovalSteps?: number;
  currentApproverRole?: string;
  estimatedTotalAmount: number;
  itemsCount: number;
}

interface PagedData {
  items: RequisitionRow[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export function PurchaseRequisitionApprovalView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();

  // Filters
  const [office, setOffice] = useState('Office');
  const [supplierSearch, setSupplierSearch] = useState('');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');
  const [globalSearch, setGlobalSearch] = useState('');

  // Pagination & Data
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [data, setData] = useState<PagedData>({ items: [], totalCount: 0, page: 1, pageSize: 15 });

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState(false);

  // Detail Modal
  const [activeItem, setActiveItem] = useState<RequisitionRow | null>(null);

  const fetchRequisitions = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (office && office !== 'Office' && office !== 'All') {
        queryParams.set('office', office);
      }
      if (fromDate) queryParams.set('fromDate', fromDate);
      if (toDate) queryParams.set('toDate', toDate);
      if (globalSearch) queryParams.set('search', globalSearch);
      queryParams.set('page', page.toString());
      queryParams.set('pageSize', pageSize.toString());

      const res = await apiClient.get<PagedData>(`/approvals/requisitions?${queryParams.toString()}`);
      if (res && res.items) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load requisitions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequisitions();
  }, [page, pageSize]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(data.items.map((i) => i.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAction = async (action: 'Review' | 'Approve' | 'Reject') => {
    if (selectedIds.length === 0) {
      toast.warning('Please tick one or more rows to perform this action.');
      return;
    }

    const confirmed = await confirm({
      title: `Bulk ${action} Requisitions?`,
      message: `Are you sure you want to ${action.toLowerCase()} the ${selectedIds.length} selected requisition(s)?`,
      type: action === 'Reject' ? 'danger' : action === 'Approve' ? 'success' : 'info',
      confirmText: `Yes, ${action}`,
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    setActionLoading(true);
    try {
      await apiClient.post('/approvals/requisitions/bulk-action', {
        requisitionIds: selectedIds,
        action,
        comments: `Bulk ${action} executed by Procurement Approver`,
      });
      setSelectedIds([]);
      toast.success(`Successfully processed ${selectedIds.length} requisition(s) as ${action}.`);
      await fetchRequisitions();
    } catch (err: any) {
      toast.error(`Action failed: ${err.message || 'Error occurred'}`);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  const totalPages = Math.ceil(data.totalCount / pageSize) || 1;
  const startRow = data.totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, data.totalCount);

  return (
    <div className="min-h-screen bg-[#f3f4f8] text-slate-800 p-5 font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/approvals')}
            className="p-1 hover:bg-slate-200 rounded text-slate-600 transition"
            title="Back to Approval Hub"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">
            Purchase Requisition Approval
          </h1>
        </div>

        {/* Global Search on Right */}
        <div className="relative w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder="Search..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                fetchRequisitions();
              }
            }}
            className="w-full bg-white border border-slate-200 rounded-md pl-9 pr-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Filter Row Matching Image 2 */}
      <div className="bg-white p-3 rounded-md border border-slate-200 shadow-xs mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
          {/* Office Dropdown */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Office</label>
            <select
              value={office}
              onChange={(e) => setOffice(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="Office">Office</option>
              <option value="MGM Head Office">MGM Head Office</option>
              <option value="Dhaka Corporate HO">Dhaka Corporate HO</option>
              <option value="Gazipur Factory Unit">Gazipur Factory Unit</option>
              <option value="Chattogram Port Logistics">Chattogram Port Logistics</option>
            </select>
          </div>

          {/* Select Supplier Search */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Select Supplier</label>
            <input
              type="text"
              placeholder="Select/Search Supplier (min 3 letters)"
              value={supplierSearch}
              onChange={(e) => setSupplierSearch(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            >
            </input>
          </div>

          {/* From Date */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* To Date */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* View Button */}
          <div>
            <button
              onClick={() => {
                setPage(1);
                fetchRequisitions();
              }}
              className="w-full bg-[#0070ba] hover:bg-[#005f9e] text-white text-xs font-semibold py-1.5 px-4 rounded transition shadow-xs flex items-center justify-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              View
            </button>
          </div>
        </div>
      </div>

      {/* Action Buttons Row on Top-Right of Table Matching Image 2 */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs text-slate-500">
          {selectedIds.length > 0 && (
            <span className="font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
              {selectedIds.length} row(s) ticked for bulk approval
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleBulkAction('Review')}
            disabled={actionLoading}
            className="px-3 py-1 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition disabled:opacity-50"
          >
            Review
          </button>
          <button
            onClick={() => handleBulkAction('Approve')}
            disabled={actionLoading}
            className="px-3 py-1 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition disabled:opacity-50"
          >
            Approve
          </button>
          <button
            onClick={() => handleBulkAction('Reject')}
            disabled={actionLoading}
            className="px-3 py-1 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs transition disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      </div>

      {/* Main Table Matching Image 2 */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none text-xs">
                <th className="py-2.5 px-3 w-8">
                  <input
                    type="checkbox"
                    checked={data.items.length > 0 && selectedIds.length === data.items.length}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-2 w-10 text-slate-500">SL</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">Requisition Code</th>
                <th className="py-2.5 px-3 text-slate-700">Office</th>
                <th className="py-2.5 px-3 text-slate-700">Date</th>
                <th className="py-2.5 px-3 text-slate-700">User Type</th>
                <th className="py-2.5 px-3 text-slate-700">User</th>
                <th className="py-2.5 px-3 text-slate-700">Buyer Name</th>
                <th className="py-2.5 px-3 text-right text-slate-700">Budget</th>
                <th className="py-2.5 px-3 text-slate-700">Remarks</th>
                <th className="py-2.5 px-3 text-center text-slate-700">Status</th>
                <th className="py-2.5 px-3 text-center text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading requisitions...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    No requisitions found matching current criteria.
                  </td>
                </tr>
              ) : (
                data.items.map((row, idx) => {
                  const isChecked = selectedIds.includes(row.id);
                  const sl = startRow + idx;

                  const isPending = row.status === 'Pending' || row.status === 'PendingApproval';
                  const isApproved = row.status === 'Approved';
                  const isUnderReview = row.status === 'UnderReview';
                  const isRejected = row.status === 'Rejected';

                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isChecked ? 'bg-blue-50/30' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleRow(row.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-slate-400">{sl}</td>
                      <td 
                        className="py-2.5 px-3 font-medium text-blue-700 hover:underline cursor-pointer tracking-tight"
                        onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                      >
                        {row.requisitionCode}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{row.office}</td>
                      <td className="py-2.5 px-3 text-slate-600">{formatDateDisplay(row.date)}</td>
                      <td className="py-2.5 px-3 text-slate-600 capitalize">{row.userType}</td>
                      <td className="py-2.5 px-3 text-slate-700">{row.user}</td>
                      <td className="py-2.5 px-3 text-slate-600">{row.buyerName || '-'}</td>
                      <td className="py-2.5 px-3 text-right text-slate-700 font-mono">
                        {Number(row.budget).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-[140px] truncate" title={row.remarks}>
                        {row.remarks || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                            isApproved
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isUnderReview
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : isRejected
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'text-amber-600 bg-amber-50/80 font-medium'
                          }`}
                        >
                          {row.status}
                        </span>
                        {!isApproved && !isRejected && (row.totalApprovalSteps || 1) > 1 && (
                          <div className="text-[10px] font-semibold text-indigo-600 mt-0.5">
                            Step {row.currentApprovalStep || 1}/{row.totalApprovalSteps} • {row.currentApproverRole || 'Approver'}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => setActiveItem(row)}
                          className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition"
                          title="View Requisition Details (Popup Modal)"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination Bar Matching Image 2 */}
        <div className="flex items-center justify-end gap-6 px-4 py-2.5 border-t border-slate-200 bg-[#fdfdfd] text-xs text-slate-500 select-none">
          <div className="flex items-center gap-1.5">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="bg-transparent border-0 text-slate-700 font-medium focus:ring-0 cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div>
            <span>
              {startRow}-{endRow} of {data.totalCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1 hover:bg-slate-200 rounded disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1 hover:bg-slate-200 rounded disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Prominent Callout Pill Matching Image 2 ("Tick rows") */}
      <div className="mt-8 flex justify-center">
        <div className="inline-flex items-center gap-2 bg-[#1b2b4a] text-white text-xs font-semibold px-6 py-2 rounded-full shadow-lg">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>Tick rows</span>
          <span className="text-[10px] text-blue-200 ml-1">Select multiple rows using checkboxes for bulk Review, Approve, or Reject</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* REQUISITION DETAIL POPUP MODAL */}
      {/* ========================================================================= */}
      {activeItem && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                  Requisition #{activeItem.requisitionCode}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  &bull; {activeItem.office}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/requisitions/${activeItem.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition"
                  title="Open Printable Details Page"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setActiveItem(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 block text-[11px]">Requested By</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{activeItem.user} ({activeItem.userType})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Buyer / Department</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{activeItem.buyerName || 'General Procurement'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Budget Allocation</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-white">BDT {Number(activeItem.budget).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Estimated Total</span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">BDT {Number(activeItem.estimatedTotalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 block text-[11px] mb-1">Remarks / Purpose</span>
                <p className="bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                  {activeItem.remarks || 'No detailed remarks recorded for this requisition.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => navigate(`/purchasing/requisitions/${activeItem.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition"
                >
                  <span>Open Full Voucher Page &rarr;</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await apiClient.post('/approvals/requisitions/bulk-action', {
                        requisitionIds: [activeItem.id],
                        action: 'Reject',
                      });
                      setActiveItem(null);
                      fetchRequisitions();
                    }}
                    className="px-3 py-1.5 border border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-400 rounded-lg text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    Reject
                  </button>
                  <button
                    onClick={async () => {
                      await apiClient.post('/approvals/requisitions/bulk-action', {
                        requisitionIds: [activeItem.id],
                        action: 'Review',
                      });
                      setActiveItem(null);
                      fetchRequisitions();
                    }}
                    className="px-3 py-1.5 border border-blue-300 text-blue-700 dark:border-blue-800 dark:text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/30"
                  >
                    Review
                  </button>
                  <button
                    onClick={async () => {
                      await apiClient.post('/approvals/requisitions/bulk-action', {
                        requisitionIds: [activeItem.id],
                        action: 'Approve',
                      });
                      setActiveItem(null);
                      fetchRequisitions();
                    }}
                    className="px-4 py-1.5 bg-[#0070ba] hover:bg-[#005f9e] text-white rounded-lg text-xs font-semibold shadow-xs"
                  >
                    Approve
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default PurchaseRequisitionApprovalView;
