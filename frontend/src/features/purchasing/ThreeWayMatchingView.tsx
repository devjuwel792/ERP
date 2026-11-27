import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileCheck2,
  ShieldAlert,
  ArrowRight,
  DollarSign
} from 'lucide-react';
import {
  useGetThreeWayMatchesQuery,
  useApproveMatchVarianceMutation,
  type ThreeWayMatchItem
} from './purchasingApi';
import { useToast } from '../../context/ToastContext';

export function ThreeWayMatchingView() {
  const toast = useToast();
  const { data: matches = [], isLoading, refetch } = useGetThreeWayMatchesQuery();
  const [approveVariance, { isLoading: isApproving }] = useApproveMatchVarianceMutation();
  const [selectedMatch, setSelectedMatch] = useState<ThreeWayMatchItem | null>(null);

  const handleApprove = async (id: string) => {
    try {
      await approveVariance({ id }).unwrap();
      refetch();
      setSelectedMatch(null);
      toast.success('Discrepancy tolerance approved. Payment authorization unlocked.');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to authorize discrepancy.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Procurement Audit</span>
            <span>•</span>
            <span>Accounts Payable Control</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Three-Way Matching & Bill Audit
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Automated reconciliation across Purchase Orders (PO), Goods Received Notes (GRN), and Supplier Invoices.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Configured Tolerance: ±5.0%
          </span>
        </div>
      </div>

      {/* Reconciliation Grid */}
      <div className="grid grid-cols-1 gap-6">
        {isLoading ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            Loading Three-Way Matching Audit Logs...
          </div>
        ) : matches.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            No active 3-way matching records found.
          </div>
        ) : (
          matches.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
            >
              {/* Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {item.billNumber}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {item.supplierName}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                    <span>PO: <strong className="text-indigo-600 dark:text-indigo-400">{item.poNumber}</strong></span>
                    <span>GRN: <strong className="text-slate-700 dark:text-slate-300">{item.grnNumber}</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                      item.matchStatus === 'Matched'
                        ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : item.matchStatus === 'VarianceApproved'
                        ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                        : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                    }`}
                  >
                    {item.matchStatus === 'Matched' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : item.matchStatus === 'VarianceApproved' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-4 h-4" />
                    )}
                    {item.matchStatus === 'Matched'
                      ? '100% Matched & Verified'
                      : item.matchStatus === 'VarianceApproved'
                      ? 'Discrepancy Approved by Finance'
                      : `Flagged: ${item.matchStatus}`}
                  </span>

                  {!item.isVarianceApproved && item.matchStatus !== 'Matched' && (
                    <button
                      onClick={() => handleApprove(item.id)}
                      disabled={isApproving}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                    >
                      Authorize Variance
                    </button>
                  )}
                </div>
              </div>

              {/* 3 Pillars Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Pillar 1: Purchase Order */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>1. Purchase Order</span>
                    <FileCheck2 className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Ordered Qty:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{item.poQuantity} Units</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Contract Rate:</span>
                      <strong className="text-slate-800 dark:text-slate-200">৳{item.poUnitCost.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      <span>Total Agreed:</span>
                      <span>৳{item.poTotalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Pillar 2: Goods Received Note */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>2. Goods Receipt (GRN)</span>
                    <CheckCircle2 className="w-4 h-4 text-teal-500" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Received Qty:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{item.grnQuantity} Units</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Quantity Match:</span>
                      <span
                        className={`font-bold ${
                          item.grnQuantity === item.poQuantity ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {item.grnQuantity === item.poQuantity ? 'Exact Match (100%)' : `${item.poQuantity - item.grnQuantity} Shortfall`}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      <span>Warehouse Disposition:</span>
                      <span className="text-emerald-600">Accepted into Depot</span>
                    </div>
                  </div>
                </div>

                {/* Pillar 3: Supplier Bill / Invoice */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>3. Invoiced Bill</span>
                    <DollarSign className="w-4 h-4 text-purple-500" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Invoiced Qty:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{item.invoicedQuantity} Units</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Billed Unit Rate:</span>
                      <strong className="text-slate-800 dark:text-slate-200">৳{item.invoicedUnitCost.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      <span>Total Payable:</span>
                      <span className="text-purple-600 dark:text-purple-400">৳{item.invoicedTotalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Audit Findings Notes */}
              {item.auditNotes && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs flex items-center justify-between">
                  <div className="text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Reconciliation Audit Note: </span>
                    {item.auditNotes}
                  </div>
                  {item.varianceAmount > 0 && (
                    <span className="font-bold text-rose-600">
                      Discrepancy: +৳{item.varianceAmount.toLocaleString()} BDT
                    </span>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

