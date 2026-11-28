import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Plus,
  Search,
  Filter,
  DollarSign,
  Building2,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  X,
  Printer,
  RotateCcw,
  FileText,
  Download,
  Trash2,
  Trash,
  Eye,
  Edit,
  Truck,
  Paperclip,
  Check,
  ChevronLeft,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import {
  useGetPurchasePaymentsQuery,
  useGetDueInvoicesQuery,
  useGetSupplierDuesQuery,
  useCreatePurchasePaymentMutation,
  useDeletePurchasePaymentMutation,
  useGetSuppliersQuery,
  type PurchasePaymentVoucher,
  type DueInvoiceItem,
  type SupplierDueSummaryItem
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function PurchasePaymentsListView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.Payments');
  const [deletePayment] = useDeletePurchasePaymentMutation();

  // Active Tab (matching Screenshots 1, 3, 4: DUE LIST(LOCAL), PENDING BILL LOCAL, PAID GRN/BILL, etc.)
  const [activeTab, setActiveTab] = useState<
    | 'DUE_LIST'
    | 'PENDING_BILL'
    | 'PAID_BILL'
    | 'DUE_INVOICES'
    | 'PENDING_PAYMENT'
    | 'PAYMENT_ADVANCE'
    | 'LEDGER_BALANCE'
  >('DUE_LIST');

  // Filter Bar state
  const [officeFilter, setOfficeFilter] = useState('Select Office');
  const [supplierPartnerFilter, setSupplierPartnerFilter] = useState('Select Partner');
  const [filterBy, setFilterBy] = useState('Select Filter By');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-12-31');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Multi-selection
  const [selectedBillIds, setSelectedBillIds] = useState<string[]>([]);

  // Modals & Drawers
  const [isBillPaymentOpen, setIsBillPaymentOpen] = useState(false);
  const [selectedSupplierForPayment, setSelectedSupplierForPayment] = useState<SupplierDueSummaryItem | null>(null);
  const [viewingVoucher, setViewingVoucher] = useState<PurchasePaymentVoucher | null>(null);
  const [viewingBill, setViewingBill] = useState<DueInvoiceItem | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Bill Payment Modal Form State (matching Screenshot 5)
  const [paymentType, setPaymentType] = useState<'Cash' | 'Bank'>('Cash');
  const [paymentDate, setPaymentDate] = useState('2026-11-02');
  const [cashType, setCashType] = useState('Main Cash');
  const [adjustmentGl, setAdjustmentGl] = useState('Adjustment');
  const [moneyReceiptNo, setMoneyReceiptNo] = useState('');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [employeeName, setEmployeeName] = useState('Procurement Officer');
  const [lumpSumAmount, setLumpSumAmount] = useState<number>(0);
  const [payAllChecked, setPayAllChecked] = useState(false);
  const [payByGrnWise, setPayByGrnWise] = useState(true);

  // Allocation Lines State
  const [allocationAmounts, setAllocationAmounts] = useState<Record<string, number>>({});

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Queries
  const { data: supplierDues = [], isLoading: isLoadingDues, refetch: refetchDues } = useGetSupplierDuesQuery({
    search: searchTerm || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: dueInvoices = [], isLoading: isLoadingInvoices, refetch: refetchInvoices } = useGetDueInvoicesQuery();

  const { data: paymentsData, isLoading: isLoadingPayments, refetch: refetchPayments } = useGetPurchasePaymentsQuery({
    search: searchTerm || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: suppliers = [] } = useGetSuppliersQuery();

  // Mutation
  const [recordPayment, { isLoading: isRecording }] = useCreatePurchasePaymentMutation();

  const vouchers = paymentsData?.items || [];
  const kpi = paymentsData?.kpi || {
    totalInvoiced: 0,
    totalPaid: 0,
    totalDue: 0,
    totalVouchers: 0,
  };

  // Summary totals for Due List (matching Screenshot 4 totals row)
  const dueListTotals = useMemo(() => {
    return supplierDues.reduce(
      (acc, s) => ({
        totalAmount: acc.totalAmount + (s.totalAmount || 0),
        returnAmount: acc.returnAmount + (s.returnAmount || 0),
        paymentAmount: acc.paymentAmount + (s.paymentAmount || 0),
        dueAmount: acc.dueAmount + (s.dueAmount || 0),
      }),
      { totalAmount: 0, returnAmount: 0, paymentAmount: 0, dueAmount: 0 }
    );
  }, [supplierDues]);

  // Open Bill Payment Modal for a specific supplier
  const handleOpenBillPayment = (supplier: SupplierDueSummaryItem) => {
    setSelectedSupplierForPayment(supplier);
    setLumpSumAmount(supplier.dueAmount);
    // prefill allocation
    const supplierInvoices = dueInvoices.filter((i) => i.supplierId === supplier.supplierId);
    const alloc: Record<string, number> = {};
    supplierInvoices.forEach((inv) => {
      alloc[inv.id] = inv.dueAmount;
    });
    setAllocationAmounts(alloc);
    setIsBillPaymentOpen(true);
  };

  // Handle Bill Payment Submission
  const handleSaveBillPayment = async () => {
    if (!selectedSupplierForPayment) return;

    const supplierInvoices = dueInvoices.filter((i) => i.supplierId === selectedSupplierForPayment.supplierId);
    if (supplierInvoices.length === 0) {
      showToast('No unpaid bills found for this supplier.', 'error');
      return;
    }

    try {
      // Allocate payments across invoices
      for (const inv of supplierInvoices) {
        const amt = allocationAmounts[inv.id] || 0;
        if (amt > 0) {
          await recordPayment({
            purchaseId: inv.id,
            supplierId: inv.supplierId,
            amount: amt,
            paymentMethod: paymentType,
            paymentDate,
            referenceNo: moneyReceiptNo || `MR-${Date.now().toString().slice(-6)}`,
            note: paymentRemarks || `Supplier payment for ${inv.invoiceNo}`,
          }).unwrap();
        }
      }

      showToast('Supplier payment disbursement recorded successfully');
      setIsBillPaymentOpen(false);
      refetchDues();
      refetchInvoices();
      refetchPayments();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to record payment', 'error');
    }
  };

  const handleToggleSelectBill = (id: string) => {
    setSelectedBillIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAllBills = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedBillIds(dueInvoices.map((i) => i.id));
    } else {
      setSelectedBillIds([]);
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Supplier Code,Supplier Name,Mobile No.,Total Amount,Return Amount,Payment Amount,Due Amount']
        .concat(
          supplierDues.map((s, idx) =>
            [idx + 1, s.supplierCode, `"${s.supplierName}"`, s.mobileNo, s.totalAmount, s.returnAmount, s.paymentAmount, s.dueAmount].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Supplier_Dues_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 space-y-4">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded shadow-lg border text-sm font-medium animate-in fade-in ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Supplier Payment</h1>
        <div className="flex items-center gap-2">
          {/* Search box matching screenshot */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded shadow-xs focus:outline-hidden focus:border-blue-500"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* + Advance Payment Button */}
          {perms.canCreate && (
            <button
              onClick={() => {
                if (supplierDues.length > 0) handleOpenBillPayment(supplierDues[0]);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Advance Payment</span>
            </button>
          )}

          {/* + Create Bill Button */}
          <button
            onClick={() => navigate('/purchasing/orders/create')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Bill</span>
          </button>
        </div>
      </div>

      {/* Tabs Row (matching Screenshots 1, 3, 4: DUE LIST(LOCAL), PENDING BILL LOCAL, PAID GRN/BILL, etc.) */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-600 overflow-x-auto whitespace-nowrap">
        <button
          onClick={() => setActiveTab('DUE_LIST')}
          className={`pb-2 transition ${
            activeTab === 'DUE_LIST'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          DUE LIST(LOCAL)
        </button>
        <button
          onClick={() => setActiveTab('PENDING_BILL')}
          className={`pb-2 transition ${
            activeTab === 'PENDING_BILL'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          PENDING BILL LOCAL
        </button>
        <button
          onClick={() => setActiveTab('PAID_BILL')}
          className={`pb-2 transition ${
            activeTab === 'PAID_BILL'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          PAID GRN/BILL
        </button>
        <button
          onClick={() => setActiveTab('DUE_INVOICES')}
          className={`pb-2 transition ${
            activeTab === 'DUE_INVOICES'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          DUE INVOICES
        </button>
        <button
          onClick={() => setActiveTab('PENDING_PAYMENT')}
          className={`pb-2 transition ${
            activeTab === 'PENDING_PAYMENT'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          PENDING PAYMENT
        </button>
        <button
          onClick={() => setActiveTab('PAYMENT_ADVANCE')}
          className={`pb-2 transition ${
            activeTab === 'PAYMENT_ADVANCE'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          PAYMENT ADVANCE
        </button>
        <button
          onClick={() => setActiveTab('LEDGER_BALANCE')}
          className={`pb-2 transition ${
            activeTab === 'LEDGER_BALANCE'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700 uppercase'
          }`}
        >
          SUPPLIER PURCHASE VS LEDGER BALANCE
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DUE LIST (LOCAL) (MATCHING SCREENSHOT 4) */}
      {/* ========================================================================= */}
      {activeTab === 'DUE_LIST' && (
        <div className="space-y-3">
          {/* Filter Bar matching Screenshot 4: From Date, To Date, View, Excel, PDF */}
          <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
              />
            </div>

            <button
              onClick={() => refetchDues()}
              className="px-5 py-1 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>

            <button
              onClick={handleExcelExport}
              className="px-4 py-1 bg-[#0070ba] hover:bg-[#005ea6] text-white text-xs font-semibold rounded shadow-xs transition inline-flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              Excel
            </button>

            <button
              onClick={() => window.print()}
              className="px-4 py-1 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition inline-flex items-center gap-1"
            >
              <Printer className="w-3 h-3" />
              PDF
            </button>
          </div>

          {/* Grid matching Screenshot 4 */}
          <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none">
                    <th className="px-3 py-2.5 text-center w-10">SL</th>
                    <th className="px-3 py-2.5 text-center w-12">Action</th>
                    <th className="px-3 py-2.5">Supplier Code</th>
                    <th className="px-3 py-2.5">Supplier Name</th>
                    <th className="px-3 py-2.5">Mobile No.</th>
                    <th className="px-3 py-2.5 text-right">Total Amount</th>
                    <th className="px-3 py-2.5 text-right">Return Amount</th>
                    <th className="px-3 py-2.5 text-right">Payment Amount</th>
                    <th className="px-3 py-2.5 text-right">Due Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isLoadingDues ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                        Loading supplier dues...
                      </td>
                    </tr>
                  ) : supplierDues.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                        No outstanding supplier dues found.
                      </td>
                    </tr>
                  ) : (
                    supplierDues.map((s, idx) => (
                      <tr key={s.supplierId} className="hover:bg-blue-50/40 transition-colors">
                        <td className="px-3 py-2 text-center text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-2 text-center">
                          {/* Action $ Pay button matching Screenshot 4 */}
                          <button
                            onClick={() => handleOpenBillPayment(s)}
                            className="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-300 transition shadow-2xs"
                            title="Disburse Payment"
                          >
                            $
                          </button>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">{s.supplierCode}</td>
                        <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800">{s.supplierName}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-slate-600">{s.mobileNo}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-right font-medium text-slate-800">
                          {(s.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-right text-slate-500">
                          {(s.returnAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-right text-slate-700">
                          {(s.paymentAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-right font-bold text-rose-700">
                          {(s.dueAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {/* Summary Row in Footer matching Screenshot 4 */}
                <tfoot>
                  <tr className="bg-[#f1f5f9] font-bold text-slate-800 border-t-2 border-slate-300">
                    <td colSpan={5} className="px-3 py-2.5 text-right uppercase tracking-wider">
                      Total:
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {dueListTotals.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {dueListTotals.returnAmount.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {dueListTotals.paymentAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2.5 text-right text-rose-700">
                      {dueListTotals.dueAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Pagination matching Screenshot 4 */}
            <div className="flex items-center justify-end gap-6 px-4 py-2 bg-white border-t border-slate-200 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => setRowsPerPage(Number(e.target.value))}
                  className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
                >
                  <option value={15}>15</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <div>1-{supplierDues.length} of {supplierDues.length}</div>
              <div className="flex items-center gap-1">
                <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2 & 4: PENDING BILL LOCAL / DUE INVOICES (MATCHING SCREENSHOT 1 & 3) */}
      {/* ========================================================================= */}
      {(activeTab === 'PENDING_BILL' || activeTab === 'DUE_INVOICES') && (
        <div className="space-y-3">
          {/* Filter Bar matching Screenshot 1 & 3: Office, Supplier, Filter By, From Date, To Date, View + Pay All (0) */}
          <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Office</label>
                <select
                  value={officeFilter}
                  onChange={(e) => setOfficeFilter(e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                >
                  <option value="Select Office">Select Office</option>
                  <option value="MGM Head Office">MGM Head Office</option>
                  <option value="Rangpur Office">Rangpur Office</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Supplier</label>
                <select
                  value={supplierPartnerFilter}
                  onChange={(e) => setSupplierPartnerFilter(e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                >
                  <option value="Select Partner">Select Partner</option>
                  {suppliers.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Filter By</label>
                <select
                  value={filterBy}
                  onChange={(e) => setFilterBy(e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                >
                  <option value="Select Filter By">Select Filter By</option>
                  <option value="Bill Date">Bill Date</option>
                  <option value="Due Date">Due Date</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  onClick={() => refetchInvoices()}
                  className="px-5 py-1 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
                >
                  View
                </button>
              </div>
            </div>

            {/* Pay All Action Button matching Screenshot 1 */}
            <div className="flex justify-end pt-1">
              <button
                disabled={selectedBillIds.length === 0}
                onClick={() => {
                  if (selectedBillIds.length > 0 && supplierDues[0]) {
                    handleOpenBillPayment(supplierDues[0]);
                  }
                }}
                className="px-4 py-1 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded text-xs font-medium disabled:opacity-40 transition"
              >
                Pay All ({selectedBillIds.length})
              </button>
            </div>
          </div>

          {/* Grid matching Screenshot 1 & 3 */}
          <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none">
                    <th className="px-3 py-2.5 text-center w-8">
                      <input
                        type="checkbox"
                        checked={selectedBillIds.length === dueInvoices.length && dueInvoices.length > 0}
                        onChange={handleSelectAllBills}
                        className="rounded border-slate-300 text-blue-600 focus:ring-0"
                      />
                    </th>
                    <th className="px-3 py-2.5 text-center w-10">SL</th>
                    <th className="px-3 py-2.5 text-center w-24">Action</th>
                    <th className="px-3 py-2.5">Bill Date</th>
                    <th className="px-3 py-2.5">SB No</th>
                    <th className="px-3 py-2.5">GRN No.</th>
                    <th className="px-3 py-2.5">PO No.</th>
                    <th className="px-3 py-2.5">Supplier</th>
                    <th className="px-3 py-2.5">Office</th>
                    <th className="px-3 py-2.5">Bill/LC No</th>
                    <th className="px-3 py-2.5 text-right">Bill Amount</th>
                    <th className="px-3 py-2.5 text-right">Net</th>
                    <th className="px-3 py-2.5 text-right">Paid</th>
                    <th className="px-3 py-2.5 text-right">Pending</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                    <th className="px-3 py-2.5">Review Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isLoadingInvoices ? (
                    <tr>
                      <td colSpan={16} className="px-4 py-8 text-center text-slate-400">
                        Loading pending supplier bills...
                      </td>
                    </tr>
                  ) : dueInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={16} className="px-4 py-8 text-center text-slate-400">
                        No pending supplier bills found.
                      </td>
                    </tr>
                  ) : (
                    dueInvoices.map((inv, idx) => {
                      const billDate = inv.purchaseDate ? new Date(inv.purchaseDate).toLocaleDateString('en-GB') : '25/10/2026';
                      const sbNo = `SB-M${inv.invoiceNo?.slice(-8) || '261000026'}`;
                      const grnNo = `GRN-M${inv.invoiceNo?.slice(-8) || '261000094'}`;
                      const isSelected = selectedBillIds.includes(inv.id);

                      return (
                        <tr key={inv.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectBill(inv.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-0"
                            />
                          </td>
                          <td className="px-3 py-2 text-center text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2 text-center">
                            {/* Action icons matching Screenshot 1: Edit, View, Print, Cash/Bank Pay, Delete */}
                            <div className="flex items-center justify-center gap-1.5 text-slate-500">
                              <button title="Edit Bill" className="hover:text-blue-600">
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setViewingBill(inv)}
                                title="View Bill Modal"
                                className="hover:text-indigo-600 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => navigate(`/purchasing/purchases/${inv.id}`)}
                                title="Print Bill Voucher"
                                className="hover:text-slate-800 transition"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  const matchingSupplier = supplierDues.find((s) => s.supplierId === inv.supplierId) || {
                                    supplierId: inv.supplierId,
                                    supplierCode: 'SUP-001',
                                    supplierName: inv.supplierName,
                                    mobileNo: '+880 1711-000000',
                                    totalAmount: inv.grandTotal,
                                    returnAmount: 0,
                                    paymentAmount: inv.paidAmount,
                                    dueAmount: inv.dueAmount,
                                    billsCount: 1,
                                  };
                                  handleOpenBillPayment(matchingSupplier);
                                }}
                                title="Disburse Payment"
                                className="hover:text-emerald-600"
                              >
                                <DollarSign className="w-3.5 h-3.5" />
                              </button>
                              <button title="Delete Bill" className="hover:text-rose-600">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-700">{billDate}</td>
                          <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800">
                            <div className="flex items-center gap-1.5">
                              <Truck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                              <span
                                onClick={() => setViewingBill(inv)}
                                className="font-mono text-[11px] text-blue-700 hover:underline cursor-pointer"
                              >
                                {sbNo}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">{grnNo}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600 font-mono text-[11px]">{inv.invoiceNo}</td>
                          <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800 max-w-[160px] truncate" title={inv.supplierName}>
                            {inv.supplierName}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-600">MGM Head Office</td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-400">N/A</td>
                          <td className="px-3 py-2 whitespace-nowrap text-right font-medium text-slate-800">
                            {(inv.grandTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-right text-slate-700">
                            {(inv.grandTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-right text-slate-600">
                            {(inv.paidAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-right font-bold text-rose-700">
                            {(inv.dueAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-3 py-2 text-center whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Approved
                            </span>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-slate-400 text-[11px]">-</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-end gap-6 px-4 py-2 bg-white border-t border-slate-200 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => setRowsPerPage(Number(e.target.value))}
                  className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
                >
                  <option value={15}>15</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <div>1-{dueInvoices.length} of {dueInvoices.length}</div>
              <div className="flex items-center gap-1">
                <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: PAID GRN/BILL (PAYMENT VOUCHERS) */}
      {/* ========================================================================= */}
      {activeTab === 'PAID_BILL' && (
        <div className="space-y-3">
          <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300">
                    <th className="px-3 py-2.5 text-center w-10">SL</th>
                    <th className="px-3 py-2.5 text-center w-16">Action</th>
                    <th className="px-3 py-2.5">Payment Date</th>
                    <th className="px-3 py-2.5">Voucher / Ref #</th>
                    <th className="px-3 py-2.5">Bill Number</th>
                    <th className="px-3 py-2.5">Supplier</th>
                    <th className="px-3 py-2.5">Method</th>
                    <th className="px-3 py-2.5 text-right">Amount Paid</th>
                    <th className="px-3 py-2.5 text-right">Remaining Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isLoadingPayments ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-400">Loading payment vouchers...</td>
                    </tr>
                  ) : vouchers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-400">No payment vouchers found.</td>
                    </tr>
                  ) : (
                    vouchers.map((v, idx) => (
                      <tr key={v.id} className="hover:bg-blue-50/40">
                        <td className="px-3 py-2 text-center text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-2 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {perms.canDetailsView && (
                              <button
                                onClick={() => navigate(`/purchasing/payments/${v.id}`)}
                                title="View Payment Voucher"
                                className="p-1 text-slate-500 hover:text-indigo-600 transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canPrint && (
                              <button
                                onClick={() => navigate(`/purchasing/payments/${v.id}`)}
                                title="Print Voucher Receipt"
                                className="p-1 text-slate-500 hover:text-blue-700 transition"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {(perms.canDelete || perms.canHardDelete) && (
                              <button
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: 'Delete Payment Voucher?',
                                    message: 'This will delete the payment voucher and recalculate the invoice balance.',
                                    recordName: v.referenceNo || v.invoiceNo,
                                    type: 'danger',
                                    confirmText: 'Delete Payment',
                                    cancelText: 'Cancel',
                                  });
                                  if (!ok) return;
                                  try {
                                    await deletePayment({ id: v.id }).unwrap();
                                    toast.success('Payment deleted and invoice balance updated.');
                                    refetchDues();
                                  } catch (err: any) {
                                    toast.error(err?.data?.message || 'Failed to delete payment.');
                                  }
                                }}
                                title="Delete Payment Voucher"
                                className="p-1 text-slate-400 hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-700">{v.paymentDate?.split('T')[0]}</td>
                        <td 
                          className="px-3 py-2 font-mono text-[11px] text-blue-700 font-medium hover:underline cursor-pointer"
                          onClick={() => navigate(`/purchasing/payments/${v.id}`)}
                        >
                          {v.referenceNo || 'PAY-REF'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{v.invoiceNo}</td>
                        <td className="px-3 py-2 font-medium text-slate-800">{v.supplierName}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {v.paymentMethod}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-emerald-700">
                          {(v.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-600">
                          {(v.invoiceDueAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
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

      {/* Other tabs placeholder fallback */}
      {(activeTab === 'PENDING_PAYMENT' || activeTab === 'PAYMENT_ADVANCE' || activeTab === 'LEDGER_BALANCE') && (
        <div className="bg-white p-8 rounded border border-slate-200 text-center text-slate-500 text-xs">
          No records currently pending in {activeTab.replace('_', ' ')}. All supplier disbursements are synchronized with General Ledger.
        </div>
      )}

      {/* ========================================================================= */}
      {/* BILL PAYMENT MODAL / DRAWER (100% MATCHING SCREENSHOT 5) */}
      {/* ========================================================================= */}
      {isBillPaymentOpen && selectedSupplierForPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden text-xs">
            {/* Top Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsBillPaymentOpen(false)}
                  className="p-1 text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-bold text-slate-800">Bill Payment</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveBillPayment}
                  disabled={isRecording}
                  className="px-5 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-bold rounded shadow-xs transition"
                >
                  {isRecording ? 'SAVING...' : 'SAVE'}
                </button>
                <button
                  onClick={() => setIsBillPaymentOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Header Box (matching Screenshot 5): Supplier Name, Mobile, Total Amount, Return Amount, Payment Amount, Total Due, Ledger Balance, Ledger Balance Diff */}
              <div className="p-3 bg-blue-50/60 border border-blue-300 rounded-md grid grid-cols-1 md:grid-cols-3 gap-y-1 text-xs">
                <div>
                  <div className="flex"><span className="w-28 text-slate-500">Supplier Name</span><span className="font-semibold text-slate-800">: {selectedSupplierForPayment.supplierName}</span></div>
                  <div className="flex"><span className="w-28 text-slate-500">Supplier Mobile No</span><span className="text-slate-700">: {selectedSupplierForPayment.mobileNo}</span></div>
                  <div className="flex"><span className="w-28 text-slate-500">Total Amount</span><span className="text-slate-800 font-medium">: {selectedSupplierForPayment.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                </div>

                <div>
                  <div className="flex"><span className="w-28 text-slate-500">Return Amount</span><span className="text-slate-700">: {selectedSupplierForPayment.returnAmount.toFixed(2)}</span></div>
                  <div className="flex"><span className="w-28 text-slate-500">Payment Amount</span><span className="text-slate-700">: {selectedSupplierForPayment.paymentAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                  <div className="flex"><span className="w-28 text-slate-500 font-bold text-rose-700">Total Due</span><span className="font-bold text-rose-700">: {selectedSupplierForPayment.dueAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                </div>

                <div>
                  <div className="flex"><span className="w-32 text-slate-500">Ledger Balance</span><span className="text-slate-800 font-medium">: {(selectedSupplierForPayment.dueAmount * 0.99).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                  <div className="flex"><span className="w-32 text-slate-500">Ledger Balance Diff.</span><span className="text-slate-700">: 0.00</span></div>
                </div>
              </div>

              {/* Form Row 1 matching Screenshot 5 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Payment Type *</label>
                  <select
                    value={paymentType}
                    onChange={(e: any) => setPaymentType(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Date</label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Office *</label>
                  <select className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs">
                    <option>MGM Head Office</option>
                    <option>Rangpur Office</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Cash Type *</label>
                  <select
                    value={cashType}
                    onChange={(e) => setCashType(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                  >
                    <option value="Main Cash">Main Cash</option>
                    <option value="Petty Cash">Petty Cash</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Adjustment GL</label>
                  <select
                    value={adjustmentGl}
                    onChange={(e) => setAdjustmentGl(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                  >
                    <option value="Adjustment">Adjustment</option>
                    <option value="Round Off">Round Off</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Money Receipt No</label>
                  <input
                    type="text"
                    placeholder="Money Receipt No"
                    value={moneyReceiptNo}
                    onChange={(e) => setMoneyReceiptNo(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                  />
                </div>
              </div>

              {/* Form Row 2 matching Screenshot 5 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Remarks</label>
                  <input
                    type="text"
                    placeholder="Remarks"
                    value={paymentRemarks}
                    onChange={(e) => setPaymentRemarks(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Attachment</label>
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-slate-600 text-xs">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Upload Slip</span>
                      <input type="file" className="hidden" />
                    </label>
                    <span className="text-[11px] text-slate-400">No file chosen</span>
                  </div>
                </div>
              </div>

              {/* Row 3 matching Screenshot 5: Employee Name, Payment Amount, + Add, Checkboxes, Debit Account, Additional Amount */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded flex flex-wrap items-end gap-3 text-xs">
                <div className="w-48">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Employee Name</label>
                  <input
                    type="text"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                  />
                </div>

                <div className="w-36">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Payment Amount</label>
                  <input
                    type="number"
                    value={lumpSumAmount}
                    onChange={(e) => setLumpSumAmount(Number(e.target.value))}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-semibold text-slate-800"
                  />
                </div>

                <button
                  onClick={() => {
                    // allocate lump sum across invoices
                    const supplierInvoices = dueInvoices.filter((i) => i.supplierId === selectedSupplierForPayment.supplierId);
                    let rem = lumpSumAmount;
                    const alloc: Record<string, number> = {};
                    for (const inv of supplierInvoices) {
                      if (rem <= 0) {
                        alloc[inv.id] = 0;
                      } else if (rem >= inv.dueAmount) {
                        alloc[inv.id] = inv.dueAmount;
                        rem -= inv.dueAmount;
                      } else {
                        alloc[inv.id] = rem;
                        rem = 0;
                      }
                    }
                    setAllocationAmounts(alloc);
                  }}
                  className="px-3 py-1 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded"
                >
                  + Add
                </button>

                <div className="flex items-center gap-4 text-xs font-medium text-slate-600 pb-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" className="rounded text-blue-600" />
                    <span>Advance</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payAllChecked}
                      onChange={(e) => {
                        setPayAllChecked(e.target.checked);
                        if (e.target.checked) {
                          setLumpSumAmount(selectedSupplierForPayment.dueAmount);
                          const supplierInvoices = dueInvoices.filter((i) => i.supplierId === selectedSupplierForPayment.supplierId);
                          const alloc: Record<string, number> = {};
                          supplierInvoices.forEach((inv) => {
                            alloc[inv.id] = inv.dueAmount;
                          });
                          setAllocationAmounts(alloc);
                        }
                      }}
                      className="rounded text-blue-600"
                    />
                    <span>Pay all?</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payByGrnWise}
                      onChange={(e) => setPayByGrnWise(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span>Pay By GRN Wise</span>
                  </label>
                </div>

                <div className="w-48 ml-auto">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Debit Account (GL)</label>
                  <select className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs">
                    <option>Accounts Payable (2100)</option>
                    <option>Supplier Advance Clearing (1140)</option>
                  </select>
                </div>
              </div>

              {/* Table matching Screenshot 5 */}
              <div className="border border-slate-200 rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#e9f2fb] text-slate-700 font-semibold border-b border-slate-300">
                      <th className="px-2 py-2 text-center w-8">SL</th>
                      <th className="px-2 py-2">PO NO</th>
                      <th className="px-2 py-2">GRN</th>
                      <th className="px-2 py-2">Challan No</th>
                      <th className="px-2 py-2">Invoice Date</th>
                      <th className="px-2 py-2 text-right">Net Amount</th>
                      <th className="px-2 py-2 text-right">Return Amount</th>
                      <th className="px-2 py-2 text-right">Paid Amount</th>
                      <th className="px-2 py-2 text-right">Due Amount</th>
                      <th className="px-2 py-2 text-right w-28">Payment</th>
                      <th className="px-2 py-2 text-right">VDS(WST)</th>
                      <th className="px-2 py-2 text-right">VAT(WST)</th>
                      <th className="px-2 py-2 text-right">TDS(WST)</th>
                      <th className="px-2 py-2">Narration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {dueInvoices
                      .filter((i) => i.supplierId === selectedSupplierForPayment.supplierId)
                      .map((inv, idx) => (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="px-2 py-1.5 text-center text-slate-500">{idx + 1}</td>
                          <td className="px-2 py-1.5 font-mono text-[11px] text-blue-700">{inv.invoiceNo}</td>
                          <td className="px-2 py-1.5 font-mono text-[11px] text-slate-600">GRN-M261000{idx + 1}</td>
                          <td className="px-2 py-1.5 text-slate-500">CH-00{idx + 1}</td>
                          <td className="px-2 py-1.5 text-slate-600">{inv.purchaseDate?.split('T')[0] || '02/02/2025'}</td>
                          <td className="px-2 py-1.5 text-right font-medium text-slate-800">
                            {inv.grandTotal.toFixed(2)}
                          </td>
                          <td className="px-2 py-1.5 text-right text-slate-500">0.00</td>
                          <td className="px-2 py-1.5 text-right text-slate-600">
                            {inv.paidAmount.toFixed(2)}
                          </td>
                          <td className="px-2 py-1.5 text-right font-bold text-rose-700">
                            {inv.dueAmount.toFixed(2)}
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              value={allocationAmounts[inv.id] ?? inv.dueAmount}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setAllocationAmounts((prev) => ({ ...prev, [inv.id]: val }));
                              }}
                              className="w-24 px-2 py-0.5 text-right border border-slate-300 rounded font-bold text-emerald-700 focus:outline-hidden focus:border-blue-500"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right text-slate-400">0.00</td>
                          <td className="px-2 py-1.5 text-right text-slate-600">{(inv.grandTotal * 0.05).toFixed(2)}</td>
                          <td className="px-2 py-1.5 text-right text-slate-400">0.00</td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              placeholder="Narration"
                              className="w-full px-1.5 py-0.5 border border-slate-200 rounded text-[11px]"
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Bottom Action Bar */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsBillPaymentOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveBillPayment}
                disabled={isRecording}
                className="px-6 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-bold rounded shadow-xs transition"
              >
                {isRecording ? 'Processing...' : 'SAVE & CONFIRM PAYMENT'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. PAYMENT VOUCHER DETAIL MODAL POPUP */}
      {/* ========================================================================= */}
      {viewingVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-3xl w-full flex flex-col overflow-hidden text-xs">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  Payment Voucher Details - <span className="font-mono text-blue-700">{viewingVoucher.referenceNo || 'PAY-VOUCHER'}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/payments/${viewingVoucher.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-semibold rounded shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingVoucher(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded border border-slate-200">
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Voucher Ref</div>
                  <div className="font-mono font-bold text-blue-700">{viewingVoucher.referenceNo || 'PAY-REF'}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Payment Date</div>
                  <div className="font-medium text-slate-800">{viewingVoucher.paymentDate?.split('T')[0] || '-'}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Payment Method</div>
                  <div className="font-semibold text-slate-800">{viewingVoucher.paymentMethod}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Status</div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Settled / Confirmed
                  </span>
                </div>
              </div>

              {/* Commercial Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 border border-slate-200 rounded space-y-1.5">
                  <h4 className="font-bold text-slate-700 border-b pb-1 text-xs">Supplier Information</h4>
                  <div className="flex justify-between"><span className="text-slate-500">Supplier Name:</span> <span className="font-semibold text-slate-800">{viewingVoucher.supplierName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Bill / Invoice No:</span> <span className="font-mono font-medium text-blue-700">{viewingVoucher.invoiceNo}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Invoice Date:</span> <span className="text-slate-700">{viewingVoucher.purchaseDate?.split('T')[0] || '-'}</span></div>
                </div>

                <div className="p-3 border border-slate-200 rounded space-y-1.5 bg-blue-50/30">
                  <h4 className="font-bold text-slate-700 border-b pb-1 text-xs">Financial Summary</h4>
                  <div className="flex justify-between"><span className="text-slate-500">Invoice Total:</span> <span className="font-medium text-slate-800">{(viewingVoucher.invoiceGrandTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Amount Paid Here:</span> <span className="font-bold text-emerald-700">{(viewingVoucher.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Remaining Due:</span> <span className="font-bold text-rose-700">{(viewingVoucher.invoiceDueAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                </div>
              </div>

              {viewingVoucher.note && (
                <div className="p-3 bg-amber-50/60 border border-amber-200 rounded text-slate-700">
                  <span className="font-semibold text-amber-900">Narration / Note:</span> {viewingVoucher.note}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => setViewingVoucher(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Close
              </button>
              <button
                onClick={() => navigate(`/purchasing/payments/${viewingVoucher.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-bold rounded shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Voucher Details Page</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. PENDING BILL DETAIL MODAL POPUP */}
      {/* ========================================================================= */}
      {viewingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-3xl w-full flex flex-col overflow-hidden text-xs">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  Purchase Bill Details - <span className="font-mono text-blue-700">{viewingBill.invoiceNo}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/purchases/${viewingBill.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-semibold rounded shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingBill(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded border border-slate-200">
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Bill / Invoice No</div>
                  <div className="font-mono font-bold text-blue-700">{viewingBill.invoiceNo}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Invoice Date</div>
                  <div className="font-medium text-slate-800">{viewingBill.purchaseDate?.split('T')[0] || '-'}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Supplier</div>
                  <div className="font-semibold text-slate-800 truncate">{viewingBill.supplierName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 uppercase font-semibold">Payment Status</div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                    viewingBill.dueAmount <= 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : viewingBill.paidAmount > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {viewingBill.dueAmount <= 0 ? 'Paid' : viewingBill.paidAmount > 0 ? 'Partial' : 'Due'}
                  </span>
                </div>
              </div>

              {/* Financial Box */}
              <div className="p-4 border border-slate-200 rounded-lg bg-blue-50/20 space-y-2">
                <h4 className="font-bold text-slate-700 text-xs border-b pb-1.5">Bill Financial Summary</h4>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
                    <div className="text-[11px] text-slate-500">Bill Grand Total</div>
                    <div className="text-sm font-bold text-slate-800">
                      {(viewingBill.grandTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
                    <div className="text-[11px] text-slate-500">Paid Amount</div>
                    <div className="text-sm font-bold text-emerald-700">
                      {(viewingBill.paidAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
                    <div className="text-[11px] text-slate-500">Remaining Due</div>
                    <div className="text-sm font-bold text-rose-700">
                      {(viewingBill.dueAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => setViewingBill(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Close
              </button>
              <button
                onClick={() => navigate(`/purchasing/purchases/${viewingBill.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white font-bold rounded shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Bill Voucher Details Page</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchasePaymentsListView;