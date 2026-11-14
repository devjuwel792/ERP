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
  Tag
} from 'lucide-react';
import {
  useGetPurchaseByIdQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useGetSuppliersQuery,
  type CreatePurchaseItemPayload,
} from './purchasingApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery
} from '../product-management/productManagementApi';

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
  const { data: purchaseData, isLoading: isLoadingPurchase } = useGetPurchaseByIdQuery(
    { id: purchaseId as string },
    { skip: !isEditMode }
  );
  const { data: suppliers } = useGetSuppliersQuery();
  const { data: warehouses } = useGetWarehousesQuery();
  const { data: products } = useGetProductsDropdownQuery();
  const { data: units } = useGetUnitsDropdownQuery();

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

  // Populate data when editing
  useEffect(() => {
    if (isEditMode && purchaseData) {
      setSupplierId(purchaseData.supplierId);
      setWarehouseId(purchaseData.warehouseId || (warehouses?.[0]?.id || ''));
      setInvoiceNo(purchaseData.invoiceNo);
      setPurchaseDate(purchaseData.purchaseDate ? purchaseData.purchaseDate.split('T')[0] : '');
      setPurchaseStatus(purchaseData.purchaseStatus || 'received');
      setNotes(purchaseData.notes || '');
      setDocumentUrl(purchaseData.documentUrl || '');
      setShippingCost(purchaseData.shippingCost || 0);

      if (purchaseData.items && purchaseData.items.length > 0) {
        setItems(
          purchaseData.items.map((pi) => ({
            id: pi.id || Math.random().toString(),
            productId: pi.productId,
            productName: pi.productName || 'Product',
            productCode: pi.productCode || '',
            sku: pi.sku || '',
            productVariantId: pi.productVariantId,
            warehouseId: pi.warehouseId,
            quantity: pi.quantity || 1,
            unitCost: pi.unitCost || 0,
            unitId: pi.unitId,
            unitName: pi.unitName || 'Pcs',
            discountType: (pi.discountType as any) || 'percentage',
            discountValue: pi.discountValue || 0,
            totalDiscount: pi.totalDiscount || 0,
            taxType: (pi.taxType as any) || 'percentage',
            taxValue: pi.taxValue || 0,
            totalTax: pi.totalTax || 0,
            total: pi.total || 0,
            batchNumber: pi.batchNumber || '',
            expiryDate: pi.expiryDate ? pi.expiryDate.split('T')[0] : '',
            isWarranty: Boolean(pi.isWarranty),
            warrantyMonths: pi.warrantyMonths || 0,
          }))
        );
      }
    }
  }, [isEditMode, purchaseData, warehouses]);

  // Recalculate line totals
  const recalculateLine = (
    qty: number,
    cost: number,
    dType: 'percentage' | 'fixed',
    dVal: number,
    tType: 'percentage' | 'fixed',
    tVal: number
  ) => {
    const rawTotal = qty * cost;
    const discountAmount = dType === 'percentage' ? (rawTotal * dVal) / 100 : dVal;
    const afterDiscount = Math.max(0, rawTotal - discountAmount);
    const taxAmount = tType === 'percentage' ? (afterDiscount * tVal) / 100 : tVal;
    const lineTotal = afterDiscount + taxAmount;

    return {
      totalDiscount: Math.round(discountAmount * 100) / 100,
      totalTax: Math.round(taxAmount * 100) / 100,
      total: Math.round(lineTotal * 100) / 100,
    };
  };

  // Add Item Line
  const handleAddItem = (prodId?: string) => {
    const selectedProd = products?.find((p) => p.id === prodId) || products?.[0];
    const defaultCost = (selectedProd as any)?.costPrice || (selectedProd as any)?.price || 1000;
    const defaultUnitId = (selectedProd as any)?.unitId || units?.[0]?.id;
    const defaultUnitName = units?.find((u) => u.id === defaultUnitId)?.name || 'Pcs';

    const calc = recalculateLine(1, defaultCost, 'percentage', 0, 'percentage', 0);

    const newItem: FormItemLine = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      productId: selectedProd ? selectedProd.id : '',
      productName: selectedProd ? selectedProd.name : 'Select Product',
      productCode: (selectedProd as any)?.code || '',
      sku: (selectedProd as any)?.sku || '',
      quantity: 1,
      unitCost: defaultCost,
      unitId: defaultUnitId,
      unitName: defaultUnitName,
      discountType: 'percentage',
      discountValue: 0,
      totalDiscount: calc.totalDiscount,
      taxType: 'percentage',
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
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, [field]: value };

        // If product changed, update name, sku, and cost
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
      if (isEditMode) {
        await updatePurchase({
          id: purchaseId as string,
          data: {
            supplierId,
            warehouseId: warehouseId || undefined,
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
      <div className="flex flex-col items-center justify-center p-12 space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm text-slate-500">Loading purchase invoice details...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Alerts */}
      {successMessage && (
        <div className="flex items-center gap-2 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg shadow-sm dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="text-sm font-medium">{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg shadow-sm dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span className="text-sm font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/purchasing/purchases')}
            className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 uppercase tracking-wider font-semibold">
              <span>Procurement (P2P)</span>
              <span>/</span>
              <span>Purchases</span>
              <span>/</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {isEditMode ? 'Edit' : 'Create'}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              {isEditMode ? `Edit Purchase: ${invoiceNo}` : 'New Purchase Invoice'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/purchasing/purchases')}
            className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="purchase-form"
            disabled={isCreating || isUpdating}
            className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isCreating || isUpdating ? 'Saving...' : isEditMode ? 'Update Purchase' : 'Save & Receive'}</span>
          </button>
        </div>
      </div>

      <form id="purchase-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Purchase Information (Matching e-commerce-template) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            Purchase Header & Logistics
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Supplier */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Supplier / Vendor *
              </label>
              <select
                required
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select Supplier</option>
                {suppliers?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Warehouse */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Receiving Warehouse *
              </label>
              <select
                required
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select Warehouse</option>
                {warehouses?.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Invoice No */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Invoice / Reference No *
              </label>
              <input
                type="text"
                required
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="e.g. PUR-20261114-1029"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Purchase Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Purchase Date *
              </label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Purchase Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Purchase Status
              </label>
              <select
                value={purchaseStatus}
                onChange={(e) => setPurchaseStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="received">Received (Stock will be added)</option>
                <option value="pending">Pending</option>
                <option value="ordered">Ordered</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {/* Document URL */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Attach Document / Bill URL
              </label>
              <input
                type="text"
                placeholder="https://storage.../bill.pdf"
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Notes & Special Instructions
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Payment terms, supplier reference, transit remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Section 2: Purchase Line Items Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-indigo-600" />
              Purchase Line Items ({items.length})
            </h2>

            <button
              type="button"
              onClick={() => handleAddItem()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 dark:text-indigo-300 rounded-lg text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>

          {items.length === 0 ? (
            <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center">
              <Package className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No items added yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">Click below to add products to this purchase order.</p>
              <button
                type="button"
                onClick={() => handleAddItem()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold shadow-xs hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                Add First Product
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/50 uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5 w-60">Product *</th>
                    <th className="px-3 py-2.5 w-24">Qty *</th>
                    <th className="px-3 py-2.5 w-28">Unit</th>
                    <th className="px-3 py-2.5 w-32">Unit Cost (৳) *</th>
                    <th className="px-3 py-2.5 w-32">Discount</th>
                    <th className="px-3 py-2.5 w-32">Tax (VAT)</th>
                    <th className="px-3 py-2.5 w-36">Batch / Expiry</th>
                    <th className="px-3 py-2.5 w-32 text-right">Line Total (৳)</th>
                    <th className="px-3 py-2.5 w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      {/* Product select */}
                      <td className="p-2.5">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => handleUpdateItem(item.id, 'productId', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-900 dark:text-white font-medium"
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
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-semibold text-slate-900 dark:text-white text-center"
                        />
                      </td>

                      {/* Unit */}
                      <td className="p-2.5">
                        <select
                          value={item.unitId || ''}
                          onChange={(e) => handleUpdateItem(item.id, 'unitId', e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-700 dark:text-slate-300"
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
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-mono font-medium text-slate-900 dark:text-white text-right"
                        />
                      </td>

                      {/* Discount (% or fixed) */}
                      <td className="p-2.5">
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.discountValue}
                            onChange={(e) => handleUpdateItem(item.id, 'discountValue', parseFloat(e.target.value) || 0)}
                            className="w-16 px-1.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-right font-mono"
                          />
                          <select
                            value={item.discountType}
                            onChange={(e) => handleUpdateItem(item.id, 'discountType', e.target.value)}
                            className="px-1 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[11px]"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">৳</option>
                          </select>
                        </div>
                        {item.totalDiscount > 0 && (
                          <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
                            -৳{item.totalDiscount.toFixed(2)}
                          </div>
                        )}
                      </td>

                      {/* Tax / VAT */}
                      <td className="p-2.5">
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.taxValue}
                            onChange={(e) => handleUpdateItem(item.id, 'taxValue', parseFloat(e.target.value) || 0)}
                            className="w-16 px-1.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-right font-mono"
                          />
                          <select
                            value={item.taxType}
                            onChange={(e) => handleUpdateItem(item.id, 'taxType', e.target.value)}
                            className="px-1 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-[11px]"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">৳</option>
                          </select>
                        </div>
                        {item.totalTax > 0 && (
                          <div className="text-[10px] text-blue-600 dark:text-blue-400 mt-0.5">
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              {isEditMode ? 'Payment Overview' : 'Initial Settlement (Optional)'}
            </h2>

            {isEditMode ? (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Invoice Amount:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    ৳{totals.grandTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid to Date:</span>
                  <span className="font-semibold text-emerald-600">
                    ৳{(purchaseData?.paidAmount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Remaining Balance Due:</span>
                  <span className="font-semibold text-rose-600">
                    ৳{Math.max(0, totals.grandTotal - (purchaseData?.paidAmount || 0)).toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  To log additional payments, please use the "Record Payment" button on the Purchases list or invoice detail page.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Paid Amount (৳)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 text-sm font-mono font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Reference / Cheque # / Trx ID
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CHQ-998822 or TRX-5544"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Payment Note
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Partial advance disbursement"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs">
                  <span className="text-slate-500">Initial Payment Status:</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-indigo-600" />
              Invoice Calculation Summary
            </h2>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between py-1">
                <span>Subtotal ({totals.totalQty} items):</span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  ৳{totals.subTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between py-1">
                <span>Total Item Discount:</span>
                <span className="font-mono font-medium text-amber-600 dark:text-amber-400">
                  -৳{totals.totalDiscount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between py-1">
                <span>Total Tax (VAT):</span>
                <span className="font-mono font-medium text-blue-600 dark:text-blue-400">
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
                    className="w-full px-2 py-1 text-xs font-mono text-right bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-between py-2 border-t-2 border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white">
                <span>Grand Total:</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400">
                  ৳{totals.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {!isEditMode && (
                <>
                  <div className="flex justify-between py-1 text-emerald-600 font-semibold">
                    <span>Paid Amount:</span>
                    <span className="font-mono">৳{Number(paidAmount || 0).toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between py-1 text-rose-600 font-bold border-t border-slate-100 dark:border-slate-800 pt-2">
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
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isCreating || isUpdating ? 'Processing Purchase...' : isEditMode ? 'Update Purchase Invoice' : 'Submit & Receive Purchase'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

