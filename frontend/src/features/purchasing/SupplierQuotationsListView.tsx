import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  FileSpreadsheet,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Trash,
  Award,
  XCircle,
  GitCompareArrows,
  Download,
  Upload,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
} from 'lucide-react';
import {
  useGetSupplierQuotationsListQuery,
  useGetSupplierQuotationByIdQuery,
  useGetSuppliersQuery,
  useSelectSupplierQuotationMutation,
  useRejectSupplierQuotationMutation,
  useDeleteSupplierQuotationMutation,
  useHardDeleteSupplierQuotationMutation,
  useImportSupplierQuotationsExcelMutation,
  type SupplierQuotationRow,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';
import { SearchableSelect, type SelectOption } from '../../components/ui/SearchableSelect';
import type { RootState } from '../../app/store';

export function SupplierQuotationsListView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.Quotations');
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);

  // Tabs
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'SELECTED' | 'REJECTED'>('ALL');

  // Filters — all sent to PostgreSQL
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierIdFilter, setSupplierIdFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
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
  const [viewingQuotationId, setViewingQuotationId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedExcelFile, setSelectedExcelFile] = useState<File | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Master data query (server-side DB search)
  const { data: suppliers = [], isFetching: isFetchingSuppliers } = useGetSuppliersQuery({
    search: supplierSearch || undefined,
  });

  const supplierOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All Suppliers' },
      ...suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        sublabel: s.code || s.phone || undefined,
      })),
    ],
    [suppliers]
  );

  // Effective status passed to backend (tab overrides only if statusFilter is empty)
  const effectiveStatus = useMemo(() => {
    if (statusFilter) return statusFilter;
    if (activeTab === 'SELECTED') return 'Selected';
    if (activeTab === 'REJECTED') return 'Rejected';
    if (activeTab === 'PENDING') return 'Pending';
    return undefined;
  }, [statusFilter, activeTab]);

  // Main query — PostgreSQL filtered
  const { data, isLoading, refetch, isFetching } = useGetSupplierQuotationsListQuery({
    search: debouncedSearch || undefined,
    status: effectiveStatus,
    supplierId: supplierIdFilter || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: viewingQuotationDetail, isLoading: isLoadingViewingQuotation } = useGetSupplierQuotationByIdQuery(
    { id: viewingQuotationId || '' },
    { skip: !viewingQuotationId }
  );

  const [selectQuotation] = useSelectSupplierQuotationMutation();
  const [rejectQuotation] = useRejectSupplierQuotationMutation();
  const [deleteQuotation] = useDeleteSupplierQuotationMutation();
  const [hardDeleteQuotation] = useHardDeleteSupplierQuotationMutation();
  const [importQuotationsExcel, { isLoading: isImporting }] = useImportSupplierQuotationsExcelMutation();

  const items: SupplierQuotationRow[] = data?.items || [];

  // Paginated Slice
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedItems = items.slice(startIndex, startIndex + rowsPerPage);

  const isFiltered = supplierIdFilter || statusFilter || fromDate || toDate;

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
      toast.success(`Quotation ${quotationNo} awarded successfully.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to select quotation.');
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
      toast.success(`Quotation ${quotationNo} rejected.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject quotation.');
    }
  };

  const handleSoftDelete = async (row: SupplierQuotationRow) => {
    const confirmed = await confirm({
      title: 'Delete Quotation?',
      message: 'Are you sure you want to delete this supplier quotation?',
      recordName: row.quotationNo,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await deleteQuotation({ id: row.id }).unwrap();
      toast.success('Supplier quotation deleted (soft delete).');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete quotation.');
    }
  };

  const handleHardDelete = async (row: SupplierQuotationRow) => {
    const confirmed = await confirm({
      title: 'Permanent Hard Delete?',
      message: 'This will permanently purge this supplier quotation and all its line items from PostgreSQL. Continue?',
      recordName: row.quotationNo,
      type: 'danger',
      confirmText: 'Purge Permanently',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;

    try {
      await hardDeleteQuotation({ id: row.id }).unwrap();
      toast.success('Supplier quotation permanently deleted from database.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to permanently delete quotation.');
    }
  };

  const handleExcelExport = async () => {
    setIsExporting(true);
    try {
      const apiBase = import.meta.env.VITE_API_URL || '/api/v1';
      const qs = new URLSearchParams({ format: 'xlsx' });
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (effectiveStatus) qs.set('status', effectiveStatus);
      if (supplierIdFilter) qs.set('supplierId', supplierIdFilter);
      if (fromDate) qs.set('fromDate', fromDate);
      if (toDate) qs.set('toDate', toDate);

      const res = await fetch(`${apiBase}/purchasing/quotations/export?${qs.toString()}`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `supplier_quotations_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Excel report downloaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to export quotations.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    try {
      const apiBase = import.meta.env.VITE_API_URL || '/api/v1';
      const res = await fetch(`${apiBase}/purchasing/quotations/import-template`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download template');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'supplier_quotations_import_template.xlsx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Excel template downloaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to download template.');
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
      const res = await importQuotationsExcel({ file: selectedExcelFile }).unwrap();
      toast.success(res?.message || 'Quotations imported successfully!');
      setSelectedExcelFile(null);
      setShowImportModal(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to import Excel file.');
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'selected':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
            Selected
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
            Rejected
          </span>
        );
      case 'underreview':
        return (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-xs text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
            Under Review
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

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-[#ced4da] p-3 sm:p-4 space-y-2.5">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
          Supplier Quotations
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {/* Live DB Search Input */}
          {perms.canRead && (
            <div className="relative w-64">
              <input
                type="text"
                placeholder="Search by Quote #, Supplier, PR #..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 rounded-lg shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
              />
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
            </div>
          )}

          {/* Import Excel Button */}
          {perms.canImport && (
            <button
              onClick={() => setShowImportModal(true)}
              disabled={isImporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)] hover:text-white rounded-lg shadow-xs transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isImporting ? 'Importing...' : 'Import Excel'}</span>
            </button>
          )}

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded-lg shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Exporting...' : 'Excel'}</span>
            </button>
          )}

          {/* Compare Quotations Button */}
          {perms.canDetailsView && (
            <button
              onClick={() => navigate('/purchasing/advance-comparative-statement')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-[#ced4da] bg-white dark:bg-[#262a2f] hover:bg-slate-50 dark:hover:bg-[#31363c] border border-slate-300 dark:border-[#2a2f34] rounded-lg shadow-xs transition"
            >
              <GitCompareArrows className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>Compare</span>
            </button>
          )}

          {/* Log Quotation Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/quotations/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Log Quotation</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        {(['ALL', 'PENDING', 'SELECTED', 'REJECTED'] as const).map((tab) => {
          const label =
            tab === 'ALL'
              ? 'ALL QUOTATIONS'
              : tab === 'PENDING'
              ? 'PENDING REVIEW'
              : tab === 'SELECTED'
              ? 'SELECTED / AWARDED'
              : 'REJECTED';
          return (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setCurrentPage(1);
              }}
              className={`pb-2 transition ${
                activeTab === tab
                  ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
                  : 'text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          {/* Supplier — Searchable DB Dropdown */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Supplier
            </label>
            <SearchableSelect
              size="sm"
              options={supplierOptions}
              value={supplierIdFilter}
              onChange={(val) => {
                setSupplierIdFilter(val);
                setCurrentPage(1);
              }}
              onSearchChange={setSupplierSearch}
              isLoading={isFetchingSuppliers}
              placeholder="All Suppliers"
              searchPlaceholder="Search supplier in DB..."
              isClearable
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="UnderReview">Under Review</option>
              <option value="Selected">Selected / Awarded</option>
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
              onChange={(e) => {
                setFromDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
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
              onChange={(e) => {
                setToDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded-lg text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-end gap-2">
            <button
              onClick={() => {
                refetch();
                setCurrentPage(1);
              }}
              className="px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded-lg shadow-xs transition"
            >
              Apply
            </button>
            {isFiltered && (
              <button
                onClick={() => {
                  setSupplierIdFilter('');
                  setStatusFilter('');
                  setFromDate('');
                  setToDate('');
                  setCurrentPage(1);
                }}
                className="px-3 py-1.5 bg-slate-100 dark:bg-[#31363c] hover:bg-slate-200 dark:hover:bg-[#383e45] text-slate-700 dark:text-[#ced4da] text-xs font-medium rounded-lg transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="bg-white dark:bg-[#262a2f] rounded-xl border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                <th className="px-2 py-1.5 text-center w-10">SL</th>
                <th className="px-2 py-1.5 text-center w-32">Actions</th>
                <th className="px-2 py-1.5">Date</th>
                <th className="px-2 py-1.5">Quotation No</th>
                <th className="px-2 py-1.5">Supplier</th>
                <th className="px-2 py-1.5">Reference PR</th>
                <th className="px-2 py-1.5">Valid Until</th>
                <th className="px-2 py-1.5 text-center">Items</th>
                <th className="px-2 py-1.5 text-center">Lead Time</th>
                <th className="px-2 py-1.5 text-right">Total Amount (BDT)</th>
                <th className="px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]/50">
              {isLoading || isFetching ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
                      Loading supplier quotations from database...
                    </div>
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-slate-400 dark:text-slate-500">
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
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50 dark:hover:bg-[#31363c]/50 transition-colors border-b border-slate-100 dark:border-[#2a2f34]/50"
                    >
                      <td className="px-2 py-1 text-center text-slate-400 dark:text-slate-500">{sl}</td>
                      <td className="px-2 py-1 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                          {perms.canDetailsView && (
                            <button
                              onClick={() => navigate(`/purchasing/quotations/${row.id}`)}
                              title="View Quotation Details"
                              className="hover:text-[var(--color-primary)] transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canUpdate && (
                            <button
                              onClick={() => navigate(`/purchasing/quotations/${row.id}/edit`)}
                              title="Edit Quotation"
                              className="hover:text-amber-600 dark:hover:text-amber-400 transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canApprove && row.status !== 'Selected' && (
                            <button
                              onClick={() => handleAward(row.id, row.quotationNo)}
                              title="Award & Select Bid"
                              className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                            >
                              <Award className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canApprove && row.status !== 'Rejected' && (
                            <button
                              onClick={() => handleReject(row.id, row.quotationNo)}
                              title="Reject Bid"
                              className="hover:text-rose-600 dark:hover:text-rose-400 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canDelete && (
                            <button
                              onClick={() => handleSoftDelete(row)}
                              title="Delete Quotation (Soft Delete)"
                              className="hover:text-rose-600 dark:hover:text-rose-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canHardDelete && (
                            <button
                              onClick={() => handleHardDelete(row)}
                              title="Permanent Hard Delete"
                              className="text-slate-400 dark:text-slate-600 hover:text-red-700 dark:hover:text-red-500 transition"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canPrint && (
                            <button
                              onClick={() => navigate(`/purchasing/quotations/${row.id}`)}
                              title="Print Quotation Voucher"
                              className="hover:text-slate-800 dark:hover:text-white transition"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{quoteDate}</td>
                      <td
                        className={`px-2 py-1 whitespace-nowrap font-medium font-mono ${
                          perms.canDetailsView
                            ? 'text-[var(--color-primary)] hover:underline cursor-pointer'
                            : 'text-slate-700 dark:text-[#ced4da]'
                        }`}
                        onClick={() => {
                          if (perms.canDetailsView) navigate(`/purchasing/quotations/${row.id}`);
                        }}
                      >
                        {row.quotationNo}
                      </td>
                      <td
                        className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200 max-w-[180px] truncate"
                        title={row.supplierName}
                      >
                        {row.supplierName}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                        {row.requisitionNo || 'PR-DIRECT'}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">{validDate}</td>
                      <td className="px-2 py-1 text-center whitespace-nowrap text-slate-700 dark:text-[#ced4da]">
                        {row.itemsCount || 1} line{row.itemsCount > 1 ? 's' : ''}
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {row.leadTimeDays || 7} days
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                        {Number(row.totalAmount || 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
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
                    Total ({items.length} Quotations):
                  </td>
                  <td className="px-2 py-1.5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    ৳{items.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td></td>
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

      {/* ========================================================================= */}
      {/* SUPPLIER QUOTATION DETAIL MODAL POPUP */}
      {/* ========================================================================= */}
      {viewingQuotationId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white dark:bg-[#262a2f] rounded-xl shadow-2xl border border-slate-200 dark:border-[#2a2f34] max-w-4xl w-full flex flex-col overflow-hidden text-xs text-slate-800 dark:text-[#ced4da]">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226]">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[var(--color-primary)]" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-white">
                  Supplier Quotation Details -{' '}
                  <span className="font-mono text-[var(--color-primary)]">
                    {viewingQuotationDetail?.quotationNo || 'QT-DETAILS'}
                  </span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {perms.canPrint && (
                  <button
                    onClick={() => navigate(`/purchasing/quotations/${viewingQuotationId}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold rounded-lg shadow-xs transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Voucher (Details Page)</span>
                  </button>
                )}
                <button
                  onClick={() => setViewingQuotationId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {isLoadingViewingQuotation ? (
                <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                  Loading supplier quotation details...
                </div>
              ) : viewingQuotationDetail ? (
                <>
                  {/* Info Header */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-[#1f2226] p-3.5 rounded-lg border border-slate-200 dark:border-[#2a2f34]">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                        Quotation No
                      </div>
                      <div className="font-mono font-bold text-[var(--color-primary)]">
                        {viewingQuotationDetail.quotationNo}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                        Quotation Date
                      </div>
                      <div className="font-medium text-slate-800 dark:text-white">
                        {viewingQuotationDetail.quotationDate
                          ? new Date(viewingQuotationDetail.quotationDate).toLocaleDateString('en-GB')
                          : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                        Supplier Name
                      </div>
                      <div className="font-semibold text-slate-800 dark:text-white truncate">
                        {viewingQuotationDetail.supplierName}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">
                        Status
                      </div>
                      {renderStatusBadge(viewingQuotationDetail.status)}
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border border-slate-200 dark:border-[#2a2f34] rounded-lg overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34]">
                          <th className="px-2.5 py-2 text-center w-8">SL</th>
                          <th className="px-2.5 py-2">Item &amp; Description</th>
                          <th className="px-2.5 py-2 text-center">Unit</th>
                          <th className="px-2.5 py-2 text-right">Quantity</th>
                          <th className="px-2.5 py-2 text-right">Unit Price</th>
                          <th className="px-2.5 py-2 text-right">Tax</th>
                          <th className="px-2.5 py-2 text-right">Total Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]/50">
                        {viewingQuotationDetail.items && viewingQuotationDetail.items.length > 0 ? (
                          viewingQuotationDetail.items.map((item: any, idx: number) => (
                            <tr key={item.id || idx} className="hover:bg-slate-50 dark:hover:bg-[#31363c]/50">
                              <td className="px-2.5 py-1.5 text-center text-slate-500 dark:text-slate-400">{idx + 1}</td>
                              <td className="px-2.5 py-1.5 font-medium text-slate-800 dark:text-slate-200">
                                {item.productName || item.itemDescription || 'Quotation Line Item'}
                              </td>
                              <td className="px-2.5 py-1.5 text-center text-slate-600 dark:text-slate-400">
                                {item.unit || item.unitName || 'Pcs'}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-medium text-slate-700 dark:text-slate-300">
                                {item.quantity}
                              </td>
                              <td className="px-2.5 py-1.5 text-right text-slate-700 dark:text-slate-300">
                                {Number(item.unitPrice || 0).toFixed(2)}
                              </td>
                              <td className="px-2.5 py-1.5 text-right text-slate-500 dark:text-slate-400">
                                {Number(item.taxAmount || 0).toFixed(2)}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-bold text-slate-900 dark:text-white">
                                {Number(item.totalPrice || item.quantity * item.unitPrice || 0).toFixed(2)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="px-3 py-4 text-center text-slate-400 dark:text-slate-500">
                              No line items available.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Financial Summary */}
                  <div className="flex justify-end">
                    <div className="w-72 bg-slate-50 dark:bg-[#1f2226] border border-slate-200 dark:border-[#2a2f34] rounded-lg p-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Subtotal:</span>
                        <span className="font-medium text-slate-800 dark:text-white">
                          {(viewingQuotationDetail.subTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Tax Amount:</span>
                        <span className="font-medium text-slate-800 dark:text-white">
                          {((viewingQuotationDetail as any).taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-900 dark:text-white border-t border-slate-200 dark:border-[#2a2f34] pt-1.5 text-sm">
                        <span>Grand Total:</span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {(viewingQuotationDetail.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                  Quotation details not found.
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226] flex items-center justify-between">
              <button
                onClick={() => setViewingQuotationId(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-200 dark:hover:bg-[#31363c] rounded-lg border border-slate-300 dark:border-[#2a2f34] transition"
              >
                Close
              </button>
              {perms.canPrint && (
                <button
                  onClick={() => navigate(`/purchasing/quotations/${viewingQuotationId}`)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold rounded-lg shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Go to Print Quotation Voucher Details Page</span>
                </button>
              )}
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
            <div className="p-4 bg-slate-50 dark:bg-[#1f2226] border-b border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[var(--color-primary)]" />
                <span className="font-bold text-sm text-slate-800 dark:text-white">
                  Bulk Import Supplier Quotations (Excel / CSV)
                </span>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setSelectedExcelFile(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#1f2226] border border-slate-200 dark:border-[#2a2f34] flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-white">Need the Excel format?</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Columns: QuotationNo, SupplierName, ProductCodeOrName, Quantity, UnitPrice, LeadTimeDays, Notes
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

              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 dark:border-[#383e45] hover:border-[var(--color-primary)] rounded-xl cursor-pointer bg-slate-50/50 dark:bg-[#1f2226]/50 transition">
                <Upload className="w-7 h-7 text-[var(--color-primary)] mb-2" />
                <span className="font-semibold text-slate-700 dark:text-white">
                  {selectedExcelFile ? selectedExcelFile.name : 'Click to select Excel (.xlsx, .xls) or CSV file'}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  {selectedExcelFile
                    ? `${(selectedExcelFile.size / 1024).toFixed(1)} KB ready to upload`
                    : 'Supports .xlsx, .xls, and .csv'}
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

export default SupplierQuotationsListView;
