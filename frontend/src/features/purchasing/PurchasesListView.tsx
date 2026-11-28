import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Trash,
  CheckCircle,
  XCircle,
  DollarSign,
  Package,
  FileText,
  Calendar,
  AlertCircle,
  CreditCard,
  RefreshCw,
  Clock,
  CheckCircle2,
  Download,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  useGetPurchasesQuery,
  useGetPurchaseByIdQuery,
  useDeletePurchaseMutation,
  useHardDeletePurchaseMutation,
  useCompletePurchaseMutation,
  useCancelPurchaseMutation,
  useRecordPurchasePaymentMutation,
  useGetSuppliersQuery,
  type PurchaseListItem,
} from './purchasingApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function PurchasesListView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.Invoices');

  // Active Tab
  const [activeTab, setActiveTab] = useState<'ALL' | 'COMPLETED' | 'PENDING' | 'DUE' | 'PAID'>('ALL');

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal states
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [paymentModalItem, setPaymentModalItem] = useState<PurchaseListItem | null>(null);
  const [viewingPurchaseId, setViewingPurchaseId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Queries
  const { data, isLoading, refetch, isFetching } = useGetPurchasesQuery({
    search: searchTerm || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    paymentStatus: paymentStatusFilter === 'all' ? undefined : paymentStatusFilter,
    supplierId: supplierFilter === 'all' ? undefined : supplierFilter,
    warehouseId: warehouseFilter === 'all' ? undefined : warehouseFilter,
  });

  const { data: warehouses } = useGetWarehousesQuery();
  const { data: suppliers } = useGetSuppliersQuery();
  const { data: viewingPurchaseDetail, isLoading: isLoadingViewingPurchase } = useGetPurchaseByIdQuery(
    { id: viewingPurchaseId || '' },
    { skip: !viewingPurchaseId }
  );

  // Mutations
  const [deletePurchase, { isLoading: isDeleting }] = useDeletePurchaseMutation();
  const [hardDeletePurchase] = useHardDeletePurchaseMutation();

  const handleHardDeletePurchase = async (purchase: PurchaseListItem) => {
    const confirmed = await confirm({
      title: 'Permanent Hard Delete?',
      message: 'Permanently purge this Purchase Invoice and its items/payments from PostgreSQL?',
      recordName: purchase.invoiceNo,
      type: 'danger',
      confirmText: 'Purge Permanently',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await hardDeletePurchase({ id: purchase.id }).unwrap();
      toast.success(`Invoice ${purchase.invoiceNo} permanently deleted.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to permanently delete invoice.');
    }
  };
  const [completePurchase, { isLoading: isCompleting }] = useCompletePurchaseMutation();
  const [cancelPurchase, { isLoading: isCancelling }] = useCancelPurchaseMutation();
  const [recordPayment, { isLoading: isRecordingPayment }] = useRecordPurchasePaymentMutation();

  const purchases = data?.items || [];

  // Tab Filtering
  const filteredPurchases = useMemo(() => {
    return purchases.filter((p) => {
      if (activeTab === 'COMPLETED') return p.purchaseStatus === 'completed';
      if (activeTab === 'PENDING') return p.purchaseStatus === 'pending' || p.purchaseStatus === 'received';
      if (activeTab === 'DUE') return p.dueAmount > 0;
      if (activeTab === 'PAID') return p.paymentStatus?.toLowerCase() === 'paid';
      return true;
    });
  }, [purchases, activeTab]);

  // Paginated Slice
  const totalItems = filteredPurchases.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedPurchases = filteredPurchases.slice(startIndex, startIndex + rowsPerPage);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deletePurchase({ id: deleteId }).unwrap();
      showToast('Purchase invoice deleted successfully.');
      setDeleteId(null);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to delete purchase invoice.', 'error');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await completePurchase(id).unwrap();
      showToast('Purchase invoice marked as completed.');
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to mark as completed.', 'error');
    }
  };

  const handleCancel = async (id: string, invoiceNo?: string) => {
    const confirmed = await confirm({
      title: 'Cancel Purchase Invoice?',
      message: 'Are you sure you want to cancel this purchase invoice? Linked inventory valuation and payables will be reversed.',
      recordName: invoiceNo,
      type: 'warning',
      confirmText: 'Yes, Cancel Invoice',
      cancelText: 'Keep It',
    });
    if (!confirmed) return;

    try {
      await cancelPurchase(id).unwrap();
      showToast('Purchase invoice cancelled.');
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to cancel invoice.', 'error');
    }
  };

  const handleOpenPaymentModal = (item: PurchaseListItem) => {
    setPaymentModalItem(item);
    setPaymentAmount(item.dueAmount > 0 ? item.dueAmount.toString() : '');
    setPaymentMethod('Cash');
    setPaymentReference('');
    setPaymentNote('');
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalItem) return;

    const amountNum = parseFloat(paymentAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast('Please enter a valid payment amount greater than zero.', 'error');
      return;
    }

    try {
      await recordPayment({
        id: paymentModalItem.id,
        data: {
          supplierId: paymentModalItem.supplierId,
          amount: amountNum,
          paymentMethod,
          referenceNo: paymentReference || undefined,
          note: paymentNote || undefined,
          paymentDate: new Date().toISOString(),
        },
      }).unwrap();

      showToast(`Payment of ৳${amountNum.toLocaleString()} recorded successfully.`);
      setPaymentModalItem(null);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to record payment.', 'error');
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Bill Date,Invoice No,Supplier,Warehouse,Qty,Grand Total (BDT),Paid (BDT),Due (BDT),Payment Status,Status']
        .concat(
          filteredPurchases.map((p, idx) =>
            [
              idx + 1,
              p.purchaseDate?.split('T')[0] || '',
              p.invoiceNo,
              `"${p.supplierName}"`,
              p.warehouseName || 'Main Warehouse',
              p.totalQty,
              p.grandTotal || 0,
              p.paidAmount || 0,
              p.dueAmount || 0,
              p.paymentStatus,
              p.purchaseStatus,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Purchase_Invoices_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'completed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Completed
          </span>
        );
      case 'received':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Received
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            Pending
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-slate-100 dark:bg-[#31363c] text-slate-700 dark:text-[#ced4da] border border-slate-200 dark:border-[#2a2f34]">
            {status}
          </span>
        );
    }
  };

  const renderPaymentStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'paid':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Paid
          </span>
        );
      case 'partial':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            Partial
          </span>
        );
      case 'unpaid':
      case 'due':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            Unpaid
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5">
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
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Purchase Bills & Invoices</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Input */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded-lg shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          )}

          {/* Create Purchase Bill Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/purchases/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Purchase Bill</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`pb-2 transition ${
            activeTab === 'ALL'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          ALL PURCHASES
        </button>
        <button
          onClick={() => setActiveTab('COMPLETED')}
          className={`pb-2 transition ${
            activeTab === 'COMPLETED'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          COMPLETED
        </button>
        <button
          onClick={() => setActiveTab('PENDING')}
          className={`pb-2 transition ${
            activeTab === 'PENDING'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          PENDING / RECEIVING
        </button>
        <button
          onClick={() => setActiveTab('DUE')}
          className={`pb-2 transition ${
            activeTab === 'DUE'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          DUE / UNPAID
        </button>
        <button
          onClick={() => setActiveTab('PAID')}
          className={`pb-2 transition ${
            activeTab === 'PAID'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          PAID INVOICES
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {/* Supplier */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Select Supplier</label>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Suppliers</option>
              {suppliers?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Warehouse */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Warehouse</label>
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Warehouses</option>
              {warehouses?.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Purchase Status */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Purchase Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="received">Received</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Payment Status */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Payment Status</label>
            <select
              value={paymentStatusFilter}
              onChange={(e) => setPaymentStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>

          {/* From Date */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            />
          </div>

          {/* To Date */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            />
          </div>
        </div>

        {/* View Action Button */}
        <div>
          <button
            onClick={() => refetch()}
            className="px-5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
          >
            View
          </button>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                <th className="px-2 py-1.5 text-center w-10">SL</th>
                <th className="px-2 py-1.5 text-center w-28">Actions</th>
                <th className="px-2 py-1.5">Date</th>
                <th className="px-2 py-1.5">Invoice No</th>
                <th className="px-2 py-1.5">Supplier</th>
                <th className="px-2 py-1.5">Warehouse</th>
                <th className="px-2 py-1.5 text-right">Qty</th>
                <th className="px-2 py-1.5 text-right">Grand Total (BDT)</th>
                <th className="px-2 py-1.5 text-right">Paid (BDT)</th>
                <th className="px-2 py-1.5 text-right">Due (BDT)</th>
                <th className="px-2 py-1.5 text-center">Payment</th>
                <th className="px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
              {isLoading ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading purchase invoices...
                    </div>
                  </td>
                </tr>
              ) : paginatedPurchases.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                    No purchase records found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedPurchases.map((purchase, idx) => {
                  const sl = startIndex + idx + 1;
                  const billDate = purchase.purchaseDate
                    ? new Date(purchase.purchaseDate).toLocaleDateString('en-GB')
                    : '-';

                  return (
                    <tr key={purchase.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                      <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">{sl}</td>
                      <td className="px-2 py-1 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                          {/* View Invoice Details Page */}
                          <button
                            onClick={() => navigate(`/purchasing/purchases/${purchase.id}`)}
                            title="View Invoice Details"
                            className="hover:text-indigo-600 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Invoice */}
                          <button
                            onClick={() => navigate(`/purchasing/purchases/${purchase.id}/edit`)}
                            title="Edit Purchase"
                            className="hover:text-blue-600 transition"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Record Payment */}
                          {purchase.dueAmount > 0 && (
                            <button
                              onClick={() => handleOpenPaymentModal(purchase)}
                              title="Record Payment"
                              className="hover:text-emerald-600 transition"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Mark Complete */}
                          {perms.canApprove && purchase.purchaseStatus !== 'completed' && (
                            <button
                              onClick={() => handleComplete(purchase.id)}
                              title="Mark Completed"
                              className="hover:text-teal-600 transition"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Cancel */}
                          {perms.canApprove && purchase.purchaseStatus !== 'cancelled' && (
                            <button
                              onClick={() => handleCancel(purchase.id, purchase.invoiceNo)}
                              title="Cancel Invoice"
                              className="hover:text-amber-600 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Soft Delete */}
                          {perms.canDelete && (
                            <button
                              onClick={() => setDeleteId(purchase.id)}
                              title="Delete Purchase"
                              className="hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Hard Delete */}
                          {perms.canHardDelete && (
                            <button
                              onClick={() => handleHardDeletePurchase(purchase)}
                              title="Permanent Hard Delete"
                              className="text-slate-400 hover:text-red-700 transition"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Print */}
                          {perms.canPrint && (
                            <button
                              onClick={() => navigate(`/purchasing/purchases/${purchase.id}`)}
                              title="Print Invoice"
                              className="hover:text-slate-800 dark:text-white transition"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{billDate}</td>
                      <td
                        className="px-2 py-1 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer font-mono"
                        onClick={() => navigate(`/purchasing/purchases/${purchase.id}`)}
                      >
                        {purchase.invoiceNo}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white max-w-[180px] truncate" title={purchase.supplierName}>
                        {purchase.supplierName}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {purchase.warehouseName || 'Main Warehouse'}
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap text-slate-700 dark:text-[#ced4da]">
                        {purchase.totalQty} items
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap font-medium text-slate-800 dark:text-white">
                        {purchase.grandTotal.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap font-medium text-emerald-700">
                        {purchase.paidAmount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap font-medium">
                        <span className={purchase.dueAmount > 0 ? 'text-rose-600 font-semibold' : 'text-slate-400'}>
                          {purchase.dueAmount.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        {renderPaymentStatusBadge(purchase.paymentStatus)}
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        {renderStatusBadge(purchase.purchaseStatus)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredPurchases.length > 0 && (
              <tfoot className="sticky bottom-0 z-10">
                <tr className="bg-slate-50 dark:bg-[#1f2226] border-t-2 border-slate-200 dark:border-[#2a2f34] font-bold text-xs">
                  <td colSpan={6} className="px-2 py-1.5 text-right text-slate-700 dark:text-[#ced4da]">
                    Total ({filteredPurchases.length} Bills):
                  </td>
                  <td className="px-2 py-1.5 text-right text-slate-800 dark:text-white whitespace-nowrap">
                    {filteredPurchases.reduce((sum, p) => sum + (Number(p.totalQty) || 0), 0)} items
                  </td>
                  <td className="px-2 py-1.5 text-right text-slate-900 dark:text-white whitespace-nowrap">
                    ৳{filteredPurchases.reduce((sum, p) => sum + (Number(p.grandTotal) || 0), 0).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-2 py-1.5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    ৳{filteredPurchases.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-2 py-1.5 text-right text-rose-600 dark:text-rose-400 whitespace-nowrap">
                    ৳{filteredPurchases.reduce((sum, p) => sum + (Number(p.dueAmount) || 0), 0).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td colSpan={2}></td>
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
              className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da]"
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
              className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-40 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Record Payment Modal */}
      {paymentModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-xl w-full max-w-md overflow-hidden text-slate-800 dark:text-white">
            <div className="px-5 py-3.5 bg-[#f8fafc] dark:bg-[#1a1d21] border-b border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Record Purchase Payment</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Invoice: {paymentModalItem.invoiceNo}</p>
              </div>
              <button
                onClick={() => setPaymentModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-4 space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-[#1f2226] rounded border border-slate-200 dark:border-[#2a2f34] space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Supplier:</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{paymentModalItem.supplierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Total Invoice:</span>
                  <span className="font-semibold text-slate-800 dark:text-white">৳{paymentModalItem.grandTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Currently Paid:</span>
                  <span className="font-semibold text-emerald-700">৳{paymentModalItem.paidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className="text-slate-700 dark:text-[#ced4da]">Remaining Due:</span>
                  <span className="text-rose-600">৳{paymentModalItem.dueAmount.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Payment Amount (৳) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer (EFTN/RTGS)</option>
                  <option value="Cheque">Cheque</option>
                  <option value="bKash / Nagad">Mobile Financial Services (bKash/Nagad)</option>
                  <option value="Corporate Card">Corporate Card</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Reference No / Cheque No / Trx ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. CHQ-998822 or TRX-5544"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Payment Note
                </label>
                <textarea
                  rows={2}
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-[#2a2f34]">
                <button
                  type="button"
                  onClick={() => setPaymentModalItem(null)}
                  className="px-3.5 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-50 dark:bg-[#1f2226] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecordingPayment}
                  className="px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded text-xs font-semibold transition disabled:opacity-50"
                >
                  {isRecordingPayment ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded max-w-sm w-full p-5 border border-slate-200 dark:border-[#2a2f34] shadow-xl space-y-3 text-slate-800 dark:text-white">
            <div className="flex items-center gap-2 text-rose-600">
              <Trash2 className="w-5 h-5" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Delete Purchase Invoice?</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to delete this purchase invoice? This will soft-delete the record and adjust accounts payable.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="px-3.5 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-50 dark:bg-[#1f2226]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PURCHASE INVOICE DETAIL MODAL POPUP */}
      {/* ========================================================================= */}
      {viewingPurchaseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto animate-in fade-in">
          <div className="bg-white dark:bg-[#262a2f] rounded-lg shadow-2xl border border-slate-300 dark:border-[#2a2f34] max-w-4xl w-full flex flex-col overflow-hidden text-xs">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226]">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-white">
                  Purchase Invoice Details - <span className="font-mono text-blue-700">{viewingPurchaseDetail?.invoiceNo || 'INV-DETAILS'}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/purchases/${viewingPurchaseId}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold rounded shadow-xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setViewingPurchaseId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:text-[#ced4da]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {isLoadingViewingPurchase ? (
                <div className="py-12 text-center text-slate-400">Loading purchase invoice details...</div>
              ) : viewingPurchaseDetail ? (
                <>
                  {/* Info Header */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-[#1f2226] p-3.5 rounded border border-slate-200 dark:border-[#2a2f34]">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Invoice No</div>
                      <div className="font-mono font-bold text-blue-700">{viewingPurchaseDetail.invoiceNo}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Date</div>
                      <div className="font-medium text-slate-800 dark:text-white">
                        {viewingPurchaseDetail.purchaseDate ? new Date(viewingPurchaseDetail.purchaseDate).toLocaleDateString('en-GB') : '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Supplier</div>
                      <div className="font-semibold text-slate-800 dark:text-white truncate">{viewingPurchaseDetail.supplierName}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Warehouse</div>
                      <div className="text-slate-700 dark:text-[#ced4da]">{viewingPurchaseDetail.warehouseName || 'Main Warehouse'}</div>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 dark:text-slate-400">Purchase Status:</span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 capitalize">
                        {viewingPurchaseDetail.purchaseStatus || 'completed'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 dark:text-slate-400">Payment Status:</span>
                      <span className={`px-2 py-0.5 rounded ${
                        viewingPurchaseDetail.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : viewingPurchaseDetail.paymentStatus === 'partial'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      } capitalize`}>
                        {viewingPurchaseDetail.paymentStatus || 'due'}
                      </span>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border border-slate-200 dark:border-[#2a2f34] rounded overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34]">
                          <th className="px-2.5 py-2 text-center w-8">SL</th>
                          <th className="px-2.5 py-2">Item / Description</th>
                          <th className="px-2.5 py-2">SKU</th>
                          <th className="px-2.5 py-2 text-right">Quantity</th>
                          <th className="px-2.5 py-2 text-right">Unit Price</th>
                          <th className="px-2.5 py-2 text-right">Tax</th>
                          <th className="px-2.5 py-2 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
                        {viewingPurchaseDetail.items && viewingPurchaseDetail.items.length > 0 ? (
                          viewingPurchaseDetail.items.map((item: any, idx: number) => (
                            <tr key={item.id || idx} className="hover:bg-slate-50 dark:bg-[#1f2226]">
                              <td className="px-2.5 py-1.5 text-center text-slate-500 dark:text-slate-400">{idx + 1}</td>
                              <td className="px-2.5 py-1.5 font-medium text-slate-800 dark:text-white">{item.productName}</td>
                              <td className="px-2.5 py-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{item.productSku || item.sku || '-'}</td>
                              <td className="px-2.5 py-1.5 text-right font-medium text-slate-700 dark:text-[#ced4da]">{item.quantity}</td>
                              <td className="px-2.5 py-1.5 text-right text-slate-700 dark:text-[#ced4da]">{Number(item.unitCost || 0).toFixed(2)}</td>
                              <td className="px-2.5 py-1.5 text-right text-slate-500 dark:text-slate-400">{Number(item.taxAmount || 0).toFixed(2)}</td>
                              <td className="px-2.5 py-1.5 text-right font-bold text-slate-900 dark:text-white">{Number(item.lineTotal || (item.quantity * item.unitCost) || 0).toFixed(2)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="px-3 py-4 text-center text-slate-400">No items available.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Financial Summary */}
                  <div className="flex justify-end">
                    <div className="w-72 bg-slate-50 dark:bg-[#1f2226] border border-slate-200 dark:border-[#2a2f34] rounded p-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Subtotal:</span>
                        <span className="font-medium text-slate-800 dark:text-white">{(viewingPurchaseDetail.subTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Tax Amount:</span>
                        <span className="font-medium text-slate-800 dark:text-white">{((viewingPurchaseDetail as any).taxAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Discount:</span>
                        <span className="font-medium text-slate-800 dark:text-white">{((viewingPurchaseDetail as any).discountAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-900 dark:text-white border-t border-slate-300 dark:border-[#2a2f34] pt-1 text-sm">
                        <span>Grand Total:</span>
                        <span className="text-blue-700">{(viewingPurchaseDetail.grandTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-emerald-700">
                        <span>Paid Amount:</span>
                        <span>{(viewingPurchaseDetail.paidAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between font-bold text-rose-700 border-t border-slate-200 dark:border-[#2a2f34] pt-1">
                        <span>Due Amount:</span>
                        <span>{(viewingPurchaseDetail.dueAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center text-slate-500 dark:text-slate-400">Invoice not found.</div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-[#2a2f34] bg-slate-50 dark:bg-[#1f2226] flex items-center justify-between">
              <button
                onClick={() => setViewingPurchaseId(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:text-white"
              >
                Close
              </button>
              <button
                onClick={() => navigate(`/purchasing/purchases/${viewingPurchaseId}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold rounded shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Invoice Details Page</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchasesListView;
