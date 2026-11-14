import React, { useState } from 'react';
import {
  Truck,
  Plus,
  Eye,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Building2,
  Calendar,
  Warehouse,
  FileText
} from 'lucide-react';
import {
  useGetGrnListQuery,
  useGetGrnDetailsQuery,
  useCreateGrnFullMutation,
  useGetPurchaseOrdersQuery,
  useGetSuppliersQuery,
  type GrnHeaderItem
} from './purchasingApi';

export function GoodsReceivedNoteListView() {
  const { data: grns = [], isLoading, refetch } = useGetGrnListQuery();
  const { data: pos = [] } = useGetPurchaseOrdersQuery({
    tenantId: '00000000-0000-0000-0000-000000000001'
  });
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const [createGrn, { isLoading: isSubmitting }] = useCreateGrnFullMutation();

  const [selectedGrnId, setSelectedGrnId] = useState<string | null>(null);
  const { data: grnDetails, isLoading: isLoadingDetails } = useGetGrnDetailsQuery(
    { id: selectedGrnId || '' },
    { skip: !selectedGrnId }
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Form State
  const [purchaseOrderId, setPurchaseOrderId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [challanNumber, setChallanNumber] = useState('');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<any[]>([
    {
      productId: '77777777-7777-7777-7777-777777777771',
      productName: 'Dell Precision Core-i7 Workstation',
      orderedQuantity: 10,
      deliveredQuantity: 10,
      acceptedQuantity: 10,
      rejectedQuantity: 0,
      damagedQuantity: 0,
      unitCost: 81000,
      batchNumber: `BATCH-${Date.now().toString().slice(-4)}`,
      lotNumber: 'LOT-A1',
      storageLocation: 'Aisle 3 - Bay 2'
    }
  ]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createGrn({
        purchaseOrderId: purchaseOrderId || null,
        supplierId: supplierId || suppliers[0]?.id,
        challanNumber,
        supplierInvoiceNo,
        notes,
        lines
      }).unwrap();
      setIsCreateModalOpen(false);
      refetch();
      alert('Goods Received Note processed successfully and inventory updated.');
    } catch (err: any) {
      alert(err?.data?.message || 'Failed to create Goods Received Note.');
    }
  };

  const filteredGrns = grns.filter((g) => {
    const matchesSearch =
      g.grnNumber.toLowerCase().includes(search.toLowerCase()) ||
      g.poNumber.toLowerCase().includes(search.toLowerCase()) ||
      g.supplierName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'PASSED' && g.inspectionStatus === 'Passed') ||
      (statusFilter === 'PARTIAL' && g.inspectionStatus === 'PartialPass');
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Procurement Management</span>
            <span>•</span>
            <span>Receiving & Inspection</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Goods Received Notes (GRN)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Material inward receiving, quality inspection checklist, batch/lot tracking, and automated stock capitalization.
          </p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Receive New Delivery (GRN)
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <input
            type="text"
            placeholder="Search GRN, PO Number, Supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2">
          {['ALL', 'PASSED', 'PARTIAL'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* GRN Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">GRN Number</th>
                <th className="py-3.5 px-4">PO Reference</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Warehouse</th>
                <th className="py-3.5 px-4">Delivery Challan</th>
                <th className="py-3.5 px-4 text-center">Delivered</th>
                <th className="py-3.5 px-4 text-center">Accepted</th>
                <th className="py-3.5 px-4 text-center">Rejected</th>
                <th className="py-3.5 px-4">Inspection</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    Loading Goods Received Notes...
                  </td>
                </tr>
              ) : filteredGrns.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    No Goods Received Notes found matching filters.
                  </td>
                </tr>
              ) : (
                filteredGrns.map((grn) => (
                  <tr key={grn.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {grn.grnNumber}
                    </td>
                    <td className="py-3.5 px-4 text-indigo-600 dark:text-indigo-400 font-medium">
                      {grn.poNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                      {grn.supplierName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      {grn.warehouseName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      {grn.challanNumber || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold text-slate-700 dark:text-slate-300">
                      {grn.totalReceivedQty}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">
                      {grn.totalAcceptedQty}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-rose-600 dark:text-rose-400">
                      {grn.totalRejectedQty}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          grn.inspectionStatus === 'Passed'
                            ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        }`}
                      >
                        {grn.inspectionStatus === 'Passed' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {grn.inspectionStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {grn.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedGrnId(grn.id)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="View Full Inspection & Line Items"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* GRN Details Modal */}
      {selectedGrnId && grnDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Goods Received Note Inspection Breakdown
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {grnDetails.grnNumber} (PO: {grnDetails.poNumber})
                </h3>
              </div>
              <button
                onClick={() => setSelectedGrnId(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Metadata Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400">Supplier:</span>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {grnDetails.supplierName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Receiving Warehouse:</span>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {grnDetails.warehouseName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Delivery Challan:</span>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {grnDetails.challanNumber || 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Inspection Inspector:</span>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {grnDetails.receivedByName || 'Super Admin'}
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Inspected Line Items & Batches
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 font-semibold text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3">Product Name</th>
                        <th className="py-2.5 px-3 text-center">Delivered</th>
                        <th className="py-2.5 px-3 text-center">Accepted</th>
                        <th className="py-2.5 px-3 text-center">Rejected</th>
                        <th className="py-2.5 px-3">Batch Number</th>
                        <th className="py-2.5 px-3">Storage Bay</th>
                        <th className="py-2.5 px-3">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(grnDetails.lines || []).map((line, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                            {line.productName}
                          </td>
                          <td className="py-2.5 px-3 text-center">{line.deliveredQuantity}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-600">
                            {line.acceptedQuantity}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-rose-600">
                            {line.rejectedQuantity}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {line.batchNumber || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500">{line.storageLocation || '-'}</td>
                          <td className="py-2.5 px-3 text-slate-500 italic">{line.remarks || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Notes */}
              {grnDetails.notes && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                  <span className="font-semibold">Receiving Notes:</span> {grnDetails.notes}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedGrnId(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create GRN Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Physical Delivery Receiving
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Generate Goods Received Note (GRN)
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Select Purchase Order (PO) *
                  </label>
                  <select
                    value={purchaseOrderId}
                    onChange={(e) => setPurchaseOrderId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="">Select PO...</option>
                    {pos.map((po: any) => (
                      <option key={po.id} value={po.id}>
                        {po.poNumber || 'PO-2026-001'} - {po.supplierName} (৳{po.totalAmount})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Supplier *
                  </label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {suppliers.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Delivery Challan Number
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CHL-2026-9921"
                    value={challanNumber}
                    onChange={(e) => setChallanNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Supplier Invoice Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. INV-9021"
                    value={supplierInvoiceNo}
                    onChange={(e) => setSupplierInvoiceNo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Receiving Inspection Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Physical inspection notes, damage remarks, factory seals..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-3">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Inspected Delivery Quantities
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-500">Delivered Qty</label>
                    <input
                      type="number"
                      value={lines[0].deliveredQuantity}
                      onChange={(e) =>
                        setLines([
                          {
                            ...lines[0],
                            deliveredQuantity: Number(e.target.value),
                            acceptedQuantity: Number(e.target.value) - lines[0].rejectedQuantity
                          }
                        ])
                      }
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border rounded"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">Accepted Qty</label>
                    <input
                      type="number"
                      value={lines[0].acceptedQuantity}
                      onChange={(e) =>
                        setLines([{ ...lines[0], acceptedQuantity: Number(e.target.value) }])
                      }
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border rounded text-emerald-600 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">Rejected Qty</label>
                    <input
                      type="number"
                      value={lines[0].rejectedQuantity}
                      onChange={(e) =>
                        setLines([
                          {
                            ...lines[0],
                            rejectedQuantity: Number(e.target.value),
                            acceptedQuantity: lines[0].deliveredQuantity - Number(e.target.value)
                          }
                        ])
                      }
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border rounded text-rose-600 font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Processing GRN...' : 'Authorize & Capitalize Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

