import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Download,
  Send,
  Printer,
  Eye,
  PackageCheck,
  RotateCcw,
  Check,
  X as XIcon,
  Search,
} from 'lucide-react';
import { PageHeader } from '../../components/velzon/PageHeader';
import {
  useApproveTransferReturnMutation,
  useGetTransferOfficesQuery,
  useGetTransferRequestsQuery,
  useGetTransferReturnsQuery,
  useGetTransfersQuery,
  useGetTransferWarehousesQuery,
  useRejectTransferReturnMutation,
  useUploadTransfersSpreadsheetMutation,
} from './inventoryTransferApi';
import { IssueTransferModal } from './IssueTransferModal';
import { DirectTransferOutModal } from './DirectTransferOutModal';
import { TransferInModal } from './TransferInModal';
import { TransferReturnModal } from './TransferReturnModal';
import { ReceivedTransferDetailModal } from './ReceivedTransferDetailModal';
import { useToast } from '../../context/ToastContext';

type TabKey = 'APPROVED' | 'OUT_LIST' | 'IN_TRANSIT' | 'RETURN_LIST' | 'RECEIVED';

export function TransferManagementView() {
  const toast = useToast();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('APPROVED');

  // Filter Bar State
  const [fromOffice, setFromOffice] = useState('all');
  const [fromWarehouse, setFromWarehouse] = useState('all');
  const [toOffice, setToOffice] = useState('all');
  const [toWarehouse, setToWarehouse] = useState('all');
  const [requestTo, setRequestTo] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  // Applied filters (updated on View / Search)
  const [appliedFilters, setAppliedFilters] = useState({
    fromOffice: '',
    fromWarehouse: '',
    toOffice: '',
    toWarehouse: '',
    requestTo: '',
    fromDate: '',
    toDate: '',
  });

  // Modals
  const [issuingRequest, setIssuingRequest] = useState<any | null>(null);
  const [isDirectOutOpen, setIsDirectOutOpen] = useState(false);
  const [receivingTransfer, setReceivingTransfer] = useState<any | null>(null);
  const [returningTransfer, setReturningTransfer] = useState<any | null>(null);
  const [viewingTransfer, setViewingTransfer] = useState<{ record: any; title: string } | null>(null);

  const { data: offices = [] } = useGetTransferOfficesQuery();
  const { data: warehouses = [] } = useGetTransferWarehousesQuery();

  const commonParams = useMemo(
    () => ({
      search: search || undefined,
      fromOffice: appliedFilters.fromOffice || undefined,
      fromWarehouse: appliedFilters.fromWarehouse || undefined,
      toOffice: appliedFilters.toOffice || undefined,
      toWarehouse: appliedFilters.toWarehouse || undefined,
      requestTo: appliedFilters.requestTo || undefined,
      fromDate: appliedFilters.fromDate || undefined,
      toDate: appliedFilters.toDate || undefined,
    }),
    [search, appliedFilters]
  );

  const {
    data: allRequests = [],
    isLoading: loadingRequests,
    refetch: refetchRequests,
  } = useGetTransferRequestsQuery(commonParams);
  const {
    data: transfers = [],
    isLoading: loadingTransfers,
    refetch: refetchTransfers,
  } = useGetTransfersQuery(commonParams);
  const {
    data: returnsList = [],
    isLoading: loadingReturns,
    refetch: refetchReturns,
  } = useGetTransferReturnsQuery(commonParams);

  const [approveReturn] = useApproveTransferReturnMutation();
  const [rejectReturn] = useRejectTransferReturnMutation();
  const [uploadSpreadsheet, { isLoading: isUploading }] = useUploadTransfersSpreadsheetMutation();

  const refreshAll = () => {
    refetchRequests();
    refetchTransfers();
    refetchReturns();
  };

  // Tab datasets
  const approvedRequests = useMemo(
    () =>
      allRequests.filter(
        (r: any) =>
          (r.status === 'Approved' || r.status === 'Partially Issued') &&
          Number(r.remainingQty ?? 0) > 0
      ),
    [allRequests]
  );

  const inTransitTransfers = useMemo(
    () => transfers.filter((t: any) => Number(t.inTransitQty || 0) > 0),
    [transfers]
  );

  const receivedTransfers = useMemo(
    () => transfers.filter((t: any) => Number(t.receivedQty || 0) > 0),
    [transfers]
  );

  const totalReceivedQty = useMemo(
    () => receivedTransfers.reduce((s: number, t: any) => s + Number(t.receivedQty || 0), 0),
    [receivedTransfers]
  );

  const handleApplyFilters = () => {
    setAppliedFilters({
      fromOffice: fromOffice === 'all' ? '' : fromOffice,
      fromWarehouse: fromWarehouse === 'all' ? '' : fromWarehouse,
      toOffice: toOffice === 'all' ? '' : toOffice,
      toWarehouse: toWarehouse === 'all' ? '' : toWarehouse,
      requestTo: requestTo.trim(),
      fromDate,
      toDate,
    });
  };

  const handleResetFilters = () => {
    setFromOffice('all');
    setFromWarehouse('all');
    setToOffice('all');
    setToWarehouse('all');
    setRequestTo('');
    setFromDate('');
    setToDate('');
    setSearch('');
    setAppliedFilters({
      fromOffice: '',
      fromWarehouse: '',
      toOffice: '',
      toWarehouse: '',
      requestTo: '',
      fromDate: '',
      toDate: '',
    });
  };

  const handleDownload = () => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (appliedFilters.fromOffice) qs.set('fromOffice', appliedFilters.fromOffice);
    if (appliedFilters.fromWarehouse) qs.set('fromWarehouse', appliedFilters.fromWarehouse);
    if (appliedFilters.toOffice) qs.set('toOffice', appliedFilters.toOffice);
    if (appliedFilters.toWarehouse) qs.set('toWarehouse', appliedFilters.toWarehouse);
    if (appliedFilters.requestTo) qs.set('requestTo', appliedFilters.requestTo);
    if (appliedFilters.fromDate) qs.set('fromDate', appliedFilters.fromDate);
    if (appliedFilters.toDate) qs.set('toDate', appliedFilters.toDate);
    qs.set('format', 'xlsx');

    const a = document.createElement('a');
    a.href = `/api/v1/inventory/transfers/export?${qs.toString()}`;
    a.download = `inventory-transfers-${Date.now()}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success('Downloading inventory transfers Excel sheet...');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await uploadSpreadsheet(formData).unwrap();
      toast.success(`${Array.isArray(res) ? res.length : 1} transfer(s) imported successfully.`);
      refreshAll();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to upload spreadsheet.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApproveReturn = async (id: string) => {
    try {
      await approveReturn(id).unwrap();
      toast.success('Return approved and stock restored to source warehouse.');
      refreshAll();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve return.');
    }
  };

  const handleRejectReturn = async (id: string) => {
    try {
      await rejectReturn(id).unwrap();
      toast.success('Return rejected and stock returned to In-Transit.');
      refreshAll();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to reject return.');
    }
  };

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: 'APPROVED', label: 'APPROVED TRANS. REQUEST', count: approvedRequests.length },
    { key: 'OUT_LIST', label: 'TRANSFER OUT LIST', count: transfers.length },
    { key: 'IN_TRANSIT', label: 'TRANSFER IN TRANSIT', count: inTransitTransfers.length },
    { key: 'RETURN_LIST', label: 'RETURN LIST', count: returnsList.length },
    { key: 'RECEIVED', label: 'TRANSFER IN/RECEIVED LIST', count: receivedTransfers.length },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Transfer"
        subtitle="Manage approved requests, stock issues (OUT/ISSUE), in-transit deliveries (IN/RECEIVE), returns, and direct transfers"
        breadcrumbs={[
          { label: 'Inventory', path: '/inventory/stock' },
          { label: 'Transfer' },
        ]}
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control-vz !pl-8 !w-44"
              />
            </div>
            <input
              ref={uploadInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => uploadInputRef.current?.click()}
              className="btn-vz-secondary whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              {isUploading ? 'Uploading...' : 'Upload'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="btn-vz-secondary whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
            <button
              type="button"
              onClick={() => setIsDirectOutOpen(true)}
              className="btn-vz-primary whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              Direct Transfer Out
            </button>
          </div>
        }
      />

      {/* 5 Tabs */}
      <div className="vz-card px-4 pt-2 flex flex-wrap items-center gap-5 border-b border-slate-200 dark:border-white/10 print:hidden">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`pb-3 pt-2 text-[12px] font-semibold tracking-wide border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === t.key
                ? 'border-[#4a37b3] text-[#4a37b3] dark:text-[#a89ce6] dark:border-[#a89ce6]'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{t.label}</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[10px] font-mono">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Multi-field Filter Bar */}
      <div className="vz-card p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3 items-end print:hidden">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            From Office
          </label>
          <select value={fromOffice} onChange={(e) => setFromOffice(e.target.value)} className="form-control-vz">
            <option value="all">From Office</option>
            {offices.map((o: any) => (
              <option key={o.id} value={o.name}>{o.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            From Warehouse
          </label>
          <select value={fromWarehouse} onChange={(e) => setFromWarehouse(e.target.value)} className="form-control-vz">
            <option value="all">From Warehouse</option>
            {warehouses.map((w: any) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            To Office
          </label>
          <select value={toOffice} onChange={(e) => setToOffice(e.target.value)} className="form-control-vz">
            <option value="all">To Office</option>
            {offices.map((o: any) => (
              <option key={o.id} value={o.name}>{o.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            To Warehouse
          </label>
          <select value={toWarehouse} onChange={(e) => setToWarehouse(e.target.value)} className="form-control-vz">
            <option value="all">To Warehouse</option>
            {warehouses.map((w: any) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Request To
          </label>
          <input
            type="text"
            placeholder="Receiver name..."
            value={requestTo}
            onChange={(e) => setRequestTo(e.target.value)}
            className="form-control-vz"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            From Date
          </label>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="form-control-vz" />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            To Date
          </label>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="form-control-vz" />
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={handleApplyFilters} className="btn-vz-primary flex-1">
            View
          </button>
          <button type="button" onClick={handleResetFilters} className="btn-vz-secondary" title="Reset Filters">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* TAB 1: APPROVED TRANS. REQUEST */}
      {activeTab === 'APPROVED' && (
        <div className="vz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-vz [&_th]:!px-2 [&_th]:!py-2.5 [&_th]:whitespace-nowrap [&_td]:!px-2 [&_td]:!py-2.5 [&_td]:text-[12px]">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Req. Date</th>
                  <th>Request Code</th>
                  <th>From Office</th>
                  <th>From Warehouse</th>
                  <th>To Office</th>
                  <th>To Warehouse</th>
                  <th>Request To</th>
                  <th className="text-right">Req. Qty</th>
                  <th className="text-right">Out Qty</th>
                  <th className="text-right">Remaining</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loadingRequests ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">Loading approved requests...</td>
                  </tr>
                ) : approvedRequests.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">
                      No approved transfer requests pending issue.
                    </td>
                  </tr>
                ) : (
                  approvedRequests.map((r: any, idx: number) => (
                    <tr key={r.id}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="whitespace-nowrap">{r.reqDate}</td>
                      <td className="font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6] whitespace-nowrap">{r.reqCode}</td>
                      <td className="max-w-[130px]">{r.reqOffice}</td>
                      <td className="font-medium max-w-[135px]">{r.reqWarehouse}</td>
                      <td className="max-w-[130px]">{r.toOffice || r.reqOffice}</td>
                      <td className="font-medium max-w-[135px]">{r.toWarehouse}</td>
                      <td className="whitespace-nowrap">{r.requestTo || '—'}</td>
                      <td className="text-right font-mono">{Number(r.reqQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono">{Number(r.outQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {Number(r.remainingQty || 0).toFixed(2)}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setIssuingRequest(r)}
                          className="px-3 py-1.5 rounded text-[11px] font-semibold bg-[#4a37b3] text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                        >
                          OUT/ISSUE
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSFER OUT LIST */}
      {activeTab === 'OUT_LIST' && (
        <div className="vz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-vz [&_th]:!px-2 [&_th]:!py-2.5 [&_th]:whitespace-nowrap [&_td]:!px-2 [&_td]:!py-2.5 [&_td]:text-[12px]">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Transfer Date</th>
                  <th>Req. Code</th>
                  <th>Transfer Code</th>
                  <th>From Office</th>
                  <th>From Warehouse</th>
                  <th>To Office</th>
                  <th>To Warehouse</th>
                  <th>Req. By</th>
                  <th className="text-right">Out Qty</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingTransfers ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">Loading transfer out records...</td>
                  </tr>
                ) : transfers.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">No transfer out records found.</td>
                  </tr>
                ) : (
                  transfers.map((t: any, idx: number) => (
                    <tr key={t.id}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="whitespace-nowrap">{t.transferDate}</td>
                      <td className="font-mono whitespace-nowrap">{t.reqCode || 'N/A'}</td>
                      <td className="font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6] whitespace-nowrap">{t.transferCode}</td>
                      <td className="max-w-[125px]">{t.fromOffice}</td>
                      <td className="font-medium max-w-[135px]">{t.fromWarehouse}</td>
                      <td className="max-w-[125px]">{t.toOffice}</td>
                      <td className="font-medium max-w-[135px]">{t.toWarehouse}</td>
                      <td className="whitespace-nowrap">{t.requestBy || '—'}</td>
                      <td className="text-right font-mono font-semibold">{Number(t.transferredQty || 0).toFixed(2)}</td>
                      <td>
                        <span
                          className={
                            t.status === 'Received'
                              ? 'badge-soft-success'
                              : t.status === 'Returned'
                                ? 'badge-soft-danger'
                                : 'badge-soft-warning'
                          }
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setViewingTransfer({ record: t, title: `Transfer Out View — ${t.transferCode}` })
                            }
                            title="View Transfer"
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-[#4a37b3] dark:hover:text-[#a89ce6] rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setViewingTransfer({ record: t, title: `Transfer Out Slip — ${t.transferCode}` });
                              setTimeout(() => window.print(), 150);
                            }}
                            title="Print"
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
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
        </div>
      )}

      {/* TAB 3: TRANSFER IN TRANSIT */}
      {activeTab === 'IN_TRANSIT' && (
        <div className="vz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-vz [&_th]:!px-1.5 [&_th]:!py-2.5 [&_th]:whitespace-nowrap [&_td]:!px-1.5 [&_td]:!py-2.5 [&_td]:text-[11.5px]">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Date</th>
                  <th>Req. Code</th>
                  <th>Transfer Code</th>
                  <th>From Warehouse</th>
                  <th>To Warehouse</th>
                  <th>Req. By / To</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Recvd</th>
                  <th className="text-right">Return</th>
                  <th className="text-right">In Transit</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingTransfers ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">Loading in-transit transfers...</td>
                  </tr>
                ) : inTransitTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-10 text-center text-slate-400">
                      No transfers currently in transit.
                    </td>
                  </tr>
                ) : (
                  inTransitTransfers.map((t: any, idx: number) => (
                    <tr key={t.id}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="whitespace-nowrap">{t.transferDate}</td>
                      <td className="font-mono whitespace-nowrap">{t.reqCode || 'N/A'}</td>
                      <td className="font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6] whitespace-nowrap">{t.transferCode}</td>
                      <td className="max-w-[130px] leading-tight">
                        <div className="font-medium text-slate-800 dark:text-slate-100">{t.fromWarehouse}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">{t.fromOffice}</div>
                      </td>
                      <td className="max-w-[130px] leading-tight">
                        <div className="font-medium text-slate-800 dark:text-slate-100">{t.toWarehouse}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">{t.toOffice}</div>
                      </td>
                      <td className="max-w-[120px] leading-tight">
                        <div className="text-slate-800 dark:text-slate-100">{t.requestBy || '—'}</div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">To: {t.requestTo || '—'}</div>
                      </td>
                      <td className="text-right font-mono">{Number(t.totalQty || t.transferredQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {Number(t.receivedQty || 0).toFixed(2)}
                      </td>
                      <td className="text-right font-mono text-rose-600 dark:text-rose-400">
                        {Number(t.returnQty || 0).toFixed(2)}
                      </td>
                      <td className="text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {Number(t.inTransitQty || 0).toFixed(2)}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setReceivingTransfer(t)}
                            className="px-2 py-1 rounded text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <PackageCheck className="w-3 h-3" /> IN/RECEIVE
                          </button>
                          <button
                            type="button"
                            onClick={() => setReturningTransfer(t)}
                            className="px-2 py-1 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" /> RETURN
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setViewingTransfer({ record: t, title: `Transfer Details — ${t.transferCode}` })
                            }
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
      )}

      {/* TAB 4: RETURN LIST */}
      {activeTab === 'RETURN_LIST' && (
        <div className="vz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-vz [&_th]:!px-2 [&_th]:!py-2.5 [&_th]:whitespace-nowrap [&_td]:!px-2 [&_td]:!py-2.5 [&_td]:text-[12px]">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Return Date</th>
                  <th>Transfer Code</th>
                  <th>Return Code</th>
                  <th>From Office</th>
                  <th>From Warehouse</th>
                  <th>To Office</th>
                  <th>To Warehouse</th>
                  <th className="text-right">Return Qty</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loadingReturns ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-400">Loading return list...</td>
                  </tr>
                ) : returnsList.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-400">No transfer returns recorded.</td>
                  </tr>
                ) : (
                  returnsList.map((ret: any, idx: number) => (
                    <tr key={ret.id}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="whitespace-nowrap">{ret.returnDate}</td>
                      <td className="font-mono whitespace-nowrap">{ret.transferCode}</td>
                      <td className="font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6] whitespace-nowrap">{ret.returnCode}</td>
                      <td className="max-w-[130px]">{ret.fromOffice}</td>
                      <td className="font-medium max-w-[135px]">{ret.fromWarehouse}</td>
                      <td className="max-w-[130px]">{ret.toOffice}</td>
                      <td className="font-medium max-w-[135px]">{ret.toWarehouse}</td>
                      <td className="text-right font-mono font-semibold">{Number(ret.returnQty || 0).toFixed(2)}</td>
                      <td>
                        <span
                          className={
                            ret.status === 'Approved'
                              ? 'badge-soft-success'
                              : ret.status === 'Rejected'
                                ? 'badge-soft-danger'
                                : 'badge-soft-warning'
                          }
                        >
                          {ret.status}
                        </span>
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {ret.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveReturn(ret.id)}
                                className="px-2 py-1 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectReturn(ret.id)}
                                className="px-2 py-1 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <XIcon className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setViewingTransfer({ record: ret, title: `Transfer Return View — ${ret.returnCode}` })
                            }
                            title="View Return Details"
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-[#4a37b3] dark:hover:text-[#a89ce6] rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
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
      )}

      {/* TAB 5: TRANSFER IN/RECEIVED LIST */}
      {activeTab === 'RECEIVED' && (
        <div className="vz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-vz [&_th]:!px-2 [&_th]:!py-2.5 [&_th]:whitespace-nowrap [&_td]:!px-2 [&_td]:!py-2.5 [&_td]:text-[12px]">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Transfer Date</th>
                  <th>Receive Date</th>
                  <th>Transfer Req No</th>
                  <th>Transfer Code</th>
                  <th>From Warehouse</th>
                  <th>Receive Warehouse</th>
                  <th>Request To</th>
                  <th className="text-right">Received Qty</th>
                  <th>Loading Time</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingTransfers ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-400">Loading received transfers...</td>
                  </tr>
                ) : receivedTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-10 text-center text-slate-400">No received transfers found.</td>
                  </tr>
                ) : (
                  <>
                    {receivedTransfers.map((t: any, idx: number) => (
                      <tr key={t.id}>
                        <td className="font-mono">{idx + 1}</td>
                        <td className="whitespace-nowrap">{t.transferDate}</td>
                        <td className="whitespace-nowrap">{t.receiveDate || '—'}</td>
                        <td className="font-mono whitespace-nowrap">{t.reqCode && t.reqCode !== 'N/A' ? t.reqCode : ''}</td>
                        <td className="font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6] whitespace-nowrap">{t.transferCode}</td>
                        <td className="font-medium max-w-[140px]">{t.fromWarehouse}</td>
                        <td className="font-medium max-w-[140px]">{t.toWarehouse}</td>
                        <td className="whitespace-nowrap">{t.requestTo || t.receiverName || '—'}</td>
                        <td className="text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {Number(t.receivedQty || 0).toFixed(2)}
                        </td>
                        <td className="whitespace-nowrap">{t.loadingTime || '—'}</td>
                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setViewingTransfer({ record: t, title: 'Received Transfer View' });
                                setTimeout(() => window.print(), 150);
                              }}
                              title="Print"
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setViewingTransfer({ record: t, title: 'Received Transfer View' })
                              }
                              title="View Order"
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-[#4a37b3] dark:hover:text-[#a89ce6] rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 dark:bg-[#1a1d37] font-bold">
                      <td colSpan={8} className="text-right">
                        Total
                      </td>
                      <td className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {totalReceivedQty.toFixed(2)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <IssueTransferModal
        request={issuingRequest}
        onClose={() => setIssuingRequest(null)}
        onSuccess={refreshAll}
      />

      <DirectTransferOutModal
        isOpen={isDirectOutOpen}
        onClose={() => setIsDirectOutOpen(false)}
        onSuccess={refreshAll}
      />

      <TransferInModal
        transfer={receivingTransfer}
        onClose={() => setReceivingTransfer(null)}
        onSuccess={refreshAll}
      />

      <TransferReturnModal
        transfer={returningTransfer}
        onClose={() => setReturningTransfer(null)}
        onSuccess={refreshAll}
      />

      <ReceivedTransferDetailModal
        transfer={viewingTransfer?.record || null}
        title={viewingTransfer?.title}
        onClose={() => setViewingTransfer(null)}
      />
    </div>
  );
}
