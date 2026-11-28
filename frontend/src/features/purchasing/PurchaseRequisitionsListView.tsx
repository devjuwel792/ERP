import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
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
  FileSpreadsheet,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionsListQuery,
  useGetPurchaseRequisitionByIdQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useDeletePurchaseRequisitionMutation,
  useHardDeletePurchaseRequisitionMutation,
  useImportPurchaseRequisitionsExcelMutation,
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
import { SearchableSelect, type SelectOption } from '../../components/ui/SearchableSelect';
import type { RootState } from '../../app/store';

export function PurchaseRequisitionsListView() {
  const navigate = useNavigate();
  const { confirm, prompt } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.Requisitions');
  const [activeTab, setActiveTab] = useState<'requisition' | 'summary'>('requisition');

  // Filters — IDs passed directly to backend
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [branchSearch, setBranchSearch] = useState('');
  const [warehouseSearch, setWarehouseSearch] = useState('');
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [branchIdFilter, setBranchIdFilter] = useState('');
  const [warehouseIdFilter, setWarehouseIdFilter] = useState('');
  const [departmentIdFilter, setDepartmentIdFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [viewingPrId, setViewingPrId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedExcelFile, setSelectedExcelFile] = useState<File | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);

  // Master data queries (real PostgreSQL data with server-side search)
  const { data: branches = [], isFetching: isFetchingBranches } = useGetBranchesQuery({
    search: branchSearch || undefined,
  });
  const { data: warehouses = [], isFetching: isFetchingWarehouses } = useGetWarehousesQuery({
    search: warehouseSearch || undefined,
  });
  const { data: departments = [], isFetching: isFetchingDepartments } = useGetDepartmentsQuery({
    search: departmentSearch || undefined,
  });

  const branchOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All Offices' },
      ...branches.map((b) => ({ value: b.id, label: b.name, sublabel: b.code })),
    ],
    [branches]
  );

  const warehouseOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All Warehouses' },
      ...warehouses.map((w) => ({ value: w.id, label: w.name, sublabel: w.code })),
    ],
    [warehouses]
  );

  const departmentOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All Departments' },
      ...departments.map((d) => ({ value: d.id, label: d.name, sublabel: d.code })),
    ],
    [departments]
  );

  // Main query — ALL filters, search, and pagination sent to PostgreSQL
  const { data, isLoading, refetch, isFetching } = useGetPurchaseRequisitionsListQuery({
    search: debouncedSearch || undefined,
    priority: priorityFilter || undefined,
    status: statusFilter || undefined,
    branchId: branchIdFilter || undefined,
    warehouseId: warehouseIdFilter || undefined,
    departmentId: departmentIdFilter || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page: currentPage,
    pageSize: rowsPerPage,
  });

  const { data: viewingPrDetail } = useGetPurchaseRequisitionByIdQuery(
    { id: viewingPrId || '' },
    { skip: !viewingPrId }
  );

  const [approveRequisition] = useApprovePurchaseRequisitionMutation();
  const [rejectRequisition] = useRejectPurchaseRequisitionMutation();
  const [deleteRequisition] = useDeletePurchaseRequisitionMutation();
  const [hardDeleteRequisition] = useHardDeletePurchaseRequisitionMutation();
  const [importRequisitionsExcel, { isLoading: isImporting }] = useImportPurchaseRequisitionsExcelMutation();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const items: PurchaseRequisitionRow[] = data?.items || [];
  const kpi = data?.kpi || {
    totalRequisitions: items.length,
    totalEstimated: items.reduce((acc, curr) => acc + (curr.totalEstimated || 0), 0),
    urgentCount: items.filter((i) => i.priority === 'Urgent').length,
    highCount: items.filter((i) => i.priority === 'High').length,
    pendingCount: items.filter((i) => i.status === 'Pending').length,
    approvedCount: items.filter((i) => i.status === 'Approved').length,
  };

  // Dynamic departmental budget for Summary tab (from real DB items)
  const deptBudgets = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const dept = item.departmentName || 'General Operations';
      map.set(dept, (map.get(dept) || 0) + (Number(item.totalEstimated) || 0));
    }
    return Array.from(map.entries()).map(([department, total]) => ({ department, total }));
  }, [items]);

  // Server-side pagination metadata from PostgreSQL
  const totalItems = data?.totalCount ?? items.length;
  const totalPages = data?.totalPages ?? (Math.ceil(totalItems / rowsPerPage) || 1);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedItems = items;

  const isFiltered =
    branchIdFilter || warehouseIdFilter || departmentIdFilter ||
    priorityFilter || statusFilter || fromDate || toDate;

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

  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    try {
      const apiBase = import.meta.env.VITE_API_URL || '/api/v1';
      const res = await fetch(`${apiBase}/purchasing/requisitions/import-template`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download Excel template');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'purchase_requisitions_import_template.xlsx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Excel template downloaded');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to download template');
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleExcelUploadSubmit = async () => {
    if (!selectedExcelFile) {
      toast.warning('Please select an Excel (.xlsx, .xls) or CSV (.csv) file first.');
      return;
    }

    try {
      const res = await importRequisitionsExcel({ file: selectedExcelFile }).unwrap();
      toast.success(res?.message || 'Excel file imported successfully!');
      setSelectedExcelFile(null);
      setShowImportModal(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to import Excel file');
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Requisition Code,Ref Document,Date,Office,Warehouse,Department,Requester,Budget (BDT),Priority,Status']
        .concat(
          items.map((r, idx) =>
            [
              idx + 1,
              r.requisitionNo,
              r.referenceNumber || 'Direct',
              r.requisitionDate?.split('T')[0] || '',
              `"${r.branchName || ''}"`,
              `"${r.warehouseName || ''}"`,
              `"${r.departmentName || ''}"`,
              `"${r.requesterName || ''}"`,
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
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
            Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
            Rejected
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
            Completed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
            Pending
          </span>
        );
    }
  };

  const renderPriorityBadge = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'urgent':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
            High
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            Low
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
            Medium
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-[#ced4da] p-3 sm:p-4 space-y-2.5">
      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
          Purchase Requisition
        </h1>
        <div className="flex items-center gap-2">
          {/* Live Search Input */}
          {perms.canRead && (
            <div className="relative w-64">
              <input
                type="text"
                placeholder="Search by PR #, dept, note..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 rounded-lg shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
              />
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
            </div>
          )}

          {/* Excel / CSV Bulk Upload Button */}
          {perms.canImport && (
            <button
              onClick={() => setShowImportModal(true)}
              disabled={isImporting}
              title="Import Purchase Requisitions from Excel (.xlsx, .xls) or CSV"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)] hover:text-white rounded shadow-xs transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isImporting ? 'Importing...' : 'Import Excel'}</span>
            </button>
          )}

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              title="Export filtered requisitions to CSV/Excel report"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          )}

          {/* Primary Create Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/requisitions/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Requisition</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('requisition')}
          className={`pb-2 transition ${
            activeTab === 'requisition'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          PURCHASE REQUISITION
        </button>
        <button
          onClick={() => setActiveTab('summary')}
          className={`pb-2 transition ${
            activeTab === 'summary'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          REQUISITION SUMMARY
        </button>
      </div>

      {activeTab === 'requisition' ? (
        <>
          {/* Dynamic Filter Bar Card */}
          <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3 text-xs">

              {/* Office / Branch — Searchable DB Dropdown */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Office / Branch
                </label>
                <SearchableSelect
                  size="sm"
                  options={branchOptions}
                  value={branchIdFilter}
                  onChange={(val) => { setBranchIdFilter(val); setCurrentPage(1); }}
                  onSearchChange={setBranchSearch}
                  isLoading={isFetchingBranches}
                  placeholder="All Offices"
                  searchPlaceholder="Search office in DB..."
                  isClearable
                />
              </div>

              {/* Warehouse — Searchable DB Dropdown */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Warehouse
                </label>
                <SearchableSelect
                  size="sm"
                  options={warehouseOptions}
                  value={warehouseIdFilter}
                  onChange={(val) => { setWarehouseIdFilter(val); setCurrentPage(1); }}
                  onSearchChange={setWarehouseSearch}
                  isLoading={isFetchingWarehouses}
                  placeholder="All Warehouses"
                  searchPlaceholder="Search warehouse in DB..."
                  isClearable
                />
              </div>

              {/* Department — Searchable DB Dropdown */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Department
                </label>
                <SearchableSelect
                  size="sm"
                  options={departmentOptions}
                  value={departmentIdFilter}
                  onChange={(val) => { setDepartmentIdFilter(val); setCurrentPage(1); }}
                  onSearchChange={setDepartmentSearch}
                  isLoading={isFetchingDepartments}
                  placeholder="All Departments"
                  searchPlaceholder="Search department in DB..."
                  isClearable
                />
              </div>

              {/* Priority */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Priority
                </label>
                <select
                  value={priorityFilter}
                  onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] text-slate-700 dark:text-[#ced4da] rounded-lg focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                >
                  <option value="">All Priorities</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] text-slate-700 dark:text-[#ced4da] rounded-lg focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                >
                  <option value="">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              {/* From Date */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => { setFromDate(e.target.value); setCurrentPage(1); }}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] text-slate-700 dark:text-[#ced4da] rounded-lg focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                />
              </div>

              {/* To Date */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => { setToDate(e.target.value); setCurrentPage(1); }}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] text-slate-700 dark:text-[#ced4da] rounded-lg focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                />
              </div>
            </div>

            {/* Filter Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => { refetch(); setCurrentPage(1); }}
                className="px-5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
              >
                Apply Filters
              </button>
              {isFiltered && (
                <button
                  onClick={() => {
                    setBranchIdFilter('');
                    setWarehouseIdFilter('');
                    setDepartmentIdFilter('');
                    setPriorityFilter('');
                    setStatusFilter('');
                    setFromDate('');
                    setToDate('');
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-[#31363c] hover:bg-slate-200 dark:hover:bg-[#383e45] text-slate-700 dark:text-[#ced4da] text-xs font-medium rounded transition"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Main Data Table */}
          <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
            <div className="overflow-auto max-h-[calc(100vh-250px)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34]">
                    <th className="py-1.5 px-2 w-10 text-center">SL</th>
                    <th className="py-1.5 px-2 w-28 text-center">Action</th>
                    <th className="py-1.5 px-2">Requisition Code</th>
                    <th className="py-1.5 px-2">Ref Document</th>
                    <th className="py-1.5 px-2">Date</th>
                    <th className="py-1.5 px-2">Office</th>
                    <th className="py-1.5 px-2">Warehouse</th>
                    <th className="py-1.5 px-2">Department</th>
                    <th className="py-1.5 px-2">Requester</th>
                    <th className="py-1.5 px-2 text-right">Budget (BDT)</th>
                    <th className="py-1.5 px-2 text-center">Priority</th>
                    <th className="py-1.5 px-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]/50">
                  {isLoading || isFetching ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400 dark:text-slate-500">
                        <div className="inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2 align-middle"></div>
                        Loading purchase requisitions from database...
                      </td>
                    </tr>
                  ) : paginatedItems.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400 dark:text-slate-500">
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
                        <tr
                          key={row.id}
                          className="hover:bg-slate-50 dark:hover:bg-[#31363c]/50 transition border-b border-slate-100 dark:border-[#2a2f34]/50"
                        >
                          <td className="px-2 py-1 text-center text-slate-400 dark:text-slate-500">{sl}</td>
                          <td className="px-2 py-1 text-center">
                            <div className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                              {/* View Details Page */}
                              {perms.canDetailsView && (
                                <button
                                  onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                                  title="View Requisition Details"
                                  className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Edit */}
                              {perms.canUpdate && (
                                <button
                                  onClick={() => navigate(`/purchasing/requisitions/${row.id}/edit`)}
                                  title="Edit Requisition"
                                  className="hover:text-amber-600 dark:hover:text-amber-400 transition"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Approve */}
                              {perms.canApprove && row.status === 'Pending' && (
                                <button
                                  onClick={() => handleApprove(row)}
                                  title="Approve Requisition"
                                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Reject */}
                              {perms.canApprove && row.status === 'Pending' && (
                                <button
                                  onClick={() => handleReject(row)}
                                  title="Reject Requisition"
                                  className="hover:text-rose-600 dark:hover:text-rose-400 transition"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Soft Delete */}
                              {perms.canDelete && (
                                <button
                                  onClick={() => handleDelete(row)}
                                  title="Delete Requisition (Soft Delete)"
                                  className="hover:text-rose-600 dark:hover:text-rose-400 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Hard Delete (Permanent Purge) */}
                              {perms.canHardDelete && (
                                <button
                                  onClick={() => handleHardDelete(row)}
                                  title="Permanent Hard Delete (Purge from database)"
                                  className="text-slate-400 dark:text-slate-600 hover:text-red-700 dark:hover:text-red-500 transition"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Print (Full Details Page) */}
                              {perms.canPrint && (
                                <button
                                  onClick={() => navigate(`/purchasing/requisitions/${row.id}`)}
                                  title="Print Requisition Voucher (Details Page)"
                                  className="hover:text-slate-800 dark:hover:text-white transition"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td
                            className={`px-2 py-1 whitespace-nowrap font-medium font-mono ${
                              perms.canDetailsView
                                ? 'text-[var(--color-primary)] hover:underline cursor-pointer'
                                : 'text-slate-700 dark:text-[#ced4da]'
                            }`}
                            onClick={() => {
                              if (perms.canDetailsView) navigate(`/purchasing/requisitions/${row.id}`);
                            }}
                          >
                            {row.requisitionNo}
                          </td>
                          <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            {row.referenceNumber || 'Direct'}
                          </td>
                          <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{reqDate}</td>
                          <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">
                            {row.branchName || '—'}
                          </td>
                          <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">
                            {row.warehouseName || '—'}
                          </td>
                          <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                            {row.departmentName || '—'}
                          </td>
                          <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">
                            {row.requesterName || '—'}
                          </td>
                          <td className="px-2 py-1 whitespace-nowrap text-right font-medium text-slate-800 dark:text-slate-200">
                            {Number(row.totalEstimated || 0).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                          <td className="px-2 py-1 text-center whitespace-nowrap">
                            {renderPriorityBadge(row.priority || 'Medium')}
                          </td>
                          <td className="px-2 py-1 text-center whitespace-nowrap">
                            {renderStatusBadge(row.status)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {items.length > 0 && (
                  <tfoot className="sticky bottom-0 z-10">
                    <tr className="bg-slate-50 dark:bg-[#1f2226] border-t-2 border-slate-200 dark:border-[#2a2f34] font-bold text-xs">
                      <td colSpan={9} className="px-2 py-1.5 text-right text-slate-700 dark:text-[#ced4da]">
                        Total ({totalItems} Requisitions):
                      </td>
                      <td className="px-2 py-1.5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        ৳{Number(kpi.totalEstimated || 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="flex items-center justify-end gap-6 px-3 py-1.5 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da]"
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
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#31363c] text-slate-600 dark:text-slate-400 disabled:opacity-40 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#31363c] text-slate-600 dark:text-slate-400 disabled:opacity-40 transition"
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
            {/* Departmental Budget Allocation */}
            <div className="bg-white dark:bg-[#262a2f] p-5 rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Departmental Budget Allocation
              </h3>
              <div className="space-y-2 text-xs">
                {deptBudgets.length === 0 ? (
                  <p className="text-slate-400 dark:text-slate-500">No departmental budget data available.</p>
                ) : (
                  deptBudgets.map(({ department, total }) => (
                    <div
                      key={department}
                      className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-[#2a2f34]"
                    >
                      <span className="text-slate-600 dark:text-slate-300">{department}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        ৳{total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Indent Fulfillment Status */}
            <div className="bg-white dark:bg-[#262a2f] p-5 rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Indent Fulfillment Status
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-[#2a2f34]">
                  <span className="text-slate-600 dark:text-slate-300">Approved for RFQ / PO</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{kpi.approvedCount}</span>
                </div>
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-[#2a2f34]">
                  <span className="text-slate-600 dark:text-slate-300">Pending Committee Review</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{kpi.pendingCount}</span>
                </div>
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-[#2a2f34]">
                  <span className="text-slate-600 dark:text-slate-300">Total Requisitions</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">{kpi.totalRequisitions}</span>
                </div>
              </div>
            </div>

            {/* Total Requisition Volume */}
            <div className="bg-white dark:bg-[#262a2f] p-5 rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <h3 className="text-xs font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Total Requisition Volume
              </h3>
              <div className="text-2xl font-bold text-slate-800 dark:text-white mt-1">
                ৳{Number(kpi.totalEstimated || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Across all branches and logistics depots.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW REQUISITION POPUP MODAL (100% Real Database Data) */}
      {/* ========================================================================= */}
      {viewingPrId && viewingPrDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white dark:bg-[#262a2f] w-full max-w-4xl rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-2xl max-h-[92vh] flex flex-col my-auto text-slate-800 dark:text-[#ced4da] text-xs">
            {/* Header */}
            <div className="p-4 bg-slate-50 dark:bg-[#1f2226] border-b border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800 dark:text-white">
                  Purchase Requisition Details
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {viewingPrDetail.requisitionNo}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/requisitions/${viewingPrDetail.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-2xs transition"
                  title="Open Printable Details Page"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingPrId(null)}
                  className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-5 space-y-4">
              {/* Header details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-3 bg-slate-50 dark:bg-[#1f2226] rounded-lg border border-slate-200 dark:border-[#2a2f34]">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Requisition Date</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {new Date(viewingPrDetail.requisitionDate).toLocaleDateString('en-GB')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Department</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {viewingPrDetail.departmentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Warehouse</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {viewingPrDetail.warehouseName || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Status</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{viewingPrDetail.status}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-blue-600" />
                  Item Requirements &amp; Stock Analysis
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-[#2a2f34] rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34]">
                        <th className="py-1 px-2 w-10 text-center">SL</th>
                        <th className="py-1 px-2">Item Code</th>
                        <th className="py-1 px-2">Item Description</th>
                        <th className="py-1 px-2 text-center">UoM</th>
                        <th className="py-1 px-2 text-right">Req. Qty</th>
                        <th className="py-1 px-2 text-right">Est. Rate</th>
                        <th className="py-1 px-2 text-right">Total Est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]/50">
                      {viewingPrDetail.items?.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-[#31363c]/50">
                          <td className="py-1 px-2 text-center text-slate-400 dark:text-slate-500 font-medium">{idx + 1}</td>
                          <td className="py-1 px-2 font-mono font-medium text-blue-700 dark:text-blue-400">
                            {item.sku || '-'}
                          </td>
                          <td className="py-1 px-2 font-medium text-slate-800 dark:text-slate-200">
                            {item.productName}
                          </td>
                          <td className="py-1 px-2 text-center text-slate-600 dark:text-slate-400">{item.unitName || 'PCS'}</td>
                          <td className="py-1 px-2 text-right font-bold text-slate-900 dark:text-white">{item.quantity}</td>
                          <td className="py-1 px-2 text-right text-slate-700 dark:text-slate-300">
                            ৳{Number(item.estimatedPrice || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-1 px-2 text-right font-bold text-slate-900 dark:text-white">
                            ৳{Number(item.totalEstimated || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="sticky bottom-0 z-10">
                      <tr className="bg-slate-50 dark:bg-[#1f2226] font-bold border-t border-slate-200 dark:border-[#2a2f34]">
                        <td colSpan={6} className="py-1.5 px-2 text-right text-slate-700 dark:text-slate-300">
                          Total Budget Estimate:
                        </td>
                        <td className="py-1.5 px-2 text-right text-sm text-emerald-700 dark:text-emerald-400">
                          ৳{Number(viewingPrDetail.totalEstimated || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {viewingPrDetail.note && (
                <div className="p-3 bg-slate-50 dark:bg-[#1f2226] rounded-lg border border-slate-200 dark:border-[#2a2f34] text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                    Justification / Remarks
                  </span>
                  <p className="text-slate-600 dark:text-slate-400">{viewingPrDetail.note}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-50 dark:bg-[#1f2226] border-t border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <button
                onClick={() => navigate(`/purchasing/requisitions/${viewingPrDetail.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Voucher Details Page</span>
              </button>
              <button
                onClick={() => setViewingPrId(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-200 dark:hover:bg-[#31363c] rounded-lg border border-slate-300 dark:border-[#2a2f34] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EXCEL / CSV BULK UPLOAD MODAL */}
      {/* ========================================================================= */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="bg-white dark:bg-[#262a2f] w-full max-w-lg rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-2xl overflow-hidden text-xs text-slate-800 dark:text-[#ced4da]">
            {/* Modal Header */}
            <div className="p-4 bg-slate-50 dark:bg-[#1f2226] border-b border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[var(--color-primary)]" />
                <span className="font-bold text-sm text-slate-800 dark:text-white">
                  Bulk Import Purchase Requisitions (Excel / CSV)
                </span>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setSelectedExcelFile(null);
                }}
                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              {/* Template Download Box */}
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#1f2226] border border-slate-200 dark:border-[#2a2f34] flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-white">Need the Excel format?</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Columns: RequisitionNo, Department, ProductCodeOrName, Quantity, EstimatedUnitPrice, Priority, Notes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  disabled={isDownloadingTemplate}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)] hover:text-white rounded-lg transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isDownloadingTemplate ? 'Downloading...' : 'Template (.xlsx)'}</span>
                </button>
              </div>

              {/* File Upload Zone */}
              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 dark:border-[#383e45] hover:border-[var(--color-primary)] rounded-xl cursor-pointer bg-slate-50/50 dark:bg-[#1f2226]/50 transition">
                <Upload className="w-7 h-7 text-[var(--color-primary)] mb-2" />
                <span className="font-semibold text-slate-700 dark:text-white">
                  {selectedExcelFile ? selectedExcelFile.name : 'Click to select Excel (.xlsx, .xls) or CSV file'}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  {selectedExcelFile
                    ? `${(selectedExcelFile.size / 1024).toFixed(1)} KB ready to upload`
                    : 'Supports .xlsx, .xls, and .csv up to 10 MB'}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => setSelectedExcelFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 dark:bg-[#1f2226] border-t border-slate-200 dark:border-[#2a2f34] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setSelectedExcelFile(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-200 dark:hover:bg-[#31363c] rounded-lg border border-slate-300 dark:border-[#2a2f34] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExcelUploadSubmit}
                disabled={!selectedExcelFile || isImporting}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isImporting ? 'Uploading & Importing...' : 'Upload & Import'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseRequisitionsListView;
