import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  GitCompare,
  TrendingDown,
  BarChart3,
  Calendar,
  Building2,
  Package,
  Users,
  Search,
  Eye,
  CheckCircle2,
  Printer,
  Download,
  Filter,
  Layers,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import {
  useGetComparativeStatementsQuery,
  useGetSuppliersQuery,
  type ComparativeStatementItem,
} from './purchasingApi';
import { useGetProductsDropdownQuery } from '../product-management/productManagementApi';

export function ComparativeStatementView() {
  const [activeTab, setActiveTab] = useState<'statement' | 'comparison' | 'report'>('statement');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { data: statements = [], isLoading } = useGetComparativeStatementsQuery({
    search: search || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: suppliersData } = useGetSuppliersQuery();
  const suppliers = suppliersData || [];

  const { data: productsData } = useGetProductsDropdownQuery();
  const products = productsData || [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <span>Procurement Evaluation</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Comparative Analysis</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileSpreadsheet className="w-6 h-6" />
            </span>
            Comparative Statement (CS)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Comprehensive comparative statements, historical price trend comparisons, and formal audit reports.
          </p>
        </div>

        {/* 3 Tabs (Matching Screenshot 6) */}
        <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setActiveTab('statement')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'statement'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            COMPARATIVE STATEMENT
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'comparison'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            COMPARISON
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'report'
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            CS REPORT
          </button>
        </div>
      </div>

      {/* Tab 1: COMPARATIVE STATEMENT (Matching Screenshot 6) */}
      {activeTab === 'statement' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Search CS No / RFQ Code
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search statement..."
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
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
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4 w-12 text-center">SL</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                    <th className="py-3.5 px-4">CS Number</th>
                    <th className="py-3.5 px-4">RFQ Code</th>
                    <th className="py-3.5 px-4">Office</th>
                    <th className="py-3.5 px-4 text-center">Invited Suppliers</th>
                    <th className="py-3.5 px-4 text-center">Items</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4">Approved By</th>
                    <th className="py-3.5 px-4">Review Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {isLoading ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        Loading statements...
                      </td>
                    </tr>
                  ) : statements.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No comparative statements found.
                      </td>
                    </tr>
                  ) : (
                    statements.map((cs, idx) => (
                      <tr key={cs.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-4 text-center font-medium text-slate-400">{idx + 1}</td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            title="View Statement"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-blue-600 dark:text-blue-400 font-mono">
                          {cs.csNumber}
                        </td>
                        <td className="py-3.5 px-4 font-medium">{cs.rfqCode}</td>
                        <td className="py-3.5 px-4">{cs.office}</td>
                        <td className="py-3.5 px-4 text-center font-bold text-purple-600">
                          {cs.suppliersCount}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold">{cs.itemsCount}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            {cs.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">{cs.approvedByName}</td>
                        <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                          {cs.reviewComment || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: COMPARISON (Matching Screenshot 7) */}
      {activeTab === 'comparison' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Filter className="w-4 h-4 text-blue-600" />
              Comparative Period & Vendor Parameters
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Supplier
                </label>
                <select className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white">
                  <option value="all">All Participating Suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Product / Item
                </label>
                <select className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white">
                  <option value="all">All Items</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Base Date Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="date"
                    className="px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Compare To Date Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="date"
                    className="px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Rate Variance Analysis Table */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-emerald-600" />
              Item Price Variance & Historical Sourcing Trends
            </h3>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-3">Supplier</th>
                    <th className="py-2.5 px-3 text-right">Base Rate (BDT)</th>
                    <th className="py-2.5 px-3 text-right">Current Rate (BDT)</th>
                    <th className="py-2.5 px-3 text-right">Variance (%)</th>
                    <th className="py-2.5 px-3 text-center">Lead Time Shift</th>
                    <th className="py-2.5 px-3 text-center">Trend Indicator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 px-3 font-semibold">Dell Precision Core-i7 Workstation</td>
                    <td className="py-3 px-3">Global Dell Distribution BD</td>
                    <td className="py-3 px-3 text-right">85,000.00</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-600">81,000.00</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-600">-4.7%</td>
                    <td className="py-3 px-3 text-center text-slate-500">7 Days (Stable)</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Cost Saving
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold">Ergonomic Executive Mesh Chair</td>
                    <td className="py-3 px-3">HP Enterprise Solutions BD</td>
                    <td className="py-3 px-3 text-right">12,000.00</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-600">11,000.00</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-600">-8.3%</td>
                    <td className="py-3 px-3 text-center text-slate-500">5 Days (-2 Days Faster)</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Cost Saving
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: CS REPORT (Matching Screenshot 8) */}
      {activeTab === 'report' && (
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
            <div>
              <span className="text-xs font-mono font-bold text-blue-600">FORMAL AUDIT REPORT</span>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                Comparative Statement Evaluation Summary
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Generated for Procurement Committee Review & Enterprise Audit Compliance.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print CS
              </button>
            </div>
          </div>

          {/* Scorecards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-400 block mb-1">Total RFQs Evaluated</span>
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {statements.length} RFQs
              </span>
            </div>
            <div className="p-4 bg-purple-50/60 dark:bg-purple-950/20 rounded-2xl border border-purple-200 dark:border-purple-800/40">
              <span className="text-xs text-purple-700 dark:text-purple-300 block mb-1">
                Average Cost Reduction via ACS
              </span>
              <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                6.5% Net Savings
              </span>
            </div>
            <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200 dark:border-emerald-800/40">
              <span className="text-xs text-emerald-700 dark:text-emerald-300 block mb-1">
                Compliance & Audit Status
              </span>
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                100% Verified
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
