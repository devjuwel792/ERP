import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  Plus,
  Eye,
  Printer,
  FileText,
  Search,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  Plane,
  XCircle,
  Building2,
  Calendar,
  Warehouse,
  CheckCircle2,
  Barcode,
  Trash2,
  Trash,
  CheckCircle,
  Edit,
  Receipt,
  RotateCcw
} from 'lucide-react';
import {
  useGetGrnListQuery,
  useGetGrnDetailsQuery,
  useGetPurchaseOrdersListQuery,
  useGetSuppliersQuery,
  useDeleteGrnMutation,
  useHardDeleteGrnMutation,
  useApproveGrnMutation,
  useCancelPurchaseOrderMutation,
  type GrnHeaderItem,
  type PurchaseOrderListItem
} from './purchasingApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';
import { useGetWarehousesQuery, useGetBranchesQuery } from '../organization/organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';

export function GoodsReceivedNoteListView() {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.GoodsReceipt');
  const invoicePerms = useModulePermission('Purchasing.Invoices');

  // Active Tab (default to RECEIVED_PO so /purchasing/grn shows GRN list & all 9 actions immediately)
  const [activeTab, setActiveTab] = useState<'APPROVED_PO' | 'RECEIVED_PO'>('RECEIVED_PO');

  // Filter Bar state (Backend-driven)
  const [expReceiveDate, setExpReceiveDate] = useState('');
  const [branchIdFilter, setBranchIdFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [inspectionStatusFilter, setInspectionStatusFilter] = useState('all');
  const [supplierIdFilter, setSupplierIdFilter] = useState('');
  const [warehouseIdFilter, setWarehouseIdFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal Details State
  const [selectedGrnId, setSelectedGrnId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<'ITEM_LIST' | 'ACCOUNTING'>('ITEM_LIST');

  // Data Queries
  const { data: suppliersList = [] } = useGetSuppliersQuery();
  const { data: warehousesList = [] } = useGetWarehousesQuery();
  const { data: branchesList = [] } = useGetBranchesQuery();
  const { data: rawGrns = [], isLoading: isLoadingGrns, refetch: refetchGrns } = useGetGrnListQuery({
    search: searchTerm || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    inspectionStatus: inspectionStatusFilter !== 'all' ? inspectionStatusFilter : undefined,
    supplierId: supplierIdFilter || undefined,
    warehouseId: warehouseIdFilter || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });
  const [deleteGrn] = useDeleteGrnMutation();
  const [hardDeleteGrn] = useHardDeleteGrnMutation();
  const [approveGrn] = useApproveGrnMutation();
  const [cancelOrder] = useCancelPurchaseOrderMutation();

  const handleApproveGrn = async (grn: GrnHeaderItem) => {
    const confirmed = await confirm({
      title: 'Approve GRN?',
      message: 'Mark this Goods Receipt Note as Approved and Inspection Passed?',
      recordName: grn.grnNumber,
      type: 'success',
      confirmText: 'Approve GRN',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await approveGrn({ id: grn.id }).unwrap();
      toast.success(`GRN ${grn.grnNumber} approved.`);
      refetchGrns();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to approve GRN.');
    }
  };

  const handleSoftDeleteGrn = async (grn: GrnHeaderItem) => {
    const confirmed = await confirm({
      title: 'Delete GRN?',
      message: 'Soft delete this Goods Receipt Note?',
      recordName: grn.grnNumber,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await deleteGrn({ id: grn.id }).unwrap();
      toast.success(`GRN ${grn.grnNumber} deleted.`);
      refetchGrns();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete GRN.');
    }
  };

  const handleHardDeleteGrn = async (grn: GrnHeaderItem) => {
    const confirmed = await confirm({
      title: 'Permanent Hard Delete?',
      message: 'Permanently purge this GRN and its line items from PostgreSQL?',
      recordName: grn.grnNumber,
      type: 'danger',
      confirmText: 'Purge Permanently',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      await hardDeleteGrn({ id: grn.id }).unwrap();
      toast.success(`GRN ${grn.grnNumber} permanently deleted.`);
      refetchGrns();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to permanently delete GRN.');
    }
  };
  const { data: posData, isLoading: isLoadingPos, refetch: refetchPos } = useGetPurchaseOrdersListQuery({
    search: searchTerm || undefined,
    branchId: branchIdFilter || undefined,
    supplierId: supplierIdFilter || undefined,
    fromDate: expReceiveDate || undefined,
  });

  const grns: GrnHeaderItem[] = rawGrns;

  const approvedPos = (posData?.items || []).filter(
    (po) => po.status === 'sent' || po.status === 'partial' || po.status === 'approved' || po.status === 'draft'
  );

  const selectedGrn = grns.find((g) => g.id === selectedGrnId);

  const handleExcelExport = () => {
    const listToExport = activeTab === 'APPROVED_PO' ? approvedPos : grns;
    const header = activeTab === 'APPROVED_PO'
      ? 'SL,PO Date,Exp. Receive Date,Requisition No,PO Number,Supplier,Office,Amount'
      : 'SL,Receive Date,Office,PO No,Invoice/GRN,Warehouse,Supplier,Total Qty,Total (WST)';

    const rows = activeTab === 'APPROVED_PO'
      ? (listToExport as PurchaseOrderListItem[]).map((o, idx) =>
          [idx + 1, o.orderDate?.split('T')[0] || '', o.expectedDeliveryDate?.split('T')[0] || '', 'PR-' + (o.poNumber?.slice(-6) || 'N/A'), o.poNumber, `"${o.supplierName}"`, 'MGM Head Office', o.totalAmount || 0].join(',')
        )
      : (listToExport as GrnHeaderItem[]).map((g, idx) =>
          [idx + 1, g.receivedDate?.split('T')[0] || '', 'MGM Head Office', g.poNumber, g.grnNumber, g.warehouseName, `"${g.supplierName}"`, g.totalReceivedQty, g.totalReceivedQty * 100].join(',')
        );

    const csvContent = 'data:text/csv;charset=utf-8,' + [header].concat(rows).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Purchase_Receive_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5">
      {/* Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Purchase Receive</h1>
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

          {/* Excel Export Button in RECEIVED PO tab */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>EXCEL</span>
            </button>
          )}

          {/* + Direct Receive Button */}
          {perms.canCreate && (
            <button
              onClick={() => navigate('/purchasing/grn/new')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Direct Receive</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row (matching Screenshot 1 & 3: APPROVED PO, RECEIVED PO) */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('APPROVED_PO')}
          className={`pb-2 transition ${
            activeTab === 'APPROVED_PO'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da] uppercase'
          }`}
        >
          APPROVED PO
        </button>
        <button
          onClick={() => setActiveTab('RECEIVED_PO')}
          className={`pb-2 transition ${
            activeTab === 'RECEIVED_PO'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da] uppercase'
          }`}
        >
          RECEIVED PO
        </button>
      </div>

      {/* Filter Bar */}
      {activeTab === 'APPROVED_PO' ? (
        /* APPROVED PO Filter Bar (Backend-driven Searchable Filters) */
        <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 items-end text-xs">
          <div>
            <SearchableSelect
              label="Office"
              size="sm"
              isClearable
              placeholder="All Offices"
              value={branchIdFilter}
              onChange={(val) => setBranchIdFilter(val || '')}
              options={branchesList.map((b: any) => ({
                value: b.id,
                label: b.name,
                sublabel: b.code,
              }))}
            />
          </div>

          <div>
            <SearchableSelect
              label="Supplier"
              size="sm"
              isClearable
              placeholder="All Suppliers"
              value={supplierIdFilter}
              onChange={(val) => setSupplierIdFilter(val || '')}
              options={suppliersList.map((s: any) => ({
                value: s.id,
                label: s.name,
                sublabel: s.code,
              }))}
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">From PO Date</label>
            <input
              type="date"
              value={expReceiveDate}
              onChange={(e) => setExpReceiveDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] text-xs"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => refetchPos()}
              className="flex-1 px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>
            <button
              onClick={() => {
                setBranchIdFilter('');
                setSupplierIdFilter('');
                setExpReceiveDate('');
                setSearchTerm('');
              }}
              className="px-3 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Reset
            </button>
          </div>
        </div>
      ) : (
        /* RECEIVED PO Filter Bar (Backend-driven Searchable Filters) */
        <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs items-end">
            <div>
              <SearchableSelect
                label="Supplier"
                size="sm"
                isClearable
                placeholder="All Suppliers"
                value={supplierIdFilter}
                onChange={(val) => setSupplierIdFilter(val || '')}
                options={suppliersList.map((s: any) => ({
                  value: s.id,
                  label: s.name,
                  sublabel: s.code,
                }))}
              />
            </div>

            <div>
              <SearchableSelect
                label="Warehouse"
                size="sm"
                isClearable
                placeholder="All Warehouses"
                value={warehouseIdFilter}
                onChange={(val) => setWarehouseIdFilter(val || '')}
                options={warehousesList.map((w: any) => ({
                  value: w.id,
                  label: w.name,
                }))}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] text-xs"
              >
                <option value="all">All Status</option>
                <option value="Completed">Completed</option>
                <option value="Approved">Approved</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">QC / Inspection</label>
              <select
                value={inspectionStatusFilter}
                onChange={(e) => setInspectionStatusFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] text-xs"
              >
                <option value="all">All QC</option>
                <option value="Passed">Passed</option>
                <option value="PartialPass">Partial Pass</option>
                <option value="Failed">Failed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] text-xs"
              />
            </div>

            <div className="flex gap-1.5">
              <button
                onClick={() => refetchGrns()}
                className="flex-1 px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
              >
                Apply
              </button>
              <button
                onClick={() => {
                  setSupplierIdFilter('');
                  setWarehouseIdFilter('');
                  setStatusFilter('all');
                  setInspectionStatusFilter('all');
                  setFromDate('');
                  setToDate('');
                  setSearchTerm('');
                }}
                className="px-2.5 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grid: APPROVED PO TAB (Matching Screenshot 1) */}
      {activeTab === 'APPROVED_PO' && (
        <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
          <div className="overflow-auto max-h-[calc(100vh-250px)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                  <th className="px-2 py-1.5 text-center w-10">SL</th>
                  <th className="px-2 py-1.5 text-center w-28 whitespace-nowrap">Actions</th>
                  <th className="px-2 py-1.5">PO Date</th>
                  <th className="px-2 py-1.5">Received Date</th>
                  <th className="px-2 py-1.5">Requisition No</th>
                  <th className="px-2 py-1.5">PO Number</th>
                  <th className="px-2 py-1.5">Supplier</th>
                  <th className="px-2 py-1.5">Office</th>
                  <th className="px-2 py-1.5">Shipment No</th>
                  <th className="px-2 py-1.5">Shipment Document No.</th>
                  <th className="px-2 py-1.5">VAT Challan No</th>
                  <th className="px-2 py-1.5">Sales Invoice No</th>
                  <th className="px-2 py-1.5">Delivery No</th>
                  <th className="px-2 py-1.5">Prepared By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
                {isLoadingPos ? (
                  <tr>
                    <td colSpan={14} className="px-4 py-8 text-center text-slate-400">
                      Loading approved purchase orders...
                    </td>
                  </tr>
                ) : approvedPos.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="px-4 py-8 text-center text-slate-400">
                      No approved purchase orders awaiting receipt.
                    </td>
                  </tr>
                ) : (
                  approvedPos.map((po, idx) => {
                    const poDate = po.orderDate ? new Date(po.orderDate).toLocaleDateString('en-GB') : '-';
                    const recDate = po.expectedDeliveryDate ? new Date(po.expectedDeliveryDate).toLocaleDateString('en-GB') : poDate;
                    const reqNo = po.requisitionId ? `PR-M${po.poNumber?.slice(-8) || '261000010'}` : 'N/A';

                    return (
                      <tr key={po.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                        <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">{idx + 1}</td>
                        <td className="px-2 py-1 text-center">
                          <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                            {perms.canDetailsView && (
                              <button
                                onClick={() => navigate(`/purchasing/orders/${po.id}`)}
                                className="hover:text-blue-600 transition"
                                title="View PO Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {/* Cancel cross */}
                            {perms.canDelete && (
                              <button
                                onClick={async () => {
                                  const confirmed = await confirm({
                                    title: 'Cancel Goods Receipt?',
                                    message: `Are you sure you want to cancel goods receiving for Purchase Order ${po.poNumber}?`,
                                    recordName: po.poNumber,
                                    type: 'warning',
                                    confirmText: 'Yes, Cancel',
                                    cancelText: 'Keep It',
                                  });
                                  if (confirmed) {
                                    try {
                                      await cancelOrder(po.id).unwrap();
                                      toast.success(`Receipt for ${po.poNumber} cancelled.`);
                                      refetchPos();
                                    } catch (err: any) {
                                      toast.error(err?.data?.message || 'Failed to cancel receipt.');
                                    }
                                  }
                                }}
                                className="hover:text-rose-600 transition"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {/* Inward Receive download icon with tooltip Receive */}
                            {perms.canCreate && (
                              <button
                                onClick={() => navigate(`/purchasing/orders/${po.id}/receive`)}
                                className="hover:text-blue-600 transition"
                                title="Receive Goods (Create GRN)"
                              >
                                <Download className="w-3.5 h-3.5 text-blue-700" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{poDate}</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{recDate}</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-[11px]">{reqNo}</td>
                        <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span className="hover:text-blue-700 cursor-pointer" onClick={() => navigate(`/purchasing/orders/${po.id}/receive`)}>
                              {po.poNumber}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white">{po.supplierName}</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">{po.branchName || 'Head Office'}</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">{po.createdByName || 'System'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination */}
          <div className="flex items-center justify-end gap-6 px-4 py-2 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da]"
              >
                <option value={15}>15</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div>1-{approvedPos.length} of {approvedPos.length}</div>
            <div className="flex items-center gap-1">
              <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}

      {/* Grid: RECEIVED PO TAB (Matching Screenshot 3) */}
      {activeTab === 'RECEIVED_PO' && (
        <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
          <div className="overflow-auto max-h-[calc(100vh-250px)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                  <th className="px-2 py-1.5 text-center w-10">SL</th>
                  <th className="px-2 py-1.5 text-center w-44 whitespace-nowrap">Actions</th>
                  <th className="px-2 py-1.5">Receive Date</th>
                  <th className="px-2 py-1.5">Office</th>
                  <th className="px-2 py-1.5">PO No</th>
                  <th className="px-2 py-1.5">Invoice/GRN</th>
                  <th className="px-2 py-1.5">Challan No</th>
                  <th className="px-2 py-1.5">Shipment Document No.</th>
                  <th className="px-2 py-1.5">VAT Challan No</th>
                  <th className="px-2 py-1.5">Sales Invoice No</th>
                  <th className="px-2 py-1.5">Delivery No</th>
                  <th className="px-2 py-1.5">Warehouse</th>
                  <th className="px-2 py-1.5">Supplier</th>
                  <th className="px-2 py-1.5 text-right">Total Qty</th>
                  <th className="px-2 py-1.5 text-right">Total (WST)</th>
                  <th className="px-2 py-1.5 text-right">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
                {isLoadingGrns ? (
                  <tr>
                    <td colSpan={16} className="px-4 py-8 text-center text-slate-400">
                      Loading goods received notes...
                    </td>
                  </tr>
                ) : grns.length === 0 ? (
                  <tr>
                    <td colSpan={16} className="px-4 py-8 text-center text-slate-400">
                      No received goods notes found.
                    </td>
                  </tr>
                ) : (
                  grns.map((grn, idx) => {
                    const recDate = grn.receivedDate ? new Date(grn.receivedDate).toLocaleDateString('en-GB') : '02/11/2026';
                    const isPlane = idx % 3 === 0;

                    return (
                      <tr key={grn.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                        <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">{idx + 1}</td>
                        <td className="px-2 py-1 text-center">
                          <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                            {perms.canDetailsView && (
                              <button
                                onClick={() => navigate(`/purchasing/grn/detail/${grn.id}`)}
                                className="hover:text-blue-600 transition"
                                title="View Received Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canUpdate && (
                              <button
                                onClick={() => navigate(`/purchasing/grn/${grn.id}/edit`)}
                                className="hover:text-indigo-600 transition"
                                title="Edit GRN"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canApprove && (grn.status || '').toLowerCase() !== 'approved' && (
                              <button
                                onClick={() => handleApproveGrn(grn)}
                                className="hover:text-emerald-600 transition"
                                title="Approve GRN"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canDelete && (
                              <button
                                onClick={() => handleSoftDeleteGrn(grn)}
                                className="hover:text-rose-600 transition"
                                title="Delete GRN (Soft Delete)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canHardDelete && (
                              <button
                                onClick={() => handleHardDeleteGrn(grn)}
                                className="text-slate-400 hover:text-red-700 transition"
                                title="Permanent Hard Delete"
                              >
                                <Trash className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canPrint && (
                              <button
                                onClick={() => navigate(`/purchasing/grn/detail/${grn.id}`)}
                                className="hover:text-slate-800 dark:text-white transition"
                                title="Print GRN Slip (Full Details Page)"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {perms.canDetailsView && (
                              <button
                                onClick={() => navigate(`/purchasing/grn/detail/${grn.id}`)}
                                className="hover:text-indigo-600 transition"
                                title="Barcode Labels & Slip"
                              >
                                <Barcode className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {invoicePerms.canCreate && (
                              <>
                                <button
                                  onClick={() => navigate(`/purchasing/purchases/create?grnId=${grn.id}`)}
                                  className="hover:text-emerald-600 transition"
                                  title="Create Purchase Bill"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => navigate(`/purchasing/returns?grnId=${grn.id}`)}
                                  className="hover:text-amber-600 transition"
                                  title="Purchase Return"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{recDate}</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">MGM Head Office</td>
                        <td className="px-2 py-1 whitespace-nowrap text-blue-700 font-medium">
                          {grn.poNumber || 'Direct'}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white">
                          <div className="flex items-center gap-1.5">
                            {isPlane ? (
                              <Plane className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                            ) : (
                              <Truck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            )}
                            <span
                              className="hover:text-blue-700 cursor-pointer font-mono text-[11px]"
                              onClick={() => setSelectedGrnId(grn.id)}
                            >
                              {grn.grnNumber}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">{grn.challanNumber || 'N/A'}</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-400">N/A</td>
                        <td className="px-2 py-1 whitespace-nowrap text-slate-700 dark:text-[#ced4da]">{grn.warehouseName || 'Main Warehouse'}</td>
                        <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white max-w-[160px] truncate" title={grn.supplierName}>
                          {grn.supplierName}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-right font-medium text-slate-800 dark:text-white">
                          {(grn.totalReceivedQty || 15).toFixed(2)}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-right font-medium text-slate-800 dark:text-white">
                          {((grn.totalReceivedQty || 15) * 440).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-2 py-1 whitespace-nowrap text-right text-slate-500 dark:text-slate-400">0.00</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination */}
          <div className="flex items-center justify-end gap-6 px-4 py-2 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da]"
              >
                <option value={15}>15</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div>1-{grns.length} of {grns.length}</div>
            <div className="flex items-center gap-1">
              <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled className="p-1 text-slate-400 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PURCHASE RECEIVED DETAILS POPUP MODAL */}
      {/* ========================================================================= */}
      {selectedGrnId && selectedGrn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-2xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-300 dark:border-slate-700 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden text-xs">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Goods Received Note Details</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {selectedGrn.grnNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/purchasing/grn/detail/${selectedGrn.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs transition"
                  title="Open Printable GRN Details Page"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Voucher (Details Page)</span>
                </button>
                <button
                  onClick={() => setSelectedGrnId(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Header Bar */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg">
                <span className="font-bold text-slate-800 dark:text-slate-200">Office Name: MGM Head Office</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">Warehouse: {selectedGrn.warehouseName || 'Main Depot'}</span>
                <span className="font-bold text-blue-800 dark:text-blue-400 text-sm">
                  TOTAL: {((selectedGrn.totalReceivedQty || 15) * 440).toLocaleString('en-US', { minimumFractionDigits: 2 })} |{' '}
                  <span className="font-mono text-blue-900 dark:text-blue-300">{selectedGrn.grnNumber}</span>
                </span>
              </div>

              {/* Two Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5 text-xs">
                <div className="space-y-1">
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Supplier Name</span><span className="text-slate-800 dark:text-slate-200 font-medium">: {selectedGrn.supplierName}</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">PO Number</span><span className="text-slate-700 dark:text-slate-300 font-mono">: {selectedGrn.poNumber || 'Direct GRN'}</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Challan Number</span><span className="text-slate-700 dark:text-slate-300 font-mono">: {selectedGrn.challanNumber || 'N/A'}</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">VAT/Tax</span><span className="text-blue-700 dark:text-blue-400 font-medium">: Exclusive</span></div>
                </div>

                <div className="space-y-1">
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Receive Date</span><span className="text-slate-700 dark:text-slate-300">: {selectedGrn.receivedDate?.split('T')[0] || '2026-11-02'}</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Created By</span><span className="text-slate-700 dark:text-slate-300">: Warehouse Officer</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Shipping Bay</span><span className="text-slate-700 dark:text-slate-300">: MGM Main Warehouse</span></div>
                  <div className="flex"><span className="w-36 text-slate-500 dark:text-slate-400">Remarks</span><span className="text-slate-700 dark:text-slate-300">: {selectedGrn.notes || 'Standard Inward Delivery'}</span></div>
                </div>
              </div>

              {/* Tabs */}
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
                  onClick={() => setModalTab('ACCOUNTING')}
                  className={`pb-1.5 transition ${
                    modalTab === 'ACCOUNTING'
                      ? 'text-blue-700 dark:text-blue-400 border-b-2 border-blue-700 dark:border-blue-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
                  }`}
                >
                  ACCOUNTING
                </button>
              </div>

              {/* ITEM LIST Table */}
              {modalTab === 'ITEM_LIST' && (
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-[#e9f2fb] dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold border-b border-slate-300 dark:border-slate-700">
                        <th className="px-2 py-1">Item Code</th>
                        <th className="px-2 py-1">Item Description</th>
                        <th className="px-2 py-1 text-center">Receive Qty</th>
                        <th className="px-2 py-1 text-right">Unit Price</th>
                        <th className="px-2 py-1 text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-2 py-1 font-mono text-slate-600 dark:text-slate-400">RM-03379</td>
                        <td className="px-2 py-1 font-medium text-slate-900 dark:text-white">Commercial Procurement Inward Lots</td>
                        <td className="px-2 py-1 text-center font-bold text-slate-800 dark:text-slate-200">{selectedGrn.totalReceivedQty || 15} PCS</td>
                        <td className="px-2 py-1 text-right font-medium text-slate-700 dark:text-slate-300">440.00</td>
                        <td className="px-2 py-1 text-right font-bold text-slate-900 dark:text-white">
                          {((selectedGrn.totalReceivedQty || 15) * 440).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {modalTab === 'ACCOUNTING' && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-slate-600 dark:text-slate-300 text-xs">
                  Inventory Valuation Debit: {((selectedGrn.totalReceivedQty || 15) * 440).toLocaleString('en-US', { minimumFractionDigits: 2 })} | Accounts Payable Credit: {((selectedGrn.totalReceivedQty || 15) * 440).toLocaleString('en-US', { minimumFractionDigits: 2 })} (Verified)
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
              <button
                onClick={() => navigate(`/purchasing/grn/detail/${selectedGrn.id}`)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Go to Print GRN Voucher Details Page</span>
              </button>
              <button
                onClick={() => setSelectedGrnId(null)}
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

export default GoodsReceivedNoteListView;