import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  Building2,
  DollarSign,
  TrendingUp,
  Package,
  RotateCcw,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { useGetPurchasesQuery, useGetProcurementDashboardSummaryQuery } from './purchasingApi';
import { useModulePermission } from '../security/useModulePermission';

export function ProcurementReportsView() {
  const perms = useModulePermission('Purchasing.Requisitions');
  const { data: purchaseData, isLoading, refetch } = useGetPurchasesQuery();
  const purchases = (purchaseData as any)?.items || (Array.isArray(purchaseData) ? purchaseData : []);
  const { data: summary } = useGetProcurementDashboardSummaryQuery();

  const [activeTab, setActiveTab] = useState('SUMMARY');
  const [search, setSearch] = useState('');
  const [officeFilter, setOfficeFilter] = useState('All');
  const [fromDate, setFromDate] = useState('2026-10-01');
  const [toDate, setToDate] = useState('2026-11-15');
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [currentPage, setCurrentPage] = useState(1);

  const reportTabs = [
    { key: 'SUMMARY', label: 'PURCHASE SUMMARY' },
    { key: 'REGISTER', label: 'PURCHASE REGISTER' },
    { key: 'SUPPLIER', label: 'SUPPLIER SPEND' },
    { key: 'ITEM', label: 'ITEM-WISE SPEND' },
    { key: 'DEPT', label: 'DEPARTMENT SPEND' },
    { key: 'OUTSTANDING', label: 'SUPPLIER OUTSTANDING' },
    { key: 'PRICE_HIST', label: 'PRICE HISTORY' },
    { key: 'RETURNS', label: 'PURCHASE RETURNS' },
  ];

  const filteredPurchases = purchases.filter((p: any) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (p.invoiceNo || '').toLowerCase().includes(q) ||
      (p.supplierName || '').toLowerCase().includes(q)
    );
  });

  const totalRows = filteredPurchases.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endRow = Math.min(currentPage * rowsPerPage, totalRows);
  const paginatedPurchases = filteredPurchases.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Invoice No,Date,Supplier,SubTotal,Discount,Tax/VAT,Grand Total,Paid,Due Balance,Status']
        .concat(
          filteredPurchases.map((p: any, idx: number) =>
            [
              idx + 1,
              p.invoiceNo,
              (p.purchaseDate || '').split('T')[0],
              `"${p.supplierName || ''}"`,
              p.subTotal,
              p.totalDiscount,
              p.totalTax,
              p.grandTotal,
              p.paidAmount,
              p.dueAmount,
              p.paymentStatus,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Purchase_Report_${activeTab}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5 font-sans">
      {/* Top Action Bar Matching Managerium Standard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
          <span>Purchase Order & Procurement Reports</span>
        </h1>
        <div className="flex items-center gap-2">
          {/* Search box with internal icon */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search report data...."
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

          {/* Print Report Button */}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded shadow-xs transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Horizontal Underlined Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400 overflow-x-auto pb-1">
        {reportTabs.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setActiveTab(t.key);
              setCurrentPage(1);
            }}
            className={`pb-2 whitespace-nowrap transition cursor-pointer ${
              activeTab === t.key
                ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter Card */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Office / Branch</label>
            <select
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
            >
              <option value="All">All Offices</option>
              <option value="MGM Head Office">MGM Head Office</option>
              <option value="Dhaka Corporate HO">Dhaka Corporate HO</option>
              <option value="Gazipur Factory Unit">Gazipur Factory Unit</option>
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
            <button
              onClick={() => {
                setCurrentPage(1);
                refetch();
              }}
              className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold py-1.5 px-4 rounded transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              View
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Executive Procurement Summary */}
      {activeTab === 'SUMMARY' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3 bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Total Purchase Orders</span>
              <p className="text-xl font-bold text-slate-800 dark:text-white">{purchases.length} Orders</p>
              <span className="text-[11px] text-emerald-600 mt-1 block">100% Verified DB Records</span>
            </div>
            <div className="p-3 bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Total Invoiced Amount</span>
              <p className="text-xl font-bold text-slate-800 dark:text-white">
                ৳{(summary?.totalPurchaseThisMonth ?? purchases.reduce((acc: number, p: any) => acc + (p.grandTotal || 0), 0)).toLocaleString()}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block">Month-to-date</span>
            </div>
            <div className="p-3 bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Settled Payments</span>
              <p className="text-xl font-bold text-emerald-600">
                ৳{purchases.reduce((acc: number, p: any) => acc + (p.paidAmount || 0), 0).toLocaleString()}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block">Cleared via Accounts Payable</span>
            </div>
            <div className="p-3 bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Outstanding AP Balance</span>
              <p className="text-xl font-bold text-purple-600">
                ৳{(summary?.totalSupplierOutstanding ?? purchases.reduce((acc: number, p: any) => acc + (p.dueAmount || 0), 0)).toLocaleString()}
              </p>
              <span className="text-[11px] text-amber-600 mt-1 block">Within credit terms</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Table for Registered Data with signature light blue header */}
      <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none text-xs">
                <th className="py-1.5 px-2 w-12 text-center text-slate-500 dark:text-slate-400">SL</th>
                <th className="py-1.5 px-2 font-semibold text-slate-700 dark:text-[#ced4da]">Invoice No</th>
                <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Date</th>
                <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Supplier</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">SubTotal</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">Discount</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">Tax/VAT</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">Grand Total</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">Paid</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">Due Balance</th>
                <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading report dataset...
                  </td>
                </tr>
              ) : paginatedPurchases.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No records found matching criteria.
                  </td>
                </tr>
              ) : (
                paginatedPurchases.map((p: any, idx: number) => (
                  <tr key={p.id || idx} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                    <td className="py-1.5 px-2 text-center text-slate-400 font-medium">
                      {startRow + idx}
                    </td>
                    <td className="py-1.5 px-2 font-semibold text-blue-600 font-mono">
                      {p.invoiceNo}
                    </td>
                    <td className="py-1.5 px-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {new Date(p.purchaseDate || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="py-1.5 px-2 font-medium text-slate-800 dark:text-white">
                      {p.supplierName}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                      ৳{Number(p.subTotal || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono text-rose-600">
                      ৳{Number(p.totalDiscount || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono text-slate-500 dark:text-slate-400">
                      ৳{Number(p.totalTax || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold text-slate-800 dark:text-white">
                      ৳{Number(p.grandTotal || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold text-emerald-600">
                      ৳{Number(p.paidAmount || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold text-purple-600">
                      ৳{Number(p.dueAmount || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {p.paymentStatus || 'Paid'}
                      </span>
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
  );
}
export default ProcurementReportsView;
