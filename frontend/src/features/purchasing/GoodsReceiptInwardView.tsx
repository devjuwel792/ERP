import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  PackageCheck,
  Building2,
  Calendar,
  Warehouse,
  FileText,
  CheckCircle2,
  AlertTriangle,
  X,
  Truck,
  Layers,
  Save,
  Clock,
  Check,
  Package,
} from 'lucide-react';
import {
  useGetPurchaseOrderFullByIdQuery,
  useCreateGrnFullMutation,
  useGetPurchaseOrdersListQuery,
  useGetSuppliersQuery,
} from './purchasingApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';

interface GrnFormLine {
  purchaseOrderItemId?: string;
  productId: string;
  productName: string;
  sku: string;
  orderedQuantity: number;
  alreadyReceivedQuantity: number;
  deliveredQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  unitName: string;
  batchNumber: string;
  lotNumber: string;
  manufacturingDate?: string;
  expiryDate?: string;
  storageLocation: string;
  remarks?: string;
}

export function GoodsReceiptInwardView() {
  const navigate = useNavigate();
  const params = useParams<{ id?: string; poId?: string }>();
  const activePoId = params.id || params.poId || '';

  // Queries
  const { data: poData, isLoading: isLoadingPo } = useGetPurchaseOrderFullByIdQuery(
    { id: activePoId },
    { skip: !activePoId }
  );
  const { data: posList } = useGetPurchaseOrdersListQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();

  // Mutation
  const [createGrn, { isLoading: isSubmitting }] = useCreateGrnFullMutation();

  // Form State
  const [selectedPoId, setSelectedPoId] = useState(activePoId);
  const [grnNumber, setGrnNumber] = useState('');
  const [challanNumber, setChallanNumber] = useState('');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().split('T')[0]);
  const [warehouseId, setWarehouseId] = useState('');
  const [inspectionStatus, setInspectionStatus] = useState<'Passed' | 'PartialPass' | 'Failed'>('Passed');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<GrnFormLine[]>([]);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Generate GRN Number
  useEffect(() => {
    if (!grnNumber) {
      const rnd = Math.floor(100 + Math.random() * 900);
      setGrnNumber(`GRN-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${rnd}`);
    }
  }, [grnNumber]);

  // Sync selectedPoId if param changes
  useEffect(() => {
    if (activePoId && activePoId !== selectedPoId) {
      setSelectedPoId(activePoId);
    }
  }, [activePoId]);

  // Populate lines from PO data
  useEffect(() => {
    if (poData) {
      if (poData.warehouseId) {
        setWarehouseId(poData.warehouseId);
      }
      if (poData.lines && poData.lines.length > 0) {
        const defaultLines: GrnFormLine[] = poData.lines.map((l, index) => {
          const ordered = Number(l.quantity) || 0;
          const already = Number(l.receivedQuantity) || 0;
          const remaining = Math.max(0, ordered - already);
          return {
            purchaseOrderItemId: l.id,
            productId: l.productId,
            productName: l.productName || 'Material Asset',
            sku: l.sku || 'SKU',
            orderedQuantity: ordered,
            alreadyReceivedQuantity: already,
            deliveredQuantity: remaining,
            acceptedQuantity: remaining,
            rejectedQuantity: 0,
            damagedQuantity: 0,
            unitCost: Number(l.unitPrice) || 0,
            unitName: l.unitName || 'Pcs',
            batchNumber: `BATCH-${new Date().getFullYear()}-${String(index + 1).padStart(2, '0')}`,
            lotNumber: `LOT-A${index + 1}`,
            storageLocation: `Aisle 3 - Bay ${index + 1}`,
            remarks: 'Standard inspection pass',
          };
        });
        setLines(defaultLines);
        showToast(`Loaded ${defaultLines.length} item lines from PO ${poData.poNumber}`);
      }
    }
  }, [poData]);

  // Update line calculations
  const updateLine = (index: number, field: keyof GrnFormLine, value: any) => {
    setLines((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };

      if (field === 'deliveredQuantity') {
        const delivered = Math.max(0, Number(value) || 0);
        item.deliveredQuantity = delivered;
        item.acceptedQuantity = Math.max(0, delivered - item.rejectedQuantity);
      } else if (field === 'rejectedQuantity') {
        const rejected = Math.max(0, Number(value) || 0);
        item.rejectedQuantity = rejected;
        item.acceptedQuantity = Math.max(0, item.deliveredQuantity - rejected);
      }

      updated[index] = item;
      return updated;
    });
  };

  // Summary Totals
  const totalOrdered = useMemo(() => lines.reduce((sum, l) => sum + l.orderedQuantity, 0), [lines]);
  const totalDelivered = useMemo(() => lines.reduce((sum, l) => sum + l.deliveredQuantity, 0), [lines]);
  const totalAccepted = useMemo(() => lines.reduce((sum, l) => sum + l.acceptedQuantity, 0), [lines]);
  const totalRejected = useMemo(() => lines.reduce((sum, l) => sum + l.rejectedQuantity, 0), [lines]);

  // Submit Handler
  const handleSubmitGrn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!poData && !selectedPoId) {
      showToast('Please select a Purchase Order', 'error');
      return;
    }
    if (lines.length === 0) {
      showToast('No items available to receive', 'error');
      return;
    }
    if (totalDelivered <= 0) {
      showToast('Please specify a positive delivery quantity to receive', 'error');
      return;
    }

    const payload = {
      purchaseOrderId: selectedPoId || poData?.id,
      supplierId: poData?.supplierId || suppliers[0]?.id,
      warehouseId: warehouseId || undefined,
      grnNumber,
      challanNumber: challanNumber || `CHAL-${Date.now().toString().slice(-4)}`,
      supplierInvoiceNo: supplierInvoiceNo || `INV-${Date.now().toString().slice(-4)}`,
      receivedDate,
      inspectionStatus,
      notes,
      lines: lines.map((l) => ({
        purchaseOrderItemId: l.purchaseOrderItemId,
        productId: l.productId,
        orderedQuantity: l.orderedQuantity,
        deliveredQuantity: l.deliveredQuantity,
        acceptedQuantity: l.acceptedQuantity,
        rejectedQuantity: l.rejectedQuantity,
        damagedQuantity: l.damagedQuantity,
        unitCost: l.unitCost,
        batchNumber: l.batchNumber,
        lotNumber: l.lotNumber,
        manufacturingDate: l.manufacturingDate,
        expiryDate: l.expiryDate,
        storageLocation: l.storageLocation,
        remarks: l.remarks,
      })),
    };

    try {
      await createGrn(payload).unwrap();
      showToast(`GRN ${grnNumber} processed successfully and inventory updated!`);
      setTimeout(() => navigate('/purchasing/grn'), 1200);
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to process GRN inward receipt', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium animate-in fade-in slide-in-from-top-4 duration-200 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header - matching SupplierQuotationDetailView */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/orders')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Goods Received Note (GRN) Inward
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {poData ? `Receive goods against Purchase Order #${poData.poNumber} from ${poData.supplierName}` : 'Record goods inward inspection and update warehouse inventory stock'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/purchasing/orders')}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmitGrn}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
          >
            <PackageCheck className="w-4 h-4" />
            {isSubmitting ? 'Processing GRN...' : 'Process GRN & Inward Stock'}
          </button>
        </div>
      </div>

      {/* GRN & PO Header Card */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-blue-600" />
            <span>Inward Shipment & Delivery Details</span>
          </div>
          {poData && (
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              Linked PO: {poData.poNumber}
            </span>
          )}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* PO Selector if not preselected */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Purchase Order
            </label>
            <select
              value={selectedPoId}
              onChange={(e) => {
                setSelectedPoId(e.target.value);
                if (e.target.value) {
                  navigate(`/purchasing/orders/${e.target.value}/receive`);
                }
              }}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Choose Purchase Order --</option>
              {posList?.items
                ?.filter((po) => ['approved', 'sent', 'partial'].includes((po.status || '').toLowerCase()) || po.id === selectedPoId)
                .map((po) => (
                <option key={po.id} value={po.id}>
                  {po.poNumber} - {po.supplierName} ({po.status})
                </option>
              ))}
            </select>
          </div>

          {/* GRN Number */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              GRN Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={grnNumber}
              onChange={(e) => setGrnNumber(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Delivery Challan # */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Delivery Challan #
            </label>
            <input
              type="text"
              placeholder="e.g. CHAL-88912"
              value={challanNumber}
              onChange={(e) => setChallanNumber(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Supplier Invoice # */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Supplier Invoice #
            </label>
            <input
              type="text"
              placeholder="e.g. INV-2026-99"
              value={supplierInvoiceNo}
              onChange={(e) => setSupplierInvoiceNo(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Received Date */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Received Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Destination Warehouse */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Destination Warehouse
            </label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Central Logistics Depot --</option>
              {warehouses.map((w: any) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.code || 'WH'})
                </option>
              ))}
            </select>
          </div>

          {/* Inspection Status */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              QC Inspection Overall
            </label>
            <select
              value={inspectionStatus}
              onChange={(e) => setInspectionStatus(e.target.value as any)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Passed">Passed (100% Quality)</option>
              <option value="PartialPass">Partial Pass (Some Rejected/Damaged)</option>
              <option value="Failed">Failed Inspection</option>
            </select>
          </div>
        </div>
      </div>

      {/* Items to Receive Matrix */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-600" />
              Items to Inward Receive ({lines.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Enter delivered quantity, batch number, lot number and assigned storage location
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
            <span>Ordered: <b className="text-slate-900 dark:text-white">{totalOrdered}</b></span>
            <span>Delivered: <b className="text-blue-600 dark:text-blue-400">{totalDelivered}</b></span>
            <span>Accepted: <b className="text-emerald-600 dark:text-emerald-400">{totalAccepted}</b></span>
            {totalRejected > 0 && <span>Rejected: <b className="text-rose-600">{totalRejected}</b></span>}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="px-4 py-3">Product Description</th>
                <th className="px-4 py-3 w-20 text-center">Ordered</th>
                <th className="px-4 py-3 w-20 text-center">Prior Rec</th>
                <th className="px-4 py-3 w-28 text-center">Receive Now</th>
                <th className="px-4 py-3 w-24 text-center">Remaining</th>
                <th className="px-4 py-3 w-24 text-right">Cost (৳)</th>
                <th className="px-4 py-3 w-32">Batch #</th>
                <th className="px-4 py-3 w-28">Lot #</th>
                <th className="px-4 py-3 w-36">Storage Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <p className="font-semibold text-slate-600 dark:text-slate-300">No items loaded for receiving</p>
                    <p className="text-xs text-slate-400 mt-1">Please select an active purchase order above.</p>
                  </td>
                </tr>
              ) : (
                lines.map((line, index) => {
                  const remainingAfterThis = Math.max(0, line.orderedQuantity - line.alreadyReceivedQuantity - line.deliveredQuantity);
                  return (
                    <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      {/* Product */}
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900 dark:text-white text-xs">
                          {line.productName}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">SKU: {line.sku} • {line.unitName}</div>
                      </td>

                      {/* Ordered */}
                      <td className="px-4 py-3 text-center font-bold text-slate-700 dark:text-slate-300">
                        {line.orderedQuantity}
                      </td>

                      {/* Prior Rec */}
                      <td className="px-4 py-3 text-center text-slate-500">
                        {line.alreadyReceivedQuantity}
                      </td>

                      {/* Receive Now (Delivered Qty) */}
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          max={line.orderedQuantity - line.alreadyReceivedQuantity}
                          step="1"
                          value={line.deliveredQuantity}
                          onChange={(e) => updateLine(index, 'deliveredQuantity', e.target.value)}
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-emerald-500 rounded-lg p-1.5 text-center font-bold text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </td>

                      {/* Remaining Badge */}
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            remainingAfterThis === 0
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                        >
                          {remainingAfterThis}
                        </span>
                      </td>

                      {/* Unit Cost */}
                      <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        ৳{line.unitCost.toFixed(2)}
                      </td>

                      {/* Batch # */}
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={line.batchNumber}
                          onChange={(e) => updateLine(index, 'batchNumber', e.target.value)}
                          placeholder="Batch #"
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 font-mono text-slate-900 dark:text-white"
                        />
                      </td>

                      {/* Lot # */}
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={line.lotNumber}
                          onChange={(e) => updateLine(index, 'lotNumber', e.target.value)}
                          placeholder="Lot #"
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 font-mono text-slate-900 dark:text-white"
                        />
                      </td>

                      {/* Storage Location */}
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={line.storageLocation}
                          onChange={(e) => updateLine(index, 'storageLocation', e.target.value)}
                          placeholder="e.g. Bay 2"
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-slate-900 dark:text-white"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notes & Receiving Remarks */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Inspection & Gate Entry Remarks
        </h2>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Carrier vehicle #, driver remarks, seal inspection or packaging notes..."
          className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Bottom Action Footer */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <button
          type="button"
          onClick={() => navigate('/purchasing/orders')}
          className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-xl transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmitGrn}
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-all"
        >
          <PackageCheck className="w-4 h-4" />
          {isSubmitting ? 'Processing GRN...' : 'Confirm Inward Receipt & Update Inventory'}
        </button>
      </div>
    </div>
  );
}

export default GoodsReceiptInwardView;
