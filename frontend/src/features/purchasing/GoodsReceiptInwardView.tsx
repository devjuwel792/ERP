import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Barcode,
  Calculator,
  Percent,
  Receipt,
  ShieldCheck,
  X,
  Calendar,
} from 'lucide-react';
import {
  useGetPurchaseOrderFullByIdQuery,
  useGetPurchaseOrdersListQuery,
  useGetSuppliersQuery,
  useCreateGrnFullMutation,
  useGetGrnDetailsQuery,
  useUpdateGrnMutation,
} from './purchasingApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery,
  useLazyGetProductByBarcodeQuery,
} from '../product-management/productManagementApi';
import { useGetWarehousesQuery, useGetStorageLocationsDropdownQuery } from '../organization/organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';
import { useToast } from '../../context/ToastContext';
import { useModulePermission } from '../security/useModulePermission';

interface GrnFormLine {
  id: string;
  purchaseOrderItemId?: string;
  productId: string;
  productName: string;
  sku: string;
  productVariantId?: string;
  variantName?: string;
  isSerialProduct: boolean;
  orderedQuantity: number;
  deliveredQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  unitId?: string;
  unitName: string;
  unitCost: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  taxType: 'percentage' | 'fixed';
  taxValue: number;
  isTaxInclusive: boolean;
  batchNumber: string;
  lotNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  isWarranty: boolean;
  warrantyPeriodMonths: number;
  warrantyStartDate: string;
  warrantyEndDate: string;
  serialNumbers: string[];
  serialDraft: string;
  storageLocationId?: string;
  storageLocation: string;
  remarks: string;
}

function calcLineMetrics(line: GrnFormLine) {
  const qty = Math.max(0, Number(line.acceptedQuantity) || 0);
  const cost = Math.max(0, Number(line.unitCost) || 0);
  const base = qty * cost;

  const discVal = Math.max(0, Number(line.discountValue) || 0);
  const discountAmount =
    line.discountType === 'percentage' ? (base * discVal) / 100 : Math.min(base, discVal);

  const afterDisc = Math.max(0, base - discountAmount);
  const taxVal = Math.max(0, Number(line.taxValue) || 0);

  let taxAmount = 0;
  if (line.isTaxInclusive) {
    taxAmount =
      line.taxType === 'percentage'
        ? afterDisc - afterDisc / (1 + taxVal / 100)
        : Math.min(afterDisc, taxVal);
  } else {
    taxAmount = line.taxType === 'percentage' ? (afterDisc * taxVal) / 100 : taxVal;
  }

  const lineTotal = line.isTaxInclusive ? afterDisc : afterDisc + taxAmount;
  return {
    base,
    discountAmount: Math.round(discountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    lineTotal: Math.round(lineTotal * 100) / 100,
  };
}

function addMonthsToDate(dateStr: string, months: number): string {
  if (!dateStr || !months || months <= 0) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
}

export function GoodsReceiptInwardView() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ id?: string; poId?: string }>();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const perms = useModulePermission('Purchasing.GoodsReceipt');

  const isEditMode = location.pathname.endsWith('/edit') && Boolean(params.id);
  const editGrnId = isEditMode ? params.id || '' : '';
  const activePoId = isEditMode ? '' : (params.poId || params.id || searchParams.get('poId') || '');

  // Queries
  const { data: existingGrn } = useGetGrnDetailsQuery(
    { id: editGrnId },
    { skip: !editGrnId }
  );
  const { data: posList } = useGetPurchaseOrdersListQuery({});
  const { data: poData } = useGetPurchaseOrderFullByIdQuery(
    { id: activePoId },
    { skip: !activePoId }
  );
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
  const { data: products = [] } = useGetProductsDropdownQuery();
  const { data: units = [] } = useGetUnitsDropdownQuery();
  const [triggerGetByBarcode] = useLazyGetProductByBarcodeQuery();
  const [createGrn, { isLoading: isCreatingGrn }] = useCreateGrnFullMutation();
  const [updateGrn, { isLoading: isUpdatingGrn }] = useUpdateGrnMutation();
  const isSubmitting = isCreatingGrn || isUpdatingGrn;

  // Header State
  const [selectedPoId, setSelectedPoId] = useState(activePoId);
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const { data: storageLocations = [] } = useGetStorageLocationsDropdownQuery({
    warehouseId: warehouseId || undefined,
  });
  const [grnNumber, setGrnNumber] = useState('');
  const [challanNumber, setChallanNumber] = useState('');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectionStatus, setInspectionStatus] = useState<'Passed' | 'PartialPass' | 'Failed'>('Passed');
  const [notes, setNotes] = useState('');

  // Lines & Expandable State
  const [lines, setLines] = useState<GrnFormLine[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [scanInput, setScanInput] = useState('');

  // Summary / Payment State
  const [overallDiscountType, setOverallDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [overallDiscountValue, setOverallDiscountValue] = useState<number>(0);
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);

  // Auto-generate GRN Number
  useEffect(() => {
    if (!isEditMode && !grnNumber) {
      const ym = new Date().toISOString().slice(0, 7).replace('-', '');
      const rnd = Math.floor(100 + Math.random() * 900);
      setGrnNumber(`GRN-${ym}-${rnd}`);
    }
  }, [isEditMode, grnNumber]);

  // Populate from existing GRN when in Edit mode
  useEffect(() => {
    if (!isEditMode || !existingGrn) return;
    if (existingGrn.purchaseOrderId) setSelectedPoId(existingGrn.purchaseOrderId);
    if (existingGrn.supplierId) setSupplierId(existingGrn.supplierId);
    if (existingGrn.warehouseId) setWarehouseId(existingGrn.warehouseId);
    setGrnNumber(existingGrn.grnNumber || '');
    setChallanNumber(existingGrn.challanNumber || '');
    setSupplierInvoiceNo(existingGrn.supplierInvoiceNo || '');
    if (existingGrn.receivedDate) setReceivedDate(String(existingGrn.receivedDate).split('T')[0]);
    if (existingGrn.inspectionStatus) setInspectionStatus(existingGrn.inspectionStatus as any);
    setNotes(existingGrn.notes || '');
    setOverallDiscountType((existingGrn.discountType === 'fixed' ? 'fixed' : 'percentage'));
    setOverallDiscountValue(Number(existingGrn.discountValue) || 0);
    setShippingCost(Number(existingGrn.shippingCost) || 0);
    setPaidAmount(Number(existingGrn.paidAmount) || 0);

    if (existingGrn.lines && existingGrn.lines.length > 0) {
      setLines(
        existingGrn.lines.map((l: any) => ({
          id: l.id || `line-${Math.random().toString(36).slice(2, 9)}`,
          purchaseOrderItemId: l.purchaseOrderItemId,
          productId: l.productId,
          productName: l.productName || 'Item',
          sku: l.sku || '',
          productVariantId: l.productVariantId,
          variantName: l.variantName,
          isSerialProduct: Boolean(l.isSerialProduct || (l.serialNumbers && l.serialNumbers.length > 0)),
          orderedQuantity: Number(l.orderedQuantity) || 0,
          deliveredQuantity: Number(l.deliveredQuantity) || 0,
          acceptedQuantity: Number(l.acceptedQuantity) || 0,
          rejectedQuantity: Number(l.rejectedQuantity) || 0,
          damagedQuantity: Number(l.damagedQuantity) || 0,
          unitId: l.unitId,
          unitName: l.unitName || 'Pcs',
          unitCost: Number(l.unitCost) || 0,
          discountType: l.discountType === 'fixed' ? 'fixed' : 'percentage',
          discountValue: Number(l.discountValue) || 0,
          taxType: l.taxType === 'fixed' ? 'fixed' : 'percentage',
          taxValue: Number(l.taxValue) || 0,
          isTaxInclusive: Boolean(l.isTaxInclusive),
          batchNumber: l.batchNumber || '',
          lotNumber: l.lotNumber || '',
          manufacturingDate: l.manufacturingDate ? String(l.manufacturingDate).split('T')[0] : '',
          expiryDate: l.expiryDate ? String(l.expiryDate).split('T')[0] : '',
          isWarranty: Boolean(l.isWarranty),
          warrantyPeriodMonths: Number(l.warrantyPeriodMonths) || 0,
          warrantyStartDate: l.warrantyStartDate ? String(l.warrantyStartDate).split('T')[0] : '',
          warrantyEndDate: l.warrantyEndDate ? String(l.warrantyEndDate).split('T')[0] : '',
          serialNumbers: Array.isArray(l.serialNumbers) ? l.serialNumbers : [],
          serialDraft: '',
          storageLocationId: l.storageLocationId,
          storageLocation: l.storageLocation || '',
          remarks: l.remarks || '',
        }))
      );
    }
  }, [isEditMode, existingGrn]);

  // Populate from PO when PO loads
  useEffect(() => {
    if (!poData) return;
    setSelectedPoId(poData.id);
    if (poData.supplierId) setSupplierId(poData.supplierId);

    const poLines = (poData.lines || []).map((l: any) => {
      const remaining = Math.max(
        0,
        Number(l.remainingQuantity ?? Number(l.quantity) - Number(l.receivedQuantity || 0))
      );
      const qty = remaining > 0 ? remaining : Number(l.quantity) || 1;
      const prodMeta = products.find((p: any) => p.id === l.productId) as any;
      const isSerial = Boolean(prodMeta?.isSerialProduct);
      const targetUnitName = l.unitName || prodMeta?.unitSymbol || 'Pcs';
      const matchedUnit = units.find(
        (u: any) =>
          u.id === (l.unitId || prodMeta?.unitId) ||
          u.symbol?.toLowerCase() === targetUnitName.toLowerCase() ||
          u.name?.toLowerCase() === targetUnitName.toLowerCase()
      );

      return {
        id: l.id || `line-${Math.random().toString(36).slice(2, 9)}`,
        purchaseOrderItemId: l.id,
        productId: l.productId,
        productName: l.productName || 'Item',
        sku: l.sku || '',
        productVariantId: l.productVariantId,
        variantName: l.variantName,
        isSerialProduct: isSerial,
        orderedQuantity: Number(l.quantity) || qty,
        deliveredQuantity: qty,
        acceptedQuantity: qty,
        rejectedQuantity: 0,
        damagedQuantity: 0,
        unitId: matchedUnit?.id || l.unitId || prodMeta?.unitId,
        unitName: matchedUnit?.symbol || matchedUnit?.name || targetUnitName,
        unitCost: Number(l.unitPrice) || 0,
        discountType: 'fixed' as const,
        discountValue: Number(l.discountAmount) || 0,
        taxType: 'percentage' as const,
        taxValue: Number(l.taxPercent) || 0,
        isTaxInclusive: false,
        batchNumber: '',
        lotNumber: '',
        manufacturingDate: '',
        expiryDate: '',
        isWarranty: false,
        warrantyPeriodMonths: 0,
        warrantyStartDate: receivedDate,
        warrantyEndDate: '',
        serialNumbers: [],
        serialDraft: '',
        storageLocation: '',
        remarks: l.notes || '',
      };
    });
    setLines(poLines);
  }, [poData, products, units]);

  const toggleRowExpand = (index: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const addProductLine = (prod: any) => {
    const existingIdx = lines.findIndex((l) => l.productId === prod.id);
    if (existingIdx > -1) {
      updateLine(existingIdx, 'deliveredQuantity', lines[existingIdx].deliveredQuantity + 1);
      updateLine(existingIdx, 'acceptedQuantity', lines[existingIdx].acceptedQuantity + 1);
      toast.success(`Increased quantity for ${prod.name}`);
      return;
    }

    const targetUnitName = prod.unitSymbol || prod.unitName || 'Pcs';
    const matchedUnit = units.find(
      (u: any) =>
        u.id === prod.unitId ||
        u.symbol?.toLowerCase() === targetUnitName.toLowerCase() ||
        u.name?.toLowerCase() === targetUnitName.toLowerCase()
    );

    const newLine: GrnFormLine = {
      id: `line-${Math.random().toString(36).slice(2, 9)}`,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku || prod.code || '',
      isSerialProduct: Boolean(prod.isSerialProduct),
      orderedQuantity: 0,
      deliveredQuantity: 1,
      acceptedQuantity: 1,
      rejectedQuantity: 0,
      damagedQuantity: 0,
      unitId: matchedUnit?.id || prod.unitId,
      unitName: matchedUnit?.symbol || matchedUnit?.name || targetUnitName,
      unitCost: Number(prod.purchasePrice || prod.costPrice || prod.price || 0),
      discountType: 'percentage',
      discountValue: 0,
      taxType: 'percentage',
      taxValue: 0,
      isTaxInclusive: false,
      batchNumber: '',
      lotNumber: '',
      manufacturingDate: '',
      expiryDate: '',
      isWarranty: false,
      warrantyPeriodMonths: 0,
      warrantyStartDate: receivedDate,
      warrantyEndDate: '',
      serialNumbers: [],
      serialDraft: '',
      storageLocation: '',
      remarks: '',
    };
    setLines((prev) => [...prev, newLine]);
    toast.success(`Added ${prod.name}`);
  };

  const handleBarcodeScan = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const lower = code.toLowerCase();
    const localMatch = products.find(
      (p: any) =>
        p.barcode?.toLowerCase() === lower ||
        p.sku?.toLowerCase() === lower ||
        p.code?.toLowerCase() === lower
    );
    if (localMatch) {
      addProductLine(localMatch);
      setScanInput('');
      return;
    }
    try {
      const remoteProd = await triggerGetByBarcode(code).unwrap();
      if (remoteProd && remoteProd.id) {
        addProductLine(remoteProd);
        setScanInput('');
        return;
      }
      toast.error(`No product found for barcode/SKU: ${code}`);
    } catch {
      toast.error(`No product found for barcode/SKU: ${code}`);
    }
  };

  const updateLine = (index: number, field: keyof GrnFormLine, value: any) => {
    setLines((prev) => {
      const next = [...prev];
      const cur = { ...next[index], [field]: value };

      if (field === 'deliveredQuantity' || field === 'rejectedQuantity' || field === 'damagedQuantity') {
        const del = Math.max(0, Number(cur.deliveredQuantity) || 0);
        const rej = Math.max(0, Number(cur.rejectedQuantity) || 0);
        const dmg = Math.max(0, Number(cur.damagedQuantity) || 0);
        cur.acceptedQuantity = Math.max(0, del - rej - dmg);
      }

      if (field === 'warrantyPeriodMonths' || field === 'warrantyStartDate' || field === 'isWarranty') {
        if (cur.isWarranty && cur.warrantyPeriodMonths > 0) {
          const start = cur.warrantyStartDate || receivedDate;
          cur.warrantyStartDate = start;
          cur.warrantyEndDate = addMonthsToDate(start, Number(cur.warrantyPeriodMonths));
        }
      }

      next[index] = cur;
      return next;
    });
  };

  const addSerialToLine = (index: number, rawSerial: string) => {
    const parts = rawSerial
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setLines((prev) => {
      const next = [...prev];
      const cur = { ...next[index] };
      const existing = new Set(cur.serialNumbers.map((s) => s.toLowerCase()));
      const merged = [...cur.serialNumbers];
      for (const p of parts) {
        if (!existing.has(p.toLowerCase())) {
          existing.add(p.toLowerCase());
          merged.push(p);
        }
      }
      cur.serialNumbers = merged;
      cur.serialDraft = '';
      next[index] = cur;
      return next;
    });
  };

  const removeSerialFromLine = (index: number, serialToRemove: string) => {
    setLines((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        serialNumbers: next[index].serialNumbers.filter((s) => s !== serialToRemove),
      };
      return next;
    });
  };

  const removeLine = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  // Computed Totals (matching PurchaseSummary.jsx)
  const totals = useMemo(() => {
    let subTotal = 0;
    let lineDiscounts = 0;
    let totalTax = 0;
    let totalQty = 0;

    for (const l of lines) {
      const m = calcLineMetrics(l);
      subTotal += m.base;
      lineDiscounts += m.discountAmount;
      totalTax += m.taxAmount;
      totalQty += Number(l.acceptedQuantity) || 0;
    }

    const afterLineDisc = Math.max(0, subTotal - lineDiscounts);
    const headerDiscount =
      overallDiscountType === 'percentage'
        ? (afterLineDisc * (Number(overallDiscountValue) || 0)) / 100
        : Math.min(afterLineDisc, Number(overallDiscountValue) || 0);

    const totalDiscount = Math.round((lineDiscounts + headerDiscount) * 100) / 100;
    const ship = Math.max(0, Number(shippingCost) || 0);
    const grandTotal = Math.max(0, Math.round((subTotal - totalDiscount + totalTax + ship) * 100) / 100);
    const dueAmount = Math.max(0, Math.round((grandTotal - (Number(paidAmount) || 0)) * 100) / 100);

    return {
      subTotal: Math.round(subTotal * 100) / 100,
      totalDiscount,
      totalTax: Math.round(totalTax * 100) / 100,
      grandTotal,
      totalQty,
      dueAmount,
    };
  }, [lines, overallDiscountType, overallDiscountValue, shippingCost, paidAmount]);

  const handleSubmit = async (submitStatus: 'Completed' | 'Draft') => {
    if (isEditMode && !perms.canUpdate) {
      toast.error('You do not have permission to update Goods Received Notes.');
      return;
    }
    if (!isEditMode && !perms.canCreate) {
      toast.error('You do not have permission to create Goods Received Notes.');
      return;
    }
    if (lines.length === 0) {
      toast.error('Please add at least one item line to receive.');
      return;
    }

    for (const l of lines) {
      if (!l.productId) {
        toast.error('All lines must have a selected product.');
        return;
      }
      if (l.isSerialProduct && l.acceptedQuantity > 0 && l.serialNumbers.length !== l.acceptedQuantity) {
        toast.error(
          `Product "${l.productName}" requires ${l.acceptedQuantity} serial number(s), but ${l.serialNumbers.length} entered.`
        );
        return;
      }
    }

    const payload = {
      warehouseId: warehouseId || undefined,
      supplierId: supplierId || undefined,
      purchaseOrderId: selectedPoId || undefined,
      grnNumber: grnNumber || undefined,
      challanNumber: challanNumber || undefined,
      supplierInvoiceNo: supplierInvoiceNo || undefined,
      receivedDate,
      inspectionStatus,
      status: submitStatus,
      subTotal: totals.subTotal,
      discountType: overallDiscountType,
      discountValue: Number(overallDiscountValue) || 0,
      totalDiscount: totals.totalDiscount,
      totalTax: totals.totalTax,
      shippingCost: Math.max(0, Number(shippingCost) || 0),
      grandTotal: totals.grandTotal,
      paidAmount: Number(paidAmount) || 0,
      notes,
      lines: lines.map((l) => {
        const m = calcLineMetrics(l);
        return {
          purchaseOrderItemId: l.purchaseOrderItemId || undefined,
          productId: l.productId,
          productVariantId: l.productVariantId || undefined,
          warehouseId: warehouseId || undefined,
          unitId: l.unitId || undefined,
          unitName: l.unitName,
          orderedQuantity: Number(l.orderedQuantity) || 0,
          deliveredQuantity: Number(l.deliveredQuantity) || 0,
          acceptedQuantity: Number(l.acceptedQuantity) || 0,
          rejectedQuantity: Number(l.rejectedQuantity) || 0,
          damagedQuantity: Number(l.damagedQuantity) || 0,
          unitCost: Number(l.unitCost) || 0,
          discountType: l.discountType,
          discountValue: Number(l.discountValue) || 0,
          taxType: l.taxType,
          taxValue: Number(l.taxValue) || 0,
          isTaxInclusive: l.isTaxInclusive,
          lineTotal: m.lineTotal,
          batchNumber: l.batchNumber || undefined,
          lotNumber: l.lotNumber || undefined,
          manufacturingDate: l.manufacturingDate || undefined,
          expiryDate: l.expiryDate || undefined,
          isWarranty: l.isWarranty,
          warrantyPeriodMonths: Number(l.warrantyPeriodMonths) || 0,
          warrantyStartDate: l.isWarranty ? l.warrantyStartDate || receivedDate : undefined,
          warrantyEndDate: l.isWarranty ? l.warrantyEndDate || undefined : undefined,
          serialNumbers: l.serialNumbers,
          storageLocationId: l.storageLocationId || undefined,
          storageLocation: l.storageLocation || undefined,
          remarks: l.remarks || undefined,
        };
      }),
    };

    try {
      if (isEditMode && editGrnId) {
        await updateGrn({ id: editGrnId, body: payload }).unwrap();
        toast.success(`GRN ${grnNumber} updated successfully!`);
      } else {
        await createGrn(payload).unwrap();
        toast.success(`GRN ${grnNumber} ${submitStatus === 'Draft' ? 'saved as draft' : 'completed & stock updated'}!`);
      }
      navigate('/purchasing/grn');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to process Goods Received Note.');
    }
  };

  const approvedPos = useMemo(() => {
    return (posList?.items || []).filter(
      (po) =>
        ['approved', 'sent', 'partial'].includes((po.status || '').toLowerCase()) ||
        po.id === selectedPoId
    );
  }, [posList, selectedPoId]);

  return (
    <div className="space-y-2.5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/purchasing/grn')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Goods Receipt Note (GRN) / Purchase Inward
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Receive stock against an Approved PO or directly, with Batch, Expiry, Warranty & Serial tracking
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isEditMode ? perms.canUpdate : perms.canCreate) && (
            <>
              <button
                type="button"
                onClick={() => handleSubmit('Draft')}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSubmit('Completed')}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isSubmitting ? 'Processing...' : 'Complete GRN & Update Stock'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* GRN & Supplier Information Card (from PurchaseInformation.jsx) */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {/* Purchase Order Reference */}
          <div>
            <SearchableSelect
              label="Purchase Order (Optional)"
              size="sm"
              isClearable
              placeholder="-- Direct GRN / Select Approved PO --"
              value={selectedPoId}
              onChange={(val) => {
                setSelectedPoId(val);
                if (val) navigate(`/purchasing/orders/${val}/receive`);
              }}
              options={approvedPos.map((po) => ({
                value: po.id,
                label: po.poNumber,
                sublabel: `${po.supplierName} (${po.status})`,
              }))}
            />
          </div>

          {/* Supplier */}
          <div>
            <SearchableSelect
              label="Supplier / Vendor"
              size="sm"
              isClearable
              placeholder="-- Select Supplier --"
              value={supplierId}
              onChange={(val) => setSupplierId(val)}
              options={suppliers.map((s: any) => ({
                value: s.id,
                label: s.name,
                sublabel: s.code || 'SUP',
              }))}
            />
          </div>

          {/* Warehouse */}
          <div>
            <SearchableSelect
              label="Receiving Warehouse"
              size="sm"
              isClearable
              placeholder="-- Central Logistics Depot --"
              value={warehouseId}
              onChange={(val) => setWarehouseId(val)}
              options={warehouses.map((w: any) => ({
                value: w.id,
                label: w.name,
                sublabel: w.code || 'WH',
              }))}
            />
          </div>

          {/* GRN Number */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              GRN Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={grnNumber}
              onChange={(e) => setGrnNumber(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Received Date */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Received Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Challan Number */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Challan / Delivery Note No
            </label>
            <input
              type="text"
              value={challanNumber}
              onChange={(e) => setChallanNumber(e.target.value)}
              placeholder="e.g. CHAL-2026-01"
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Supplier Invoice No */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Supplier Invoice No
            </label>
            <input
              type="text"
              value={supplierInvoiceNo}
              onChange={(e) => setSupplierInvoiceNo(e.target.value)}
              placeholder="e.g. INV-SUP-990"
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Inspection Status */}
          <div>
            <SearchableSelect
              label="QC Inspection Status"
              size="sm"
              searchable={false}
              value={inspectionStatus}
              onChange={(val) => setInspectionStatus(val as any)}
              options={[
                { value: 'Passed', label: 'Passed (100% Accepted)' },
                { value: 'PartialPass', label: 'Partial Pass (With Rejects)' },
                { value: 'Failed', label: 'Failed (Quarantine)' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* GRN Items Card (100% converted from PurchaseItems.jsx) */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-emerald-600" />
            GRN Items ({lines.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Barcode / SKU Scan */}
            <div className="relative w-56">
              <Barcode className="w-3.5 h-3.5 text-blue-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleBarcodeScan(scanInput);
                  }
                }}
                placeholder="Scan barcode / SKU + Enter..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-blue-50/50 dark:bg-slate-800/80 border border-blue-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            {/* Quick Add Product */}
            <div className="w-56">
              <SearchableSelect
                size="sm"
                placeholder="Quick add product..."
                value=""
                onChange={(val) => {
                  const prod = products.find((p: any) => p.id === val);
                  if (prod) addProductLine(prod);
                }}
                options={products.map((p: any) => ({
                  value: p.id,
                  label: p.name,
                  sublabel: p.sku || `৳${p.purchasePrice || p.price || 0}`,
                }))}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    id: `line-${Math.random().toString(36).slice(2, 9)}`,
                    productId: '',
                    productName: '',
                    sku: '',
                    isSerialProduct: false,
                    orderedQuantity: 0,
                    deliveredQuantity: 1,
                    acceptedQuantity: 1,
                    rejectedQuantity: 0,
                    damagedQuantity: 0,
                    unitName: 'Pcs',
                    unitCost: 0,
                    discountType: 'percentage',
                    discountValue: 0,
                    taxType: 'percentage',
                    taxValue: 0,
                    isTaxInclusive: false,
                    batchNumber: '',
                    lotNumber: '',
                    manufacturingDate: '',
                    expiryDate: '',
                    isWarranty: false,
                    warrantyPeriodMonths: 0,
                    warrantyStartDate: receivedDate,
                    warrantyEndDate: '',
                    serialNumbers: [],
                    serialDraft: '',
                    storageLocation: '',
                    remarks: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded-lg border border-emerald-200 dark:border-emerald-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1040px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="px-1.5 py-1.5 w-8"></th>
                <th className="px-2 py-1.5 min-w-[210px]">Product & Serials</th>
                <th className="px-2 py-1.5 min-w-[150px]">Variant</th>
                <th className="px-2 py-1.5 w-28">Batch No</th>
                <th className="px-2 py-1.5 w-44 text-center">Del / Acc / Rej</th>
                <th className="px-2 py-1.5 w-28">Unit</th>
                <th className="px-2 py-1.5 w-24 text-right">Unit Cost</th>
                <th className="px-2 py-1.5 w-32">Discount</th>
                <th className="px-2 py-1.5 w-32">VAT / Tax</th>
                <th className="px-2 py-1.5 w-24 text-right">Total</th>
                <th className="px-1.5 py-1.5 w-8 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-slate-400">
                    <Package className="w-9 h-9 mx-auto text-slate-300 dark:text-slate-600 mb-1.5" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300 text-xs">
                      No items added yet
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Select an Approved PO, scan a barcode, or click "Add Row" to receive items.
                    </p>
                  </td>
                </tr>
              ) : (
                lines.map((line, index) => {
                  const isExpanded = expandedRows.has(index);
                  const metrics = calcLineMetrics(line);
                  return (
                    <React.Fragment key={line.id}>
                      <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 align-top">
                        {/* Expand Toggle */}
                        <td className="px-1.5 py-1.5">
                          <button
                            type="button"
                            onClick={() => toggleRowExpand(index)}
                            title="Batch, Expiry & Warranty Details"
                            className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                          >
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </td>

                        {/* Product & Serial Numbers */}
                        <td className="px-2 py-1.5 space-y-1.5">
                          <SearchableSelect
                            size="sm"
                            placeholder="Select product..."
                            value={line.productId}
                            onChange={(val) => {
                              const prod = products.find((p: any) => p.id === val) as any;
                              if (!prod) return;
                              setLines((prev) => {
                                const next = [...prev];
                                const targetUnitName = prod.unitSymbol || prod.unitName || next[index].unitName || 'Pcs';
                                const matchedUnit = units.find(
                                  (u: any) =>
                                    u.id === prod.unitId ||
                                    u.symbol?.toLowerCase() === targetUnitName.toLowerCase() ||
                                    u.name?.toLowerCase() === targetUnitName.toLowerCase()
                                );
                                next[index] = {
                                  ...next[index],
                                  productId: prod.id,
                                  productName: prod.name,
                                  sku: prod.sku || prod.code || '',
                                  productVariantId: undefined,
                                  variantName: undefined,
                                  isSerialProduct: Boolean(prod.isSerialProduct),
                                  unitId: matchedUnit?.id || prod.unitId || next[index].unitId,
                                  unitName: matchedUnit?.symbol || matchedUnit?.name || targetUnitName,
                                  unitCost: Number(prod.purchasePrice || prod.costPrice || prod.price || 0),
                                };
                                return next;
                              });
                            }}
                            options={products.map((p: any) => ({
                              value: p.id,
                              label: p.name,
                              sublabel: p.sku || p.code,
                            }))}
                          />

                          {(line.isSerialProduct || line.serialNumbers.length > 0) && (
                            <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                                <span>Serials ({line.serialNumbers.length}/{line.acceptedQuantity})</span>
                                {line.isSerialProduct && line.serialNumbers.length !== line.acceptedQuantity && (
                                  <span className="text-amber-600">Match Qty</span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {line.serialNumbers.map((sn) => (
                                  <span
                                    key={sn}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 font-mono text-[10px]"
                                  >
                                    {sn}
                                    <button
                                      type="button"
                                      onClick={() => removeSerialFromLine(index, sn)}
                                      className="hover:text-rose-600"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                              <input
                                type="text"
                                value={line.serialDraft}
                                onChange={(e) => updateLine(index, 'serialDraft', e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ',') {
                                    e.preventDefault();
                                    addSerialToLine(index, line.serialDraft);
                                  }
                                }}
                                placeholder="Scan/type serial + Enter..."
                                className="w-full px-1.5 py-0.5 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                          )}
                        </td>

                        {/* Variant */}
                        <td className="px-2 py-1.5">
                          {line.productId ? (
                            <ProductVariantSelect
                              productId={line.productId}
                              productName={line.productName}
                              variantId={line.productVariantId}
                              onSelect={(vId, vName, costPrice) => {
                                setLines((prev) => {
                                  const next = [...prev];
                                  next[index] = {
                                    ...next[index],
                                    productVariantId: vId,
                                    variantName: vName,
                                    unitCost: costPrice && costPrice > 0 ? costPrice : next[index].unitCost,
                                  };
                                  return next;
                                });
                              }}
                            />
                          ) : (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </td>

                        {/* Batch Number */}
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={line.batchNumber}
                            onChange={(e) => updateLine(index, 'batchNumber', e.target.value)}
                            placeholder="Batch #"
                            className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          {line.expiryDate && (
                            <div className="text-[10px] text-amber-600 mt-0.5 font-mono">
                              Exp: {line.expiryDate}
                            </div>
                          )}
                        </td>

                        {/* Delivered / Accepted / Rejected */}
                        <td className="px-2 py-1.5">
                          <div className="grid grid-cols-3 gap-1">
                            <div>
                              <span className="text-[9px] text-slate-400 block text-center">Del</span>
                              <input
                                type="number"
                                min="0"
                                value={line.deliveredQuantity}
                                onChange={(e) => updateLine(index, 'deliveredQuantity', parseFloat(e.target.value) || 0)}
                                className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-1 py-1 text-center font-semibold"
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-emerald-600 block text-center">Acc</span>
                              <input
                                type="number"
                                min="0"
                                value={line.acceptedQuantity}
                                onChange={(e) => updateLine(index, 'acceptedQuantity', parseFloat(e.target.value) || 0)}
                                className="w-full text-xs bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded px-1 py-1 text-center font-bold text-emerald-700 dark:text-emerald-400"
                              />
                            </div>
                            <div>
                              <span className="text-[9px] text-rose-500 block text-center">Rej</span>
                              <input
                                type="number"
                                min="0"
                                value={line.rejectedQuantity}
                                onChange={(e) => updateLine(index, 'rejectedQuantity', parseFloat(e.target.value) || 0)}
                                className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-1 py-1 text-center text-rose-600"
                              />
                            </div>
                          </div>
                        </td>

                        {/* Unit */}
                        <td className="px-2 py-1.5">
                          <SearchableSelect
                            size="sm"
                            placeholder="Unit"
                            value={line.unitId || ''}
                            onChange={(val, opt) => {
                              setLines((prev) => {
                                const next = [...prev];
                                next[index] = {
                                  ...next[index],
                                  unitId: val || undefined,
                                  unitName: opt?.label || next[index].unitName || 'Pcs',
                                };
                                return next;
                              });
                            }}
                            options={units.map((u: any) => ({
                              value: u.id,
                              label: u.symbol || u.name,
                              sublabel: u.name,
                            }))}
                          />
                        </td>

                        {/* Unit Cost */}
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.unitCost}
                            onChange={(e) => updateLine(index, 'unitCost', parseFloat(e.target.value) || 0)}
                            className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-right font-mono"
                          />
                        </td>

                        {/* Discount */}
                        <td className="px-2 py-1.5">
                          <div className="flex gap-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.discountValue}
                              onChange={(e) => updateLine(index, 'discountValue', parseFloat(e.target.value) || 0)}
                              className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-right font-mono text-rose-600"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateLine(index, 'discountType', line.discountType === 'percentage' ? 'fixed' : 'percentage')
                              }
                              className="px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[10px] font-bold"
                            >
                              {line.discountType === 'percentage' ? '%' : '৳'}
                            </button>
                          </div>
                        </td>

                        {/* VAT / Tax */}
                        <td className="px-2 py-1.5">
                          <div className="flex gap-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.taxValue}
                              onChange={(e) => updateLine(index, 'taxValue', parseFloat(e.target.value) || 0)}
                              className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-right font-mono"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateLine(index, 'taxType', line.taxType === 'percentage' ? 'fixed' : 'percentage')
                              }
                              className="px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[10px] font-bold"
                            >
                              {line.taxType === 'percentage' ? '%' : '৳'}
                            </button>
                          </div>
                        </td>

                        {/* Line Total */}
                        <td className="px-2 py-1.5 text-right font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                          ৳{metrics.lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>

                        {/* Remove */}
                        <td className="px-1.5 py-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => removeLine(index)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Additional Details: Expiry, Mfg Date, Lot, Tax Inclusive, Warranty, Serials Toggle */}
                      {isExpanded && (
                        <tr className="bg-slate-50/80 dark:bg-slate-800/40">
                          <td colSpan={11} className="p-3 border-t border-slate-200 dark:border-slate-700">
                            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
                              <div>
                                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                  Expire Date
                                </label>
                                <input
                                  type="date"
                                  value={line.expiryDate}
                                  onChange={(e) => updateLine(index, 'expiryDate', e.target.value)}
                                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                  Mfg Date
                                </label>
                                <input
                                  type="date"
                                  value={line.manufacturingDate}
                                  onChange={(e) => updateLine(index, 'manufacturingDate', e.target.value)}
                                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                  Lot Number
                                </label>
                                <input
                                  type="text"
                                  value={line.lotNumber}
                                  onChange={(e) => updateLine(index, 'lotNumber', e.target.value)}
                                  placeholder="LOT-01"
                                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono"
                                />
                              </div>

                              <div>
                                <SearchableSelect
                                  label="Bin / Storage Location"
                                  size="sm"
                                  isClearable
                                  placeholder="Select Bin / Location..."
                                  value={line.storageLocationId || ''}
                                  onChange={(val, opt) => {
                                    setLines((prev) => {
                                      const next = [...prev];
                                      next[index] = {
                                        ...next[index],
                                        storageLocationId: val || undefined,
                                        storageLocation: opt ? `${opt.sublabel ? `${opt.sublabel} - ` : ''}${opt.label}` : '',
                                      };
                                      return next;
                                    });
                                  }}
                                  options={storageLocations.map((sl) => ({
                                    value: sl.id,
                                    label: sl.name,
                                    sublabel: sl.code,
                                  }))}
                                />
                              </div>

                              <div className="flex items-center gap-4 col-span-2 pt-4">
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={line.isTaxInclusive}
                                    onChange={(e) => updateLine(index, 'isTaxInclusive', e.target.checked)}
                                    className="rounded border-slate-300"
                                  />
                                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                    Tax Inclusive
                                  </span>
                                </label>

                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={line.isWarranty}
                                    onChange={(e) => updateLine(index, 'isWarranty', e.target.checked)}
                                    className="rounded border-slate-300"
                                  />
                                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                    Has Warranty
                                  </span>
                                </label>

                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={line.isSerialProduct}
                                    onChange={(e) => updateLine(index, 'isSerialProduct', e.target.checked)}
                                    className="rounded border-slate-300"
                                  />
                                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                    Serial Tracked
                                  </span>
                                </label>
                              </div>

                              {line.isWarranty && (
                                <>
                                  <div>
                                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                      Warranty Months
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={line.warrantyPeriodMonths}
                                      onChange={(e) =>
                                        updateLine(index, 'warrantyPeriodMonths', parseInt(e.target.value, 10) || 0)
                                      }
                                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                      Warranty Start Date
                                    </label>
                                    <input
                                      type="date"
                                      value={line.warrantyStartDate}
                                      onChange={(e) => updateLine(index, 'warrantyStartDate', e.target.value)}
                                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                      Warranty End Date
                                    </label>
                                    <input
                                      type="date"
                                      value={line.warrantyEndDate}
                                      onChange={(e) => updateLine(index, 'warrantyEndDate', e.target.value)}
                                      className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs"
                                    />
                                  </div>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* GRN Summary & Notes (from PurchaseSummary.jsx) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Left: 6 Summary Cards + Notes */}
        <div className="lg:col-span-2 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500">Subtotal</p>
                <p className="text-base font-bold text-slate-900 dark:text-white font-mono">
                  ৳{totals.subTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <Calculator className="w-5 h-5 text-slate-400" />
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500">Total Accepted Qty</p>
                <p className="text-base font-bold text-slate-900 dark:text-white font-mono">
                  {totals.totalQty}
                </p>
              </div>
              <Package className="w-5 h-5 text-slate-400" />
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500">Total Items</p>
                <p className="text-base font-bold text-slate-900 dark:text-white font-mono">
                  {lines.length}
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-slate-400" />
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-rose-600 dark:text-rose-400">Total Discount</p>
                <p className="text-base font-bold text-rose-600 dark:text-rose-400 font-mono">
                  -৳{totals.totalDiscount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <Percent className="w-5 h-5 text-rose-400" />
            </div>

            <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-blue-600 dark:text-blue-400">Total VAT / Tax</p>
                <p className="text-base font-bold text-blue-600 dark:text-blue-400 font-mono">
                  +৳{totals.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <Receipt className="w-5 h-5 text-blue-400" />
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Paid Amount</p>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                  ৳{(Number(paidAmount) || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <Calculator className="w-5 h-5 text-emerald-500" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white block">
              Receiving & Inspection Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Package condition, QA remarks, discrepancy notes..."
              className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Right: Final Totals & Payment */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 h-fit text-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
            GRN Financial & Payment
          </h2>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Overall Discount:</span>
            <div className="flex gap-1 w-32">
              <input
                type="number"
                min="0"
                step="0.01"
                value={overallDiscountValue}
                onChange={(e) => setOverallDiscountValue(parseFloat(e.target.value) || 0)}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-right font-mono"
              />
              <button
                type="button"
                onClick={() =>
                  setOverallDiscountType((t) => (t === 'percentage' ? 'fixed' : 'percentage'))
                }
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-[10px] font-bold"
              >
                {overallDiscountType === 'percentage' ? '%' : '৳'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Shipping Cost (৳):</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={shippingCost}
              onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
              className="w-32 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-right font-mono"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">Paid Amount (৳):</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={paidAmount}
              onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
              className="w-32 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-right font-mono"
            />
          </div>

          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
            <span>Due Amount:</span>
            <span className="font-bold text-rose-600 font-mono">
              ৳{totals.dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex items-center justify-between">
            <span className="font-bold uppercase text-slate-900 dark:text-white">Grand Total:</span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ৳{totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
