import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Building2,
  Calendar,
  Hash,
  Package,
  DollarSign,
  CreditCard,
  Truck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  Warehouse,
} from 'lucide-react';
import {
  useGetPurchaseByIdQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useGetSuppliersQuery,
  useGetGrnListQuery,
  useGetGrnDetailsQuery,
  useGetPurchaseOrdersListQuery,
  useGetPurchaseOrderFullByIdQuery,
  type CreatePurchaseItemPayload,
} from './purchasingApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery
} from '../product-management/productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useModulePermission } from '../security/useModulePermission';

interface FormItemLine {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  sku: string;
  productVariantId?: string;
  warehouseId?: string;
  quantity: number;
  unitCost: number;
  unitId?: string;
  unitName: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  totalDiscount: number;
  taxType: 'percentage' | 'fixed';
  taxValue: number;
  totalTax: number;
  total: number;
  batchNumber: string;
  expiryDate: string;
  isWarranty: boolean;
  warrantyMonths: number;
}

export function PurchaseCreateEditView() {
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const purchaseId = params.id || searchParams.get('id');
  const isEditMode = Boolean(purchaseId);

  // APIs
  const perms = useModulePermission('Purchasing.Invoices');
  const [goodsReceivedNoteId, setGoodsReceivedNoteId] = useState(searchParams.get('grnId') || '');
  const [purchaseOrderId, setPurchaseOrderId] = useState(searchParams.get('poId') || '');

  const { data: purchaseData, isLoading: isLoadingPurchase } = useGetPurchaseByIdQuery(
    { id: purchaseId as string },
    { skip: !isEditMode }
  );
  const { data: suppliers } = useGetSuppliersQuery();
  const { data: warehouses } = useGetWarehousesQuery();
  const { data: products } = useGetProductsDropdownQuery();
  const { data: units } = useGetUnitsDropdownQuery();
  const { data: grnList = [] } = useGetGrnListQuery();
  const { data: selectedGrn } = useGetGrnDetailsQuery(
    { id: goodsReceivedNoteId },
    { skip: !goodsReceivedNoteId }
  );
  const { data: posList } = useGetPurchaseOrdersListQuery({});
  const { data: selectedPo } = useGetPurchaseOrderFullByIdQuery(
    { id: purchaseOrderId },
    { skip: !purchaseOrderId }
  );

  const [createPurchase, { isLoading: isCreating }] = useCreatePurchaseMutation();
  const [updatePurchase, { isLoading: isUpdating }] = useUpdatePurchaseMutation();

  // Form State: Header
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [purchaseStatus, setPurchaseStatus] = useState('received');
  const [notes, setNotes] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');

  // Form State: Items
  const [items, setItems] = useState<FormItemLine[]>([]);

  // Form State: Summary
  const [shippingCost, setShippingCost] = useState<number>(0);

  // Form State: Initial Payment (create mode only)
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNote, setPaymentNote] = useState('');

  // Alerts
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Generate initial Invoice No if create mode
  useEffect(() => {
    if (!isEditMode && !invoiceNo) {
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      setInvoiceNo(`PUR-${datePart}-${randomDigits}`);
    }
  }, [isEditMode, invoiceNo]);

  // Default warehouse selection
  useEffect(() => {
    if (warehouses && warehouses.length > 0 && !warehouseId) {
      setWarehouseId(warehouses[0].id);
    }
  }, [warehouses, warehouseId]);

  // Default supplier selection
  useEffect(() => {
    if (suppliers && suppliers.length > 0 && !supplierId) {
      setSupplierId(suppliers[0].id);
    }
  }, [suppliers, supplierId]);

  // Auto-populate from selected GRN
  useEffect(() => {
    if (isEditMode || !goodsReceivedNoteId || !selectedGrn) return;
    if (selectedGrn.supplierId) setSupplierId(selectedGrn.supplierId);
    if (selectedGrn.warehouseId) setWarehouseId(selectedGrn.warehouseId);
    if (selectedGrn.purchaseOrderId) setPurchaseOrderId(selectedGrn.purchaseOrderId);
    if (selectedGrn.supplierInvoiceNo && !notes) {
      setNotes(`Billed against GRN ${selectedGrn.grnNumber} (Supplier Inv: ${selectedGrn.supplierInvoiceNo})`);
    }
    if (selectedGrn.lines && selectedGrn.lines.length > 0) {
      setItems(
        selectedGrn.lines.map((l: any) => {
          const qty = Number(l.acceptedQuantity || l.deliveredQuantity) || 1;
          const cost = Number(l.unitCost) || 0;
          const dType = (l.discountType === 'fixed' ? 'fixed' : 'percentage') as 'percentage' | 'fixed';
          const dVal = Number(l.discountValue) || 0;
          const tType = (l.taxType === 'fixed' ? 'fixed' : 'percentage') as 'percentage' | 'fixed';
          const tVal = Number(l.taxValue) || 0;
          const base = qty * cost;
          const tDisc = dType === 'percentage' ? (base * dVal) / 100 : dVal;
          const afterD = Math.max(0, base - tDisc);
          const tTax = tType === 'percentage' ? (afterD * tVal) / 100 : tVal;
          return {
            id: l.id || `grn-${Math.random().toString(36).slice(2, 9)}`,
            productId: l.productId,
            productName: l.productName || 'Item',
            productCode: '',
            sku: l.sku || '',
            productVariantId: l.productVariantId,
            warehouseId: selectedGrn.warehouseId,
            quantity: qty,
            unitCost: cost,
            unitId: l.unitId,
            unitName: l.unitName || 'Pcs',
            discountType: dType,
            discountValue: dVal,
            totalDiscount: Math.round(tDisc * 100) / 100,
            taxType: tType,
            taxValue: tVal,
            totalTax: Math.round(tTax * 100) / 100,
            total: Math.round((afterD + tTax) * 100) / 100,
            batchNumber: l.batchNumber || '',
            expiryDate: l.expiryDate ? String(l.expiryDate).split('T')[0] : '',
            isWarranty: Boolean(l.isWarranty),
            warrantyMonths: Number(l.warrantyPeriodMonths) || 0,
          };
        })
      );
    }
  }, [isEditMode, goodsReceivedNoteId, selectedGrn]);

  // Auto-populate from selected PO (when no GRN is chosen)
  useEffect(() => {
    if (isEditMode || goodsReceivedNoteId || !purchaseOrderId || !selectedPo) return;
    if (selectedPo.supplierId) setSupplierId(selectedPo.supplierId);
    if (selectedPo.lines && selectedPo.lines.length > 0) {
      setItems(
        selectedPo.lines.map((l: any) => {
          const qty = Number(l.quantity) || 1;
          const cost = Number(l.unitPrice) || 0;
          const tDisc = Number(l.discountAmount) || 0;
          const tVal = Number(l.taxPercent) || 0;
          const afterD = Math.max(0, qty * cost - tDisc);
          const tTax = (afterD * tVal) / 100;
          return {
            id: l.id || `po-${Math.random().toString(36).slice(2, 9)}`,
            productId: l.productId,
            productName: l.productName || 'Item',
            productCode: '',
            sku: l.sku || '',
            productVariantId: l.productVariantId,
            warehouseId: warehouseId || undefined,
            quantity: qty,
            unitCost: cost,
            unitId: l.unitId,
            unitName: l.unitName || 'Pcs',
            discountType: 'fixed',
            discountValue: tDisc,
            totalDiscount: tDisc,
            taxType: 'percentage',
            taxValue: tVal,
            totalTax: Math.round(tTax * 100) / 100,
            total: Math.round((afterD + tTax) * 100) / 100,
            batchNumber: '',
            expiryDate: '',
            isWarranty: false,
            warrantyMonths: 0,
          };
        })
      );
    }
  }, [isEditMode, goodsReceivedNoteId, purchaseOrderId, selectedPo]);

  // Populate data when editing
  useEffect(() => {
    if (isEditMode && purchaseData) {
      setSupplierId(purchaseData.supplierId);
      setWarehouseId(purchaseData.warehouseId || (warehouses?.[0]?.id || ''));
      setPurchaseOrderId((purchaseData as any).purchaseOrderId || '');
      setGoodsReceivedNoteId((purchaseData as any).goodsReceivedNoteId || '');
      setInvoiceNo(purchaseData.invoiceNo);
      setPurchaseDate(purchaseData.purchaseDate ? purchaseData.purchaseDate.split('T')[0] : '');
      setPurchaseStatus(purchaseData.purchaseStatus || 'received');
      setNotes(purchaseData.notes || '');
      setDocumentUrl(purchaseData.documentUrl || '');
      setShippingCost(purchaseData.shippingCost || 0);

      if (purchaseData.items && purchaseData.items.length > 0) {
        setItems(
          purchaseData.items.map((i) => ({
            id: i.id,
            productId: i.productId,
            productName: i.productName,
            productCode: (i as any).productCode || '',
            sku: i.sku || '',
            productVariantId: i.productVariantId,
            warehouseId: i.warehouseId,
            quantity: i.quantity,
            unitCost: i.unitCost,
            unitId: i.unitId,
            unitName: i.unitName || 'Pcs',
            discountType: (i.discountType as any) || 'fixed',
            discountValue: i.discountValue || 0,
            totalDiscount: i.totalDiscount || 0,
            taxType: (i.taxType as any) || 'fixed',
            taxValue: i.taxValue || 0,
            totalTax: i.totalTax || 0,
            total: i.total,
            batchNumber: i.batchNumber || '',
            expiryDate: i.expiryDate ? i.expiryDate.split('T')[0] : '',
            isWarranty: Boolean(i.isWarranty),
            warrantyMonths: i.warrantyMonths || 0,
          }))
        );
      }
    }
  }, [isEditMode, purchaseData, warehouses]);

  // Recalculate row totals
  const recalculateLine = (
    qty: number,
    cost: number,
    dType: 'percentage' | 'fixed',
    dVal: number,
    tType: 'percentage' | 'fixed',
    tVal: number
  ) => {
    const base = Math.max(0, qty * cost);
    let totalDiscount = 0;
    if (dType === 'percentage') {
      totalDiscount = (base * dVal) / 100;
    } else {
      totalDiscount = dVal;
    }
    totalDiscount = Math.min(base, totalDiscount);

    const afterDiscount = base - totalDiscount;
    let totalTax = 0;
    if (tType === 'percentage') {
      totalTax = (afterDiscount * tVal) / 100;
    } else {
      totalTax = tVal;
    }

    const total = Math.max(0, afterDiscount + totalTax);

    return {
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      total: Math.round(total * 100) / 100,
    };
  };

  // Add line item
  const handleAddItem = (productId = '') => {
    const prod = products?.find((p) => p.id === productId);
    const unitPrice = prod?.costPrice ? Number(prod.costPrice) : 0;
    const calc = recalculateLine(1, unitPrice, 'fixed', 0, 'fixed', 0);

    const newItem: FormItemLine = {
      id: Math.random().toString(36).substring(2, 9),
      productId: productId || '',
      productName: prod?.name || '',
      productCode: (prod as any)?.code || '',
      sku: (prod as any)?.sku || '',
      quantity: 1,
      unitCost: unitPrice,
      unitId: prod?.unitId || '',
      unitName: 'Pcs',
      discountType: 'fixed',
      discountValue: 0,
      totalDiscount: calc.totalDiscount,
      taxType: 'fixed',
      taxValue: 0,
      totalTax: calc.totalTax,
      total: calc.total,
      batchNumber: '',
      expiryDate: '',
      isWarranty: false,
      warrantyMonths: 0,
    };
    setItems([...items, newItem]);
  };

  // Update item field
  const handleUpdateItem = (id: string, field: keyof FormItemLine, value: any) => {
    setItems(
      items.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, [field]: value };

        // If product changed, update name, sku, costPrice
        if (field === 'productId') {
          const prod = products?.find((p) => p.id === value);
          if (prod) {
            updated.productName = prod.name;
            updated.sku = (prod as any).sku || '';
            updated.productCode = (prod as any).code || '';
            if ((prod as any).costPrice) updated.unitCost = Number((prod as any).costPrice);
          }
        }

        // If unit changed
        if (field === 'unitId') {
          const u = units?.find((un) => un.id === value);
          if (u) updated.unitName = u.name;
        }

        // Recalculate totals
        const calc = recalculateLine(
          updated.quantity,
          updated.unitCost,
          updated.discountType,
          updated.discountValue,
          updated.taxType,
          updated.taxValue
        );

        updated.totalDiscount = calc.totalDiscount;
        updated.totalTax = calc.totalTax;
        updated.total = calc.total;

        return updated;
      })
    );
  };

  // Remove item
  const handleRemoveItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  // Grand Totals Calculation
  const totals = useMemo(() => {
    const subTotal = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
    const totalDiscount = items.reduce((sum, item) => sum + item.totalDiscount, 0);
    const totalTax = items.reduce((sum, item) => sum + item.totalTax, 0);
    const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const grandTotal = Math.max(0, subTotal - totalDiscount + totalTax + Number(shippingCost || 0));
    const due = Math.max(0, grandTotal - Number(paidAmount || 0));

    return {
      subTotal: Math.round(subTotal * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      totalQty,
      grandTotal: Math.round(grandTotal * 100) / 100,
      dueAmount: Math.round(due * 100) / 100,
    };
  }, [items, shippingCost, paidAmount]);

  // Handle Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!supplierId) {
      setErrorMessage('Please select a supplier.');
      return;
    }
    if (items.length === 0) {
      setErrorMessage('Please add at least one line item to the purchase invoice.');
      return;
    }
    for (const item of items) {
      if (!item.productId) {
        setErrorMessage('All line items must have a valid product selected.');
        return;
      }
      if (item.quantity <= 0) {
        setErrorMessage('Item quantity must be greater than zero.');
        return;
      }
    }

    const payloadItems: CreatePurchaseItemPayload[] = items.map((item) => ({
      productId: item.productId,
      productVariantId: item.productVariantId,
      warehouseId: item.warehouseId || warehouseId,
      quantity: item.quantity,
      unitCost: item.unitCost,
      unitId: item.unitId,
      discountType: item.discountType,
      discountValue: item.discountValue,
      totalDiscount: item.totalDiscount,
      taxType: item.taxType,
      taxValue: item.taxValue,
      totalTax: item.totalTax,
      total: item.total,
      batchNumber: item.batchNumber || undefined,
      expiryDate: item.expiryDate || undefined,
      isWarranty: item.isWarranty,
      warrantyMonths: item.warrantyMonths,
    }));

    try {
      if (isEditMode && !perms.canUpdate) {
        setErrorMessage('You do not have permission to update Purchase Invoices.');
        return;
      }
      if (!isEditMode && !perms.canCreate) {
        setErrorMessage('You do not have permission to create Purchase Invoices.');
        return;
      }
      if (isEditMode) {
        await updatePurchase({
          id: purchaseId as string,
          data: {
            supplierId,
            warehouseId: warehouseId || undefined,
            purchaseOrderId: purchaseOrderId || undefined,
            goodsReceivedNoteId: goodsReceivedNoteId || undefined,
            purchaseDate: new Date(purchaseDate).toISOString(),
            subTotal: totals.subTotal,
            totalDiscount: totals.totalDiscount,
            totalTax: totals.totalTax,
            shippingCost: Number(shippingCost || 0),
            grandTotal: totals.grandTotal,
            totalQty: totals.totalQty,
            notes: notes || undefined,
            items: payloadItems,
          },
        }).unwrap();

        setSuccessMessage('Purchase invoice updated successfully!');
        setTimeout(() => navigate('/purchasing/purchases'), 1200);
      } else {
        const createPayload = {
          supplierId,
          warehouseId: warehouseId || undefined,
          purchaseOrderId: purchaseOrderId || undefined,
          goodsReceivedNoteId: goodsReceivedNoteId || undefined,
          invoiceNo: invoiceNo || undefined,
          purchaseDate: new Date(purchaseDate).toISOString(),
          subTotal: totals.subTotal,
          totalDiscount: totals.totalDiscount,
          totalTax: totals.totalTax,
          shippingCost: Number(shippingCost || 0),
          grandTotal: totals.grandTotal,
          totalQty: totals.totalQty,
          purchaseStatus,
          notes: notes || undefined,
          documentUrl: documentUrl || undefined,
          items: payloadItems,
          payment:
            paidAmount > 0
              ? {
                  amount: paidAmount,
                  paymentMethod,
                  referenceNo: paymentReference || undefined,
                  note: paymentNote || undefined,
                  paymentDate: new Date().toISOString(),
                }
              : undefined,
        };

        const res = await createPurchase(createPayload).unwrap();
        setSuccessMessage('Purchase invoice registered and stock inventory updated!');
        setTimeout(() => navigate(`/purchasing/purchases/${res.data || ''}`), 1200);
      }
    } catch (err: any) {
      setErrorMessage(err?.data?.message || err?.message || 'Failed to save purchase invoice.');
    }
  };

  if (isLoadingPurchase && isEditMode) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm text-slate-500">Loading purchase invoice details...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {successMessage && (
        <div className="flex items-center gap-2 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl shadow-xs dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="text-sm font-medium">{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl shadow-xs dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span className="text-sm font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Top Header - matching SupplierQuotationDetailView */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/purchases')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditMode ? `Edit Purchase: ${invoiceNo}` : 'New Purchase Invoice'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditMode
                ? 'Update invoice lines, warehouse destination and pricing'
                : 'Direct vendor purchase bill and physical inventory inward entry'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/purchasing/purchases')}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="purchase-form"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isCreating || isUpdating ? 'Saving...' : isEditMode ? 'Update Purchase' : 'Save & Inward Stock'}</span>
          </button>
        </div>
      </div>

      <form id="purchase-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Purchase Header & Logistics */}
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Building2 className="w-4 h-4 text-blue-600" />
            Purchase Header & Logistics
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* GRN Reference */}
            <div>
              <SearchableSelect
                label="GRN Reference (Auto-Fill & 3-Way Match)"
                size="sm"
                isClearable
                placeholder="-- Optional GRN --"
                value={goodsReceivedNoteId}
                onChange={(val) => setGoodsReceivedNoteId(val)}
                options={grnList.map((g) => ({
                  value: g.id,
                  label: g.grnNumber,
                  sublabel: `${g.supplierName}${g.poNumber ? ` • PO: ${g.poNumber}` : ''}`,
                }))}
              />
            </div>

            {/* PO Reference */}
            <div>
              <SearchableSelect
                label="Purchase Order Reference"
                size="sm"
                isClearable
                placeholder="-- Optional Approved PO --"
                value={purchaseOrderId}
                onChange={(val) => setPurchaseOrderId(val)}
                options={(posList?.items || [])
                  .filter((po) => ['approved', 'sent', 'partial', 'completed'].includes((po.status || '').toLowerCase()) || po.id === purchaseOrderId)
                  .map((po) => ({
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
                required
                size="sm"
                placeholder="Select Supplier"
                value={supplierId}
                onChange={(val) => setSupplierId(val)}
                options={(suppliers || []).map((s) => ({
                  value: s.id,
                  label: s.name,
                  sublabel: s.code,
                }))}
              />
            </div>

            {/* Warehouse */}
            <div>
              <SearchableSelect
                label="Receiving Warehouse"
                required
                size="sm"
                placeholder="Select Warehouse"
                value={warehouseId}
                onChange={(val) => setWarehouseId(val)}
                options={(warehouses || []).map((w) => ({
                  value: w.id,
                  label: w.name,
                }))}
              />
            </div>

            {/* Invoice No */}
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Invoice / Reference No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="e.g. PUR-20261114-1029"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Purchase Date */}
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Purchase Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Purchase Status */}
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Purchase Status
              </label>
              <select
                value={purchaseStatus}
                onChange={(e) => setPurchaseStatus(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="received">Received (Stock will be added)</option>
                <option value="pending">Pending</option>
                <option value="ordered">Ordered</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {/* Document URL */}
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Attach Document / Bill URL
              </label>
              <input
                type="text"
                placeholder="https://storage.../bill.pdf"
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Notes & Special Instructions
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Payment terms, supplier reference, transit remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Section 2: Purchase Line Items Table */}
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-600" />
                Purchase Line Items ({items.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Itemized invoice records with batch numbering and tax breakdowns
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleAddItem()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded-xl border border-emerald-200 dark:border-emerald-800 transition-colors shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Item</span>
            </button>
          </div>

          {items.length === 0 ? (
            <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center">
              <Package className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No items added yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">Click below to add products to this purchase bill.</p>
              <button
                type="button"
                onClick={() => handleAddItem()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold shadow-xs hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                Add First Product
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    <th className="px-3 py-3 w-60">Product *</th>
                    <th className="px-3 py-3 w-20 text-center">Qty *</th>
                    <th className="px-3 py-3 w-24 text-center">Unit</th>
                    <th className="px-3 py-3 w-28 text-right">Unit Cost (৳) *</th>
                    <th className="px-3 py-3 w-32 text-right">Discount</th>
                    <th className="px-3 py-3 w-32 text-right">Tax (VAT)</th>
                    <th className="px-3 py-3 w-36">Batch / Expiry</th>
                    <th className="px-3 py-3 w-32 text-right">Line Total (৳)</th>
                    <th className="px-3 py-3 w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      {/* Product select */}
                      <td className="p-2.5">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => handleUpdateItem(item.id, 'productId', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white font-medium"
                        >
                          <option value="">Select Product</option>
                          {products?.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} {p.sku ? `(${p.sku})` : ''}
                            </option>
                          ))}
                        </select>
                        {item.sku && (
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">SKU: {item.sku}</div>
                        )}
                      </td>

                      {/* Quantity */}
                      <td className="p-2.5">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={item.quantity}
                          onChange={(e) => handleUpdateItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white text-center"
                        />
                      </td>

                      {/* Unit */}
                      <td className="p-2.5 text-center">
                        <select
                          value={item.unitId || ''}
                          onChange={(e) => handleUpdateItem(item.id, 'unitId', e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300"
                        >
                          {units?.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Unit Cost */}
                      <td className="p-2.5">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={item.unitCost}
                          onChange={(e) => handleUpdateItem(item.id, 'unitCost', parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono font-medium text-slate-900 dark:text-white text-right"
                        />
                      </td>

                      {/* Discount (% or fixed) */}
                      <td className="p-2.5">
                        <div className="flex gap-1 justify-end">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.discountValue}
                            onChange={(e) => handleUpdateItem(item.id, 'discountValue', parseFloat(e.target.value) || 0)}
                            className="w-16 px-1.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-right font-mono"
                          />
                          <select
                            value={item.discountType}
                            onChange={(e) => handleUpdateItem(item.id, 'discountType', e.target.value)}
                            className="px-1 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">৳</option>
                          </select>
                        </div>
                        {item.totalDiscount > 0 && (
                          <div className="text-[10px] text-rose-600 dark:text-rose-400 text-right mt-0.5">
                            -৳{item.totalDiscount.toFixed(2)}
                          </div>
                        )}
                      </td>

                      {/* Tax / VAT */}
                      <td className="p-2.5">
                        <div className="flex gap-1 justify-end">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.taxValue}
                            onChange={(e) => handleUpdateItem(item.id, 'taxValue', parseFloat(e.target.value) || 0)}
                            className="w-16 px-1.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-right font-mono"
                          />
                          <select
                            value={item.taxType}
                            onChange={(e) => handleUpdateItem(item.id, 'taxType', e.target.value)}
                            className="px-1 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">৳</option>
                          </select>
                        </div>
                        {item.totalTax > 0 && (
                          <div className="text-[10px] text-slate-500 text-right mt-0.5">
                            +৳{item.totalTax.toFixed(2)}
                          </div>
                        )}
                      </td>

                      {/* Batch & Expiry */}
                      <td className="p-2.5">
                        <input
                          type="text"
                          placeholder="Batch #"
                          value={item.batchNumber}
                          onChange={(e) => handleUpdateItem(item.id, 'batchNumber', e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-mono mb-1"
                        />
                        <input
                          type="date"
                          value={item.expiryDate}
                          onChange={(e) => handleUpdateItem(item.id, 'expiryDate', e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px]"
                        />
                      </td>

                      {/* Line Total */}
                      <td className="p-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                        ৳{item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>

                      {/* Delete */}
                      <td className="p-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Section 3 & 4: Summary & Payment */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Initial Payment (create mode only) */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              {isEditMode ? 'Payment Overview' : 'Initial Settlement (Optional)'}
            </h2>

            {isEditMode ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Invoice Amount:</span>
                  <span className="font-semibold text-slate-900 dark:text-white font-mono">
                    ৳{totals.grandTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid to Date:</span>
                  <span className="font-semibold text-emerald-600 font-mono">
                    ৳{(purchaseData?.paidAmount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1">
                  <span className="text-slate-500 font-bold">Remaining Balance Due:</span>
                  <span className="font-bold text-rose-600 font-mono">
                    ৳{Math.max(0, totals.grandTotal - (purchaseData?.paidAmount || 0)).toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  To log additional payments, please use the "Record Payment" button on the Purchases list or invoice detail page.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Paid Amount (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer (EFTN/RTGS)</option>
                      <option value="Cheque">Cheque</option>
                      <option value="bKash / Nagad">Mobile Banking (bKash/Nagad)</option>
                      <option value="Corporate Card">Corporate Card</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Reference / Cheque # / Trx ID
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CHQ-998822 or TRX-5544"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Payment Note
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Partial advance disbursement"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs">
                  <span className="text-slate-500">Initial Settlement Status:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {paidAmount >= totals.grandTotal && totals.grandTotal > 0
                      ? 'Fully Paid'
                      : paidAmount > 0
                      ? 'Partially Paid'
                      : 'Unpaid / Due'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Invoice Summary */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Invoice Calculation Summary
            </h2>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between py-1">
                <span>Items Subtotal ({totals.totalQty} items):</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  ৳{totals.subTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between py-1">
                <span>Total Item Discount:</span>
                <span className="font-mono font-medium text-rose-600 dark:text-rose-400">
                  -৳{totals.totalDiscount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between py-1">
                <span>Total Tax (VAT):</span>
                <span className="font-mono font-medium text-slate-500 dark:text-slate-400">
                  +৳{totals.totalTax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-t border-slate-100 dark:border-slate-800 pt-2">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-slate-400" />
                  Shipping & Freight Cost:
                </span>
                <div className="w-32">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={shippingCost}
                    onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 text-xs font-mono text-right bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-between py-2 border-t-2 border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white">
                <span className="uppercase">Grand Total:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 text-xl font-mono">
                  ৳{totals.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {!isEditMode && (
                <>
                  <div className="flex justify-between py-1 text-emerald-600 font-semibold border-t border-slate-100 dark:border-slate-800 pt-2">
                    <span>Paid Amount:</span>
                    <span className="font-mono">৳{Number(paidAmount || 0).toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between py-1 text-rose-600 font-bold">
                    <span>Balance Due:</span>
                    <span className="font-mono">৳{totals.dueAmount.toLocaleString()}</span>
                  </div>
                </>
              )}
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={isCreating || isUpdating}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isCreating || isUpdating ? 'Processing Purchase...' : isEditMode ? 'Update Purchase Invoice' : 'Submit & Receive Stock'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default PurchaseCreateEditView;
