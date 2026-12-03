import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Printer,
  Download,
  X,
  AlertTriangle,
  CheckCircle2,
  Package,
  Calendar,
  DollarSign,
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  Truck,
  Receipt,
} from 'lucide-react';
import {
  useGetSalesOrdersQuery,
  useCreateSalesOrderMutation,
  useUpdateSalesOrderMutation,
  useApproveSalesOrderMutation,
  useProcessSalesOrderMutation,
  useDeliverSalesOrderMutation,
  useCancelSalesOrderMutation,
  useInvoiceSalesOrderMutation,
  useDeleteSalesOrderMutation,
  useHardDeleteSalesOrderMutation,
} from './salesApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useModulePermission } from '../security/useModulePermission';

export interface SalesOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  deliveryDate: string;
  totalAmount: number;
  paymentStatus: 'Paid' | 'Partial' | 'Pending' | 'Invoiced';
  status: 'Draft' | 'Confirmed' | 'Processing' | 'Delivered' | 'Cancelled' | 'CreditHold';
  itemCount: number;
}

export function SalesOrdersList() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const perms = useModulePermission('Sales.Orders');
  const { data: apiOrders, isLoading, refetch } = useGetSalesOrdersQuery({}, { skip: !perms.canRead });
  const [createOrderMutation] = useCreateSalesOrderMutation();
  const [updateOrderMutation] = useUpdateSalesOrderMutation();
  const [approveOrderMutation] = useApproveSalesOrderMutation();
  const [processOrderMutation] = useProcessSalesOrderMutation();
  const [deliverOrderMutation] = useDeliverSalesOrderMutation();
  const [cancelOrderMutation] = useCancelSalesOrderMutation();
  const [invoiceOrderMutation] = useInvoiceSalesOrderMutation();
  const [deleteOrderMutation] = useDeleteSalesOrderMutation();
  const [hardDeleteOrderMutation] = useHardDeleteSalesOrderMutation();
  const [orders, setOrders] = useState<SalesOrderItem[]>([]);

  useEffect(() => {
    if (apiOrders && Array.isArray(apiOrders)) {
      setOrders(apiOrders);
    }
  }, [apiOrders]);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'ALL' | 'DRAFT' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED'>('ALL');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [fromDate, setFromDate] = useState('2026-10-02');
  const [toDate, setToDate] = useState('2026-11-02');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<SalesOrderItem | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Form State for new Order
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newOrderNumber, setNewOrderNumber] = useState(`SO-2026-000${orders.length + 1}`);
  const [newOrderDate, setNewOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [newDeliveryDate, setNewDeliveryDate] = useState(
    new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0]
  );
  const [newAmount, setNewAmount] = useState('150000');
  const [newStatus, setNewStatus] = useState<'Confirmed' | 'Processing' | 'Delivered'>('Confirmed');
  const [newItemCount, setNewItemCount] = useState('3');

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const custName = (order?.customerName || '').toLowerCase();
      const ordNum = (order?.orderNumber || '').toLowerCase();
      const query = (searchQuery || '').toLowerCase();
      const matchesSearch = custName.includes(query) || ordNum.includes(query);

      let matchesTab = true;
      if (activeTab === 'DRAFT') matchesTab = order.status === 'Draft';
      if (activeTab === 'CONFIRMED') matchesTab = order.status === 'Confirmed';
      if (activeTab === 'PROCESSING') matchesTab = order.status === 'Processing';
      if (activeTab === 'DELIVERED') matchesTab = order.status === 'Delivered';
      if (activeTab === 'CANCELLED') matchesTab = order.status === 'Cancelled';

      let matchesStatus = true;
      if (statusFilter !== 'All') matchesStatus = order.status === statusFilter;

      return matchesSearch && matchesTab && matchesStatus;
    });
  }, [orders, searchQuery, activeTab, statusFilter]);

  // Paginated Slice
  const totalItems = filteredOrders.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + rowsPerPage);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim() || !newAmount) return;

    if (editingOrderId) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(editingOrderId);
      if (isUuid) {
        try {
          await updateOrderMutation({
            id: editingOrderId,
            tenantId: '00000000-0000-0000-0000-000000000001',
            status: newStatus,
            totalAmount: parseFloat(newAmount) || 0,
            updatedBy: '00000000-0000-0000-0000-000000000001',
          }).unwrap();
          refetch();
        } catch {
          showToast('Failed to update sales order.', 'error');
          return;
        }
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === editingOrderId
              ? {
                  ...o,
                  orderNumber: newOrderNumber,
                  customerName: newCustomerName,
                  orderDate: newOrderDate,
                  deliveryDate: newDeliveryDate,
                  totalAmount: parseFloat(newAmount) || 0,
                  status: newStatus,
                  itemCount: parseInt(newItemCount) || 1,
                }
              : o
          )
        );
      }
      setEditingOrderId(null);
      setIsCreateModalOpen(false);
      showToast('Sales order updated successfully.');
      return;
    }

    const newOrder: SalesOrderItem = {
      id: Date.now().toString(),
      orderNumber: newOrderNumber || `SO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: newCustomerName,
      orderDate: newOrderDate,
      deliveryDate: newDeliveryDate,
      totalAmount: parseFloat(newAmount) || 0,
      paymentStatus: 'Pending',
      status: newStatus,
      itemCount: parseInt(newItemCount) || 1,
    };

    setOrders([newOrder, ...orders]);
    setIsCreateModalOpen(false);
    setNewCustomerName('');
    setNewOrderNumber(`SO-2026-000${orders.length + 2}`);
    showToast('Sales order created successfully.');

    try {
      await createOrderMutation({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '11111111-1111-1111-1111-111111111111',
        customerId: '00000000-0000-0000-0000-000000000001',
        orderNumber: newOrder.orderNumber,
        orderDate: newOrder.orderDate,
        totalAmount: newOrder.totalAmount,
      }).unwrap();
      refetch();
    } catch {
      // Fallback kept
    }
  };

  const handleUpdateStatus = async (id: string, newSt: SalesOrderItem['status']) => {
    const target = orders.find((o) => o.id === id);
    if (target) {
      try {
        await updateOrderMutation({
          tenantId: '00000000-0000-0000-0000-000000000001',
          id,
          status: newSt,
          totalAmount: target.totalAmount,
          updatedBy: '00000000-0000-0000-0000-000000000001',
        });
      } catch {
        // Fallback
      }
    }
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status: newSt } : order))
    );
    showToast(`Order status updated to ${newSt}.`);
  };

  const handleDeleteOrder = async (id: string) => {
    const target = orders.find((order) => order.id === id);
    const confirmed = await confirm({
      title: 'Delete Sales Order?',
      message: `Are you sure you want to delete sales order "${target?.orderNumber || id}"? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      identifier: target?.orderNumber || id,
    });
    if (!confirmed) return;

    try {
      await deleteOrderMutation({
        id,
        tenantId: '00000000-0000-0000-0000-000000000001',
        deletedBy: '00000000-0000-0000-0000-000000000001',
      });
      refetch();
    } catch {
      // Fallback
    }
    setOrders((prev) => prev.filter((order) => order.id !== id));
    showToast('Sales order deleted.');
  };

  const handleExportCSV = () => {
    const headers = ['Order Number', 'Customer Name', 'Order Date', 'Delivery Date', 'Amount (BDT)', 'Status', 'Payment'];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      `"${o.customerName}"`,
      o.orderDate,
      o.deliveryDate,
      o.totalAmount,
      o.status,
      o.paymentStatus,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Sales_Orders_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'delivered':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
            Delivered
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-blue-100 text-blue-700 border border-blue-200">
            Processing
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-teal-100 text-teal-700 border border-teal-200">
            Confirmed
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
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const renderPaymentBadge = (payment: string) => {
    const p = (payment || '').toLowerCase();
    switch (p) {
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
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-700 border border-rose-200">
            Pending
          </span>
        );
    }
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
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Sales Orders</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Box */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded shadow-xs focus:outline-hidden focus:border-blue-500"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0070ba] hover:bg-[#005ea6] rounded shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          )}

          {/* New Sales Order Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/sales/orders/create')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0088cc] hover:bg-[#0077b5] rounded shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Sales Order</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-bold text-slate-600">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`pb-2 transition ${
            activeTab === 'ALL'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ALL ORDERS
        </button>
        <button
          onClick={() => setActiveTab('DRAFT')}
          className={`pb-2 transition ${
            activeTab === 'DRAFT'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          DRAFT
        </button>
        <button
          onClick={() => setActiveTab('CONFIRMED')}
          className={`pb-2 transition ${
            activeTab === 'CONFIRMED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          CONFIRMED
        </button>
        <button
          onClick={() => setActiveTab('PROCESSING')}
          className={`pb-2 transition ${
            activeTab === 'PROCESSING'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          PROCESSING
        </button>
        <button
          onClick={() => setActiveTab('DELIVERED')}
          className={`pb-2 transition ${
            activeTab === 'DELIVERED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          DELIVERED
        </button>
        <button
          onClick={() => setActiveTab('CANCELLED')}
          className={`pb-2 transition ${
            activeTab === 'CANCELLED'
              ? 'text-blue-700 border-b-2 border-blue-700 uppercase'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          CANCELLED
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Processing">Processing</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-700 focus:outline-hidden focus:border-blue-500 text-xs"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => refetch()}
              className="w-full sm:w-auto px-5 py-1.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#e9f2fb] text-slate-700 font-bold border-b border-slate-300 select-none">
                <th className="px-3 py-2.5 text-center w-10">SL</th>
                <th className="px-3 py-2.5 text-center w-28">Actions</th>
                <th className="px-3 py-2.5">Order Date</th>
                <th className="px-3 py-2.5">Delivery Due</th>
                <th className="px-3 py-2.5">SO Number</th>
                <th className="px-3 py-2.5">Customer Name</th>
                <th className="px-3 py-2.5 text-center">Items</th>
                <th className="px-3 py-2.5 text-right">Amount (BDT)</th>
                <th className="px-3 py-2.5 text-center">Payment</th>
                <th className="px-3 py-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading sales orders...
                    </div>
                  </td>
                </tr>
              ) : paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No sales orders found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order, idx) => {
                  const sl = startIndex + idx + 1;

                  return (
                    <tr key={order.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="px-3 py-2 text-center text-slate-500">{sl}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500">
                          {/* View Details */}
                          {perms.canDetailsView && (
                            <button
                              onClick={() => navigate(`/sales/orders/${order.id}`)}
                              title="View Order Details"
                              className="hover:text-indigo-600 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Print */}
                          {perms.canPrint && (
                            <button
                              onClick={() => navigate(`/sales/orders/${order.id}?print=1`)}
                              title="Print Sales Order"
                              className="hover:text-slate-800 transition"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Edit */}
                          {perms.canUpdate && ['Draft', 'Confirmed', 'CreditHold'].includes(order.status) && (
                            <button
                              onClick={() => navigate(`/sales/orders/${order.id}/edit`)}
                              title="Edit Sales Order"
                              className="hover:text-blue-600 transition"
                            >
                              <Edit className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                          )}

                          {/* Approve / Confirm */}
                          {perms.canApprove && ['Draft', 'Pending', 'CreditHold'].includes(order.status as string) && (
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Approve Sales Order?',
                                  message: `Approve and confirm Sales Order ${order.orderNumber}?`,
                                  confirmText: 'Approve',
                                });
                                if (!ok) return;
                                await approveOrderMutation(order.id).unwrap();
                                refetch();
                                showToast(`Order ${order.orderNumber} approved and confirmed.`);
                              }}
                              title="Approve & Confirm"
                              className="hover:text-emerald-700 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                          )}

                          {/* Process Order */}
                          {perms.canUpdate && order.status === 'Confirmed' && (
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Process Order?',
                                  message: `Move ${order.orderNumber} to Processing?`,
                                  confirmText: 'Process',
                                });
                                if (!ok) return;
                                await processOrderMutation(order.id).unwrap();
                                refetch();
                                showToast(`Order ${order.orderNumber} moved to Processing.`);
                              }}
                              title="Process Order"
                              className="hover:text-blue-600 transition"
                            >
                              <Send className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                          )}

                          {/* Deliver & Create DO */}
                          {perms.canUpdate && ['Confirmed', 'Processing'].includes(order.status) && (
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Deliver Order & Create DO?',
                                  message: `Mark ${order.orderNumber} as Delivered and create a Delivery Challan?`,
                                  confirmText: 'Deliver',
                                });
                                if (!ok) return;
                                await deliverOrderMutation(order.id).unwrap();
                                refetch();
                                showToast(`Order ${order.orderNumber} delivered & DO recorded.`);
                              }}
                              title="Deliver Goods (Create DO)"
                              className="hover:text-indigo-600 transition"
                            >
                              <Truck className="w-3.5 h-3.5 text-indigo-600" />
                            </button>
                          )}

                          {/* Generate Invoice */}
                          {perms.canCreate && ['Confirmed', 'Processing', 'Delivered'].includes(order.status) && order.paymentStatus === 'Pending' && (
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Generate Invoice?',
                                  message: `Mark ${order.orderNumber} as Invoiced?`,
                                  confirmText: 'Generate Invoice',
                                });
                                if (!ok) return;
                                await invoiceOrderMutation(order.id).unwrap();
                                refetch();
                                showToast(`Invoice generated for ${order.orderNumber}.`);
                              }}
                              title="Generate Sale Invoice"
                              className="hover:text-teal-600 transition"
                            >
                              <Receipt className="w-3.5 h-3.5 text-teal-600" />
                            </button>
                          )}

                          {/* Cancel Order */}
                          {perms.canUpdate && !['Delivered', 'Cancelled'].includes(order.status) && (
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Cancel Order?',
                                  message: `Cancel Sales Order ${order.orderNumber}?`,
                                  confirmText: 'Cancel Order',
                                });
                                if (!ok) return;
                                await cancelOrderMutation(order.id).unwrap();
                                refetch();
                                showToast(`Order ${order.orderNumber} cancelled.`);
                              }}
                              title="Cancel Order"
                              className="hover:text-amber-600 transition"
                            >
                              <X className="w-3.5 h-3.5 text-amber-600" />
                            </button>
                          )}

                          {/* Soft Delete */}
                          {perms.canDelete && ['Draft', 'Cancelled'].includes(order.status) && (
                            <button
                              onClick={() => handleDeleteOrder(order.id)}
                              title="Soft Delete Order"
                              className="hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            </button>
                          )}

                          {/* Hard Delete */}
                          {perms.canHardDelete && (
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Permanent Hard Delete?',
                                  message: `Permanently purge order ${order.orderNumber} from PostgreSQL?`,
                                  confirmText: 'Purge Permanently',
                                });
                                if (!ok) return;
                                await hardDeleteOrderMutation(order.id).unwrap();
                                refetch();
                                showToast(`Order ${order.orderNumber} permanently purged.`);
                              }}
                              title="Hard Delete (Permanent Purge)"
                              className="hover:text-rose-800 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">{order.orderDate}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700">{order.deliveryDate}</td>
                      <td
                        className="px-3 py-2 whitespace-nowrap font-medium text-blue-700 hover:underline cursor-pointer font-mono"
                        onClick={() => setSelectedOrderForInvoice(order)}
                      >
                        {order.orderNumber}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-medium text-slate-800 max-w-[200px] truncate" title={order.customerName}>
                        {order.customerName}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap text-slate-700">
                        {order.itemCount} items
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap font-medium text-slate-800">
                        {order.totalAmount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        {renderPaymentBadge(order.paymentStatus)}
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        {renderStatusBadge(order.status)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-end gap-6 px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-700"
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
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CREATE ORDER MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded border border-slate-200 max-w-lg w-full p-5 shadow-2xl space-y-4 text-slate-800">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h4 className="font-bold text-sm text-slate-900">
                {editingOrderId ? `Edit Sales Order (${newOrderNumber})` : 'Create New Sales Order'}
              </h4>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-slate-600 block mb-1">
                  Customer / Enterprise Client *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Walton Hi-Tech Industries PLC"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-600 block mb-1">
                    Order Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrderNumber}
                    onChange={(e) => setNewOrderNumber(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-600 block mb-1">
                    Initial Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 text-slate-800"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Processing">Processing</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-600 block mb-1">
                    Order Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newOrderDate}
                    onChange={(e) => setNewOrderDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-600 block mb-1">
                    Target Delivery Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newDeliveryDate}
                    onChange={(e) => setNewDeliveryDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-600 block mb-1">
                    Total Amount (BDT) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1000"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-600 block mb-1">
                    Line Items Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newItemCount}
                    onChange={(e) => setNewItemCount(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white rounded border border-slate-300 text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0088cc] hover:bg-[#0077b5] text-white font-semibold transition"
                >
                  Save & Confirm Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW INVOICE MODAL */}
      {selectedOrderForInvoice && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded border border-slate-200 max-w-lg w-full p-5 shadow-2xl space-y-4 text-slate-800">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-sm bg-emerald-100 text-emerald-800 border border-emerald-200">
                  OFFICIAL TAX INVOICE
                </span>
                <h4 className="font-bold text-base text-slate-900 mt-1">
                  {selectedOrderForInvoice.orderNumber}
                </h4>
              </div>
              <button
                onClick={() => setSelectedOrderForInvoice(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded border border-slate-200">
                <div>
                  <span className="text-slate-500 block text-[11px]">Billed To:</span>
                  <div className="font-bold text-slate-900">
                    {selectedOrderForInvoice.customerName}
                  </div>
                  <div className="text-[11px] text-slate-500">Corporate Client Hub</div>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[11px]">Invoice Date:</span>
                  <div className="font-bold text-slate-900">
                    {selectedOrderForInvoice.orderDate}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold">
                    Payment: {selectedOrderForInvoice.paymentStatus}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded p-3 space-y-2">
                <div className="font-bold text-slate-700 border-b pb-1">
                  Ordered Items Summary
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Line Items:</span>
                  <span className="font-semibold">{selectedOrderForInvoice.itemCount} items</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Schedule:</span>
                  <span className="font-semibold">{selectedOrderForInvoice.deliveryDate}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-100">
                  <span>Invoice Total:</span>
                  <span className="text-emerald-700">
                    ৳ {selectedOrderForInvoice.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedOrderForInvoice(null)}
                className="px-3.5 py-1.5 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-1.5 rounded bg-[#0088cc] hover:bg-[#0077b5] text-white font-semibold text-xs flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesOrdersList;
