import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Columns3,
  Bookmark,
  RefreshCw,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useGetPurchaseReportQuery,
  useGetSuppliersQuery,
} from './purchasingApi';
import {
  useGetBranchesQuery,
  useGetWarehousesQuery,
} from '../organization/organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useModulePermission } from '../security/useModulePermission';
import { useToast } from '../../context/ToastContext';

interface ReportNavItem {
  key: string;
  label: string;
  phase: number;
}

interface ReportGroup {
  id: string;
  title: string;
  items: ReportNavItem[];
}

export const PURCHASE_REPORT_CATALOG: ReportGroup[] = [
  {
    id: 'overview',
    title: '1. Purchase Overview',
    items: [
      { key: 'overview-dashboard', label: 'Purchase Dashboard', phase: 1 },
      { key: 'overview-summary', label: 'Purchase Summary Report', phase: 1 },
      { key: 'overview-daily', label: 'Daily Purchase Report', phase: 1 },
      { key: 'overview-weekly', label: 'Weekly Purchase Report', phase: 1 },
      { key: 'overview-monthly', label: 'Monthly Purchase Report', phase: 1 },
      { key: 'overview-yearly', label: 'Yearly Purchase Report', phase: 1 },
      { key: 'overview-comparison', label: 'Purchase Comparison Report', phase: 1 },
      { key: 'overview-trend', label: 'Purchase Trend Report', phase: 1 },
      { key: 'overview-by-branch', label: 'Purchase by Branch', phase: 1 },
      { key: 'overview-by-department', label: 'Purchase by Department', phase: 1 },
    ],
  },
  {
    id: 'requisition',
    title: '2. Requisition (PR) Reports',
    items: [
      { key: 'pr-register', label: 'Requisition Register', phase: 2 },
      { key: 'pr-pending', label: 'Pending Requisition', phase: 2 },
      { key: 'pr-approved', label: 'Approved Requisition', phase: 2 },
      { key: 'pr-rejected', label: 'Rejected Requisition', phase: 2 },
      { key: 'pr-status', label: 'Requisition Status', phase: 2 },
      { key: 'pr-item-wise', label: 'Requisition Item-wise', phase: 2 },
      { key: 'pr-department-wise', label: 'Department-wise Requisition', phase: 2 },
      { key: 'pr-aging', label: 'Requisition Aging', phase: 2 },
      { key: 'pr-vs-purchase', label: 'Requisition vs Purchase', phase: 2 },
      { key: 'pr-approval-history', label: 'Requisition Approval History', phase: 2 },
    ],
  },
  {
    id: 'po',
    title: '3. Purchase Order (PO) Reports',
    items: [
      { key: 'po-register', label: 'Purchase Order Register', phase: 2 },
      { key: 'po-open', label: 'Open PO Report', phase: 2 },
      { key: 'po-closed', label: 'Closed PO Report', phase: 2 },
      { key: 'po-pending', label: 'Pending PO Report', phase: 2 },
      { key: 'po-cancelled', label: 'Cancelled PO Report', phase: 2 },
      { key: 'po-overdue', label: 'Overdue PO Report', phase: 2 },
      { key: 'po-item-wise', label: 'PO Item-wise Report', phase: 2 },
      { key: 'po-supplier-wise', label: 'Supplier-wise PO Report', phase: 2 },
      { key: 'po-delivery-status', label: 'PO Delivery Status', phase: 2 },
      { key: 'po-vs-grn', label: 'PO vs GRN Report', phase: 2 },
      { key: 'po-amendment-history', label: 'PO Amendment History', phase: 2 },
      { key: 'po-approval-history', label: 'PO Approval History', phase: 2 },
    ],
  },
  {
    id: 'grn',
    title: '4. Goods Receiving (GRN)',
    items: [
      { key: 'grn-register', label: 'GRN Register', phase: 2 },
      { key: 'grn-daily', label: 'Daily GRN Report', phase: 2 },
      { key: 'grn-pending', label: 'Pending GRN Report', phase: 2 },
      { key: 'grn-item-wise', label: 'Item-wise Receiving', phase: 2 },
      { key: 'grn-supplier-wise', label: 'Supplier-wise Receiving', phase: 2 },
      { key: 'grn-partial', label: 'Partial Receiving', phase: 2 },
      { key: 'grn-excess', label: 'Excess Receiving', phase: 2 },
      { key: 'grn-short', label: 'Short Receiving', phase: 2 },
      { key: 'grn-damaged', label: 'Damaged Goods Report', phase: 2 },
      { key: 'grn-rejected', label: 'Rejected Goods Report', phase: 2 },
      { key: 'grn-po-variance', label: 'PO vs GRN Variance', phase: 2 },
      { key: 'grn-warehouse-receiving', label: 'Warehouse Receiving', phase: 2 },
    ],
  },
];

export function PurchaseReportsHubView() {
  const { reportKey: routeKey } = useParams<{ reportKey?: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.Invoices');

  const activeKey = routeKey || 'overview-summary';

  // Common Filters (Section 16)
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [branchId, setBranchId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [status, setStatus] = useState('all');
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>({});
  const [showColMenu, setShowColMenu] = useState(false);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const { data: branches = [] } = useGetBranchesQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();

  const { data: report, isLoading, isFetching, refetch } = useGetPurchaseReportQuery({
    reportKey: activeKey,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    branchId: branchId || undefined,
    warehouseId: warehouseId || undefined,
    supplierId: supplierId || undefined,
    status: status !== 'all' ? status : undefined,
    search: search || undefined,
  });

  const visibleColumns = useMemo(
    () => (report?.columns || []).filter((c) => !hiddenCols[c.key]),
    [report, hiddenCols]
  );

  const sortedRows = useMemo(() => {
    const rows = [...(report?.rows || [])];
    if (!sortCol) return rows;
    return rows.sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [report, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const pagedRows = sortedRows.slice((page - 1) * pageSize, page * pageSize);

  const handleSort = (colKey: string) => {
    if (sortCol === colKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colKey);
      setSortDir('asc');
    }
  };

  const handleBackendExport = async (format: 'xlsx' | 'csv') => {
    try {
      const token = localStorage.getItem('erp_access_token') || '';
      const qs = new URLSearchParams({ format });
      if (fromDate) qs.set('fromDate', fromDate);
      if (toDate) qs.set('toDate', toDate);
      if (branchId) qs.set('branchId', branchId);
      if (warehouseId) qs.set('warehouseId', warehouseId);
      if (supplierId) qs.set('supplierId', supplierId);
      if (status !== 'all') qs.set('status', status);
      if (search) qs.set('search', search);

      const resp = await fetch(`/api/v1/purchasing/reports/${activeKey}/export?${qs.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) throw new Error('Export failed');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeKey}_${new Date().toISOString().slice(0, 10)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}.`);
    }
  };

  const handleSaveView = () => {
    const payload = { fromDate, toDate, branchId, warehouseId, supplierId, status, search };
    localStorage.setItem(`erp_report_view_${activeKey}`, JSON.stringify(payload));
    toast.success('Filter view saved!');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-3 min-h-[calc(100vh-120px)]">
      {/* Left Report Menu Sidebar (Section 15) */}
      <aside className="w-full lg:w-64 shrink-0 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-3 h-fit max-h-[calc(100vh-120px)] overflow-y-auto print:hidden">
        <div className="flex items-center gap-2 px-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <FileSpreadsheet className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-white">
            Purchase Reports (44)
          </span>
        </div>

        {PURCHASE_REPORT_CATALOG.map((grp) => (
          <div key={grp.id} className="space-y-1">
            <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {grp.title}
            </div>
            <div className="space-y-0.5">
              {grp.items.map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    setPage(1);
                    setSortCol(null);
                    setHiddenCols({});
                    navigate(`/purchasing/reports/${item.key}`);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                    activeKey === item.key
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      {/* Main Report Viewer */}
      <div className="flex-1 min-w-0 space-y-2.5">
        {/* Top Bar */}
        <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-blue-600 uppercase">{report?.category || 'Purchase Reports'}</div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {report?.title || 'Loading Report...'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <div className="relative">
              <button
                onClick={() => setShowColMenu((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Columns3 className="w-3.5 h-3.5" />
                Columns
              </button>
              {showColMenu && report && (
                <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-2 z-30 space-y-1">
                  {report.columns.map((c) => (
                    <label key={c.key} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!hiddenCols[c.key]}
                        onChange={(e) => setHiddenCols((prev) => ({ ...prev, [c.key]: !e.target.checked }))}
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleSaveView}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Save View
            </button>

            {perms.canExport && (
              <>
                <button
                  onClick={() => handleBackendExport('xlsx')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Excel
                </button>
                <button
                  onClick={() => handleBackendExport('csv')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
                >
                  CSV
                </button>
              </>
            )}

            {perms.canPrint && (
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            )}
          </div>
        </div>

        {/* Common Filter Bar */}
        <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 items-end text-xs print:hidden">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-0.5">Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Code, supplier, item..."
                className="w-full pl-8 pr-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>

          <SearchableSelect
            label="Supplier"
            size="sm"
            isClearable
            placeholder="All Suppliers"
            value={supplierId}
            onChange={(val) => setSupplierId(val || '')}
            options={suppliers.map((s: any) => ({ value: s.id, label: s.name, sublabel: s.code }))}
          />

          <SearchableSelect
            label="Branch"
            size="sm"
            isClearable
            placeholder="All Branches"
            value={branchId}
            onChange={(val) => setBranchId(val || '')}
            options={branches.map((b: any) => ({ value: b.id, label: b.name, sublabel: b.code }))}
          />

          <SearchableSelect
            label="Warehouse"
            size="sm"
            isClearable
            placeholder="All Warehouses"
            value={warehouseId}
            onChange={(val) => setWarehouseId(val || '')}
            options={warehouses.map((w: any) => ({ value: w.id, label: w.name }))}
          />

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-0.5">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-0.5">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
        </div>

        {/* Report Table */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                  <th className="px-3 py-2 w-10 text-center">SL</th>
                  {visibleColumns.map((col) => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`px-3 py-2 cursor-pointer select-none hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {isLoading ? (
                  <tr>
                    <td colSpan={visibleColumns.length + 1} className="p-8 text-center text-slate-400">
                      Loading report data...
                    </td>
                  </tr>
                ) : pagedRows.length === 0 ? (
                  <tr>
                    <td colSpan={visibleColumns.length + 1} className="p-8 text-center text-slate-400">
                      No records found for this report.
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-1.5 text-center text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                      {visibleColumns.map((col) => {
                        const val = row[col.key];
                        const formatted =
                          col.format === 'currency'
                            ? `৳${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : col.format === 'number'
                            ? Number(val || 0).toLocaleString()
                            : val ?? '-';
                        return (
                          <td
                            key={col.key}
                            className={`px-3 py-1.5 whitespace-nowrap ${
                              col.align === 'right' ? 'text-right font-mono' : 'text-left'
                            }`}
                          >
                            {formatted}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
              {sortedRows.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-t-2 border-slate-200 dark:border-slate-700 font-bold text-xs">
                    <td className="px-3 py-2 text-center">Σ</td>
                    {visibleColumns.map((col, idx) => {
                      if (idx === 0) return <td key={col.key} className="px-3 py-2">Total ({sortedRows.length} rows)</td>;
                      if (col.format === 'currency' || col.format === 'number') {
                        const sum = sortedRows.reduce((s, r) => s + (Number(r[col.key]) || 0), 0);
                        return (
                          <td key={col.key} className="px-3 py-2 text-right font-mono text-emerald-700 dark:text-emerald-400">
                            {col.format === 'currency'
                              ? `৳${sum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                              : sum.toLocaleString()}
                          </td>
                        );
                      }
                      return <td key={col.key} />;
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 print:hidden">
            <div className="flex items-center gap-2">
              <span>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 bg-white dark:bg-slate-900"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span>Page {page} of {totalPages}</span>
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1 border rounded disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 border rounded disabled:opacity-30"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PurchaseReportsHubView;
