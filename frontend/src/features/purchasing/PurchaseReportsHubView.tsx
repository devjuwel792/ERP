import React, { useEffect, useMemo, useState } from 'react';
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
  BarChart3,
  TrendingUp,
  Users,
  ClipboardList,
  Wallet,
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
  {
    id: 'supplier',
    title: '5. Supplier Reports (12)',
    items: [
      { key: 'sup-list', label: 'Supplier List', phase: 3 },
      { key: 'sup-purchase-history', label: 'Supplier Purchase History', phase: 3 },
      { key: 'sup-purchase-summary', label: 'Supplier-wise Purchase Summary', phase: 3 },
      { key: 'sup-outstanding', label: 'Supplier Outstanding', phase: 3 },
      { key: 'sup-payment-history', label: 'Supplier Payment History', phase: 3 },
      { key: 'sup-ledger', label: 'Supplier Ledger', phase: 3 },
      { key: 'sup-performance', label: 'Supplier Performance', phase: 3 },
      { key: 'sup-delivery-performance', label: 'Delivery Performance', phase: 3 },
      { key: 'sup-price-comparison', label: 'Price Comparison', phase: 3 },
      { key: 'sup-rating', label: 'Supplier Rating', phase: 3 },
      { key: 'sup-inactive', label: 'Inactive Suppliers', phase: 3 },
      { key: 'sup-return', label: 'Supplier Return Report', phase: 3 },
    ],
  },
  {
    id: 'invoice',
    title: '6. Purchase Invoice (12)',
    items: [
      { key: 'inv-register', label: 'Purchase Invoice Register', phase: 3 },
      { key: 'inv-paid', label: 'Paid Invoice Report', phase: 3 },
      { key: 'inv-unpaid', label: 'Unpaid Invoice Report', phase: 3 },
      { key: 'inv-partial', label: 'Partial Paid Invoice', phase: 3 },
      { key: 'inv-overdue', label: 'Overdue Invoice Report', phase: 3 },
      { key: 'inv-aging', label: 'Invoice Aging Report', phase: 3 },
      { key: 'inv-tax', label: 'Invoice-wise Tax', phase: 3 },
      { key: 'inv-discount', label: 'Invoice Discount', phase: 3 },
      { key: 'inv-vs-po', label: 'Invoice vs PO Report', phase: 3 },
      { key: 'inv-vs-grn', label: 'Invoice vs GRN Report', phase: 3 },
      { key: 'inv-duplicate', label: 'Duplicate Invoice Report', phase: 3 },
      { key: 'inv-cancelled', label: 'Invoice Cancellation', phase: 3 },
    ],
  },
  {
    id: 'payment',
    title: '7. Purchase Payment (14)',
    items: [
      { key: 'pay-register', label: 'Payment Register', phase: 3 },
      { key: 'pay-daily', label: 'Daily Payment Report', phase: 3 },
      { key: 'pay-monthly', label: 'Monthly Payment Report', phase: 3 },
      { key: 'pay-supplier-wise', label: 'Supplier-wise Payment', phase: 3 },
      { key: 'pay-cash', label: 'Cash Purchase Payment', phase: 3 },
      { key: 'pay-bank', label: 'Bank Purchase Payment', phase: 3 },
      { key: 'pay-mfs', label: 'Mobile Banking Payment', phase: 3 },
      { key: 'pay-advance', label: 'Advance Payment Report', phase: 3 },
      { key: 'pay-due', label: 'Payment Due Report', phase: 3 },
      { key: 'pay-allocation', label: 'Payment Allocation', phase: 3 },
      { key: 'pay-voucher', label: 'Payment Voucher Report', phase: 3 },
      { key: 'pay-cancelled', label: 'Payment Cancellation', phase: 3 },
      { key: 'pay-refund-received', label: 'Refund Received Report', phase: 3 },
      { key: 'pay-unallocated', label: 'Unallocated Payment', phase: 3 },
    ],
  },
  {
    id: 'return',
    title: '8. Purchase Return (10)',
    items: [
      { key: 'ret-register', label: 'Purchase Return Register', phase: 3 },
      { key: 'ret-daily', label: 'Daily Purchase Return', phase: 3 },
      { key: 'ret-supplier-wise', label: 'Supplier-wise Return', phase: 3 },
      { key: 'ret-item-wise', label: 'Item-wise Return', phase: 3 },
      { key: 'ret-damaged', label: 'Damaged Item Return', phase: 3 },
      { key: 'ret-expired', label: 'Expired Item Return', phase: 3 },
      { key: 'ret-approval', label: 'Return Approval Report', phase: 3 },
      { key: 'ret-settlement', label: 'Return Settlement Report', phase: 3 },
      { key: 'ret-credit-note', label: 'Return Credit Note', phase: 3 },
      { key: 'ret-vs-purchase', label: 'Purchase vs Return', phase: 3 },
    ],
  },
  {
    id: 'analysis',
    title: '9. Purchase Analysis (12)',
    items: [
      { key: 'ana-item-wise', label: 'Item-wise Purchase Analysis', phase: 4 },
      { key: 'ana-category-wise', label: 'Category-wise Analysis', phase: 4 },
      { key: 'ana-brand-wise', label: 'Brand-wise Analysis', phase: 4 },
      { key: 'ana-highest-item', label: 'Highest Purchase Item', phase: 4 },
      { key: 'ana-lowest-item', label: 'Lowest Purchase Item', phase: 4 },
      { key: 'ana-price-trend', label: 'Purchase Price Trend', phase: 4 },
      { key: 'ana-last-price', label: 'Last Purchase Price', phase: 4 },
      { key: 'ana-avg-price', label: 'Average Purchase Price', phase: 4 },
      { key: 'ana-cost', label: 'Purchase Cost Analysis', phase: 4 },
      { key: 'ana-discount', label: 'Purchase Discount Analysis', phase: 4 },
      { key: 'ana-tax', label: 'Purchase Tax Analysis', phase: 4 },
      { key: 'ana-frequency', label: 'Purchase Frequency Report', phase: 4 },
    ],
  },
  {
    id: 'inventory',
    title: '10. Inventory & Purchase (12)',
    items: [
      { key: 'stk-purchase-in', label: 'Purchase Stock In Report', phase: 4 },
      { key: 'stk-movement', label: 'Purchase Stock Movement', phase: 4 },
      { key: 'stk-received-vs-purchased', label: 'Received vs Purchased', phase: 4 },
      { key: 'stk-item-history', label: 'Item Purchase History', phase: 4 },
      { key: 'stk-warehouse', label: 'Warehouse-wise Stock', phase: 4 },
      { key: 'stk-branch', label: 'Branch-wise Stock', phase: 4 },
      { key: 'stk-low-stock', label: 'Low Stock Suggestion', phase: 4 },
      { key: 'stk-reorder', label: 'Reorder Level Report', phase: 4 },
      { key: 'stk-valuation', label: 'Stock Valuation Report', phase: 4 },
      { key: 'stk-non-moving', label: 'Non-moving Purchase Items', phase: 4 },
      { key: 'stk-fast-moving', label: 'Fast-moving Purchase Items', phase: 4 },
      { key: 'stk-expiry', label: 'Expiry-wise Purchase Report', phase: 4 },
    ],
  },
  {
    id: 'expense',
    title: '11. Purchase Expenses (8)',
    items: [
      { key: 'exp-register', label: 'Purchase Expense Register', phase: 4 },
      { key: 'exp-transport', label: 'Transportation Cost Report', phase: 4 },
      { key: 'exp-loading', label: 'Loading & Unloading Report', phase: 4 },
      { key: 'exp-customs', label: 'Customs Duty Report', phase: 4 },
      { key: 'exp-insurance', label: 'Insurance Cost Report', phase: 4 },
      { key: 'exp-other', label: 'Other Purchase Charges', phase: 4 },
      { key: 'exp-landed-cost', label: 'Landed Cost Report', phase: 4 },
      { key: 'exp-allocation', label: 'Expense Allocation Report', phase: 4 },
    ],
  },
  {
    id: 'tax',
    title: '12. Tax & Compliance (8)',
    items: [
      { key: 'tax-vat', label: 'Purchase VAT Report', phase: 4 },
      { key: 'tax-purchase', label: 'Purchase Tax Report', phase: 4 },
      { key: 'tax-vat-deduction', label: 'VAT Deduction Report', phase: 4 },
      { key: 'tax-deduction', label: 'Tax Deduction Report', phase: 4 },
      { key: 'tax-vat-challan', label: 'VAT Challan Report', phase: 4 },
      { key: 'tax-mushak', label: 'Mushak-related Purchase', phase: 4 },
      { key: 'tax-exemption', label: 'Tax Exemption Report', phase: 4 },
      { key: 'tax-summary', label: 'Tax-wise Purchase Summary', phase: 4 },
    ],
  },
  {
    id: 'audit',
    title: '13. Audit & Control (10)',
    items: [
      { key: 'aud-activity-log', label: 'Purchase Activity Log', phase: 5 },
      { key: 'aud-edit-history', label: 'Purchase Edit History', phase: 5 },
      { key: 'aud-delete-history', label: 'Purchase Delete History', phase: 5 },
      { key: 'aud-approval-log', label: 'Purchase Approval Log', phase: 5 },
      { key: 'aud-price-change', label: 'Purchase Price Change Log', phase: 5 },
      { key: 'aud-unauthorized', label: 'Unauthorized Purchase', phase: 5 },
      { key: 'aud-duplicate', label: 'Duplicate Purchase Report', phase: 5 },
      { key: 'aud-policy-violation', label: 'Policy Violation Report', phase: 5 },
      { key: 'aud-cancellation', label: 'Cancellation History', phase: 5 },
      { key: 'aud-user-wise', label: 'User-wise Purchase Report', phase: 5 },
    ],
  },
  {
    id: 'rfq-cs',
    title: '14. RFQ & CS Savings (6)',
    items: [
      { key: 'cs-savings-award', label: 'CS Savings & Award Report', phase: 6 },
      { key: 'rfq-comparison', label: 'RFQ Comparison Report', phase: 6 },
      { key: 'rfq-quotation-analysis', label: 'Supplier Quotation Analysis', phase: 6 },
      { key: 'rfq-bid-evaluation', label: 'Bid Evaluation Report', phase: 6 },
      { key: 'rfq-cycle-time', label: 'Procurement Cycle Time', phase: 6 },
      { key: 'rfq-lead-time', label: 'Supplier Lead Time Report', phase: 6 },
    ],
  },
  {
    id: 'warranty-serial',
    title: '15. Warranty & Serial (4)',
    items: [
      { key: 'war-serial-registry', label: 'Warranty & Serial Registry', phase: 6 },
      { key: 'war-claim-history', label: 'Warranty Claim History', phase: 6 },
      { key: 'war-expiry-alert', label: 'Warranty Expiry Alert', phase: 6 },
      { key: 'war-serial-movement', label: 'Serial-wise Movement', phase: 6 },
    ],
  },
  {
    id: 'budget-contract',
    title: '16. Budget & Contract (4)',
    items: [
      { key: 'bud-vs-actual', label: 'Purchase Budget vs Actual', phase: 6 },
      { key: 'bud-contract-purchase', label: 'Contract Purchase Report', phase: 6 },
      { key: 'bud-blanket-po', label: 'Blanket PO Utilization', phase: 6 },
      { key: 'bud-price-variance', label: 'Purchase Price Variance', phase: 6 },
    ],
  },
  {
    id: 'special-control',
    title: '17. Special Control (10)',
    items: [
      { key: 'ctrl-three-way-match', label: 'Three-Way Matching Report', phase: 6 },
      { key: 'ctrl-duplicate-payment', label: 'Duplicate Payment Detection', phase: 6 },
      { key: 'ctrl-maverick-purchase', label: 'Maverick Purchase Report', phase: 6 },
      { key: 'ctrl-supplier-concentration', label: 'Supplier Concentration', phase: 6 },
      { key: 'ctrl-purchase-commitment', label: 'Purchase Commitment Report', phase: 6 },
      { key: 'ctrl-unmatched-grn', label: 'Unmatched GRN Report', phase: 6 },
      { key: 'ctrl-unbilled-receipt', label: 'Unbilled Receipt Report', phase: 6 },
      { key: 'ctrl-return-recovery', label: 'Return Recovery Report', phase: 6 },
      { key: 'ctrl-price-change-alert', label: 'Supplier Price Change Alert', phase: 6 },
      { key: 'ctrl-approval-bottleneck', label: 'Approval Bottleneck Report', phase: 6 },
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
  const [dashboardData, setDashboardData] = useState<any>(null);

  useEffect(() => {
    if (activeKey !== 'overview-dashboard') return;
    const token = localStorage.getItem('erp_access_token') || '';
    fetch('/api/v1/purchasing/reports/dashboard', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success) setDashboardData(res.data);
      })
      .catch(() => {});
  }, [activeKey]);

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
            Purchase Reports (166)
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

          {activeKey === 'cs-savings-award' && (
            <SearchableSelect
              label="Savings Benchmark"
              size="sm"
              value={status === 'approved_estimate' ? 'approved_estimate' : 'highest_quote'}
              onChange={(val) => setStatus(val || 'highest_quote')}
              options={[
                { value: 'highest_quote', label: 'Highest Quoted Price' },
                { value: 'approved_estimate', label: 'Approved PR Estimate' },
              ]}
            />
          )}
        </div>

        {/* Section 14: Purchase Dashboard KPIs & 8 Charts */}
        {activeKey === 'overview-dashboard' && dashboardData && (
          <div className="space-y-3">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Total Purchase</div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    ৳ {Number(dashboardData.kpi?.TotalPurchase ?? dashboardData.kpi?.totalPurchase ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Outstanding</div>
                  <div className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                    ৳ {Number(dashboardData.kpi?.Outstanding ?? dashboardData.kpi?.outstanding ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-600 flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Total Suppliers</div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {Number(dashboardData.kpi?.TotalSuppliers ?? dashboardData.kpi?.totalSuppliers ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">Pending Purchase Orders</div>
                  <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    {Number(dashboardData.kpi?.PendingPurchaseOrders ?? dashboardData.kpi?.pendingPurchaseOrders ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center">
                  <ClipboardList className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* 8 Interactive Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { title: '1. Monthly Purchase Trend', rows: dashboardData.charts?.monthlyTrend || [], color: 'bg-blue-500' },
                { title: '2. Category-wise Purchase', rows: dashboardData.charts?.categoryWise || [], color: 'bg-indigo-500' },
                { title: '3. Supplier-wise Purchase', rows: dashboardData.charts?.supplierWise || [], color: 'bg-emerald-500' },
                { title: '4. Purchase vs Purchase Return', rows: dashboardData.charts?.purchaseVsReturn || [], color: 'bg-amber-500' },
                { title: '5. Paid vs Unpaid Purchase', rows: dashboardData.charts?.paidVsUnpaid || [], color: 'bg-teal-500' },
                { title: '6. Top 10 Purchased Items', rows: dashboardData.charts?.top10Items || [], color: 'bg-purple-500' },
                { title: '7. Branch-wise Purchase Comparison', rows: dashboardData.charts?.branchWise || [], color: 'bg-cyan-500' },
                { title: '8. Purchase Expense Breakdown', rows: dashboardData.charts?.expenseBreakdown || [], color: 'bg-rose-500' },
              ].map((chart) => {
                const maxVal = Math.max(1, ...chart.rows.map((r: any) => Number(r.value || 0)));
                return (
                  <div key={chart.title} className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 mb-2.5">
                      <BarChart3 className="w-4 h-4 text-slate-400" />
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">{chart.title}</h3>
                    </div>
                    {chart.rows.length === 0 ? (
                      <div className="text-xs text-slate-400 py-6 text-center">No data available</div>
                    ) : (
                      <div className="space-y-2">
                        {chart.rows.map((item: any, idx: number) => {
                          const val = Number(item.value || 0);
                          const pct = Math.min(100, Math.max(2, (val / maxVal) * 100));
                          return (
                            <div key={`${item.label}-${idx}`} className="text-[11px]">
                              <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-0.5">
                                <span className="truncate max-w-[60%] font-medium">{item.label || 'N/A'}</span>
                                <span className="font-mono font-semibold">৳ {val.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${chart.color}`} style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
