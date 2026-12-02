import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  RotateCcw,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Trash2,
  ArrowLeft,
  Save,
  Package,
  X,
} from 'lucide-react';
import {
  useGetPurchaseReturnsQuery,
  useGetPurchaseReturnByIdQuery,
  useCreatePurchaseReturnMutation,
  useApprovePurchaseReturnMutation,
  useRejectPurchaseReturnMutation,
  useDeletePurchaseReturnMutation,
  useGetSuppliersQuery,
  useGetPurchasesQuery,
  useGetPurchaseByIdQuery,
  useGetGrnListQuery,
  useGetGrnDetailsQuery,
  type PurchaseReturnHeaderItem,
} from './purchasingApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery,
} from '../product-management/productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useModulePermission } from '../security/useModulePermission';

interface ReturnFormLine {
  id: string;
  productId: string;
  productName: string;
  productVariantId?: string;
  unitId?: string;
  quantity: number;
  maxQty?: number;
  unitCost: number;
  reason: string;
  batchNumber: string;
  lotNumber: string;
  expiryDate: string;
  serialNumbers: string[];
  serialDraft: string;
}

const RETURN_REASONS = [
  'Damaged on Arrival',
  'Defective / Faulty',
  'Expired / Near Expiry',
  'Wrong Item Delivered',
  'Excess Quantity',
  'Quality Issue',
  'Other',
];

export function PurchaseReturnView() {
  const [searchParams] = useSearchParams();
  const initialGrnId = searchParams.get('grnId') || '';
  const toast = useToast();
  const { confirm, prompt } = useConfirm();
  const perms = useModulePermission('Purchasing.Invoices');

  const [mode, setMode] = useState<'list' | 'create'>(initialGrnId ? 'create' : 'list');
  const [viewId, setViewId] = useState<string | null>(null);

  // List filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Queries & Mutations
  const { data: returnsList = [], isLoading, refetch } = useGetPurchaseReturnsQuery({
    search: search || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    returnType: typeFilter !== 'all' ? typeFilter : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });
  const { data: detailData } = useGetPurchaseReturnByIdQuery(viewId as string, { skip: !viewId });
  const [createReturn, { isLoading: isCreating }] = useCreatePurchaseReturnMutation();
  const [approveReturn] = useApprovePurchaseReturnMutation();
  const [rejectReturn] = useRejectPurchaseReturnMutation();
  const [deleteReturn] = useDeletePurchaseReturnMutation();

  // Dropdowns for Create mode
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
  const { data: products = [] } = useGetProductsDropdownQuery();
  const { data: units = [] } = useGetUnitsDropdownQuery();
  const { data: purchasesPage } = useGetPurchasesQuery({});
  const { data: grnList = [] } = useGetGrnListQuery();

  // Create Form State
  const [returnNumber, setReturnNumber] = useState(() => {
    const ym = new Date().toISOString().slice(0, 7).replace('-', '');
    const rnd = Math.floor(100 + Math.random() * 900);
    return `RET-${ym}-${rnd}`;
  });
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [purchaseId, setPurchaseId] = useState('');
  const [goodsReceivedNoteId, setGoodsReceivedNoteId] = useState(initialGrnId);
  const [returnType, setReturnType] = useState<'credit_note' | 'refund' | 'exchange'>('credit_note');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<ReturnFormLine[]>([]);

  const { data: selectedPurchase } = useGetPurchaseByIdQuery(
    { id: purchaseId },
    { skip: !purchaseId }
  );
  const { data: selectedGrn } = useGetGrnDetailsQuery(
    { id: goodsReceivedNoteId },
    { skip: !goodsReceivedNoteId }
  );

  const resetCreateForm = () => {
    const ym = new Date().toISOString().slice(0, 7).replace('-', '');
    const rnd = Math.floor(100 + Math.random() * 900);
    setReturnNumber(`RET-${ym}-${rnd}`);
    setReturnDate(new Date().toISOString().split('T')[0]);
    setSupplierId(suppliers[0]?.id || '');
    setWarehouseId(warehouses[0]?.id || '');
    setPurchaseId('');
    setGoodsReceivedNoteId('');
    setReturnType('credit_note');
    setNotes('');
    setLines([]);
  };

  // Auto-populate from Purchase Bill
  useEffect(() => {
    if (!purchaseId || !selectedPurchase) return;
    if (selectedPurchase.supplierId) setSupplierId(selectedPurchase.supplierId);
    if (selectedPurchase.warehouseId) setWarehouseId(selectedPurchase.warehouseId);
    if (selectedPurchase.items && selectedPurchase.items.length > 0) {
      setLines(
        selectedPurchase.items.map((it: any) => ({
          id: `ret-${Math.random().toString(36).slice(2, 9)}`,
          productId: it.productId,
          productName: it.productName || 'Item',
          productVariantId: it.productVariantId,
          unitId: it.unitId,
          quantity: Number(it.quantity) || 1,
          maxQty: Number(it.quantity) || 1,
          unitCost: Number(it.unitCost) || 0,
          reason: 'Damaged on Arrival',
          batchNumber: it.batchNumber || '',
          lotNumber: it.lotNumber || '',
          expiryDate: it.expiryDate ? String(it.expiryDate).split('T')[0] : '',
          serialNumbers: Array.isArray(it.serialNumbers) ? it.serialNumbers : [],
          serialDraft: '',
        }))
      );
    }
  }, [purchaseId, selectedPurchase]);

  // Auto-populate from GRN
  useEffect(() => {
    if (!goodsReceivedNoteId || purchaseId || !selectedGrn) return;
    if (selectedGrn.supplierId) setSupplierId(selectedGrn.supplierId);
    if (selectedGrn.warehouseId) setWarehouseId(selectedGrn.warehouseId);
    if (selectedGrn.lines && selectedGrn.lines.length > 0) {
      setLines(
        selectedGrn.lines.map((l: any) => ({
          id: `ret-${Math.random().toString(36).slice(2, 9)}`,
          productId: l.productId,
          productName: l.productName || 'Item',
          productVariantId: l.productVariantId,
          unitId: l.unitId,
          quantity: Number(l.rejectedQuantity > 0 ? l.rejectedQuantity : l.acceptedQuantity) || 1,
          maxQty: Number((l.acceptedQuantity || 0) + (l.rejectedQuantity || 0)) || 1,
          unitCost: Number(l.unitCost) || 0,
          reason: l.rejectedQuantity > 0 ? 'Damaged on Arrival' : 'Quality Issue',
          batchNumber: l.batchNumber || '',
          lotNumber: l.lotNumber || '',
          expiryDate: l.expiryDate ? String(l.expiryDate).split('T')[0] : '',
          serialNumbers: Array.isArray(l.serialNumbers) ? l.serialNumbers : [],
          serialDraft: '',
        }))
      );
    }
  }, [goodsReceivedNoteId, purchaseId, selectedGrn]);

  const totalReturnAmount = useMemo(
    () => lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitCost) || 0), 0),
    [lines]
  );

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `ret-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: '',
        productName: '',
        quantity: 1,
        unitCost: 0,
        reason: 'Damaged on Arrival',
        batchNumber: '',
        lotNumber: '',
        expiryDate: '',
        serialNumbers: [],
        serialDraft: '',
      },
    ]);
  };

  const updateLine = (id: string, field: keyof ReturnFormLine, value: any) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, [field]: value };
        if (field === 'productId') {
          const prod = products.find((p: any) => p.id === value) as any;
          if (prod) {
            next.productName = prod.name;
            if (prod.unitId) next.unitId = prod.unitId;
            if (prod.costPrice) next.unitCost = Number(prod.costPrice);
          }
        }
        return next;
      })
    );
  };

  const handleSubmit = async (submitStatus: 'PendingApproval' | 'Approved') => {
    if (!supplierId) {
      toast.error('Please select a supplier.');
      return;
    }
    if (!warehouseId) {
      toast.error('Please select a warehouse to deduct stock from.');
      return;
    }
    if (lines.length === 0 || lines.some((l) => !l.productId || l.quantity <= 0)) {
      toast.error('Please add at least one valid product line with return quantity > 0.');
      return;
    }
    const overQtyLine = lines.find((l) => l.maxQty !== undefined && l.quantity > l.maxQty);
    if (overQtyLine) {
      toast.error(`Return quantity (${overQtyLine.quantity}) cannot exceed purchased/received quantity (${overQtyLine.maxQty}) for ${overQtyLine.productName}.`);
      return;
    }

    try {
      await createReturn({
        returnNumber,
        returnDate: new Date(returnDate).toISOString(),
        supplierId,
        warehouseId,
        purchaseId: purchaseId || undefined,
        goodsReceivedNoteId: goodsReceivedNoteId || undefined,
        returnType,
        totalAmount: Math.round(totalReturnAmount * 100) / 100,
        status: submitStatus,
        notes: notes || undefined,
        items: lines.map((l) => ({
          productId: l.productId,
          productVariantId: l.productVariantId || undefined,
          unitId: l.unitId || undefined,
          quantity: Number(l.quantity) || 0,
          unitCost: Number(l.unitCost) || 0,
          totalAmount: Math.round((Number(l.quantity) || 0) * (Number(l.unitCost) || 0) * 100) / 100,
          reason: l.reason,
          batchNumber: l.batchNumber || undefined,
          lotNumber: l.lotNumber || undefined,
          expiryDate: l.expiryDate || undefined,
          serialNumbers: l.serialNumbers.length > 0 ? l.serialNumbers : undefined,
        })),
      }).unwrap();

      toast.success(
        submitStatus === 'Approved'
          ? `Purchase Return ${returnNumber} approved and stock deducted!`
          : `Purchase Return ${returnNumber} submitted for approval!`
      );
      setMode('list');
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to create purchase return.');
    }
  };

  const handleApprove = async (item: PurchaseReturnHeaderItem) => {
    const ok = await confirm({
      title: 'Approve Purchase Return & Deduct Stock?',
      message: `Approving ${item.returnNumber} will deduct returned quantities from warehouse stock.`,
      confirmText: 'Approve & Deduct Stock',
    });
    if (!ok) return;
    try {
      await approveReturn(item.id).unwrap();
      toast.success(`${item.returnNumber} approved and inventory deducted.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Approval failed.');
    }
  };

  const handleReject = async (item: PurchaseReturnHeaderItem) => {
    const reason = await prompt({
      title: 'Reject Purchase Return',
      message: `Enter rejection reason for ${item.returnNumber}:`,
      confirmText: 'Reject',
    });
    if (reason === null) return;
    try {
      await rejectReturn({ id: item.id, reason }).unwrap();
      toast.success(`${item.returnNumber} rejected.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Rejection failed.');
    }
  };

  const handleDelete = async (item: PurchaseReturnHeaderItem) => {
    const ok = await confirm({
      title: 'Delete Purchase Return?',
      message: `Are you sure you want to delete ${item.returnNumber}?`,
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await deleteReturn(item.id).unwrap();
      toast.success(`${item.returnNumber} deleted.`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Delete failed.');
    }
  };

  if (mode === 'create') {
    return (
      <div className="space-y-2.5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMode('list')}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                New Purchase Return / Debit Note
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Return damaged, defective, expired, or excess goods to supplier and deduct warehouse stock
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSubmit('PendingApproval')}
              disabled={isCreating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Save className="w-3.5 h-3.5" />
              Submit for Approval
            </button>
            {perms.canApprove && (
              <button
                type="button"
                onClick={() => handleSubmit('Approved')}
                disabled={isCreating}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approve & Deduct Stock
              </button>
            )}
          </div>
        </div>

        {/* Header Fields Card */}
        <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <SearchableSelect
              label="Purchase Bill Ref (Auto-Fill)"
              size="sm"
              isClearable
              placeholder="-- Optional Purchase Bill --"
              value={purchaseId}
              onChange={(val) => setPurchaseId(val)}
              options={(purchasesPage?.items || []).map((p) => ({
                value: p.id,
                label: p.invoiceNo,
                sublabel: p.supplierName,
              }))}
            />

            <SearchableSelect
              label="GRN Ref (Auto-Fill)"
              size="sm"
              isClearable
              placeholder="-- Optional GRN --"
              value={goodsReceivedNoteId}
              onChange={(val) => setGoodsReceivedNoteId(val)}
              options={grnList.map((g) => ({
                value: g.id,
                label: g.grnNumber,
                sublabel: g.supplierName,
              }))}
            />

            <SearchableSelect
              label="Supplier / Vendor"
              required
              size="sm"
              placeholder="Select Supplier"
              value={supplierId}
              onChange={(val) => setSupplierId(val)}
              options={suppliers.map((s) => ({
                value: s.id,
                label: s.name,
                sublabel: s.code,
              }))}
            />

            <SearchableSelect
              label="Deduct From Warehouse"
              required
              size="sm"
              placeholder="Select Warehouse"
              value={warehouseId}
              onChange={(val) => setWarehouseId(val)}
              options={warehouses.map((w: any) => ({
                value: w.id,
                label: w.name,
              }))}
            />

            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Return Number *
              </label>
              <input
                type="text"
                value={returnNumber}
                onChange={(e) => setReturnNumber(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Return Date *
              </label>
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Settlement / Return Type
              </label>
              <select
                value={returnType}
                onChange={(e) => setReturnType(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              >
                <option value="credit_note">Credit Note (Adjust Payable)</option>
                <option value="refund">Cash / Bank Refund</option>
                <option value="exchange">Replacement / Exchange</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Notes / Remarks
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Reason or courier tracking..."
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>
        </div>

        {/* Return Items Table */}
        <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-rose-600" />
              Return Line Items ({lines.length}) — Total: <span className="font-mono text-emerald-600">৳{totalReturnAmount.toLocaleString()}</span>
            </h2>
            {!(purchaseId || goodsReceivedNoteId) ? (
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200"
              >
                <Plus className="w-3.5 h-3.5" /> Add Return Item
              </button>
            ) : (
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Linked to Invoice / GRN (Qty Capped)
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                  <th className="px-2 py-2 w-56">Product *</th>
                  <th className="px-2 py-2 w-40">Variant</th>
                  <th className="px-2 py-2 w-24">Unit</th>
                  <th className="px-2 py-2 w-20 text-center">Return Qty *</th>
                  <th className="px-2 py-2 w-24 text-right">Unit Cost (৳)</th>
                  <th className="px-2 py-2 w-40">Return Reason</th>
                  <th className="px-2 py-2 w-36">Batch / Serials</th>
                  <th className="px-2 py-2 w-24 text-right">Total (৳)</th>
                  <th className="px-1.5 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {lines.map((line) => (
                  <tr key={line.id}>
                    <td className="px-2 py-1.5">
                      <SearchableSelect
                        size="sm"
                        placeholder="Select Product..."
                        value={line.productId}
                        onChange={(val) => updateLine(line.id, 'productId', val)}
                        options={products.map((p: any) => ({
                          value: p.id,
                          label: p.name,
                          sublabel: p.sku,
                        }))}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <ProductVariantSelect
                        productId={line.productId}
                        productName={line.productName}
                        variantId={line.productVariantId}
                        allowCreate={false}
                        onSelect={(vId) => updateLine(line.id, 'productVariantId', vId || undefined)}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <SearchableSelect
                        size="sm"
                        placeholder="Unit"
                        value={line.unitId || ''}
                        onChange={(val) => updateLine(line.id, 'unitId', val)}
                        options={units.map((u: any) => ({ value: u.id, label: u.name }))}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0.01"
                        max={line.maxQty}
                        step="0.01"
                        value={line.quantity}
                        onChange={(e) => {
                          const raw = parseFloat(e.target.value) || 0;
                          const capped = line.maxQty !== undefined ? Math.min(raw, line.maxQty) : raw;
                          updateLine(line.id, 'quantity', capped);
                        }}
                        className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-bold text-center"
                      />
                      {line.maxQty !== undefined && (
                        <div className="text-[10px] text-slate-400 text-center mt-0.5">
                          Max: {line.maxQty}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitCost}
                        onChange={(e) => updateLine(line.id, 'unitCost', parseFloat(e.target.value) || 0)}
                        className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono text-right"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <select
                        value={line.reason}
                        onChange={(e) => updateLine(line.id, 'reason', e.target.value)}
                        className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs"
                      >
                        {RETURN_REASONS.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        placeholder="Batch #"
                        value={line.batchNumber}
                        onChange={(e) => updateLine(line.id, 'batchNumber', e.target.value)}
                        className="w-full px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-mono mb-1"
                      />
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="Serial + Enter"
                          value={line.serialDraft}
                          onChange={(e) => updateLine(line.id, 'serialDraft', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = line.serialDraft.trim();
                              if (val && !line.serialNumbers.includes(val)) {
                                updateLine(line.id, 'serialNumbers', [...line.serialNumbers, val]);
                                updateLine(line.id, 'serialDraft', '');
                              }
                            }
                          }}
                          className="w-full px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px] font-mono"
                        />
                      </div>
                      {line.serialNumbers.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {line.serialNumbers.map((sn) => (
                            <span key={sn} className="inline-flex items-center gap-0.5 px-1 bg-rose-50 text-rose-700 rounded text-[10px] font-mono">
                              {sn}
                              <button type="button" onClick={() => updateLine(line.id, 'serialNumbers', line.serialNumbers.filter((s) => s !== sn))}>
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                      ৳{((Number(line.quantity) || 0) * (Number(line.unitCost) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((x) => x.id !== line.id))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-600 rounded-lg">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Purchase Returns & Debit Notes</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage supplier returns, stock deductions, serial reversals & credit notes
            </p>
          </div>
        </div>

        {perms.canCreate && (
          <button
            onClick={() => {
              resetCreateForm();
              setMode('create');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New Purchase Return
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search return #, supplier, bill #, GRN #..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
        >
          <option value="all">All Status</option>
          <option value="PendingApproval">Pending Approval</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
        >
          <option value="all">All Types</option>
          <option value="credit_note">Credit Note</option>
          <option value="refund">Refund</option>
          <option value="exchange">Exchange</option>
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
        />
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
              <th className="px-3 py-2.5">Return #</th>
              <th className="px-3 py-2.5">Date</th>
              <th className="px-3 py-2.5">Supplier</th>
              <th className="px-3 py-2.5">Warehouse</th>
              <th className="px-3 py-2.5">Reference</th>
              <th className="px-3 py-2.5">Type</th>
              <th className="px-3 py-2.5 text-right">Amount (৳)</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading ? (
              <tr><td colSpan={9} className="p-8 text-center text-slate-500">Loading purchase returns...</td></tr>
            ) : returnsList.length === 0 ? (
              <tr><td colSpan={9} className="p-8 text-center text-slate-500">No purchase returns found.</td></tr>
            ) : (
              returnsList.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white">{r.returnNumber}</td>
                  <td className="px-3 py-2 text-slate-500">{r.returnDate ? new Date(r.returnDate).toLocaleDateString() : '-'}</td>
                  <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{r.supplierName || '-'}</td>
                  <td className="px-3 py-2 text-slate-500">{r.warehouseName || '-'}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                    {r.purchaseInvoiceNo || r.grnNumber || r.poNumber || 'Direct'}
                  </td>
                  <td className="px-3 py-2 uppercase text-[11px] font-semibold">{r.returnType.replace('_', ' ')}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-rose-600">
                    ৳{Number(r.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : r.status === 'Rejected'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <div className="inline-flex items-center gap-1">
                      {perms.canDetailsView && (
                        <button onClick={() => setViewId(r.id)} className="p-1 text-slate-500 hover:text-blue-600" title="View Details">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {perms.canApprove && r.status === 'PendingApproval' && (
                        <>
                          <button onClick={() => handleApprove(r)} className="p-1 text-emerald-600 hover:text-emerald-700" title="Approve & Deduct Stock">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleReject(r)} className="p-1 text-rose-600 hover:text-rose-700" title="Reject">
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {perms.canDelete && r.status !== 'Approved' && (
                        <button onClick={() => handleDelete(r)} className="p-1 text-slate-400 hover:text-rose-600" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      {viewId && detailData && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full p-4 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Purchase Return: {detailData.returnNumber}
              </h3>
              <button onClick={() => setViewId(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div><span className="text-slate-400 block">Supplier</span><span className="font-semibold">{detailData.supplierName}</span></div>
              <div><span className="text-slate-400 block">Warehouse</span><span className="font-semibold">{detailData.warehouseName}</span></div>
              <div><span className="text-slate-400 block">Type</span><span className="font-semibold uppercase">{detailData.returnType}</span></div>
              <div><span className="text-slate-400 block">Status</span><span className="font-semibold">{detailData.status}</span></div>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase text-slate-500">
                  <th className="py-1.5">Product</th>
                  <th className="py-1.5 text-center">Qty</th>
                  <th className="py-1.5 text-right">Unit Cost</th>
                  <th className="py-1.5">Reason</th>
                  <th className="py-1.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {(detailData.items || []).map((it) => (
                  <tr key={it.id}>
                    <td className="py-1.5">
                      <div className="font-medium">{it.productName}</div>
                      {it.serialNumbers?.length > 0 && (
                        <div className="text-[10px] font-mono text-slate-500">Serials: {it.serialNumbers.join(', ')}</div>
                      )}
                    </td>
                    <td className="py-1.5 text-center font-bold">{it.quantity} {it.unitName}</td>
                    <td className="py-1.5 text-right font-mono">৳{it.unitCost}</td>
                    <td className="py-1.5 text-slate-500">{it.reason || '-'}</td>
                    <td className="py-1.5 text-right font-mono font-bold">৳{it.totalAmount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseReturnView;
