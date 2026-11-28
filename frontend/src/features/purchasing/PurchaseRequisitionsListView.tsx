import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Trash,
  Upload,
  CheckCircle,
  XCircle,
  Download,
  Building2,
  Layers,
  TrendingUp,
  X,
  Package,
  Printer,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionsListQuery,
  useGetPurchaseRequisitionByIdQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useDeletePurchaseRequisitionMutation,
  useHardDeletePurchaseRequisitionMutation,
  useImportPurchaseRequisitionsMutation,
  type PurchaseRequisitionRow,
} from './purchasingApi';
import {
  useGetBranchesQuery,
  useGetWarehousesQuery,
  useGetDepartmentsQuery,
} from '../organization/organizationApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function PurchaseRequisitionsListView() {
  const navigate = useNavigate();
  const { confirm, prompt } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.Requisitions');
  const [activeTab, setActiveTab] = useState<'requisition' | 'summary'>('requisition');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [officeFilter, setOfficeFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [viewingPrId, setViewingPrId] = useState<string | null>(null);

  // Master data queries
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
  const { data: departments = [] } = useGetDepartmentsQuery();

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
  const [hardDeleteRequisition] = useHardDeletePurchaseRequisitionMutation();
  const [importRequisitions, { isLoading: isImporting }] = useImportPurchaseRequisitionsMutation();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const items = data?.items || [];
  const kpi = data?.kpi || {
    totalRequisitions: items.length,
    totalEstimated: items.reduce((acc, curr) => acc + (curr.totalEstimated || 0), 0),
    urgentCount: items.filter((i) => i.priority === 'Urgent').length,
    highCount: items.filter((i) => i.priority === 'High').length,
    pendingCount: items.filter((i) => i.status === 'Pending').length,
    approvedCount: items.filter((i) => i.status === 'Approved').length,
  };

  // Filter items dynamically
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (officeFilter !== 'all') {
        const matchOffice = item.branchName === officeFilter || item.branchId === officeFilter;
        if (!matchOffice) return false;
      }
      if (warehouseFilter !== 'all') {
        const matchWh = item.warehouseName === warehouseFilter || item.warehouseId === warehouseFilter;
        if (!matchWh) return false;
      }
      if (departmentFilter !== 'all') {
        const matchDept = item.departmentName === departmentFilter || item.departmentId === departmentFilter;
        if (!matchDept) return false;
      }
      if (fromDate) {
        const dateStr = item.requisitionDate ? item.requisitionDate.split('T')[0] : '';
        if (dateStr && dateStr < fromDate) return false;
      }
      if (toDate) {
        const dateStr = item.requisitionDate ? item.requisitionDate.split('T')[0] : '';
        if (dateStr && dateStr > toDate) return false;
      }
      return true;
    });
  }, [items, officeFilter, warehouseFilter, departmentFilter, fromDate, toDate]);

  // Dynamic departmental budget calculations for Summary tab
  const deptBudgets = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const dept = item.departmentName || 'General Operations';
      map.set(dept, (map.get(dept) || 0) + (Number(item.totalEstimated) || 0));
    }
    return Array.from(map.entries()).map(([department, total]) => ({ department, total }));
  }, [items]);

  // Paginated slice
  const totalItems = filteredItems.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + rowsPerPage);

  const handleApprove = async (row: PurchaseRequisitionRow) => {
    const confirmed = await confirm({
      title: 'Approve Requisition?',
      message: 'Are you sure you want to approve this purchase requisition? It will be ready for quotation and procurement tendering.',
      recordName: row.requisitionNo,
      type: 'success',
      confirmText: 'Yes, Approve',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await approveRequisition(row.id).unwrap();
      toast.success('Requisition approved successfully');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve requisition');
    }
  };

  const handleReject = async (row: PurchaseRequisitionRow) => {
    const reason = await prompt({
      title: 'Reject Requisition?',
      message: 'Please provide a reason for rejecting this purchase requisition:',
      recordName: row.requisitionNo,
      type: 'danger',
      inputPrompt: 'Rejection Reason',
      inputPlaceholder: 'Enter reason for rejection...',
      inputRequired: true,
      confirmText: 'Reject Requisition',
      cancelText: 'Cancel',
    });
    if (reason === null) return;

    try {
      await rejectRequisition({ id: row.id, reason }).unwrap();
      toast.success('Requisition rejected');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject requisition');
    }
  };

  const handleDelete = async (row: PurchaseRequisitionRow) => {
    const confirmed = await confirm({
      title: 'Delete Requisition?',
      message: 'Are you sure you want to delete this purchase requisition? This action cannot be undone.',
      recordName: row.requisitionNo,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await deleteRequisition({ id: row.id }).unwrap();
      toast.success('Requisition deleted successfully (soft delete)');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete requisition');
    }
  };

  const handleHardDelete = async (row: PurchaseRequisitionRow) => {
    const confirmed = await confirm({
      title: 'Permanent Hard Delete?',
      message: 'This will completely remove this requisition and all its line items from the PostgreSQL database permanently. Are you sure?',
      recordName: row.requisitionNo,
      type: 'danger',
      confirmText: 'Yes, Purge Permanently',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await hardDeleteRequisition({ id: row.id }).unwrap();
      toast.success('Requisition permanently purged from database');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to permanently delete requisition');
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n').filter((l) => l.trim().length > 0);
      if (lines.length <= 1) {
        toast.error('CSV file has no data rows');
        return;
      }

      const flatItems: any[] = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 2) {
          flatItems.push({
            requisitionNo: parts[0] || undefined,
            department: parts[1] || 'General Operations',
            productName: parts[2] || 'Item ' + i,
            quantity: parseFloat(parts[3]) || 1,
            estimatedPrice: parseFloat(parts[4]) || 0,
            priority: parts[5] || 'Medium',
            note: parts[6] || 'Imported via CSV file',
          });
        }
      }

      if (flatItems.length === 0) {
        toast.error('Could not extract valid records from CSV');
        return;
      }

      const res = await importRequisitions({ flatItems }).unwrap();
      toast.success(res?.message || `Successfully imported ${flatItems.length} requisitions!`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to import CSV');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Requisition Code,Ref Document,Date,Office,Warehouse,Department,Requester,Budget (BDT),Priority,Status']
        .concat(
          filteredItems.map((r, idx) =>
            [
              idx + 1,
              r.requisitionNo,
              r.referenceNumber || 'Direct',
              r.requisitionDate?.split('T')[0] || '',
              `"${r.branchName || 'Main Office'}"`,
              `"${r.warehouseName || 'Central Logistics Depot'}"`,
              `"${r.departmentName || 'General Operations'}"`,
              `"${r.requesterName || 'Enterprise Admin'}"`,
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
    link.setAttribute('download', `purchase_requisitions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Rejected
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            Completed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Pending
          </span>
        );
    }
  };

  const renderPriorityBadge = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'urgent':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
            High
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-slate-50 text-slate-700 border border-slate-200">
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
      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Purchase Requisition</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Input */}
          {perms.canRead && (
            <div className="relative w-64">
              <input
                type="text"
                placeholder="Search by PR #, dept, note..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded shadow-xs focus:outline-hidden focus:border-blue-500"
              />
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            </div>
          )}

          {/* Hidden CSV File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleCsvImport}
            className="hidden"
          />

          {/* CSV Bulk Import Button */}
          {perms.canImport && (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              title="Import Purchase Requisitions from CSV file"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded shadow-xs transition"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>{isImporting ? 'Importing...' : 'Import'}</span>
            </button>
          )}

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              title="Export filtered requisitions to CSV/Excel report"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0070ba] hover:bg-[#005ea6] rounded shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          )}

          {/* Primary Create Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/requisitions/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Requisition</span>
            </button>
          )}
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
          {/* Dynamic Filter Bar Card */}
          <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3 text-xs">
              {/* Office / Branch */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Office / Branch</label>
                <select
                  value={officeFilter}
                  onChange={(e) => setOfficeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Offices</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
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
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Department */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Department</label>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
                >
                  <option value="all">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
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
            </div>

            {/* Filter Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => refetch()}
                className="px-5 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
              >
                Apply Filters
              </button>
              {(officeFilter !== 'all' || warehouseFilter !== 'all' || departmentFilter !== 'all' || priorityFilter !== 'all' || statusFilter !== 'all' || fromDate || toDate) && (
                <button
                  onClick={() => {
                    setOfficeFilter('all');
                    setWarehouseFilter('all');
                    setDepartmentFilter('all');
                    setPriorityFilter('all');
                    setStatusFilter('all');
                    setFromDate('');
                    setToDate('');
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded transition"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Main Data Table */}
          <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300">
                    <th className="py-2.5 px-3 w-10 text-center">SL</th>
                    <th className="py-2.5 px-3 w-28 text-center">Action</th>
                    <th className="py-2.5 px-3">Requisition Code</th>
                    <th className="py-2.5 px-3">Ref Document</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Office</th>
                    <th className="py-2.5 px-3">Warehouse</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3">Requester</th>
                    <th className="py-2.5 px-3 text-right">Budget (BDT)</th>
                    <th className="py-2.5 px-3 text-center">Priority</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isLoading || isFetching ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400">
                        <div className="inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2 align-middle"></div>
                        Loading purchase requisitions from database...
                      </td>
                    </tr>
                  ) : paginatedItems.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400">
                        No purchase requisitions found matching the criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedItems.map((row, index) => {
                      const sl = startIndex + index + 1;
                      const reqDate = row.requisitionDate
                        ? new Date(row.requisitionDate).toLocaleDateString('en-GB')
                        : '-';

                      return (
                        <tr key={row.id} className="hover:bg-slate-50 transition border-b border-slate-100">
                          <td className="px-3 py-2 text-center text-slate-400">{sl}</td>
                          <td className="px-3 py-2 text-center">
                            <div className="inline-flex items-center gap-1.5 text-slate-500">
                              {/* View Details Popup */}
                              {perms.canDetailsView && (
                                <button
                                  onClick={() => setViewingPrId(row.id)}
                                  title="Quick View Requisition"
                                  className="hover:text-blue-600 transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Edit */}
                              {perms.canUpdate && (
                                <button
                                  onClick={() => navigate(`/purchasing/requisitions/${row.id}/edit`)}
                                  title="Edit Requisition"
                                  className="hover:text-amber-600 transition"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Approve */}
                              {perms.canApprove && row.status === 'Pending' && (
                                <button
                                  onClick={() => handleApprove(row)}
                                  title="Approve Requisition"
                                  className="hover:text-emerald-600 transition"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Reject */}
                              {perms.canApprove && row.status === 'Pending' && (
                                <button
                                  onClick={() => handleReject(row)}
                                  title="Reject Requisition"
                                  className="hover:text-rose-600 transition"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Soft Delete */}
                              {perms.canDelete && (
                                <button
                                  onClick={() => handleDelete(row)}
                                  title="Delete Requisition (Soft Delete)"
                                  className="hover:text-rose-600 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Hard Delete (Permanent Purge) */}
                              {perms.canHardDelete && (
                                <button
                                  onClick={() => handleHardDelete(row)}
                                  title="Permanent Hard Delete (Purge from database)"
                                  className="text-slate-400 hover:text-red-700 transition"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Print (Full Details Page) */}
                              {perms.canPrint && (
                                <button
                                  onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                                  title="Print Requisition Voucher (Details Page)"
                                  className="hover:text-slate-800 transition"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td
                            className={`px-3 py-2 whitespace-nowrap font-medium font-mono ${
                              perms.canDetailsView ? 'text-blue-700 hover:underline cursor-pointer' : 'text-slate-700'
                            }`}
                            onClick={() => {
                              if (perms.canDetailsView) setViewingPrId(row.id);
                            }}
                          >
                            {row.requisitionNo}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">
                            {row.referenceNumber || 'Direct'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-700">{reqDate}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-700">
                            {row.branchName || 'Main Office'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                            {row.warehouseName || 'Central Logistics Depot'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800">
                            {row.departmentName || 'General Operations'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                            {row.requesterName || 'Enterprise Admin'}
                          </td>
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
                {deptBudgets.length === 0 ? (
                  <p className="text-slate-400">No departmental budget data available.</p>
                ) : (
                  deptBudgets.map(({ department, total }) => (
                    <div key={department} className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                      <span className="text-slate-600">{department}</span>
                      <span className="font-bold text-emerald-600">
                        ৳{total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))
                )}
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
      {/* VIEW REQUISITION POPUP MODAL (100% Real Database Data) */}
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
    </div>
  );
}

export default PurchaseRequisitionsListView;
