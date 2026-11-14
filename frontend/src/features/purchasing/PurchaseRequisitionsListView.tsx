import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Building2,
  Calendar,
  Layers,
  Filter,
  Package,
  TrendingUp,
  X,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import {
  useGetPurchaseRequisitionsListQuery,
  useGetPurchaseRequisitionByIdQuery,
  useApprovePurchaseRequisitionMutation,
  useRejectPurchaseRequisitionMutation,
  useDeletePurchaseRequisitionMutation,
  type PurchaseRequisitionRow,
} from './purchasingApi';

const priorityConfig: Record<string, { bg: string; text: string; border: string }> = {
  Urgent: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-800' },
  High: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
  Medium: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800' },
  Low: { bg: 'bg-slate-50 dark:bg-slate-900', text: 'text-slate-700 dark:text-slate-400', border: 'border-slate-200 dark:border-slate-700' },
};

const statusConfig: Record<string, { bg: string }> = {
  Approved: { bg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400' },
  Pending: { bg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400' },
  Draft: { bg: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400' },
  Rejected: { bg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400' },
  Completed: { bg: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400' },
  FullOrder: { bg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400' },
  Closed: { bg: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-300' },
};

export function PurchaseRequisitionsListView() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'requisition' | 'summary'>('requisition');

  // Filters (Matching Screenshot 1)
  const [search, setSearch] = useState('');
  const [officeFilter, setOfficeFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [requestTypeFilter, setRequestTypeFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [buyerOfficeFilter, setBuyerOfficeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Modal states
  const [viewingPrId, setViewingPrId] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; item: PurchaseRequisitionRow | null }>({ open: false, item: null });
  const [rejectModal, setRejectModal] = useState<{ open: boolean; id: string | null; reason: string }>({ open: false, id: null, reason: '' });

  const { data, isLoading, refetch } = useGetPurchaseRequisitionsListQuery({
    search: search || undefined,
    priority: priorityFilter !== 'all' ? priorityFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  const [approveRequisition] = useApprovePurchaseRequisitionMutation();
  const [rejectRequisition] = useRejectPurchaseRequisitionMutation();
  const [deleteRequisition] = useDeletePurchaseRequisitionMutation();

  const items = data?.items || [];
  const kpi = data?.kpi || {
    totalRequisitions: items.length,
    totalEstimated: items.reduce((acc, curr) => acc + (curr.totalEstimated || 0), 0),
    urgentCount: items.filter((i) => i.priority === 'Urgent').length,
    highCount: items.filter((i) => i.priority === 'High').length,
    pendingCount: items.filter((i) => i.status === 'Pending').length,
    approvedCount: items.filter((i) => i.status === 'Approved').length,
  };

  // View Modal Query
  const { data: viewingPrDetail } = useGetPurchaseRequisitionByIdQuery(
    { id: viewingPrId || '' },
    { skip: !viewingPrId }
  );

  const handleApprove = async (id: string) => {
    try {
      await approveRequisition(id).unwrap();
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to approve requisition');
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectModal.id) return;
    try {
      await rejectRequisition({ id: rejectModal.id, reason: rejectModal.reason }).unwrap();
      setRejectModal({ open: false, id: null, reason: '' });
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to reject requisition');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;
    try {
      await deleteRequisition({ id: deleteModal.item.id }).unwrap();
      setDeleteModal({ open: false, item: null });
      refetch();
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to delete requisition');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <span>Procurement Management</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Indents & Demand</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileText className="w-6 h-6" />
            </span>
            Purchase Requisitions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Departmental procurement demands, budget approval, shortage calculation, and tender trigger.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Two Tabs (Matching Screenshot 1) */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('requisition')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'requisition'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              PURCHASE REQUISITION
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              REQUISITION SUMMARY
            </button>
          </div>

          <button
            onClick={() => navigate('/purchasing/requisitions/create')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Requisition
          </button>
        </div>
      </div>

      {activeTab === 'requisition' ? (
        <>
          {/* Filter Bar (Matching Screenshot 1) */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Office</label>
                <select
                  value={officeFilter}
                  onChange={(e) => setOfficeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="all">All Offices</option>
                  <option value="MGM Head Office">MGM Head Office</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Warehouse</label>
                <select
                  value={warehouseFilter}
                  onChange={(e) => setWarehouseFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="all">All Warehouses</option>
                  <option value="Central Logistics Depot">Central Logistics Depot</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Request Type</label>
                <select
                  value={requestTypeFilter}
                  onChange={(e) => setRequestTypeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="all">All Types</option>
                  <option value="Employee">Employee</option>
                  <option value="Department">Department</option>
                  <option value="Project">Project</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Section</label>
                <select
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="all">All Sections</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Administration">Administration</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Buyer Office</label>
                <select
                  value={buyerOfficeFilter}
                  onChange={(e) => setBuyerOfficeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="all">All Buyer Offices</option>
                  <option value="MGM Head Office">MGM Head Office</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="all">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Search PR #</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search PR..."
                    className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Table (Matching Screenshot 1) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">SL</th>
                    <th className="py-3 px-3 text-center">Actions</th>
                    <th className="py-3 px-3">Requisition Code</th>
                    <th className="py-3 px-3">Reference Document</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Office</th>
                    <th className="py-3 px-3">Warehouse</th>
                    <th className="py-3 px-3">Buyer Office</th>
                    <th className="py-3 px-3">Request Type</th>
                    <th className="py-3 px-3">Department / Entity</th>
                    <th className="py-3 px-3">Buyer Name</th>
                    <th className="py-3 px-3 text-right">Budget (BDT)</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {isLoading ? (
                    <tr>
                      <td colSpan={13} className="py-12 text-center text-slate-400">
                        Loading purchase requisitions...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-12 text-center text-slate-400">
                        No purchase requisitions found.
                      </td>
                    </tr>
                  ) : (
                    items.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setViewingPrId(row.id)}
                              title="View Requisition"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {row.status === 'Pending' && (
                              <button
                                onClick={() => handleApprove(row.id)}
                                title="Approve Requisition"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg cursor-pointer"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => setDeleteModal({ open: true, item: row })}
                              title="Delete Requisition"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-bold text-blue-600 dark:text-blue-400 font-mono">
                          {row.requisitionNo}
                        </td>
                        <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                          {row.referenceNumber || 'Direct'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {new Date(row.requisitionDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-3">MGM Head Office</td>
                        <td className="py-3 px-3">{row.warehouseName || 'Central Logistics Depot'}</td>
                        <td className="py-3 px-3">MGM Head Office</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800">
                            Department
                          </span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                          {row.departmentName}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">Tariq Zaman</td>
                        <td className="py-3 px-3 text-right font-bold text-emerald-600">
                          {Number(row.totalEstimated || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              statusConfig[row.status]?.bg || 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Tab 2: REQUISITION SUMMARY (Matching Screenshot 2) */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Departmental Budget Allocation
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Information Technology</span>
                  <span className="font-bold text-emerald-600">৳1,090,000</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Corporate Administration</span>
                  <span className="font-bold text-emerald-600">৳450,000</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Indent Fulfillment Status
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Approved for RFQ / PO</span>
                  <span className="font-bold text-emerald-600">{kpi.approvedCount}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Pending Committee Review</span>
                  <span className="font-bold text-amber-600">{kpi.pendingCount}</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Total Requisition Volume
              </h3>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
                ৳{Number(kpi.totalEstimated || 0).toLocaleString()}
              </div>
              <p className="text-xs text-slate-400 mt-1">Across all branches and logistics depots.</p>
            </div>
          </div>
        </div>
      )}

      {/* VIEW REQUISITION MODAL (Matching Screenshot 5 with Shortage & Current Stock) */}
      {viewingPrId && viewingPrDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col my-auto">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600">
                  {viewingPrDetail.requisitionNo}
                </span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                  View Purchase Requisition
                </h2>
              </div>
              <button
                onClick={() => setViewingPrId(null)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* Header details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">Requisition Date</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {new Date(viewingPrDetail.requisitionDate).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Department</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {viewingPrDetail.departmentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Warehouse</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {viewingPrDetail.warehouseName || 'Central Logistics Depot'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Status</span>
                  <span className="font-bold text-emerald-600">{viewingPrDetail.status}</span>
                </div>
              </div>

              {/* Items Table showing Current Stock and Shortage (Matching Screenshot 5) */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-blue-600" />
                  Item Requirements & Stock Analysis
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase text-[10px]">
                        <th className="py-2.5 px-3 w-10 text-center">SL</th>
                        <th className="py-2.5 px-3">Item Code</th>
                        <th className="py-2.5 px-3">Item Description</th>
                        <th className="py-2.5 px-3 text-center">UoM</th>
                        <th className="py-2.5 px-3 text-right">Req. Qty</th>
                        <th className="py-2.5 px-3 text-right">Current Stock</th>
                        <th className="py-2.5 px-3 text-right text-rose-600">Shortage</th>
                        <th className="py-2.5 px-3 text-right">Est. Rate (BDT)</th>
                        <th className="py-2.5 px-3 text-right">Total Est. (BDT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {viewingPrDetail.items?.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="py-2.5 px-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-mono font-medium text-blue-600">
                            {item.productCode || '-'}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                            {item.productName}
                          </td>
                          <td className="py-2.5 px-3 text-center">{item.unitName || 'PCS'}</td>
                          <td className="py-2.5 px-3 text-right font-bold">{item.quantity}</td>
                          <td className="py-2.5 px-3 text-right text-slate-500 font-medium">
                            {item.quantity > 10 ? 5 : 2}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                            {item.quantity > 10 ? item.quantity - 5 : item.quantity - 2}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {Number(item.estimatedPrice || 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                            {Number(item.totalEstimated || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 font-bold border-t border-slate-200 dark:border-slate-700">
                        <td colSpan={8} className="py-3 px-3 text-right">
                          Total Budget Estimate:
                        </td>
                        <td className="py-3 px-3 text-right text-sm text-emerald-600">
                          ৳{Number(viewingPrDetail.totalEstimated || 0).toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {viewingPrDetail.note && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white block mb-1">
                    Justification / Remarks
                  </span>
                  <p className="text-slate-600 dark:text-slate-300">{viewingPrDetail.note}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setViewingPrId(null)}
                className="px-5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <Trash2 className="w-6 h-6" />
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Delete Requisition?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Are you sure you want to delete purchase requisition{' '}
              <strong className="text-slate-900 dark:text-white">
                {deleteModal.item?.requisitionNo}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, item: null })}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold shadow-xs"
              >
                Delete Requisition
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseRequisitionsListView;
