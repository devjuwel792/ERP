import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  GitCompareArrows,
  ArrowLeft,
  Search,
  Eye,
  CheckCircle2,
  Calendar,
  Building2,
  Package,
  Users,
  Award,
  DollarSign,
  ShoppingCart,
  Save,
  Check,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Info,
  Clock,
  TrendingDown,
  Sparkles,
  FileCheck2,
  Trash2,
} from 'lucide-react';
import {
  useGetAdvanceComparativeStatementsQuery,
  useGetAdvanceCsMatrixQuery,
  useSaveAdvanceCsMutation,
  useCreatePoFromCsMutation,
  useApproveComparativeStatementMutation,
  useRejectComparativeStatementMutation,
  useDeleteComparativeStatementMutation,
  type AdvanceCsListItem,
  type AdvanceCsMatrix,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';

export function AdvanceComparativeStatementView() {
  const { rfqId: routeRfqId } = useParams<{ rfqId?: string }>();
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.ComparativeStatement');
  const [search, setSearch] = useState('');
  const [officeFilter, setOfficeFilter] = useState('all');
  const [rfqStatusFilter, setRfqStatusFilter] = useState('all');
  const [csStatusFilter, setCsStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Selected RFQ for side-by-side Matrix View
  const [selectedRfqId, setSelectedRfqId] = useState<string | null>(routeRfqId || null);

  useEffect(() => {
    setSelectedRfqId(routeRfqId || null);
  }, [routeRfqId]);

  // Queries
  const { data: statements = [], isLoading, refetch: refetchList } = useGetAdvanceComparativeStatementsQuery({
    search: search || undefined,
    office: officeFilter !== 'all' ? officeFilter : undefined,
    rfqStatus: rfqStatusFilter !== 'all' ? rfqStatusFilter : undefined,
    csStatus: csStatusFilter !== 'all' ? csStatusFilter : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  return (
    <div className="space-y-6">
      {selectedRfqId ? (
        <MatrixDetailView
          rfqId={selectedRfqId}
          onBack={() => {
            setSelectedRfqId(null);
            if (routeRfqId) {
              navigate('/purchasing/advance-comparative-statement');
            }
            refetchList();
          }}
        />
      ) : (
        <StatementsListView
          statements={statements}
          isLoading={isLoading}
          search={search}
          setSearch={setSearch}
          officeFilter={officeFilter}
          setOfficeFilter={setOfficeFilter}
          rfqStatusFilter={rfqStatusFilter}
          setRfqStatusFilter={setRfqStatusFilter}
          csStatusFilter={csStatusFilter}
          setCsStatusFilter={setCsStatusFilter}
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          onSelectRfq={(id) => setSelectedRfqId(id)}
        />
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// 1. STATEMENTS LIST VIEW (Matching Screenshot 1)
// ----------------------------------------------------------------------
interface ListViewProps {
  statements: AdvanceCsListItem[];
  isLoading: boolean;
  search: string;
  setSearch: (v: string) => void;
  officeFilter: string;
  setOfficeFilter: (v: string) => void;
  rfqStatusFilter: string;
  setRfqStatusFilter: (v: string) => void;
  csStatusFilter: string;
  setCsStatusFilter: (v: string) => void;
  fromDate: string;
  setFromDate: (v: string) => void;
  toDate: string;
  setToDate: (v: string) => void;
  onSelectRfq: (rfqId: string) => void;
}

function StatementsListView({
  statements,
  isLoading,
  search,
  setSearch,
  officeFilter,
  setOfficeFilter,
  rfqStatusFilter,
  setRfqStatusFilter,
  csStatusFilter,
  setCsStatusFilter,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  onSelectRfq,
}: ListViewProps) {
  const perms = useModulePermission('Purchasing.ComparativeStatement');
  const { data: branches = [] } = useGetBranchesQuery();
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'CLOSED'>('ALL');
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [currentPage, setCurrentPage] = useState(1);

  // Tab filtering
  const filteredByTab = useMemo(() => {
    return statements.filter((st) => {
      if (activeTab === 'PENDING') return st.csStatus?.toLowerCase().includes('pending') || st.csStatus?.toLowerCase().includes('review');
      if (activeTab === 'APPROVED') return st.csStatus === 'Approved';
      if (activeTab === 'CLOSED') return st.rfqStatus === 'Closed' || st.csStatus === 'Closed';
      return true;
    });
  }, [statements, activeTab]);

  const totalRows = filteredByTab.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endRow = Math.min(currentPage * rowsPerPage, totalRows);
  const paginatedStatements = filteredByTab.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Office,RFQ No,RFQ Date,Expected Date,Quotations,Items,RFQ Status,CS Status,Review Comment']
        .concat(
          filteredByTab.map((st, idx) =>
            [
              idx + 1,
              st.office || 'MGM Head Office',
              st.rfqCode,
              st.rfqDate?.split('T')[0] || '',
              st.expectedReceiveDate?.split('T')[0] || '',
              st.quotationsCount,
              st.itemsCount,
              st.rfqStatus,
              st.csStatus,
              `"${st.reviewComment || '-'}"`,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Advance_Comparative_Statements_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-2.5 sm:p-3 space-y-2 font-sans">
      {/* Top Action Bar Matching Managerium Standard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
          <span>Advance Comparative Statement (ACS)</span>
        </h1>
        <div className="flex items-center gap-2">
          {/* Search box with internal icon */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search RFQ / Remarks...."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded shadow-xs focus:outline-hidden focus:border-blue-500"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0070ba] hover:bg-[#005ea6] rounded shadow-xs transition cursor-pointer"
            >
              <span>Excel</span>
            </button>
          )}

          {/* Primary Action Button */}
          {perms.canDetailsView && statements.length > 0 && (
            <button
              onClick={() => onSelectRfq(statements[0].rfqId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition cursor-pointer"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              <span>+ Open Matrix Analysis</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Underlined Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-600">
        <button
          onClick={() => {
            setActiveTab('ALL');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'ALL'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ALL CS
        </button>
        <button
          onClick={() => {
            setActiveTab('PENDING');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'PENDING'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          PENDING EVALUATION
        </button>
        <button
          onClick={() => {
            setActiveTab('APPROVED');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'APPROVED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          APPROVED CS
        </button>
        <button
          onClick={() => {
            setActiveTab('CLOSED');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'CLOSED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          CLOSED
        </button>
      </div>

      {/* Filter Card */}
      <div className="bg-white p-2 rounded border border-slate-200 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 items-end">
          <div>
            <SearchableSelect
              label="Office"
              size="sm"
              isClearable
              placeholder="All Offices"
              value={officeFilter === 'all' ? '' : officeFilter}
              onChange={(val) => setOfficeFilter(val || 'all')}
              options={branches.map((b: any) => ({
                value: b.name,
                label: b.name,
                sublabel: b.code,
              }))}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">CS Status</label>
            <select
              value={csStatusFilter}
              onChange={(e) => setCsStatusFilter(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="all">All CS Status</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Pending Review">Pending Review</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div>
            <button
              onClick={() => setCurrentPage(1)}
              className="w-full bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold py-1.5 px-4 rounded transition shadow-2xs flex items-center justify-center gap-1 cursor-pointer"
            >
              View
            </button>
          </div>
        </div>
      </div>

      {/* Statements Table with signature light blue header */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none text-xs">
                <th className="py-2.5 px-3 w-12 text-center text-slate-500">SL</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">Office</th>
                <th className="py-2.5 px-3 font-semibold text-slate-700">RFQ No</th>
                <th className="py-2.5 px-3 text-slate-700">RFQ Date</th>
                <th className="py-2.5 px-3 text-slate-700">Expected Rece. Date</th>
                <th className="py-2.5 px-3 text-center text-slate-700">Quotations</th>
                <th className="py-2.5 px-3 text-center text-slate-700">Items</th>
                <th className="py-2.5 px-3 text-center text-slate-700">RFQ Status</th>
                <th className="py-2.5 px-3 text-center text-slate-700">CS Status</th>
                <th className="py-2.5 px-3 text-slate-700">Review Comment</th>
                <th className="py-2.5 px-3 text-center text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    Loading Advance Comparative Statements...
                  </td>
                </tr>
              ) : paginatedStatements.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No comparative statements found.
                  </td>
                </tr>
              ) : (
                paginatedStatements.map((st, idx) => (
                  <tr
                    key={st.rfqId}
                    className="hover:bg-blue-50/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 text-center text-slate-400 font-medium">
                      {startRow + idx}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{st.office}</td>
                    <td className="py-2.5 px-3 font-semibold text-blue-600 font-mono">
                      {st.rfqCode}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {new Date(st.rfqDate).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {new Date(st.expectedReceiveDate).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-purple-700">
                      {st.quotationsCount} Bids
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-700">{st.itemsCount}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {st.rfqStatus}
                      </span>
                    </td>
                    <td className="py-1.5 px-2.5 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${
                          st.csStatus === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : st.csStatus === 'UnderReview' || st.csStatus === 'Under Review'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : st.csStatus === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {st.csStatus}
                      </span>
                      {st.csStatus !== 'Approved' && st.csStatus !== 'Rejected' && (st.totalApprovalSteps || 1) > 1 && (
                        <div className="text-[10px] font-semibold text-indigo-600 mt-0.5">
                          Step {st.currentApprovalStep || 1}/{st.totalApprovalSteps} • {st.currentApproverRole || 'Approver'}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 max-w-xs truncate" title={st.reviewComment}>
                      {st.reviewComment || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        {perms.canDetailsView && (
                          <button
                            onClick={() => onSelectRfq(st.rfqId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded text-xs font-medium transition cursor-pointer shadow-2xs"
                            title="Open Comparison Matrix"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Matrix</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-transparent border border-slate-300 rounded px-1.5 py-0.5 text-xs text-slate-700 focus:outline-hidden"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-4">
            <span>
              {startRow}-{endRow} of {totalRows}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// 2. ADVANCE COMPARATIVE STATEMENT MATRIX VIEW (Matching Screenshot 2 & 3)
// ----------------------------------------------------------------------
interface MatrixDetailViewProps {
  rfqId: string;
  onBack: () => void;
}

function MatrixDetailView({ rfqId, onBack }: MatrixDetailViewProps) {
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.ComparativeStatement');
  const { data: matrix, isLoading, refetch } = useGetAdvanceCsMatrixQuery(rfqId);
  const [saveAdvanceCs, { isLoading: isSaving }] = useSaveAdvanceCsMutation();
  const [createPo, { isLoading: isCreatingPo }] = useCreatePoFromCsMutation();
  const [approveCs, { isLoading: isApprovingCs }] = useApproveComparativeStatementMutation();
  const [rejectCs, { isLoading: isRejectingCs }] = useRejectComparativeStatementMutation();
  const [deleteCs] = useDeleteComparativeStatementMutation();

  // Local state for interactive matrix inputs & awards
  // key: quotationItemId -> { negotiatedRate, isAwarded }
  const [lineState, setLineState] = useState<
    Record<string, { negotiatedRate: number; isAwarded: boolean }>
  >({});

  const [reviewComment, setReviewComment] = useState('');
  const [visibleSuppliers, setVisibleSuppliers] = useState<string[]>([]);

  // Initialize local state from matrix data
  React.useEffect(() => {
    if (matrix) {
      setReviewComment(matrix.reviewComment || '');
      setVisibleSuppliers(matrix.suppliers.map((s) => s.supplierId));

      const initial: Record<string, { negotiatedRate: number; isAwarded: boolean }> = {};
      matrix.items.forEach((item) => {
        item.bids.forEach((bid) => {
          initial[bid.quotationItemId] = {
            negotiatedRate: bid.negotiatedRate || bid.unitPrice,
            isAwarded: bid.isAwarded || false,
          };
        });
      });
      setLineState(initial);
    }
  }, [matrix]);

  const toggleVendorFilter = (supplierId: string) => {
    setVisibleSuppliers((prev) =>
      prev.includes(supplierId) ? prev.filter((id) => id !== supplierId) : [...prev, supplierId]
    );
  };

  const handleToggleAward = (quotationItemId: string, productId: string) => {
    setLineState((prev) => {
      const current = prev[quotationItemId] || { negotiatedRate: 0, isAwarded: false };
      const newAwarded = !current.isAwarded;

      // If awarded is set to true, ensure other bids for the SAME item are deselected (single winner per item rule)
      const next = { ...prev };
      if (newAwarded && matrix) {
        const row = matrix.items.find((i) => i.productId === productId);
        row?.bids.forEach((b) => {
          if (b.quotationItemId !== quotationItemId && next[b.quotationItemId]) {
            next[b.quotationItemId] = { ...next[b.quotationItemId], isAwarded: false };
          }
        });
      }

      next[quotationItemId] = {
        ...current,
        isAwarded: newAwarded,
      };
      return next;
    });
  };

  const handleRateChange = (quotationItemId: string, rate: number) => {
    setLineState((prev) => ({
      ...prev,
      [quotationItemId]: {
        ...(prev[quotationItemId] || { isAwarded: false }),
        negotiatedRate: rate,
      },
    }));
  };

  const handleSaveStatement = async () => {
    if (!matrix) return;

    const itemsPayload = Object.entries(lineState).map(([qItemId, state]) => {
      // Find quantity from matrix to calculate negotiated total
      let qty = 1;
      for (const item of matrix.items) {
        const b = item.bids.find((b) => b.quotationItemId === qItemId);
        if (b) {
          qty = item.quantity;
          break;
        }
      }
      return {
        quotationItemId: qItemId,
        negotiatedRate: state.negotiatedRate,
        negotiatedTotal: state.negotiatedRate * qty,
        isAwarded: state.isAwarded,
      };
    });

    try {
      await saveAdvanceCs({
        rfqId,
        csStatus: 'Under Review',
        reviewComment,
        items: itemsPayload,
      }).unwrap();
      toast.success('Advance Comparative Statement saved successfully!');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save statement');
    }
  };

  const handleCreatePoForSupplier = async (supplierId: string, supplierName: string) => {
    // Check if supplier has awarded items
    const hasAwarded = Object.entries(lineState).some(([qItemId, state]) => {
      if (!state.isAwarded) return false;
      return matrix?.items.some((i) =>
        i.bids.some((b) => b.quotationItemId === qItemId && b.supplierId === supplierId)
      );
    });

    if (!hasAwarded) {
      toast.warning(`No items have been ticked/awarded to ${supplierName}. Please tick at least one item row.`);
      return;
    }

    const confirmed = await confirm({
      title: 'Generate Purchase Order?',
      message: `Generate Purchase Order directly for ${supplierName} for all awarded items?`,
      recordName: supplierName,
      type: 'success',
      confirmText: 'Generate PO',
      cancelText: 'Cancel',
    });

    if (confirmed) {
      try {
        // Save state first to ensure awards and rates are persisted
        await handleSaveStatement();
        const res = await createPo({ rfqId, supplierId }).unwrap();
        toast.success(res.message || `Purchase Order generated successfully for ${supplierName}!`);
        refetch();
      } catch (err: any) {
        toast.error(err?.data?.message || 'Failed to create Purchase Order');
      }
    }
  };

  if (isLoading || !matrix) {
    return (
      <div className="bg-white dark:bg-slate-900 p-12 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-400">
        Loading Advance Comparative Statement Matrix...
      </div>
    );
  }

  // Filter visible suppliers
  const activeSuppliers = matrix.suppliers.filter((s) => visibleSuppliers.includes(s.supplierId));

  return (
    <div className="space-y-2.5">
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              onClick={onBack}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded">
                  {matrix.rfqCode}
                </span>
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {matrix.csStatus}
                </span>
                {(matrix.csStatus === 'Pending' || matrix.csStatus === 'UnderReview' || matrix.csStatus === 'Under Review') && (matrix.totalApprovalSteps || 1) > 1 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                    Step {matrix.currentApprovalStep || 1}/{matrix.totalApprovalSteps} • {matrix.currentApproverRole || 'Approver'}
                  </span>
                )}
              </div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                Advance Comparative Statement Matrix
              </h1>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {perms.canApprove && matrix.csId && (matrix.csStatus === 'Pending' || matrix.csStatus === 'UnderReview' || matrix.csStatus === 'Under Review') && (
              <>
                <button
                  onClick={async () => {
                    try {
                      const res = await approveCs(matrix.csId!).unwrap();
                      toast.success(res?.message || 'Comparative Statement approved.');
                      refetch();
                    } catch (err: any) {
                      toast.error(err?.data?.message || 'Failed to approve CS');
                    }
                  }}
                  disabled={isApprovingCs}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {(matrix.totalApprovalSteps || 1) > 1
                    ? `Approve Step ${matrix.currentApprovalStep || 1}/${matrix.totalApprovalSteps}`
                    : 'Approve CS'}
                </button>
                <button
                  onClick={async () => {
                    try {
                      await rejectCs({ id: matrix.csId!, reason: reviewComment || 'Rejected during review' }).unwrap();
                      toast.success('Comparative Statement rejected.');
                      refetch();
                    } catch (err: any) {
                      toast.error(err?.data?.message || 'Failed to reject CS');
                    }
                  }}
                  disabled={isRejectingCs}
                  className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  Reject
                </button>
              </>
            )}
            {perms.canUpdate && (
              <button
                onClick={handleSaveStatement}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save Statement'}
              </button>
            )}
            {perms.canDelete && matrix.csId && (
              <button
                onClick={async () => {
                  const ok = await confirm({
                    title: 'Delete Comparative Statement?',
                    message: `Soft-delete CS for ${matrix.rfqCode}?`,
                    type: 'danger',
                    confirmText: 'Delete',
                    cancelText: 'Cancel',
                  });
                  if (!ok) return;
                  try {
                    await deleteCs(rfqId).unwrap();
                    toast.success('Comparative Statement deleted.');
                    onBack();
                  } catch (err: any) {
                    toast.error(err?.data?.message || 'Failed to delete CS');
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete CS
              </button>
            )}
          </div>
        </div>

        {/* Quick Header Details Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <span className="text-[11px] text-slate-400 block">RFQ Date</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {new Date(matrix.rfqDate).toLocaleDateString()}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Office</span>
            <span className="font-bold text-slate-900 dark:text-white">{matrix.office}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Requested By</span>
            <span className="font-bold text-slate-900 dark:text-white">{matrix.requestedBy}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Currency</span>
            <span className="font-bold text-purple-600 dark:text-purple-400">{matrix.currency}</span>
          </div>
        </div>

        {/* Review Comment Box */}
        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-0.5">
            Committee Review Comment / Negotiation Justification:
          </label>
          <input
            type="text"
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="e.g. Supplier 1 selected for workstations due to best OEM rate..."
            className="w-full px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Vendor Filter Chips (Matching Screenshot 2 & 3) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2 flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filter Vendors:
        </span>
        {matrix.suppliers.map((s) => {
          const isVisible = visibleSuppliers.includes(s.supplierId);
          return (
            <button
              key={s.supplierId}
              type="button"
              onClick={() => toggleVendorFilter(s.supplierId)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isVisible
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              {isVisible && <Check className="w-3.5 h-3.5" />}
              {s.supplierName} ({s.quotationNo})
            </button>
          );
        })}
      </div>

      {/* MATRIX TABLE (Matching Screenshot 2 & 3) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              {/* Row 1: Item Fixed Columns + Supplier Header Blocks */}
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
                <th className="py-3 px-3 text-center border-r border-slate-200 dark:border-slate-700 w-10">
                  SL
                </th>
                <th className="py-3 px-3 border-r border-slate-200 dark:border-slate-700 min-w-[220px]">
                  Item Description & Specification
                </th>
                <th className="py-3 px-3 border-r border-slate-200 dark:border-slate-700 text-center w-16">
                  UoM
                </th>
                <th className="py-3 px-3 border-r border-slate-200 dark:border-slate-700 text-right w-20">
                  Req. Qty
                </th>

                {/* Supplier Columns */}
                {activeSuppliers.map((sup) => (
                  <th
                    key={sup.supplierId}
                    colSpan={5}
                    className="py-3 px-4 text-center border-r border-slate-200 dark:border-slate-700 bg-purple-50/50 dark:bg-purple-950/20"
                  >
                    <div className="font-bold text-sm text-purple-950 dark:text-purple-200">
                      {sup.supplierName}
                    </div>
                    <div className="text-[11px] font-mono text-purple-600 dark:text-purple-400 font-normal">
                      Ref: {sup.quotationNo} | Lead: {sup.leadTimeDays} Days
                    </div>
                  </th>
                ))}
              </tr>

              {/* Row 2: Sub-columns under each supplier */}
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/75 dark:bg-slate-800/50 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th colSpan={4} className="border-r border-slate-200 dark:border-slate-700"></th>
                {activeSuppliers.map((sup) => (
                  <React.Fragment key={sup.supplierId}>
                    <th className="py-2 px-2 text-center w-12 border-r border-slate-200 dark:border-slate-800">
                      Award
                    </th>
                    <th className="py-2 px-3 text-right min-w-[90px] border-r border-slate-200 dark:border-slate-800">
                      Quoted Rate
                    </th>
                    <th className="py-2 px-3 text-right min-w-[100px] border-r border-slate-200 dark:border-slate-800">
                      Negotiate Rate
                    </th>
                    <th className="py-2 px-3 text-right min-w-[100px] border-r border-slate-200 dark:border-slate-800">
                      Negotiated Total
                    </th>
                    <th className="py-2 px-3 text-center min-w-[80px] border-r border-slate-200 dark:border-slate-700">
                      Disc / VAT
                    </th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {matrix.items.map((item, idx) => (
                <tr
                  key={item.productId}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                >
                  <td className="py-3 px-3 text-center font-medium text-slate-400 border-r border-slate-200 dark:border-slate-800">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{item.productName}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {item.productCode && (
                            <span className="text-[10px] font-mono text-slate-400">{item.productCode}</span>
                          )}
                          {item.variantName && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-semibold">
                              {item.variantName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center border-r border-slate-200 dark:border-slate-800 font-medium">
                    {item.uom}
                  </td>
                  <td className="py-3 px-3 text-right font-bold border-r border-slate-200 dark:border-slate-800">
                    {item.quantity}
                  </td>

                  {/* Supplier Bids Columns */}
                  {activeSuppliers.map((sup) => {
                    const bid = item.bids.find((b) => b.supplierId === sup.supplierId);
                    if (!bid) {
                      return (
                        <td
                          key={sup.supplierId}
                          colSpan={5}
                          className="py-3 px-3 text-center text-slate-400 italic border-r border-slate-200 dark:border-slate-700"
                        >
                          No Bid
                        </td>
                      );
                    }

                    const state = lineState[bid.quotationItemId] || {
                      negotiatedRate: bid.negotiatedRate || bid.unitPrice,
                      isAwarded: bid.isAwarded || false,
                    };
                    const negTotal = state.negotiatedRate * item.quantity;

                    return (
                      <React.Fragment key={sup.supplierId}>
                        {/* Award Checkbox */}
                        <td
                          className={`py-3 px-2 text-center border-r border-slate-200 dark:border-slate-800 ${
                            state.isAwarded ? 'bg-purple-100/70 dark:bg-purple-950/40' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={state.isAwarded}
                            onChange={() => handleToggleAward(bid.quotationItemId, item.productId)}
                            className="w-4 h-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                          />
                        </td>

                        {/* Quoted Unit Price */}
                        <td
                          className={`py-3 px-3 text-right font-medium border-r border-slate-200 dark:border-slate-800 ${
                            state.isAwarded ? 'bg-purple-50/50 dark:bg-purple-950/30' : ''
                          }`}
                        >
                          <div>{bid.unitPrice.toLocaleString()}</div>
                          {bid.isLowestPrice && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <Sparkles className="w-2.5 h-2.5" />
                              Best
                            </span>
                          )}
                        </td>

                        {/* Negotiate Rate Input */}
                        <td
                          className={`py-3 px-3 text-right border-r border-slate-200 dark:border-slate-800 ${
                            state.isAwarded ? 'bg-purple-50/50 dark:bg-purple-950/30' : ''
                          }`}
                        >
                          <input
                            type="number"
                            value={state.negotiatedRate}
                            onChange={(e) =>
                              handleRateChange(bid.quotationItemId, Number(e.target.value))
                            }
                            className="w-20 px-2 py-1 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-right font-bold text-purple-600 dark:text-purple-400 focus:ring-1 focus:ring-purple-500"
                          />
                        </td>

                        {/* Negotiated Total */}
                        <td
                          className={`py-3 px-3 text-right font-bold text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-800 ${
                            state.isAwarded ? 'bg-purple-50/50 dark:bg-purple-950/30' : ''
                          }`}
                        >
                          {negTotal.toLocaleString()}
                        </td>

                        {/* Discount & VAT Details */}
                        <td
                          className={`py-3 px-3 text-center text-[10px] text-slate-500 border-r border-slate-200 dark:border-slate-700 ${
                            state.isAwarded ? 'bg-purple-50/50 dark:bg-purple-950/30' : ''
                          }`}
                        >
                          <div>Disc: {bid.discountRate}%</div>
                          <div>VAT: {bid.taxRate}%</div>
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              ))}
            </tbody>

            {/* Bottom Summary Row & Direct CREATE PO Actions (Matching Screenshot 2 & 3) */}
            <tfoot>
              <tr className="bg-slate-100 dark:bg-slate-800 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                <td
                  colSpan={4}
                  className="py-4 px-4 text-right text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700"
                >
                  Total Selected Items & Action
                </td>

                {activeSuppliers.map((sup) => {
                  // Count awarded items and total negotiated amount for this supplier
                  let awardedCount = 0;
                  let awardedTotal = 0;

                  matrix.items.forEach((item) => {
                    const bid = item.bids.find((b) => b.supplierId === sup.supplierId);
                    if (bid) {
                      const state = lineState[bid.quotationItemId];
                      if (state?.isAwarded) {
                        awardedCount += 1;
                        awardedTotal += state.negotiatedRate * item.quantity;
                      }
                    }
                  });

                  return (
                    <td
                      key={sup.supplierId}
                      colSpan={5}
                      className="py-4 px-4 text-center border-r border-slate-200 dark:border-slate-700 bg-purple-50/60 dark:bg-purple-950/30"
                    >
                      <div className="text-xs text-purple-900 dark:text-purple-200 font-semibold">
                        Awarded: <span className="font-bold">{awardedCount}</span> Items
                      </div>
                      <div className="text-sm font-extrabold text-purple-700 dark:text-purple-400 mb-2">
                        {awardedTotal.toLocaleString()} {matrix.currency}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCreatePoForSupplier(sup.supplierId, sup.supplierName)}
                        disabled={awardedCount === 0 || isCreatingPo}
                        className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                          awardedCount > 0
                            ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        CREATE PO
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

