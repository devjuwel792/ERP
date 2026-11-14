import React, { useState, useMemo } from 'react';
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
  ChevronRight,
  SlidersHorizontal,
  Info,
  Clock,
  TrendingDown,
  Sparkles,
  FileCheck2,
} from 'lucide-react';
import {
  useGetAdvanceComparativeStatementsQuery,
  useGetAdvanceCsMatrixQuery,
  useSaveAdvanceCsMutation,
  useCreatePoFromCsMutation,
  type AdvanceCsListItem,
  type AdvanceCsMatrix,
} from './purchasingApi';

export function AdvanceComparativeStatementView() {
  const [search, setSearch] = useState('');
  const [officeFilter, setOfficeFilter] = useState('all');
  const [rfqStatusFilter, setRfqStatusFilter] = useState('all');
  const [csStatusFilter, setCsStatusFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Selected RFQ for side-by-side Matrix View
  const [selectedRfqId, setSelectedRfqId] = useState<string | null>(null);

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
  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-1">
            <span>Procurement Evaluation</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Multi-Vendor Decision Support</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <GitCompareArrows className="w-6 h-6" />
            </span>
            Advance Comparative Statement (ACS)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Line-by-line multi-vendor price comparison matrix, rate negotiation, and direct purchase order allocation.
          </p>
        </div>
      </div>

      {/* Filter Bar (Matching Screenshot 1) */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              CS Status
            </label>
            <select
              value={csStatusFilter}
              onChange={(e) => setCsStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All CS Status</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Pending Review">Pending Review</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              RFQ Status
            </label>
            <select
              value={rfqStatusFilter}
              onChange={(e) => setRfqStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All RFQ Status</option>
              <option value="Approved">Approved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Office
            </label>
            <select
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500/20 text-slate-900 dark:text-white"
            >
              <option value="all">All Offices</option>
              <option value="MGM Head Office">MGM Head Office</option>
              <option value="Central Branch">Central Branch</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500/20 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500/20 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Search RFQ / Remarks
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500/20 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Statements Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-12 text-center">SL</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
                <th className="py-3.5 px-4">Office</th>
                <th className="py-3.5 px-4">RFQ No</th>
                <th className="py-3.5 px-4">RFQ Date</th>
                <th className="py-3.5 px-4">Expected Rece. Date</th>
                <th className="py-3.5 px-4 text-center">Quotations</th>
                <th className="py-3.5 px-4 text-center">Items</th>
                <th className="py-3.5 px-4 text-center">RFQ Status</th>
                <th className="py-3.5 px-4 text-center">CS Status</th>
                <th className="py-3.5 px-4">Review Comment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    Loading Advance Comparative Statements...
                  </td>
                </tr>
              ) : statements.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No comparative statements found.
                  </td>
                </tr>
              ) : (
                statements.map((st, idx) => (
                  <tr
                    key={st.rfqId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 text-center font-medium text-slate-400">{idx + 1}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onSelectRfq(st.rfqId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        <GitCompareArrows className="w-3.5 h-3.5" />
                        View Matrix
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-medium">{st.office}</td>
                    <td className="py-3.5 px-4 font-bold text-purple-600 dark:text-purple-400">
                      {st.rfqCode}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {new Date(st.rfqDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {new Date(st.expectedReceiveDate).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-purple-600 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-full text-[11px]">
                        {st.quotationsCount} Bids
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold">{st.itemsCount}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {st.rfqStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          st.csStatus === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {st.csStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {st.reviewComment || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
  const { data: matrix, isLoading, refetch } = useGetAdvanceCsMatrixQuery(rfqId);
  const [saveAdvanceCs, { isLoading: isSaving }] = useSaveAdvanceCsMutation();
  const [createPo, { isLoading: isCreatingPo }] = useCreatePoFromCsMutation();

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
      alert('Advance Comparative Statement saved successfully!');
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to save statement');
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
      alert(`No items have been ticked/awarded to ${supplierName}. Please tick at least one item row.`);
      return;
    }

    if (confirm(`Generate Purchase Order directly for ${supplierName} for all awarded items?`)) {
      try {
        // Save state first to ensure awards and rates are persisted
        await handleSaveStatement();
        const res = await createPo({ rfqId, supplierId }).unwrap();
        alert(res.message || `Purchase Order generated successfully for ${supplierName}!`);
        refetch();
      } catch (err: any) {
        alert(err?.data?.message || 'Failed to create Purchase Order');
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
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-lg">
                  {matrix.rfqCode}
                </span>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {matrix.csStatus}
                </span>
              </div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                Advance Comparative Statement Matrix
              </h1>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleSaveStatement}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Statement'}
            </button>
          </div>
        </div>

        {/* Quick Header Details Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block mb-0.5">RFQ Date</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {new Date(matrix.rfqDate).toLocaleDateString()}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Office</span>
            <span className="font-bold text-slate-900 dark:text-white">{matrix.office}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Requested By</span>
            <span className="font-bold text-slate-900 dark:text-white">{matrix.requestedBy}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Currency</span>
            <span className="font-bold text-purple-600 dark:text-purple-400">{matrix.currency}</span>
          </div>
        </div>

        {/* Review Comment Box */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Committee Review Comment / Negotiation Justification:
          </label>
          <input
            type="text"
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="e.g. Supplier 1 selected for workstations due to best OEM rate, Supplier 2 selected for seating..."
            className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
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
                  <td className="py-3 px-3 border-r border-slate-200 dark:border-slate-800">
                    <div className="font-bold text-slate-900 dark:text-white">{item.productName}</div>
                    <div className="text-[11px] font-mono text-slate-400">{item.productCode}</div>
                    {item.description && (
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.description}</div>
                    )}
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

