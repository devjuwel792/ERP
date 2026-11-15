import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Download,
  Building2,
  Calendar,
  Layers,
  TrendingUp,
  X,
  Package,
  Printer,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionsListQuery,
  useGetPurchaseRequisitionByIdQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useDeletePurchaseRequisitionMutation,
  type PurchaseRequisitionRow,
} from './purchasingApi';

export function PurchaseRequisitionsListView() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'requisition' | 'summary'>('requisition');

  // Filters (matching Managerium PO layout)
  const [searchTerm, setSearchTerm] = useState('');
  const [officeFilter, setOfficeFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [requestTypeFilter, setRequestTypeFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [buyerOfficeFilter, setBuyerOfficeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [viewingPrId, setViewingPrId] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; item: PurchaseRequisitionRow | null }>({ open: false, item: null });
  const [rejectModal, setRejectModal] = useState<{ open: boolean; id: string | null; reason: string }>({ open: false, id: null, reason: '' });
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Queries
  const { data, isLoading, refetch, isFetching } = useGetPurchaseRequisitionsListQuery({
    search: searchTerm || undefined,
    priority: priorityFilter !== 'all' ? priorityFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const { data: viewingPrDetail } = useGetPurchaseRequisitionByIdQuery(
    { id: viewingPrId || '' },
    { skip: !viewingPrId }
  );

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

  // Filter items locally based on office, warehouse, requestType
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (warehouseFilter !== 'all' && item.warehouseName && item.warehouseName !== warehouseFilter) return false;
      return true;
    });
  }, [items, warehouseFilter]);

  // Paginated slice
  const totalItems = filteredItems.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + rowsPerPage);

  const handleApprove = async (id: string) => {
    try {
      await approveRequisition(id).unwrap();
      showToast('Requisition approved successfully');
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to approve requisition', 'error');
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectModal.id) return;
    try {
      await rejectRequisition({ id: rejectModal.id, reason: rejectModal.reason }).unwrap();
      showToast('Requisition rejected');
      setRejectModal({ open: false, id: null, reason: '' });
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to reject requisition', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;
    try {
      await deleteRequisition({ id: deleteModal.item.id }).unwrap();
      showToast('Requisition deleted successfully');
      setDeleteModal({ open: false, item: null });
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to delete requisition', 'error');
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Requisition Code,Ref Document,Date,Office,Warehouse,Buyer Office,Request Type,Department,Requester,Budget (BDT),Priority,Status']
        .concat(
          filteredItems.map((r, idx) =>
            [
              idx + 1,
              r.requisitionNo,
              r.referenceNumber || 'Direct',
              r.requisitionDate?.split('T')[0] || '',
              'MGM Head Office',
              r.warehouseName || 'Central Logistics Depot',
              'MGM Head Office',
              'Department',
              `"${r.departmentName}"`,
              'Tariq Zaman',
              r.totalEstimated || 0,
              r.priority || 'Medium',
              r.status,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Purchase_Requisitions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: string) => {
    const s = (status || 'draft').toLowerCase();
    switch (s) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Approved
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            Pending
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Completed
          </span>
        );
      case 'rejected':
      case 'cancelled':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            {status}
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

  const renderPriorityBadge = (priority: string) => {
    const p = (priority || 'medium').toLowerCase();
    switch (p) {
      case 'urgent':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            High
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
            Low
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
            Medium
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 space-y-4">
      {/* Toast Alert */}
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
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Purchase Requisition</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Input */}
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

          {/* Primary Create Button */}
          <button
            onClick={() => navigate('/purchasing/requisitions/create')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Requisition</span>
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-600">
        <button
          onClick={() => setActiveTab('requisition')}
          className={`pb-2 transition ${
            activeTab === 'requisition'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          PURCHASE REQUISITION
        </button>
        <button
          onClick={() => setActiveTab('summary')}
          className={`pb-2 transition ${
            activeTab === 'summary'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          REQUISITION SUMMARY
        </button>
      </div>

      {activeTab === 'requisition' ? (
        <>
          {/* Filter Bar Card */}
          <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              {/* Office */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Office</label>
                <select
                  value={officeFilter}
                  onChange={(e) => setOfficeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Offices</option>
                  <option value="MGM Head Office">MGM Head Office</option>
                  <option value="Rangpur Office">Rangpur Office</option>
                  <option value="Chattogram Branch">Chattogram Branch</option>
                </select>
              </div>

              {/* Warehouse */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Warehouse</label>
                <select
                  value={warehouseFilter}
                  onChange={(e) => setWarehouseFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Warehouses</option>
                  <option value="Central Logistics Depot">Central Logistics Depot</option>
                  <option value="Dhaka Main Warehouse">Dhaka Main Warehouse</option>
                </select>
              </div>

              {/* Request Type */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Request Type</label>
                <select
                  value={requestTypeFilter}
                  onChange={(e) => setRequestTypeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Types</option>
                  <option value="Employee">Employee</option>
                  <option value="Department">Department</option>
                  <option value="Project">Project</option>
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Priority</label>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Priorities</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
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
            </div>

            {/* View Action Button */}
            <div>
              <button
                onClick={() => refetch()}
                className="px-5 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
              >
                View
              </button>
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
                    <th className="px-3 py-2.5">Requisition Code</th>
                    <th className="px-3 py-2.5">Reference Document</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Office</th>
                    <th className="px-3 py-2.5">Warehouse</th>
                    <th className="px-3 py-2.5">Department</th>
                    <th className="px-3 py-2.5">Requester</th>
                    <th className="px-3 py-2.5 text-right">Budget (BDT)</th>
                    <th className="px-3 py-2.5 text-center">Priority</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isLoading ? (
                    <tr>
                      <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                          Loading purchase requisitions...
                        </div>
                      </td>
                    </tr>
                  ) : paginatedItems.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                        No purchase requisitions found matching the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedItems.map((row, idx) => {
                      const sl = startIndex + idx + 1;
                      const reqDate = row.requisitionDate
                        ? new Date(row.requisitionDate).toLocaleDateString('en-GB')
                        : '-';

                      return (
                        <tr key={row.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="px-3 py-2 text-center text-slate-500">{sl}</td>
                          <td className="px-3 py-2 text-center">
                            <div className="flex items-center justify-center gap-1.5 text-slate-500">
                              {/* Edit */}
                              <button
                                onClick={() => navigate(`/purchasing/requisitions/${row.id}/edit`)}
                                title="Edit Requisition"
                                className="hover:text-blue-600 transition"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>

                              {/* View Eye (Popup Modal) */}
                              <button
                                onClick={() => setViewingPrId(row.id)}
                                title="View Requisition Details (Popup Modal)"
                                className="hover:text-indigo-600 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Approve if pending */}
                              {row.status === 'Pending' && (
                                <button
                                  onClick={() => handleApprove(row.id)}
                                  title="Approve Requisition"
                                  className="hover:text-emerald-600 transition"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Delete */}
                              <button
                                onClick={() => setDeleteModal({ open: true, item: row })}
                                title="Delete Requisition"
                                className="hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Print (Full Details Page) */}
                              <button
                                onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                                title="Print Requisition Voucher (Details Page)"
                                className="hover:text-slate-800 transition"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td
                            className="px-3 py-2 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer font-mono"
                            onClick={() => setViewingPrId(row.id)}
                          >
                            {row.requisitionNo}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">
                            {row.referenceNumber || 'Direct'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-700">{reqDate}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-700">MGM Head Office</td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                            {row.warehouseName || 'Central Logistics Depot'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800">
                            {row.departmentName}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600">Tariq Zaman</td>
                          <td className="px-3 py-2 whitespace-nowrap text-right font-medium text-slate-800">
                            {Number(row.totalEstimated || 0).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                          <td className="px-3 py-2 text-center whitespace-nowrap">
                            {renderPriorityBadge(row.priority || 'Medium')}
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
        </>
      ) : (
        /* Tab 2: REQUISITION SUMMARY */
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded border border-slate-200 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Departmental Budget Allocation
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Information Technology</span>
                  <span className="font-bold text-emerald-600">৳1,090,000.00</span>
                </div>
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Corporate Administration</span>
                  <span className="font-bold text-emerald-600">৳450,000.00</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded border border-slate-200 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Indent Fulfillment Status
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Approved for RFQ / PO</span>
                  <span className="font-bold text-emerald-600">{kpi.approvedCount}</span>
                </div>
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Pending Committee Review</span>
                  <span className="font-bold text-amber-600">{kpi.pendingCount}</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded border border-slate-200 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Total Requisition Volume
              </h3>
              <div className="text-2xl font-bold text-slate-800 mt-1">
                ৳{Number(kpi.totalEstimated || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Across all branches and logistics depots.</p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW REQUISITION POPUP MODAL */}
      {/* ========================================================================= */}
      {viewingPrId && viewingPrDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] flex flex-col my-auto text-slate-800 dark:text-slate-200 text-xs">
            {/* Header */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800 dark:text-white">Purchase Requisition Details</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {viewingPrDetail.requisitionNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/requisitions/${viewingPrDetail.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition"
                  title="Open Printable Details Page"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingPrId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-5 space-y-4">
              {/* Header details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 block text-[11px]">Requisition Date</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {new Date(viewingPrDetail.requisitionDate).toLocaleDateString('en-GB')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Department</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {viewingPrDetail.departmentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Warehouse</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {viewingPrDetail.warehouseName || 'Central Logistics Depot'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Status</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{viewingPrDetail.status}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-blue-600" />
                  Item Requirements & Stock Analysis
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#e9f2fb] dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-300 dark:border-slate-700">
                        <th className="py-2 px-3 w-10 text-center">SL</th>
                        <th className="py-2 px-3">Item Code</th>
                        <th className="py-2 px-3">Item Description</th>
                        <th className="py-2 px-3 text-center">UoM</th>
                        <th className="py-2 px-3 text-right">Req. Qty</th>
                        <th className="py-2 px-3 text-right">Est. Rate</th>
                        <th className="py-2 px-3 text-right">Total Est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {viewingPrDetail.items?.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-2 px-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-2 px-3 font-mono font-medium text-blue-700 dark:text-blue-400">
                            {item.sku || '-'}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">
                            {item.productName}
                          </td>
                          <td className="py-2 px-3 text-center text-slate-600 dark:text-slate-400">{item.unitName || 'PCS'}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">{item.quantity}</td>
                          <td className="py-2 px-3 text-right text-slate-700 dark:text-slate-300">
                            ৳{Number(item.estimatedPrice || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">
                            ৳{Number(item.totalEstimated || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 font-bold border-t border-slate-200 dark:border-slate-800">
                        <td colSpan={6} className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-300">
                          Total Budget Estimate:
                        </td>
                        <td className="py-2.5 px-3 text-right text-sm text-emerald-700 dark:text-emerald-400">
                          ৳{Number(viewingPrDetail.totalEstimated || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {viewingPrDetail.note && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                    Justification / Remarks
                  </span>
                  <p className="text-slate-600 dark:text-slate-400">{viewingPrDetail.note}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                onClick={() => navigate(`/purchasing/requisitions/${viewingPrDetail.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Voucher Details Page</span>
              </button>
              <button
                onClick={() => setViewingPrId(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded max-w-md w-full p-5 border border-slate-200 shadow-xl space-y-3 text-slate-800">
            <div className="flex items-center gap-2.5 text-rose-600">
              <Trash2 className="w-5 h-5" />
              <h3 className="text-base font-bold text-slate-900">
                Delete Requisition?
              </h3>
            </div>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete purchase requisition{' '}
              <strong className="text-slate-800">
                {deleteModal.item?.requisitionNo}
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
    </div>
  );
}

export default PurchaseRequisitionsListView;
