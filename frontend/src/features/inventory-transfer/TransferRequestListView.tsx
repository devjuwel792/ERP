import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Eye,
  Printer,
  ArrowRightLeft,
  Check,
  X as XIcon,
  Send,
  RotateCcw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/velzon/PageHeader';
import {
  useApproveTransferRequestMutation,
  useGetTransferRequestsQuery,
  useGetTransferWarehousesQuery,
  useRejectTransferRequestMutation,
} from './inventoryTransferApi';
import { CreateTransferRequestModal } from './CreateTransferRequestModal';
import { IssueTransferModal } from './IssueTransferModal';
import { useToast } from '../../context/ToastContext';

export function TransferRequestListView() {
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'REQUEST_LIST' | 'REQUEST_SUMMARY' | 'REQUEST_DETAILS'>('REQUEST_LIST');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fromWarehouse, setFromWarehouse] = useState('all');
  const [toWarehouse, setToWarehouse] = useState('all');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [issuingRequest, setIssuingRequest] = useState<any | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);

  const { data: warehouses = [] } = useGetTransferWarehousesQuery();
  const {
    data: requests = [],
    isLoading,
    refetch,
  } = useGetTransferRequestsQuery({
    search,
    status: statusFilter,
    fromWarehouse: fromWarehouse === 'all' ? undefined : fromWarehouse,
    toWarehouse: toWarehouse === 'all' ? undefined : toWarehouse,
  });

  const [approveReq] = useApproveTransferRequestMutation();
  const [rejectReq] = useRejectTransferRequestMutation();

  const activeDetailRequest = useMemo(
    () => selectedRequest || requests[0] || null,
    [selectedRequest, requests]
  );

  const handleApprove = async (id: string) => {
    try {
      await approveReq(id).unwrap();
      toast.success('Transfer request approved.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve request.');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectReq(id).unwrap();
      toast.success('Transfer request rejected.');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject request.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Complete':
        return 'badge-soft-success';
      case 'Approved':
        return 'badge-soft-primary';
      case 'Partially Issued':
        return 'badge-soft-info';
      case 'Rejected':
        return 'badge-soft-danger';
      default:
        return 'badge-soft-warning';
    }
  };

  const summaryStats = useMemo(() => {
    const totalReqQty = requests.reduce((s: number, r: any) => s + Number(r.reqQty || 0), 0);
    const totalOutQty = requests.reduce((s: number, r: any) => s + Number(r.outQty || 0), 0);
    const totalRemQty = requests.reduce((s: number, r: any) => s + Number(r.remainingQty || 0), 0);
    return {
      totalCount: requests.length,
      inProgress: requests.filter((r: any) => r.status === 'In Progress').length,
      approved: requests.filter((r: any) => r.status === 'Approved' || r.status === 'Partially Issued').length,
      complete: requests.filter((r: any) => r.status === 'Complete').length,
      totalReqQty,
      totalOutQty,
      totalRemQty,
    };
  }, [requests]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Transfer Request"
        subtitle="Create, approve, and track inter-office and inter-warehouse stock transfer requests"
        breadcrumbs={[
          { label: 'Inventory', path: '/inventory/stock' },
          { label: 'Transfer Request' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => navigate('/transfers')}
              className="btn-vz-secondary"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Transfer Management
            </button>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="btn-vz-primary"
            >
              <Plus className="w-4 h-4" />
              Request Transfer
            </button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="vz-card px-4 pt-2 flex flex-wrap items-center gap-6 border-b border-slate-200 dark:border-white/10 print:hidden">
        {(
          [
            { key: 'REQUEST_LIST', label: 'REQUEST LIST' },
            { key: 'REQUEST_SUMMARY', label: 'REQUEST SUMMARY' },
            { key: 'REQUEST_DETAILS', label: 'REQUEST DETAILS' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`pb-3 pt-2 text-[12px] font-semibold tracking-wide border-b-2 transition-colors cursor-pointer ${
              activeTab === t.key
                ? 'border-[#4a37b3] text-[#4a37b3] dark:text-[#a89ce6] dark:border-[#a89ce6]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'REQUEST_LIST' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="vz-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end print:hidden">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                From Warehouse
              </label>
              <select
                value={fromWarehouse}
                onChange={(e) => setFromWarehouse(e.target.value)}
                className="form-control-vz"
              >
                <option value="all">All From Warehouses</option>
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                To Warehouse
              </label>
              <select
                value={toWarehouse}
                onChange={(e) => setToWarehouse(e.target.value)}
                className="form-control-vz"
              >
                <option value="all">All To Warehouses</option>
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-control-vz"
              >
                <option value="all">All Statuses</option>
                <option value="In Progress">In Progress</option>
                <option value="Approved">Approved</option>
                <option value="Partially Issued">Partially Issued</option>
                <option value="Complete">Complete</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="lg:col-span-2 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search request code, office, warehouse..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-control-vz !pl-9"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setFromWarehouse('all');
                  setToWarehouse('all');
                }}
                className="btn-vz-secondary shrink-0"
                title="Reset Filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="vz-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table-vz [&_th]:!px-1.5 [&_th]:!py-2.5 [&_th]:whitespace-nowrap [&_td]:!px-1.5 [&_td]:!py-2.5 [&_td]:text-[11.5px]">
                <thead>
                  <tr>
                    <th>SL</th>
                    <th>Req. Date</th>
                    <th>Req. Code</th>
                    <th>Office</th>
                    <th>From WH</th>
                    <th>To WH</th>
                    <th className="text-right">Req</th>
                    <th className="text-right">Out</th>
                    <th className="text-right">Rem</th>
                    <th>Status</th>
                    <th>Action By</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={12} className="py-10 text-center text-slate-400">
                        Loading transfer requests...
                      </td>
                    </tr>
                  ) : requests.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-10 text-center text-slate-400">
                        No transfer requests found.
                      </td>
                    </tr>
                  ) : (
                    requests.map((r: any, idx: number) => (
                      <tr key={r.id}>
                        <td className="font-mono">{idx + 1}</td>
                        <td className="whitespace-nowrap">{r.reqDate}</td>
                        <td className="font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6] whitespace-nowrap">
                          {r.reqCode}
                        </td>
                        <td className="max-w-[115px] leading-tight">{r.reqOffice}</td>
                        <td className="font-medium max-w-[125px] leading-tight">{r.reqWarehouse}</td>
                        <td className="font-medium max-w-[125px] leading-tight">{r.toWarehouse}</td>
                        <td className="text-right font-mono font-semibold">{Number(r.reqQty || 0).toFixed(2)}</td>
                        <td className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                          {Number(r.outQty || 0).toFixed(2)}
                        </td>
                        <td className="text-right font-mono text-amber-600 dark:text-amber-400">
                          {Number(r.remainingQty ?? 0).toFixed(2)}
                        </td>
                        <td>
                          <span className={getStatusBadge(r.status)}>{r.status}</span>
                        </td>
                        <td className="whitespace-nowrap">{r.actionBy || '—'}</td>
                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 justify-end">
                            {r.status === 'In Progress' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApprove(r.id)}
                                  className="px-2 py-1 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                                  title="Approve Request"
                                >
                                  <Check className="w-3 h-3" /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReject(r.id)}
                                  className="px-2 py-1 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                                  title="Reject Request"
                                >
                                  <XIcon className="w-3 h-3" /> Reject
                                </button>
                              </>
                            )}
                            {(r.status === 'Approved' || r.status === 'Partially Issued') &&
                              Number(r.remainingQty ?? 0) > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setIssuingRequest(r)}
                                  className="px-2 py-1 rounded text-[11px] font-semibold bg-[#4a37b3] text-white hover:opacity-90 transition-opacity inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Send className="w-3 h-3" /> OUT / ISSUE
                                </button>
                              )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(r);
                                setActiveTab('REQUEST_DETAILS');
                              }}
                              title="View Details"
                              className="p-1 text-slate-500 dark:text-slate-400 hover:text-[#4a37b3] dark:hover:text-[#a89ce6] rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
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

      {activeTab === 'REQUEST_SUMMARY' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="vz-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Requests</p>
              <h4 className="text-2xl font-semibold text-slate-900 dark:text-white mt-1">
                {summaryStats.totalCount}
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Pending Approval: {summaryStats.inProgress}
              </span>
            </div>
            <div className="vz-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Approved & Pending Issue</p>
              <h4 className="text-2xl font-semibold text-[#4a37b3] dark:text-[#a89ce6] mt-1">
                {summaryStats.approved}
              </h4>
              <span className="text-[11px] text-amber-600 dark:text-amber-400">
                Remaining Qty: {summaryStats.totalRemQty.toFixed(2)}
              </span>
            </div>
            <div className="vz-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Requested Qty</p>
              <h4 className="text-2xl font-semibold text-slate-900 dark:text-white mt-1">
                {summaryStats.totalReqQty.toFixed(2)}
              </h4>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Issued Out: {summaryStats.totalOutQty.toFixed(2)}
              </span>
            </div>
            <div className="vz-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Requests</p>
              <h4 className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                {summaryStats.complete}
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">100% issued</span>
            </div>
          </div>

          <div className="vz-card overflow-hidden">
            <div className="vz-card-header">
              <span className="vz-card-title">Warehouse-to-Warehouse Request Summary</span>
            </div>
            <div className="overflow-x-auto">
              <table className="table-vz">
                <thead>
                  <tr>
                    <th>Request Code</th>
                    <th>From Warehouse</th>
                    <th>To Warehouse</th>
                    <th className="text-right">Requested Qty</th>
                    <th className="text-right">Issued Qty</th>
                    <th className="text-right">Remaining Qty</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r: any) => (
                    <tr key={r.id}>
                      <td className="font-mono font-semibold">{r.reqCode}</td>
                      <td>{r.reqWarehouse}</td>
                      <td>{r.toWarehouse}</td>
                      <td className="text-right font-mono">{Number(r.reqQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono">{Number(r.outQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono">{Number(r.remainingQty ?? 0).toFixed(2)}</td>
                      <td>
                        <span className={getStatusBadge(r.status)}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'REQUEST_DETAILS' && activeDetailRequest && (
        <div className="vz-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
            <div>
              <span className="text-xs font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6]">
                {activeDetailRequest.reqCode}
              </span>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                Transfer Request Details
              </h3>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="btn-vz-secondary">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('REQUEST_LIST')}
                className="btn-vz-secondary"
              >
                Back to List
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-slate-50 dark:bg-[#1a1d37] p-4 rounded-lg border border-slate-200 dark:border-white/10">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">From Office</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.reqOffice}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">From Warehouse</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.reqWarehouse}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">To Warehouse</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.toWarehouse}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Status</span>
              <span className={getStatusBadge(activeDetailRequest.status)}>{activeDetailRequest.status}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Request Date</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.reqDate}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Expected Date</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.exptDate}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Request To</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.requestTo || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Sales Order</span>
              <strong className="text-slate-900 dark:text-white">{activeDetailRequest.salesOrderNo || 'N/A'}</strong>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-white/10 rounded-lg overflow-hidden">
            <table className="table-vz">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Item Code</th>
                  <th>Category</th>
                  <th>Item Name</th>
                  <th>UoM</th>
                  <th className="text-right">Warehouse Stock</th>
                  <th className="text-right">Request Qty</th>
                  <th className="text-right">Issued Qty</th>
                  <th className="text-right">Remaining Qty</th>
                </tr>
              </thead>
              <tbody>
                {(activeDetailRequest.items || []).map((it: any, idx: number) => (
                  <tr key={it.id || idx}>
                    <td className="font-mono">{idx + 1}</td>
                    <td className="font-mono font-semibold">{it.itemCode}</td>
                    <td>{it.itemCategory || 'Inventory Item'}</td>
                    <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                    <td>{it.uom || 'PCS'}</td>
                    <td className="text-right font-mono">{Number(it.stock || 0).toFixed(2)}</td>
                    <td className="text-right font-mono font-semibold">{Number(it.requestQty || 0).toFixed(2)}</td>
                    <td className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {Number(it.outQty || 0).toFixed(2)}
                    </td>
                    <td className="text-right font-mono text-amber-600 dark:text-amber-400">
                      {Number(it.remainingQty ?? 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CreateTransferRequestModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => refetch()}
      />

      <IssueTransferModal
        request={issuingRequest}
        onClose={() => setIssuingRequest(null)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
