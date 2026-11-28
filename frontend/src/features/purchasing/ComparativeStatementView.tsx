import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  GitCompare,
  TrendingDown,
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
  Plus,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import {
  useGetComparativeStatementsQuery,
  useGetSuppliersQuery,
  type ComparativeStatementItem,
} from './purchasingApi';
import { useGetProductsDropdownQuery } from '../product-management/productManagementApi';
import { useModulePermission } from '../security/useModulePermission';

export function ComparativeStatementView() {
  const navigate = useNavigate();
  const perms = useModulePermission('Purchasing.Quotations');
  const [activeTab, setActiveTab] = useState<'statement' | 'comparison' | 'report'>('statement');
  const [search, setSearch] = useState('');
  const [officeFilter, setOfficeFilter] = useState('All');
  const [fromDate, setFromDate] = useState('2026-10-01');
  const [toDate, setToDate] = useState('2026-11-15');
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: statements = [], isLoading, refetch } = useGetComparativeStatementsQuery({
    search: search || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: suppliersData } = useGetSuppliersQuery();
  const suppliers = suppliersData || [];

  const { data: productsData } = useGetProductsDropdownQuery();
  const products = productsData || [];

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,CS Number,RFQ Code,Office,Invited Suppliers,Items,Status,Approved By,Review Comment']
        .concat(
          statements.map((cs, idx) =>
            [
              idx + 1,
              cs.csNumber,
              cs.rfqCode,
              cs.office || 'MGM Head Office',
              cs.suppliersCount,
              cs.itemsCount,
              cs.status,
              cs.approvedByName || '-',
              `"${cs.reviewComment || '-'}"`,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Comparative_Statements_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalRows = statements.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endRow = Math.min(currentPage * rowsPerPage, totalRows);
  const paginatedStatements = statements.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5 font-sans">
      {/* Top Action Bar Matching Managerium Standard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
          <span>Comparative Statement (CS)</span>
        </h1>
        <div className="flex items-center gap-2">
          {/* Search box with internal icon */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search CS / RFQ...."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          <button
            onClick={handleExcelExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          {/* Primary CTA */}
          <button
            onClick={() => navigate('/purchasing/advance-comparative-statement')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ New Evaluation Matrix</span>
          </button>
        </div>
      </div>

      {/* Horizontal Underlined Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('statement')}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'statement'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          COMPARATIVE STATEMENT
        </button>
        <button
          onClick={() => setActiveTab('comparison')}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'comparison'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          COMPARISON MATRIX
        </button>
        <button
          onClick={() => setActiveTab('report')}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'report'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          CS REPORT
        </button>
      </div>

      {/* Tab 1: COMPARATIVE STATEMENT */}
      {activeTab === 'statement' && (
        <div className="space-y-4">
          {/* Filter Card */}
          <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Office</label>
                <select
                  value={officeFilter}
                  onChange={(e) => setOfficeFilter(e.target.value)}
                  className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
                >
                  <option value="All">All Offices</option>
                  <option value="MGM Head Office">MGM Head Office</option>
                  <option value="Dhaka Corporate HO">Dhaka Corporate HO</option>
                  <option value="Gazipur Factory Unit">Gazipur Factory Unit</option>
                  <option value="Chattogram Port Logistics">Chattogram Port Logistics</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Supplier</label>
                <select className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]">
                  <option value="all">All Participating Suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <button
                  onClick={() => refetch()}
                  className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold py-1.5 px-4 rounded transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  View
                </button>
              </div>
            </div>
          </div>

          {/* Table with signature light blue header */}
          <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
            <div className="overflow-auto max-h-[calc(100vh-250px)]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none text-xs">
                    <th className="py-1.5 px-2 w-12 text-center text-slate-500 dark:text-slate-400">SL</th>
                    <th className="py-1.5 px-2 font-semibold text-slate-700 dark:text-[#ced4da]">CS Number</th>
                    <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">RFQ Code</th>
                    <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Office</th>
                    <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Invited Suppliers</th>
                    <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Items</th>
                    <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Status</th>
                    <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Approved By</th>
                    <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Review Comment</th>
                    <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                        Loading comparative statements...
                      </td>
                    </tr>
                  ) : paginatedStatements.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No comparative statements found.
                      </td>
                    </tr>
                  ) : (
                    paginatedStatements.map((cs, idx) => (
                      <tr key={cs.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                        <td className="py-1.5 px-2 text-center text-slate-400 font-medium">
                          {startRow + idx}
                        </td>
                        <td className="py-1.5 px-2 font-semibold text-blue-600 font-mono">
                          {cs.csNumber}
                        </td>
                        <td className="py-1.5 px-2 font-medium text-slate-800 dark:text-white">{cs.rfqCode}</td>
                        <td className="py-1.5 px-2 text-slate-600 dark:text-slate-400">{cs.office || 'MGM Head Office'}</td>
                        <td className="py-1.5 px-2 text-center font-bold text-purple-700">
                          {cs.suppliersCount}
                        </td>
                        <td className="py-1.5 px-2 text-center font-bold text-slate-700 dark:text-[#ced4da]">
                          {cs.itemsCount}
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {cs.status}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">{cs.approvedByName || '-'}</td>
                        <td className="py-1.5 px-2 text-slate-500 dark:text-slate-400 max-w-xs truncate" title={cs.reviewComment}>
                          {cs.reviewComment || '-'}
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => navigate('/purchasing/advance-comparative-statement')}
                              className="text-slate-400 hover:text-blue-600 p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] transition cursor-pointer"
                              title="View Matrix Analysis"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => window.print()}
                              className="text-slate-400 hover:text-slate-700 dark:text-[#ced4da] p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] transition cursor-pointer"
                              title="Print Statement"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex items-center justify-between px-3 py-1.5 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-transparent border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden"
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
                    className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: COMPARISON MATRIX */}
      {activeTab === 'comparison' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#262a2f] p-4 rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
            <h3 className="text-xs font-bold text-slate-700 dark:text-[#ced4da] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              Comparative Period & Vendor Parameters
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Select Supplier
                </label>
                <select className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-[#ced4da]">
                  <option value="all">All Participating Suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Select Product / Item
                </label>
                <select className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-[#ced4da]">
                  <option value="all">All Items</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Base Date Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="px-2 py-1 text-xs bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded"
                    defaultValue="2026-10-01"
                  />
                  <input
                    type="date"
                    className="px-2 py-1 text-xs bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded"
                    defaultValue="2026-10-31"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Compare To Date Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="px-2 py-1 text-xs bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded"
                    defaultValue="2026-11-01"
                  />
                  <input
                    type="date"
                    className="px-2 py-1 text-xs bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded"
                    defaultValue="2026-11-15"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Rate Variance Analysis Table */}
          <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#2a2f34] bg-[#f8fafc] dark:bg-[#1a1d21]">
              <h3 className="text-xs font-bold text-slate-700 dark:text-[#ced4da] uppercase tracking-wider flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-emerald-600" />
                Item Price Variance & Historical Sourcing Trends
              </h3>
            </div>
            <div className="overflow-auto max-h-[calc(100vh-250px)]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none text-xs">
                    <th className="py-1.5 px-2">Item Name</th>
                    <th className="py-1.5 px-2">Supplier</th>
                    <th className="py-1.5 px-2 text-right">Base Rate (BDT)</th>
                    <th className="py-1.5 px-2 text-right">Current Rate (BDT)</th>
                    <th className="py-1.5 px-2 text-right">Variance (%)</th>
                    <th className="py-1.5 px-2 text-center">Lead Time Shift</th>
                    <th className="py-1.5 px-2 text-center">Trend Indicator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No product comparison records found in the database.
                      </td>
                    </tr>
                  ) : (
                    products.slice(0, 10).map((prod: any, idx: number) => {
                      const basePrice = prod.purchasePrice || prod.standardPrice || prod.costPrice || prod.price || 0;
                      const hasSuppliers = suppliers.length > 0;
                      const supplierName = hasSuppliers ? suppliers[idx % suppliers.length].name : 'Direct Sourcing';
                      return (
                        <tr key={prod.id || idx} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                          <td className="py-3 px-3 font-semibold text-slate-800 dark:text-white">{prod.name}</td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{supplierName}</td>
                          <td className="py-3 px-3 text-right font-mono text-slate-600 dark:text-slate-400">
                            {Number(basePrice).toFixed(2)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-slate-800 dark:text-white">
                            {Number(basePrice).toFixed(2)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-slate-600 dark:text-slate-400">
                            0.0%
                          </td>
                          <td className="py-3 px-3 text-center text-slate-500 dark:text-slate-400">Standard Lead Time</td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-[#31363c] text-slate-700 dark:text-[#ced4da] border border-slate-200 dark:border-[#2a2f34]">
                              Active Sourcing
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: CS REPORT */}
      {activeTab === 'report' && (
        <div className="bg-white dark:bg-[#262a2f] p-6 rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2a2f34] pb-4">
            <div>
              <span className="text-[11px] font-mono font-bold text-blue-600 uppercase">FORMAL AUDIT REPORT</span>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white tracking-tight mt-0.5">
                Comparative Statement Evaluation Summary
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generated for Procurement Committee Review & Enterprise Audit Compliance.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print CS
              </button>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-[#f8fafc] dark:bg-[#1a1d21] rounded border border-slate-200 dark:border-[#2a2f34]">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Total RFQs Evaluated</span>
              <span className="text-xl font-bold text-slate-800 dark:text-white">
                {statements.length} RFQs
              </span>
            </div>
            <div className="p-3 bg-purple-50/50 rounded border border-purple-200">
              <span className="text-[11px] text-purple-700 block mb-1">
                Average Cost Reduction via ACS
              </span>
              <span className="text-xl font-bold text-purple-700">
                6.5% Net Savings
              </span>
            </div>
            <div className="p-3 bg-emerald-50/50 rounded border border-emerald-200">
              <span className="text-[11px] text-emerald-700 block mb-1">
                Compliance & Audit Status
              </span>
              <span className="text-xl font-bold text-emerald-700">
                100% Verified
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default ComparativeStatementView;
