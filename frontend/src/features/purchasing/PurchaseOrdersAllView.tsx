import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Trash,
  Printer,
  Download,
  X,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Send,
  Truck,
  Building2,
  Calendar,
  DollarSign,
  Clock,
  ChevronLeft,
  ChevronRight,
  Check,
  XCircle,
  FileSpreadsheet
} from 'lucide-react';
import {
  useGetPurchaseOrdersListQuery,
  useDeletePurchaseOrderFullMutation,
  useHardDeletePurchaseOrderMutation,
  useSendPurchaseOrderMutation,
  useCompletePurchaseOrderMutation,
  useCancelPurchaseOrderMutation,
  useApprovePurchaseOrderMutation,
  useGetSuppliersQuery,
  type PurchaseOrderListItem,
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

export function PurchaseOrdersAllView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.PurchaseOrders');

  // Active Tab (matching Screenshot 1)
  const [activeTab, setActiveTab] = useState<'LOCAL' | 'FOREIGN' | 'INDENTING' | 'SUMMARY' | 'METHOD'>('LOCAL');

  // Filters State (matching Screenshot 1 Filter Bar)
  const [officeFilter, setOfficeFilter] = useState('Select Office');
  const [statusFilter, setStatusFilter] = useState('all');
  const [filterBy, setFilterBy] = useState('Filter By');
  const [createdByFilter, setCreatedByFilter] = useState('Created By');
  const [supplierSearch, setSupplierSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination (matching Screenshot 1)
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & Actions
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [viewOrderId, setViewOrderId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<'ITEM_LIST' | 'ADVANCE_PAYMENT'>('ITEM_LIST');
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Queries
  const { data, isLoading, refetch, isFetching } = useGetPurchaseOrdersListQuery({
    search: searchTerm || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    supplierId: supplierSearch && supplierSearch !== 'all' ? supplierSearch : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: suppliers = [] } = useGetSuppliersQuery();

  // Mutations
  const [deleteOrder, { isLoading: isDeleting }] = useDeletePurchaseOrderFullMutation();
  const [hardDeleteOrder] = useHardDeletePurchaseOrderMutation();
  const [sendOrder] = useSendPurchaseOrderMutation();

  const handleHardDeleteOrder = async (id: string, poNumber: string) => {
    const confirmed = await confirm({
      title: 'Permanent Hard Delete?',
      message: 'This will permanently purge this Purchase Order and its line items from PostgreSQL.',
      recordName: poNumber,
      type: 'danger',
      confirmText: 'Purge Permanently',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await hardDeleteOrder({ id }).unwrap();
      toast.success(`PO ${poNumber} permanently deleted.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to permanently delete PO.');
    }
  };
  const [completeOrder] = useCompletePurchaseOrderMutation();
  const [cancelOrder] = useCancelPurchaseOrderMutation();
  const [approveOrder] = useApprovePurchaseOrderMutation();

  const handleApproveStep = async (order: PurchaseOrderListItem) => {
    const confirmed = await confirm({
      title: 'Approve PO Step',
      message: `Approve ${order.poNumber}${order.totalApprovalSteps ? ` (Step ${order.currentApprovalStep || 1}/${order.totalApprovalSteps}${order.currentApproverRole ? ` • ${order.currentApproverRole}` : ''})` : ''}?`,
      confirmText: 'Approve',
      type: 'info',
    });
    if (!confirmed) return;
    try {
      await approveOrder(order.id).unwrap();
      toast.success(`Approved step for ${order.poNumber}`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve PO step.');
    }
  };

  const orders = data?.items || [];
  const selectedOrder = orders.find((o) => o.id === viewOrderId);

  // Status Badge Component
  const renderStatusBadge = (status: string, order?: PurchaseOrderListItem) => {
    const s = (status || 'draft').toLowerCase();
    const stepInfo = order?.totalApprovalSteps && order.totalApprovalSteps > 0 && ['draft', 'review', 'pending', 'pending_approval'].includes(s)
      ? ` (${order.currentApprovalStep || 1}/${order.totalApprovalSteps}${order.currentApproverRole ? ` • ${order.currentApproverRole}` : ''})`
      : '';
    switch (s) {
      case 'completed':
      case 'received':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Completed
          </span>
        );
      case 'approved':
      case 'sent':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Approved
          </span>
        );
      case 'review':
      case 'draft':
      case 'pending':
      case 'pending_approval':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
            {s === 'pending_approval' ? 'Pending Approval' : 'Review'}{stepInfo}
          </span>
        );
      case 'rejected':
      case 'cancelled':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            {s === 'rejected' ? 'Rejected' : 'Cancelled'}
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

  const handleSendOrder = async (id: string) => {
    try {
      await sendOrder(id).unwrap();
      showToast('Purchase order sent to supplier successfully');
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to send purchase order', 'error');
    }
  };

  const handleCancelOrder = async (id: string, poNumber?: string) => {
    const confirmed = await confirm({
      title: 'Cancel Purchase Order?',
      message: 'Are you sure you want to cancel this purchase order? Active receiving and delivery tracking will be stopped.',
      recordName: poNumber,
      type: 'warning',
      confirmText: 'Yes, Cancel Order',
      cancelText: 'Keep It',
    });
    if (!confirmed) return;

    try {
      await cancelOrder(id).unwrap();
      showToast('Purchase order cancelled');
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to cancel order', 'error');
    }
  };

  const handleDeleteOrder = async () => {
    if (!deleteId) return;
    try {
      await deleteOrder(deleteId).unwrap();
      showToast('Purchase order deleted successfully');
      setDeleteId(null);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to delete order', 'error');
    }
  };

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,PO Date,Rece. Date,Reference No,PO No,Office,Project/Outlet/Ref.,Supplier,Created By,Amount (BDT),Status']
        .concat(
          orders.map((o, idx) =>
            [
              idx + 1,
              o.orderDate?.split('T')[0] || '',
              o.expectedDeliveryDate?.split('T')[0] || '',
              'PR-' + (o.poNumber?.slice(-6) || 'N/A'),
              o.poNumber,
              'MGM Head Office',
              'Head Office',
              `"${o.supplierName}"`,
              'Admin User',
              o.totalAmount || 0,
              o.status,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Purchase_Orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Purchase Order</h1>
        <div className="flex items-center gap-2">
          {/* Search box matching screenshot */}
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

          {/* Create Local Order Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/orders/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Local Order</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row (matching Screenshot 1: LOCAL PO, FOREIGN PO, INDENTING PO, REQUISITION SUMMARY, PURCHASE METHOD) */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('LOCAL')}
          className={`pb-2 transition ${
            activeTab === 'LOCAL'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          LOCAL PO
        </button>
        <button
          onClick={() => setActiveTab('FOREIGN')}
          className={`pb-2 transition ${
            activeTab === 'FOREIGN'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          FOREIGN PO
        </button>
        <button
          onClick={() => setActiveTab('INDENTING')}
          className={`pb-2 transition ${
            activeTab === 'INDENTING'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          INDENTING PO
        </button>
        <button
          onClick={() => setActiveTab('SUMMARY')}
          className={`pb-2 transition ${
            activeTab === 'SUMMARY'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          REQUISITION SUMMARY
        </button>
        <button
          onClick={() => setActiveTab('METHOD')}
          className={`pb-2 transition ${
            activeTab === 'METHOD'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          PURCHASE METHOD
        </button>
        <button
          onClick={() => navigate('/purchasing/reports')}
          className="pb-2 text-slate-500 dark:text-slate-400 hover:text-blue-700 transition uppercase flex items-center gap-1.5"
          title="Open Purchase Order & Procurement Reports"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
          PO REPORTS
        </button>
      </div>

      {/* Filter Bar (matching Screenshot 1: Office, Filter By, Created By, Select Supplier, From Date, To Date, View) */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {/* Office */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Office</label>
            <select
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="Select Office">Select Office</option>
              <option value="MGM Head Office">MGM Head Office</option>
              <option value="Rangpur Office">Rangpur Office</option>
              <option value="Chattogram Branch">Chattogram Branch</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending / Review</option>
              <option value="approved">Approved</option>
              <option value="sent">Sent</option>
              <option value="partial">Partial</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Created By */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Created By</label>
            <select
              value={createdByFilter}
              onChange={(e) => setCreatedByFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="Created By">Created By</option>
              <option value="Admin User">Admin User</option>
              <option value="Procurement Officer">Procurement Officer</option>
            </select>
          </div>

          {/* Select Supplier (searchable min 3 letters) */}
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Select Supplier</label>
            <select
              value={supplierSearch}
              onChange={(e) => setSupplierSearch(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">Select/Search Supplier (min 3 letters)</option>
              {suppliers.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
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

        {/* View Button */}
        <div>
          <button
            onClick={() => refetch()}
            className="px-5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
          >
            View
          </button>
        </div>
      </div>

      {/* Main Table Matching Screenshot 1 */}
      <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                <th className="px-2 py-1.5 text-center w-10">SL</th>
                <th className="px-2 py-1.5 text-center w-28">Actions</th>
                <th className="px-2 py-1.5">PO Date</th>
                <th className="px-2 py-1.5">Rece. Date</th>
                <th className="px-2 py-1.5">Reference No</th>
                <th className="px-2 py-1.5">PO No</th>
                <th className="px-2 py-1.5">Office</th>
                <th className="px-2 py-1.5">Project/Outlet/Ref.</th>
                <th className="px-2 py-1.5">Supplier</th>
                <th className="px-2 py-1.5">Created By</th>
                <th className="px-2 py-1.5 text-right">Amount (BDT)</th>
                <th className="px-2 py-1.5">ETA Estimated Time of Arrival</th>
                <th className="px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
              {isLoading ? (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading purchase orders...
                    </div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-slate-400">
                    No purchase orders found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                orders.map((order, idx) => {
                  const sl = idx + 1;
                  const poDate = order.orderDate ? new Date(order.orderDate).toLocaleDateString('en-GB') : '-';
                  const receDate = order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toLocaleDateString('en-GB') : poDate;
                  const refNo = order.csNumber || order.requisitionNo || order.rfqCode || 'Direct';

                  return (
                    <tr key={order.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                      <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">{sl}</td>
                      <td className="px-2 py-1 text-center">
                        {/* Action Icons matching Screenshot 1: Edit, Send/Inward, View, Cancel, Print */}
                        <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                          {perms.canUpdate && (
                            <button
                              onClick={() => navigate(`/purchasing/orders/${order.id}/edit`)}
                              title="Edit Order"
                              className="hover:text-blue-600 transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canApprove && ['draft', 'review', 'pending', 'pending_approval'].includes((order.status || '').toLowerCase()) && (
                            <button
                              onClick={() => handleApproveStep(order)}
                              title="Approve Step"
                              className="hover:text-emerald-600 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canApprove && ['approved', 'sent', 'partial'].includes((order.status || '').toLowerCase()) && (
                            <button
                              onClick={() => navigate(`/purchasing/orders/${order.id}/receive`)}
                              title="Receive Goods (GRN)"
                              className="hover:text-emerald-600 transition"
                            >
                              <Truck className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canDetailsView && (
                            <button
                              onClick={() => navigate(`/purchasing/orders/${order.id}`)}
                              title="View PO Details"
                              className="hover:text-indigo-600 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canDelete && (
                            <button
                              onClick={() => handleCancelOrder(order.id, order.poNumber)}
                              title="Cancel Order"
                              className="hover:text-rose-600 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canHardDelete && (
                            <button
                              onClick={() => handleHardDeleteOrder(order.id, order.poNumber)}
                              title="Permanent Hard Delete"
                              className="text-slate-400 hover:text-red-700 transition"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {perms.canPrint && (
                            <button
                              onClick={() => navigate(`/purchasing/orders/${order.id}`)}
                              title="Print PO Voucher (Full Page)"
                              className="hover:text-slate-800 dark:text-white transition"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{poDate}</td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{receDate}</td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-[11px]">{refNo}</td>
                      <td className="px-2 py-1 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer" onClick={() => navigate(`/purchasing/orders/${order.id}`)}>
                        {order.poNumber}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">MGM Head Office</td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-500 dark:text-slate-400">-</td>
                      <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white max-w-[180px] truncate" title={order.supplierName}>
                        {order.supplierName}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">Admin User</td>
                      <td className="px-2 py-1 whitespace-nowrap text-right font-medium text-slate-800 dark:text-white">
                        {(order.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-500 dark:text-slate-400 text-[11px]">
                        00.00h (Mon, Nov 02)
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        {renderStatusBadge(order.status, order)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {orders.length > 0 && (
              <tfoot className="sticky bottom-0 z-10">
                <tr className="bg-slate-50 dark:bg-[#1f2226] border-t-2 border-slate-200 dark:border-[#2a2f34] font-bold text-xs">
                  <td colSpan={10} className="px-2 py-1.5 text-right text-slate-700 dark:text-[#ced4da]">
                    Total ({orders.length} Orders):
                  </td>
                  <td className="px-2 py-1.5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    ৳{orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0).toLocaleString('en-US', {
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

        {/* Footer Pagination Matching Screenshot 1: Rows per page: 50 v, 1-37 of 37, < > */}
        <div className="flex items-center justify-end gap-6 px-3 py-1.5 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => setRowsPerPage(Number(e.target.value))}
              className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da]"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div>
            1-{orders.length} of {orders.length}
          </div>

          <div className="flex items-center gap-1">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:text-[#ced4da] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={true}
              className="p-1 text-slate-400 hover:text-slate-700 dark:text-[#ced4da] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PURCHASE ORDER DETAILS POPUP MODAL */}
      {/* ========================================================================= */}
      {viewOrderId && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-300 dark:border-slate-700 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden text-xs">
            {/* Modal Top Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Purchase Order Details</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {selectedOrder.poNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/orders/${selectedOrder.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition"
                  title="Open Printable Details Page"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={handleExcelExport}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shadow-2xs"
                  title="Export Excel"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  onClick={() => setViewOrderId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Header Box: Office Name | TOTAL: ... | PO-Number */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg">
                <span className="font-bold text-slate-800 dark:text-slate-200">Office Name: MGM Head Office</span>
                <span className="font-bold text-blue-800 dark:text-blue-400 text-sm">
                  TOTAL: {(selectedOrder.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} |{' '}
                  <span className="text-blue-900 dark:text-blue-300 font-mono">{selectedOrder.poNumber}</span>
                </span>
              </div>

              {/* Two Column Grid of Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5 text-xs">
                {/* Left Column */}
                <div className="space-y-1">
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Supplier Name</span><span className="text-slate-800 dark:text-slate-200 font-medium">: {selectedOrder.supplierName}</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Supplier Address</span><span className="text-slate-700 dark:text-slate-300">: Dhaka Commercial Area</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Supplier Mobile</span><span className="text-slate-700 dark:text-slate-300">: +880 1711-234567</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Approved By</span><span className="text-slate-700 dark:text-slate-300">: Super Admin</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Status</span><span className="text-emerald-700 dark:text-emerald-400 font-semibold">: {selectedOrder.status}</span></div>
                </div>

                {/* Right Column */}
                <div className="space-y-1">
                  <div className="flex"><span className="w-44 text-slate-500 dark:text-slate-400">Order Date</span><span className="text-slate-700 dark:text-slate-300">: {selectedOrder.orderDate?.split('T')[0] || '2026-10-26'}</span></div>
                  <div className="flex"><span className="w-44 text-slate-500 dark:text-slate-400">Expected Delivery</span><span className="text-slate-700 dark:text-slate-300">: {selectedOrder.expectedDeliveryDate?.split('T')[0] || '2026-11-02'}</span></div>
                  <div className="flex"><span className="w-44 text-slate-500 dark:text-slate-400">Shipping Address</span><span className="text-slate-700 dark:text-slate-300">: MGM Central Warehouse</span></div>
                  <div className="flex"><span className="w-44 text-slate-500 dark:text-slate-400">Created By</span><span className="text-slate-700 dark:text-slate-300">: Admin User</span></div>
                  <div className="flex"><span className="w-44 text-slate-500 dark:text-slate-400">VAT/Tax</span><span className="text-blue-700 dark:text-blue-400 font-medium">: Exclusive</span></div>
                </div>
              </div>

              {/* Tabs: ITEM LIST, ADVANCE PAYMENT DETAILS */}
              <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 pt-2">
                <button
                  onClick={() => setModalTab('ITEM_LIST')}
                  className={`pb-1.5 transition ${
                    modalTab === 'ITEM_LIST'
                      ? 'text-blue-700 dark:text-blue-400 border-b-2 border-blue-700 dark:border-blue-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
                  }`}
                >
                  ITEM LIST
                </button>
                <button
                  onClick={() => setModalTab('ADVANCE_PAYMENT')}
                  className={`pb-1.5 transition ${
                    modalTab === 'ADVANCE_PAYMENT'
                      ? 'text-blue-700 dark:text-blue-400 border-b-2 border-blue-700 dark:border-blue-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
                  }`}
                >
                  ADVANCE PAYMENT DETAILS
                </button>
              </div>

              {/* Items Table */}
              {modalTab === 'ITEM_LIST' && (
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e9f2fb] dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold border-b border-slate-300 dark:border-slate-700">
                        <th className="px-2 py-1 text-center w-10">SL</th>
                        <th className="px-2 py-1">Item / Specification</th>
                        <th className="px-2 py-1 text-center">Order Quantity</th>
                        <th className="px-2 py-1 text-right">Unit Price</th>
                        <th className="px-2 py-1 text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">1</td>
                        <td className="px-2 py-1">
                          <p className="font-semibold text-slate-900 dark:text-white">Commercial Procurement Consignment</p>
                          <span className="font-mono text-[11px] text-slate-400">Standard Specifications</span>
                        </td>
                        <td className="px-2 py-1 text-center text-slate-700 dark:text-slate-300 font-bold">{selectedOrder.itemsCount || 10}.00 (PCS)</td>
                        <td className="px-2 py-1 text-right font-medium text-slate-700 dark:text-slate-300">
                          {((selectedOrder.totalAmount || 20000) / (selectedOrder.itemsCount || 10)).toFixed(2)}
                        </td>
                        <td className="px-2 py-1 text-right font-bold text-slate-900 dark:text-white">
                          {(selectedOrder.totalAmount || 20000).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {modalTab === 'ADVANCE_PAYMENT' && (
                <div className="p-6 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-slate-500 dark:text-slate-400">
                  No advance payments recorded against this purchase order.
                </div>
              )}
            </div>

            {/* Modal Footer with Print and Close button */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <button
                onClick={() => navigate(`/purchasing/orders/${selectedOrder.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print Voucher Details Page</span>
              </button>
              <button
                onClick={() => setViewOrderId(null)}
                className="px-4 py-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 uppercase tracking-wider transition"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseOrdersAllView;