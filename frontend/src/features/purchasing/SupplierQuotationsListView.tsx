import React, { useState, useMemo } from 'react';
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
  Download,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  useGetSupplierQuotationsListQuery,
  useGetSupplierQuotationByIdQuery,
  useSelectSupplierQuotationMutation,
  useRejectSupplierQuotationMutation,
  useDeleteSupplierQuotationMutation,
  type SupplierQuotationRow,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';

export function SupplierQuotationsListView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();

  // Tabs
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'SELECTED' | 'REJECTED'>('ALL');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & Feedback
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; item: SupplierQuotationRow | null }>({ open: false, item: null });
  const [viewingQuotationId, setViewingQuotationId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const { data, isLoading, refetch, isFetching } = useGetSupplierQuotationsListQuery({
    search: searchTerm || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const { data: viewingQuotationDetail, isLoading: isLoadingViewingQuotation } = useGetSupplierQuotationByIdQuery(
    { id: viewingQuotationId || '' },
    { skip: !viewingQuotationId }
  );

  const [selectQuotation] = useSelectSupplierQuotationMutation();
  const [rejectQuotation] = useRejectSupplierQuotationMutation();
  const [deleteQuotation] = useDeleteSupplierQuotationMutation();

  const items = data?.items || [];

  // Tab Filtering
  const filteredItems = useMemo(() => {
    return items.filter((row) => {
      if (activeTab === 'PENDING') return row.status === 'Pending' || row.status === 'UnderReview';
      if (activeTab === 'SELECTED') return row.status === 'Selected';
      if (activeTab === 'REJECTED') return row.status === 'Rejected';
      return true;
    });
  }, [items, activeTab]);

  // Paginated Slice
  const totalItems = filteredItems.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + rowsPerPage);

  const handleAward = async (id: string, quotationNo: string) => {
    const confirmed = await confirm({
      title: 'Award Quotation Contract?',
      message: `Are you sure you want to award the contract and select Quotation ${quotationNo}?`,
      recordName: quotationNo,
      type: 'success',
      confirmText: 'Award Contract',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await selectQuotation(id).unwrap();
      showToast(`Quotation ${quotationNo} awarded successfully.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to select quotation.', 'error');
    }
  };

  const handleReject = async (id: string, quotationNo: string) => {
    const confirmed = await confirm({
      title: 'Reject Supplier Bid?',
      message: `Are you sure you want to reject Quotation ${quotationNo}?`,
      recordName: quotationNo,
      type: 'danger',
      confirmText: 'Reject Bid',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await rejectQuotation(id).unwrap();
      showToast(`Quotation ${quotationNo} rejected.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to reject quotation.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;
    try {
      await deleteQuotation({ id: deleteModal.item.id }).unwrap();
      showToast('Supplier quotation deleted.');
      setDeleteModal({ open: false, item: null });
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to delete quotation.', 'error');
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Quotation Date,Quotation No,Supplier,Reference PR,Valid Until,Lines,Lead Time Days,Total Amount (BDT),Status']
        .concat(
          filteredItems.map((r, idx) =>
            [
              idx + 1,
              r.quotationDate?.split('T')[0] || '',
              r.quotationNo,
              `"${r.supplierName}"`,
              r.requisitionNo || 'PR-DIRECT',
              r.validUntil?.split('T')[0] || '',
              r.itemsCount || 1,
              r.leadTimeDays || 7,
              r.totalAmount || 0,
              r.status,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Supplier_Quotations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'selected':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Selected / Awarded
          </span>
        );
      case 'underreview':
      case 'pending':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            {status === 'UnderReview' ? 'Under Review' : 'Pending'}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded shadow-lg border text-sm font-medium animate-in fade-in ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Supplier Quotations</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Box */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded shadow-xs focus:outline-hidden focus:border-blue-500"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          <button
            onClick={handleExcelExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0070ba] hover:bg-[#005ea6] rounded shadow-xs transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          {/* Compare Quotations Button */}
          <button
            onClick={() => navigate('/purchasing/quotations/compare')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded shadow-xs transition"
          >
            <GitCompareArrows className="w-3.5 h-3.5 text-indigo-600" />
            <span>Compare</span>
          </button>

          {/* Log Quotation Button */}
          <button
            onClick={() => navigate('/purchasing/quotations/create')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Log Quotation</span>
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-600">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`pb-2 transition ${
            activeTab === 'ALL'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ALL QUOTATIONS
        </button>
        <button
          onClick={() => setActiveTab('PENDING')}
          className={`pb-2 transition ${
            activeTab === 'PENDING'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          PENDING REVIEW
        </button>
        <button
          onClick={() => setActiveTab('SELECTED')}
          className={`pb-2 transition ${
            activeTab === 'SELECTED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          SELECTED / AWARDED
        </button>
        <button
          onClick={() => setActiveTab('REJECTED')}
          className={`pb-2 transition ${
            activeTab === 'REJECTED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          REJECTED
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="UnderReview">Under Review</option>
              <option value="Selected">Selected / Awarded</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* From Date */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            />
          </div>

          {/* To Date */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            />
          </div>

          {/* View Button */}
          <div className="flex items-end">
            <button
              onClick={() => refetch()}
              className="w-full sm:w-auto px-5 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>
          </div>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none">
                <th className="px-3 py-2.5 text-center w-10">SL</th>
                <th className="px-3 py-2.5 text-center w-28">Actions</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Quotation No</th>
                <th className="px-3 py-2.5">Supplier</th>
                <th className="px-3 py-2.5">Reference PR</th>
                <th className="px-3 py-2.5">Valid Until</th>
                <th className="px-3 py-2.5 text-center">Items</th>
                <th className="px-3 py-2.5 text-center">Lead Time</th>
                <th className="px-3 py-2.5 text-right">Total Amount (BDT)</th>
                <th className="px-3 py-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading supplier quotations...
                    </div>
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-slate-400">
                    No supplier quotations found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((row, idx) => {
                  const sl = startIndex + idx + 1;
                  const quoteDate = row.quotationDate
                    ? new Date(row.quotationDate).toLocaleDateString('en-GB')
                    : '-';
                  const validDate = row.validUntil
                    ? new Date(row.validUntil).toLocaleDateString('en-GB')
                    : '-';

                  return (
                    <tr key={row.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="px-3 py-2 text-center text-slate-500">{sl}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500">
                          {/* View Modal */}
                          <button
                            onClick={() => setViewingQuotationId(row.id)}
                            title="View Quotation Modal"
                            className="hover:text-indigo-600 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => navigate(`/purchasing/quotations/${row.id}/edit`)}
                            title="Edit Quotation"
                            className="hover:text-blue-600 transition"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Award */}
                          {row.status !== 'Selected' && (
                            <button
                              onClick={() => handleAward(row.id, row.quotationNo)}
                              title="Award & Select Bid"
                              className="hover:text-emerald-600 transition"
                            >
                              <Award className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Reject */}
                          {row.status !== 'Rejected' && (
                            <button
                              onClick={() => handleReject(row.id, row.quotationNo)}
                              title="Reject Bid"
                              className="hover:text-amber-600 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteModal({ open: true, item: row })}
                            title="Delete"
                            className="hover:text-rose-600 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Print */}
                          <button
                            onClick={() => navigate(`/purchasing/quotations/${row.id}`)}
                            title="Print Quotation"
                            className="hover:text-slate-800 transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">{quoteDate}</td>
                      <td
                        className="px-3 py-2 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer font-mono"
                        onClick={() => setViewingQuotationId(row.id)}
                      >
                        {row.quotationNo}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800 max-w-[180px] truncate" title={row.supplierName}>
                        {row.supplierName}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">
                        {row.requisitionNo || 'PR-DIRECT'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{validDate}</td>
                      <td className="px-3 py-2 text-center whitespace-nowrap text-slate-700">
                        {row.itemsCount || 1} line{row.itemsCount > 1 ? 's' : ''}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap text-slate-600">
                        {row.leadTimeDays || 7} days
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap font-medium text-slate-800">
                        {Number(row.totalAmount || 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        {renderStatusBadge(row.status)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-end gap-6 px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <span>
            {totalItems === 0
              ? '0-0 of 0'
              : `${startIndex + 1}-${Math.min(startIndex + rowsPerPage, totalItems)} of ${totalItems}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded max-w-sm w-full p-5 border border-slate-200 shadow-xl space-y-3 text-slate-800">
            <div className="flex items-center gap-2 text-rose-600">
              <Trash2 className="w-5 h-5" />
              <h3 className="font-bold text-sm text-slate-900">
                Delete Quotation?
              </h3>
            </div>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete supplier quotation{' '}
              <strong className="text-slate-800">
                {deleteModal.item?.quotationNo}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, item: null })}
                className="px-3.5 py-1.5 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold shadow-xs"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUPPLIER QUOTATION DETAIL MODAL POPUP */}
      {/* ========================================================================= */}
      {viewingQuotationId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-4xl w-full flex flex-col overflow-hidden text-xs">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  Supplier Quotation Details - <span className="font-mono text-blue-700">{viewingQuotationDetail?.quotationNo || 'QT-DETAILS'}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/quotations/${viewingQuotationId}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-semibold rounded shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingQuotationId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {isLoadingViewingQuotation ? (
                <div className="py-12 text-center text-slate-400">Loading supplier quotation details...</div>
              ) : viewingQuotationDetail ? (
                <>
                  {/* Info Header */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded border border-slate-200">
                    <div>
                      <div className="text-[11px] text-slate-500 uppercase font-semibold">Quotation No</div>
                      <div className="font-mono font-bold text-blue-700">{viewingQuotationDetail.quotationNo}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 uppercase font-semibold">Quotation Date</div>
                      <div className="font-medium text-slate-800">
                        {viewingQuotationDetail.quotationDate ? new Date(viewingQuotationDetail.quotationDate).toLocaleDateString('en-GB') : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 uppercase font-semibold">Supplier Name</div>
                      <div className="font-semibold text-slate-800 truncate">{viewingQuotationDetail.supplierName}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 uppercase font-semibold">Status</div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        viewingQuotationDetail.status === 'Selected'
                          ? 'bg-emerald-100 text-emerald-800'
                          : viewingQuotationDetail.status === 'Rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {viewingQuotationDetail.status}
                      </span>
                    </div>
                  </div>

                  {/* Commercial Matrix */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-slate-200 p-3 rounded bg-blue-50/20 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Valid Until:</span>
                      <span className="font-medium text-slate-800">
                        {viewingQuotationDetail.validUntil ? new Date(viewingQuotationDetail.validUntil).toLocaleDateString('en-GB') : '30 Days'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Lead Time:</span>
                      <span className="font-medium text-slate-800">{viewingQuotationDetail.leadTimeDays || 7} Days</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Payment Terms:</span>
                      <span className="font-medium text-slate-800">{viewingQuotationDetail.paymentTerms || 'Net 30 Days'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Delivery Terms:</span>
                      <span className="font-medium text-slate-800">{viewingQuotationDetail.deliveryTerms || 'FOB Warehouse'}</span>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border border-slate-200 rounded overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300">
                          <th className="px-2.5 py-2 text-center w-8">SL</th>
                          <th className="px-2.5 py-2">Item & Description</th>
                          <th className="px-2.5 py-2 text-center">Unit</th>
                          <th className="px-2.5 py-2 text-right">Quantity</th>
                          <th className="px-2.5 py-2 text-right">Unit Price</th>
                          <th className="px-2.5 py-2 text-right">Tax</th>
                          <th className="px-2.5 py-2 text-right">Total Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {viewingQuotationDetail.items && viewingQuotationDetail.items.length > 0 ? (
                          viewingQuotationDetail.items.map((item: any, idx: number) => (
                            <tr key={item.id || idx} className="hover:bg-slate-50">
                              <td className="px-2.5 py-1.5 text-center text-slate-500">{idx + 1}</td>
                              <td className="px-2.5 py-1.5 font-medium text-slate-800">{item.productName || item.itemDescription || 'Quotation Line Item'}</td>
                              <td className="px-2.5 py-1.5 text-center text-slate-600">{item.unit || item.unitName || 'Pcs'}</td>
                              <td className="px-2.5 py-1.5 text-right font-medium text-slate-700">{item.quantity}</td>
                              <td className="px-2.5 py-1.5 text-right text-slate-700">{Number(item.unitPrice || 0).toFixed(2)}</td>
                              <td className="px-2.5 py-1.5 text-right text-slate-500">{Number(item.taxAmount || 0).toFixed(2)}</td>
                              <td className="px-2.5 py-1.5 text-right font-bold text-slate-900">{Number(item.totalPrice || (item.quantity * item.unitPrice) || 0).toFixed(2)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="px-3 py-4 text-center text-slate-400">No line items available.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Financial Summary */}
                  <div className="flex justify-end">
                    <div className="w-72 bg-slate-50 border border-slate-200 rounded p-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal:</span>
                        <span className="font-medium text-slate-800">{(viewingQuotationDetail.subTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Tax Amount:</span>
                        <span className="font-medium text-slate-800">{((viewingQuotationDetail as any).taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-900 border-t border-slate-300 pt-1 text-sm">
                        <span>Grand Total:</span>
                        <span className="text-blue-700">{(viewingQuotationDetail.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-slate-500">Quotation details not found.</div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => setViewingQuotationId(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Close
              </button>
              <button
                onClick={() => navigate(`/purchasing/quotations/${viewingQuotationId}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-bold rounded shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Quotation Voucher Details Page</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupplierQuotationsListView;
