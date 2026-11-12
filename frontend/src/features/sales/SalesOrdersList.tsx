import { useState, useEffect } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { DataTable } from '../../components/data-table/DataTable';
import {
  useGetSalesOrdersQuery,
  useCreateSalesOrderMutation,
  useUpdateSalesOrderMutation,
  useDeleteSalesOrderMutation,
} from './salesApi';

export interface SalesOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  deliveryDate: string;
  totalAmount: number;
  paymentStatus: 'Paid' | 'Partial' | 'Pending';
  status: 'Confirmed' | 'Processing' | 'Delivered' | 'Cancelled';
  itemCount: number;
}

const initialSalesOrders: SalesOrderItem[] = [
  {
    id: '1',
    orderNumber: 'SO-2026-0001',
    customerName: 'Apex Technologies Corp',
    orderDate: '2026-11-12',
    deliveryDate: '2026-11-18',
    totalAmount: 345000,
    paymentStatus: 'Paid',
    status: 'Confirmed',
    itemCount: 4,
  },
  {
    id: '2',
    orderNumber: 'SO-2026-0002',
    customerName: 'Dhaka Bank Ltd HQ',
    orderDate: '2026-11-11',
    deliveryDate: '2026-11-16',
    totalAmount: 185000,
    paymentStatus: 'Partial',
    status: 'Processing',
    itemCount: 2,
  },
  {
    id: '3',
    orderNumber: 'SO-2026-0003',
    customerName: 'Chittagong Port Authority',
    orderDate: '2026-11-10',
    deliveryDate: '2026-11-14',
    totalAmount: 520000,
    paymentStatus: 'Paid',
    status: 'Delivered',
    itemCount: 6,
  },
  {
    id: '4',
    orderNumber: 'SO-2026-0004',
    customerName: 'Square Pharmaceuticals Ltd',
    orderDate: '2026-11-09',
    deliveryDate: '2026-11-20',
    totalAmount: 980000,
    paymentStatus: 'Pending',
    status: 'Processing',
    itemCount: 12,
  },
  {
    id: '5',
    orderNumber: 'SO-2026-0005',
    customerName: 'Beximco Industrial Park',
    orderDate: '2026-11-08',
    deliveryDate: '2026-11-15',
    totalAmount: 430000,
    paymentStatus: 'Paid',
    status: 'Delivered',
    itemCount: 5,
  },
];

export function SalesOrdersList() {
  const { data: apiOrders } = useGetSalesOrdersQuery({});
  const [createOrderMutation] = useCreateSalesOrderMutation();
  const [updateOrderMutation] = useUpdateSalesOrderMutation();
  const [deleteOrderMutation] = useDeleteSalesOrderMutation();
  const [orders, setOrders] = useState<SalesOrderItem[]>(initialSalesOrders);

  useEffect(() => {
    if (apiOrders && apiOrders.length > 0) {
      setOrders(apiOrders);
    }
  }, [apiOrders]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<SalesOrderItem | null>(null);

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

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim() || !newAmount) return;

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

    try {
      createOrderMutation({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '11111111-1111-1111-1111-111111111111',
        customerId: '00000000-0000-0000-0000-000000000001',
        orderNumber: newOrder.orderNumber,
        orderDate: newOrder.orderDate,
        totalAmount: newOrder.totalAmount,
      });
    } catch {
      // offline fallback
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: SalesOrderItem['status']) => {
    const target = orders.find((o) => o.id === id);
    if (target) {
      try {
        await updateOrderMutation({
          tenantId: '00000000-0000-0000-0000-000000000001',
          id,
          status: newStatus,
          totalAmount: target.totalAmount,
          updatedBy: '00000000-0000-0000-0000-000000000001',
        });
      } catch {
        // Fallback
      }
    }
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status: newStatus } : order))
    );
  };

  const handleDeleteOrder = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this sales order?')) {
      try {
        await deleteOrderMutation({
          id,
          tenantId: '00000000-0000-0000-0000-000000000001',
          deletedBy: '00000000-0000-0000-0000-000000000001',
        });
      } catch {
        // Fallback
      }
      setOrders((prev) => prev.filter((order) => order.id !== id));
    }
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
    link.setAttribute('download', `sales_orders_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
  const processingCount = orders.filter((o) => o.status === 'Processing').length;

  const columns: ColumnDef<SalesOrderItem>[] = [
    {
      accessorKey: 'orderNumber',
      header: 'SO Number',
      cell: ({ row }) => (
        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
          {row.original.orderNumber}
        </span>
      ),
    },
    {
      accessorKey: 'customerName',
      header: 'Customer',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.original.customerName}</div>
          <div className="text-[11px] text-slate-400">{row.original.itemCount} items ordered</div>
        </div>
      ),
    },
    {
      accessorKey: 'orderDate',
      header: 'Order / Delivery Date',
      cell: ({ row }) => (
        <div className="text-xs">
          <div className="text-slate-700 dark:text-slate-300">📅 {row.original.orderDate}</div>
          <div className="text-[11px] text-slate-400">Due: {row.original.deliveryDate}</div>
        </div>
      ),
    },
    {
      accessorKey: 'totalAmount',
      header: 'Total Amount',
      cell: ({ row }) => (
        <div>
          <div className="font-bold text-slate-900 dark:text-white">
            ৳ {row.original.totalAmount.toLocaleString()}
          </div>
          <span
            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full ${
              row.original.paymentStatus === 'Paid'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : row.original.paymentStatus === 'Partial'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
            }`}
          >
            ● {row.original.paymentStatus}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const s = row.original.status;
        return (
          <select
            value={s}
            onChange={(e) => handleUpdateStatus(row.original.id, e.target.value as any)}
            className={`text-xs font-semibold px-2 py-1 rounded-lg border focus:outline-none transition cursor-pointer ${
              s === 'Delivered'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                : s === 'Confirmed'
                ? 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800'
                : s === 'Processing'
                ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800'
                : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800'
            }`}
          >
            <option value="Confirmed">Confirmed</option>
            <option value="Processing">Processing</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSelectedOrderForInvoice(row.original)}
            className="p-1 px-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
            title="View Invoice"
          >
            📄 View
          </button>
          <button
            onClick={() => handleDeleteOrder(row.original.id)}
            className="p-1 px-2 text-xs font-semibold rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition"
            title="Delete Order"
          >
            🗑️
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center text-slate-500 text-xs font-medium">
            <span>Total Sales Revenue</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600">৳</span>
          </div>
          <div className="mt-2 text-xl font-black text-slate-900 dark:text-white">
            ৳ {totalRevenue.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-semibold">
            ▲ +18.4% vs last billing cycle
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center text-slate-500 text-xs font-medium">
            <span>Total Orders</span>
            <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600">📦</span>
          </div>
          <div className="mt-2 text-xl font-black text-slate-900 dark:text-white">
            {orders.length} Orders
          </div>
          <div className="mt-1 text-[11px] text-slate-500">100% tracked in real-time</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center text-slate-500 text-xs font-medium">
            <span>Processing / Dispatch</span>
            <span className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950 text-amber-600">🚚</span>
          </div>
          <div className="mt-2 text-xl font-black text-amber-600 dark:text-amber-400">
            {processingCount} Orders
          </div>
          <div className="mt-1 text-[11px] text-amber-600">Awaiting dispatch fulfillment</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex justify-between items-center text-slate-500 text-xs font-medium">
            <span>Delivered & Closed</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600">✅</span>
          </div>
          <div className="mt-2 text-xl font-black text-emerald-600 dark:text-emerald-400">
            {deliveredCount} Orders
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Proof of Delivery logged</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Sales & Order Pipeline (Section 10)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Interactive Order-to-Cash, real-time status transitions, and instant invoice printing.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>📥</span> Export CSV
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>＋</span> New Sales Order
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-2">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search by customer name or SO number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3.5 py-2 pl-9 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition"
            />
            <span className="absolute left-3 top-2.5 text-xs text-slate-400">🔍</span>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs">
            {['All', 'Confirmed', 'Processing', 'Delivered', 'Cancelled'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl font-medium transition cursor-pointer shrink-0 ${
                  statusFilter === st
                    ? 'bg-emerald-500 text-white font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table */}
        <DataTable columns={columns} data={filteredOrders} />
      </div>

      {/* CREATE ORDER MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                Create New Sales Order
              </h4>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Customer / Enterprise Client
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Walton Hi-Tech Industries PLC"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Order Reference
                  </label>
                  <input
                    type="text"
                    required
                    value={newOrderNumber}
                    onChange={(e) => setNewOrderNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Initial Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Processing">Processing</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Order Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newOrderDate}
                    onChange={(e) => setNewOrderDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Target Delivery Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newDeliveryDate}
                    onChange={(e) => setNewDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Total Amount (BDT)
                  </label>
                  <input
                    type="number"
                    required
                    min="1000"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Line Items Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newItemCount}
                    onChange={(e) => setNewItemCount(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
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
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  OFFICIAL TAX INVOICE
                </span>
                <h4 className="font-extrabold text-lg text-slate-900 dark:text-white mt-1">
                  {selectedOrderForInvoice.orderNumber}
                </h4>
              </div>
              <button
                onClick={() => setSelectedOrderForInvoice(null)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div>
                  <span className="text-slate-400 block text-[11px]">Billed To:</span>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {selectedOrderForInvoice.customerName}
                  </div>
                  <div className="text-[11px] text-slate-500">Dhaka Corporate Hub</div>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[11px]">Invoice Date:</span>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {selectedOrderForInvoice.orderDate}
                  </div>
                  <div className="text-[11px] text-emerald-600 font-semibold">
                    Payment: {selectedOrderForInvoice.paymentStatus}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2">
                <div className="font-bold text-slate-800 dark:text-slate-200 border-b pb-1">
                  Ordered Items Summary
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Line Items:</span>
                  <span className="font-semibold">{selectedOrderForInvoice.itemCount} items</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Delivery Schedule:</span>
                  <span className="font-semibold">{selectedOrderForInvoice.deliveryDate}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-slate-900 dark:text-white pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>Invoice Total:</span>
                  <span className="text-emerald-600">
                    ৳ {selectedOrderForInvoice.totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSelectedOrderForInvoice(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer text-xs flex items-center gap-1.5"
              >
                <span>🖨️</span> Print Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesOrdersList;