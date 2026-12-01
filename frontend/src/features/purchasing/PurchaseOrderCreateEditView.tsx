import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Send,
  Printer,
  Search,
  Building2,
  Calendar,
  FileText,
  DollarSign,
  Package,
  CheckCircle2,
  AlertTriangle,
  X,
  Layers,
  ChevronDown,
  Truck,
  Warehouse,
  ShieldCheck,
  RefreshCw,
  Barcode,
} from 'lucide-react';
import {
  useGetPurchaseOrderFullByIdQuery,
  useCreatePurchaseOrderFullMutation,
  useUpdatePurchaseOrderFullMutation,
  useGetSuppliersQuery,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetPurchaseRequisitionByIdQuery,
  useGetRfqsDropdownQuery,
  useGetRfqByIdQuery,
  useGetAdvanceCsMatrixQuery,
  type CreatePurchaseOrderFullPayload
} from './purchasingApi';
import {
  useGetProductsDropdownQuery,
  useGetCategoriesQuery,
  useGetUnitsDropdownQuery,
  useLazyGetProductByBarcodeQuery
} from '../product-management/productManagementApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';
import { useModulePermission } from '../security/useModulePermission';

interface FormLineItem {
  id?: string;
  productId: string;
  productName: string;
  productVariantId?: string;
  variantName?: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  unitId?: string;
  unitName?: string;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  totalLineAmount: number;
  notes?: string;
}

export function PurchaseOrderCreateEditView() {
  const navigate = useNavigate();
  const params = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const orderId = params.id || searchParams.get('id') || null;
  const isEditMode = Boolean(orderId);
  const perms = useModulePermission('Purchasing.PurchaseOrders');

  // Queries
  const { data: existingOrder, isLoading: isLoadingExisting } = useGetPurchaseOrderFullByIdQuery(
    { id: orderId || '' },
    { skip: !orderId }
  );
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { data: requisitions = [] } = useGetPurchaseRequisitionsDropdownQuery();
  const { data: rfqs = [] } = useGetRfqsDropdownQuery();
  const { data: products = [] } = useGetProductsDropdownQuery();
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: units = [] } = useGetUnitsDropdownQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
  const [triggerGetByBarcode] = useLazyGetProductByBarcodeQuery();

  // Mutations
  const [createOrder, { isLoading: isCreating }] = useCreatePurchaseOrderFullMutation();
  const [updateOrder, { isLoading: isUpdating }] = useUpdatePurchaseOrderFullMutation();

  // Form State
  const [poNumber, setPoNumber] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [requisitionId, setRequisitionId] = useState(searchParams.get('requisitionId') || '');
  const [rfqId, setRfqId] = useState(searchParams.get('rfqId') || '');
  const [csId, setCsId] = useState(searchParams.get('csId') || '');
  const [warehouseId, setWarehouseId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [status, setStatus] = useState<'draft' | 'sent'>('draft');
  const [notes, setNotes] = useState('');
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Goods must be delivered in pristine condition.\n2. Payment terms: 30 days from accepted GRN.\n3. Inspection will take place upon delivery at warehouse.'
  );

  const [lines, setLines] = useState<FormLineItem[]>([]);

  // Dialog States
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [scanInput, setScanInput] = useState('');
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Populate data when in edit mode
  useEffect(() => {
    if (existingOrder && isEditMode) {
      setPoNumber(existingOrder.poNumber || '');
      setSupplierId(existingOrder.supplierId || '');
      setRequisitionId(existingOrder.requisitionId || '');
      setRfqId((existingOrder as any).rfqId || '');
      setCsId((existingOrder as any).csId || '');
      lastLoadedSourceRef.current = existingOrder.requisitionId
        ? `PR:${existingOrder.requisitionId}`
        : (existingOrder as any).rfqId
        ? `RFQ:${(existingOrder as any).rfqId}`
        : 'EXISTING';
      if (existingOrder.orderDate) {
        setOrderDate(existingOrder.orderDate.split('T')[0]);
      }
      if (existingOrder.expectedDeliveryDate) {
        setExpectedDeliveryDate(existingOrder.expectedDeliveryDate.split('T')[0]);
      }
      setShippingCost(existingOrder.shippingCost || 0);
      setStatus(existingOrder.status === 'sent' ? 'sent' : 'draft');
      setNotes(existingOrder.notes || '');
      setTermsAndConditions(existingOrder.termsAndConditions || '');

      if (existingOrder.lines && existingOrder.lines.length > 0) {
        setLines(
          existingOrder.lines.map((l) => ({
            id: l.id,
            productId: l.productId,
            productName: l.productName,
            productVariantId: l.productVariantId,
            variantName: l.variantName,
            sku: l.sku,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            unitId: l.unitId,
            unitName: l.unitName || 'Pcs',
            discountAmount: l.discountAmount || 0,
            taxPercent: l.taxPercent || 0,
            taxAmount: l.taxAmount || 0,
            totalLineAmount: l.totalLineAmount || l.quantity * l.unitPrice,
            notes: l.notes,
          }))
        );
      }
    }
  }, [existingOrder, isEditMode]);

  // Generate initial PO Number if create mode
  useEffect(() => {
    if (!isEditMode && !poNumber) {
      const ym = new Date().toISOString().slice(0, 7).replace('-', '');
      const rnd = Math.floor(100 + Math.random() * 900);
      setPoNumber(`PO-${ym}-${rnd}`);
    }
  }, [isEditMode, poNumber]);

  // Selected supplier details
  const selectedSupplier = useMemo(() => {
    return suppliers.find((s: any) => s.id === supplierId);
  }, [suppliers, supplierId]);

  const lastLoadedSourceRef = useRef<string>('');

  // Requisition query when selected
  const { data: selectedRequisition } = useGetPurchaseRequisitionByIdQuery(
    { id: requisitionId },
    { skip: !requisitionId }
  );

  // RFQ query & Comparative Statement matrix when selected
  const { data: rfqDetail } = useGetRfqByIdQuery(
    rfqId,
    { skip: !rfqId }
  );
  const { data: csMatrix } = useGetAdvanceCsMatrixQuery(
    rfqId,
    { skip: !rfqId }
  );

  // Auto populate items when requisition is loaded
  useEffect(() => {
    if (!requisitionId || !selectedRequisition?.items?.length) return;
    const sourceKey = `PR:${requisitionId}`;
    if (lastLoadedSourceRef.current === sourceKey || lastLoadedSourceRef.current.startsWith(`RFQ:${rfqId}`)) return;
    lastLoadedSourceRef.current = sourceKey;

    if ((selectedRequisition as any).warehouseId && !warehouseId) {
      setWarehouseId((selectedRequisition as any).warehouseId);
    }
    if ((selectedRequisition as any).requiredDate) {
      setExpectedDeliveryDate(String((selectedRequisition as any).requiredDate).split('T')[0]);
    }
    if ((selectedRequisition as any).purpose && !notes) {
      setNotes((selectedRequisition as any).purpose);
    }

    const requisitionLines: FormLineItem[] = selectedRequisition.items.map((i: any) => {
      const qty = Number(i.quantity) || 1;
      const price = Number(i.estimatedPrice) || 100;
      const matchedUnit = units.find(
        (u: any) => u.id === i.unitId || (i.unitName && (u.symbol?.toLowerCase() === i.unitName.toLowerCase() || u.name?.toLowerCase() === i.unitName.toLowerCase()))
      );
      return {
        productId: i.productId,
        productName: i.productName || 'Procurement Item',
        productVariantId: i.productVariantId,
        variantName: i.variantName,
        sku: i.productSku || 'SKU-' + String(i.productId).slice(0, 6).toUpperCase(),
        quantity: qty,
        unitPrice: price,
        unitId: matchedUnit?.id || i.unitId,
        unitName: matchedUnit?.symbol || i.unitName || 'Pcs',
        discountAmount: 0,
        taxPercent: 5,
        taxAmount: Math.round(qty * price * 0.05 * 100) / 100,
        totalLineAmount: Math.round(qty * price * 1.05 * 100) / 100,
        notes: i.note,
      };
    });
    setLines(requisitionLines);
    showToast(`Loaded ${requisitionLines.length} item lines from Requisition ${selectedRequisition.requisitionNo}`);
  }, [requisitionId, selectedRequisition, units]);

  // Auto populate full PO information & items when RFQ (+ optional CS) is loaded
  useEffect(() => {
    if (!rfqId || !rfqDetail) return;
    const csSignature = csMatrix ? `CS:${csMatrix.items?.length || 0}` : 'NOCS';
    const sourceKey = `RFQ:${rfqId}:${csSignature}`;
    if (lastLoadedSourceRef.current === sourceKey) return;
    lastLoadedSourceRef.current = sourceKey;

    if (rfqDetail.requisitionId) {
      setRequisitionId(rfqDetail.requisitionId);
    }
    if (csMatrix?.csId) {
      setCsId(csMatrix.csId);
    }
    if (rfqDetail.expectedDate) {
      setExpectedDeliveryDate(String(rfqDetail.expectedDate).split('T')[0]);
    }
    if (rfqDetail.purpose || rfqDetail.shippingAddress) {
      const parts = [rfqDetail.purpose, rfqDetail.shippingAddress ? `Ship to: ${rfqDetail.shippingAddress}` : ''].filter(Boolean);
      if (parts.length > 0) setNotes(parts.join(' | '));
    }
    if (rfqDetail.termsAndConditions) {
      setTermsAndConditions(rfqDetail.termsAndConditions);
    }

    // Determine winning / invited supplier from CS or RFQ
    let chosenSupplierId = '';
    const winningBidByProduct = new Map<string, any>();
    if (csMatrix?.items?.length) {
      for (const row of csMatrix.items) {
        const selectedBid = row.bids?.find((b: any) => b.isSelectedForPo);
        if (selectedBid) {
          if (!chosenSupplierId) chosenSupplierId = selectedBid.supplierId;
          winningBidByProduct.set(row.productId, selectedBid);
        }
      }
      if (!chosenSupplierId && csMatrix.suppliers?.length === 1) {
        chosenSupplierId = csMatrix.suppliers[0].supplierId;
      }
    }
    if (!chosenSupplierId && rfqDetail.suppliers?.length) {
      const quoted = rfqDetail.suppliers.find((s) => ['awarded', 'quoted', 'accepted'].includes((s.responseStatus || '').toLowerCase()));
      chosenSupplierId = quoted?.supplierId || (rfqDetail.suppliers.length === 1 ? rfqDetail.suppliers[0].supplierId : '');
    }
    if (chosenSupplierId) {
      setSupplierId(chosenSupplierId);
    }

    if (rfqDetail.items?.length) {
      const rfqLines: FormLineItem[] = rfqDetail.items.map((i: any) => {
        const winBid = winningBidByProduct.get(i.productId);
        const qty = Number(winBid?.awardedQty || i.quantity) || 1;
        const price = Number(winBid?.negotiatedRate || winBid?.unitPrice || i.targetPrice) || 100;
        const taxRate = Number(winBid?.taxRate ?? 5);
        const disc = Number(winBid?.discountAmount || 0);
        const sub = Math.max(0, qty * price - disc);
        const taxAmt = Math.round(((sub * taxRate) / 100) * 100) / 100;
        const matchedUnit = units.find(
          (u: any) => u.id === i.unitId || (i.uom && (u.symbol?.toLowerCase() === i.uom.toLowerCase() || u.name?.toLowerCase() === i.uom.toLowerCase()))
        );
        return {
          productId: i.productId,
          productName: i.productName || 'RFQ Item',
          productVariantId: i.productVariantId,
          variantName: i.variantName,
          sku: i.sku || i.productCode || 'SKU-' + String(i.productId).slice(0, 6).toUpperCase(),
          quantity: qty,
          unitPrice: price,
          unitId: matchedUnit?.id || i.unitId,
          unitName: matchedUnit?.symbol || i.uom || 'Pcs',
          discountAmount: disc,
          taxPercent: taxRate,
          taxAmount: taxAmt,
          totalLineAmount: Math.round((sub + taxAmt) * 100) / 100,
          notes: i.specification || i.description,
        };
      });
      setLines(rfqLines);
    }
    showToast(`Auto-populated PO from RFQ ${rfqDetail.rfqCode || rfqId}`);
  }, [rfqId, rfqDetail, csMatrix, units]);

  const handleRequisitionChange = (reqId: string) => {
    lastLoadedSourceRef.current = '';
    setRequisitionId(reqId);
  };

  const handleRfqChange = (selectedRfqId: string) => {
    lastLoadedSourceRef.current = '';
    setRfqId(selectedRfqId);
  };

  // Line item manipulation
  const updateLine = (index: number, field: keyof FormLineItem, value: any) => {
    setLines((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };

      const qty = field === 'quantity' ? Math.max(0, Number(value) || 0) : item.quantity;
      const price = field === 'unitPrice' ? Math.max(0, Number(value) || 0) : item.unitPrice;
      const disc = field === 'discountAmount' ? Math.max(0, Number(value) || 0) : item.discountAmount;
      const taxRate = field === 'taxPercent' ? Math.max(0, Number(value) || 0) : item.taxPercent;

      item.quantity = qty;
      item.unitPrice = price;
      item.discountAmount = disc;
      item.taxPercent = taxRate;

      const sub = Math.max(0, qty * price - disc);
      item.taxAmount = Math.round(((sub * taxRate) / 100) * 100) / 100;
      item.totalLineAmount = Math.round((sub + item.taxAmount) * 100) / 100;

      updated[index] = item;
      return updated;
    });
  };

  const removeLine = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddProduct = (prod: any) => {
    const existingIndex = lines.findIndex((l) => l.productId === prod.id);
    if (existingIndex > -1) {
      updateLine(existingIndex, 'quantity', lines[existingIndex].quantity + 1);
      showToast(`Increased quantity for ${prod.name}`);
    } else {
      const price = Number(prod.purchasePrice || prod.price || 100);
      const qty = 1;
      const taxRate = 5;
      const taxAmount = Math.round(((qty * price * taxRate) / 100) * 100) / 100;
      const total = qty * price + taxAmount;

      const newLine: FormLineItem = {
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku || 'SKU',
        quantity: qty,
        unitPrice: price,
        unitId: prod.unitId,
        unitName: prod.unitName || 'Pcs',
        discountAmount: 0,
        taxPercent: taxRate,
        taxAmount: taxAmount,
        totalLineAmount: total,
      };

      setLines((prev) => [...prev, newLine]);
      showToast(`Added ${prod.name} to order lines`);
    }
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
      handleAddProduct(localMatch);
      setScanInput('');
      return;
    }
    try {
      const remoteProd = await triggerGetByBarcode(code).unwrap();
      if (remoteProd && remoteProd.id) {
        handleAddProduct(remoteProd);
        setScanInput('');
        return;
      }
      showToast(`No product found for barcode/SKU: ${code}`, 'error');
    } catch {
      showToast(`No product found for barcode/SKU: ${code}`, 'error');
    }
  };

  // Filtered Products for Dialog
  const filteredProducts = useMemo(() => {
    return products.filter((p: any) => {
      const matchesSearch =
        p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        (p.sku && p.sku.toLowerCase().includes(productSearch.toLowerCase()));
      const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [products, productSearch, categoryFilter]);

  // Calculations
  const subTotal = useMemo(() => {
    return lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  }, [lines]);

  const discountAmount = useMemo(() => {
    return lines.reduce((sum, l) => sum + l.discountAmount, 0);
  }, [lines]);

  const taxAmount = useMemo(() => {
    return lines.reduce((sum, l) => sum + l.taxAmount, 0);
  }, [lines]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subTotal - discountAmount + taxAmount + (Number(shippingCost) || 0));
  }, [subTotal, discountAmount, taxAmount, shippingCost]);

  // Submit Handler
  const handleSubmit = async (submitStatus: 'draft' | 'sent') => {
    if (isEditMode && !perms.canUpdate) {
      showToast('You do not have permission to update Purchase Orders.', 'error');
      return;
    }
    if (!isEditMode && !perms.canCreate) {
      showToast('You do not have permission to create Purchase Orders.', 'error');
      return;
    }
    if (!supplierId) {
      showToast('Please select a supplier', 'error');
      return;
    }
    if (lines.length === 0) {
      showToast('Please add at least one line item to the order', 'error');
      return;
    }

    const payload: CreatePurchaseOrderFullPayload = {
      supplierId,
      poNumber: poNumber || undefined,
      orderDate,
      expectedDeliveryDate: expectedDeliveryDate || undefined,
      requisitionId: requisitionId || undefined,
      rfqId: rfqId || undefined,
      csId: csId || undefined,
      subTotal,
      discountAmount,
      taxAmount,
      shippingCost: Number(shippingCost) || 0,
      totalAmount: grandTotal,
      status: submitStatus,
      notes,
      termsAndConditions,
      lines: lines.map((l) => ({
        productId: l.productId,
        productVariantId: l.productVariantId || undefined,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        unitId: l.unitId,
        discountAmount: l.discountAmount,
        taxAmount: l.taxAmount,
        taxPercent: l.taxPercent,
        totalLineAmount: l.totalLineAmount,
        notes: l.notes,
      })),
    };

    try {
      if (isEditMode && orderId) {
        await updateOrder({ id: orderId, ...payload }).unwrap();
        showToast('Purchase order updated successfully');
      } else {
        await createOrder(payload).unwrap();
        showToast(`Purchase order ${submitStatus === 'sent' ? 'created & sent' : 'saved as draft'} successfully`);
      }
      setTimeout(() => navigate('/purchasing/orders'), 1000);
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to save purchase order', 'error');
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl shadow-lg border text-xs font-medium animate-in fade-in slide-in-from-top-4 duration-200 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-1.5 hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/purchasing/orders')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditMode ? `Edit Purchase Order #${poNumber}` : 'Create Purchase Order'}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isEditMode
                ? 'Modify purchase order lines, supplier or delivery details'
                : 'Issue a formal procurement purchase order to a certified vendor'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {perms.canPrint && (
            <button
              type="button"
              onClick={() => setIsPrintPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Preview
            </button>
          )}
          {(isEditMode ? perms.canUpdate : perms.canCreate) && (
            <>
              <button
                type="button"
                onClick={() => handleSubmit('draft')}
                disabled={isCreating || isUpdating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSubmit('sent')}
                disabled={isCreating || isUpdating}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                {isCreating || isUpdating ? 'Saving...' : 'Submit & Send'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Order Details Card */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-blue-600" /> Order & Vendor Information
          </h2>
          {selectedSupplier && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {selectedSupplier.phone || 'No phone'} • {selectedSupplier.email || 'No email'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {/* Supplier Selection */}
          <div>
            <SearchableSelect
              label="Supplier / Vendor"
              required
              size="sm"
              placeholder="-- Choose Supplier --"
              value={supplierId}
              onChange={(val) => setSupplierId(val)}
              options={suppliers.map((s: any) => ({
                value: s.id,
                label: s.name,
                sublabel: s.code || 'SUP',
              }))}
            />
          </div>

          {/* Requisition Reference */}
          <div>
            <SearchableSelect
              label="Requisition Reference (PR)"
              size="sm"
              isClearable
              placeholder="-- Direct PO (No PR) --"
              value={requisitionId}
              onChange={(val) => handleRequisitionChange(val)}
              options={requisitions.map((r: any) => ({
                value: r.id,
                label: r.requisitionNo || r.prNumber || r.code,
                sublabel: r.departmentName || 'General',
              }))}
            />
          </div>

          {/* RFQ Reference */}
          <div>
            <SearchableSelect
              label="RFQ Reference"
              size="sm"
              isClearable
              placeholder="-- Optional RFQ --"
              value={rfqId}
              onChange={(val) => handleRfqChange(val)}
              options={rfqs.map((r: any) => ({
                value: r.id,
                label: r.rfqCode || r.rfqNumber || r.name || 'RFQ',
                sublabel: r.title || r.status,
              }))}
            />
          </div>

          {/* Receiving Warehouse */}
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

          {/* PO Number */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              PO Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              placeholder="e.g. PO-202611-001"
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Order Date */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Order Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Expected Delivery Date */}
          <div>
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Expected Delivery Date
            </label>
            <input
              type="date"
              value={expectedDeliveryDate}
              onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Line Items Card */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-emerald-600" />
            Line Items ({lines.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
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
            <div className="w-56">
              <SearchableSelect
                size="sm"
                placeholder="Quick add product..."
                value=""
                onChange={(val) => {
                  const prod = products.find((p: any) => p.id === val);
                  if (prod) handleAddProduct(prod);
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
              onClick={() => setIsProductDialogOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded-lg border border-emerald-200 dark:border-emerald-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Catalog
            </button>
          </div>
        </div>

        {/* Lines Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="px-2 py-1.5">Product & Variant</th>
                <th className="px-2 py-1.5 w-20 text-center">Qty</th>
                <th className="px-2 py-1.5 w-32 text-center">Unit</th>
                <th className="px-2 py-1.5 w-28 text-right">Unit Price (৳)</th>
                <th className="px-2 py-1.5 w-24 text-right">Disc (৳)</th>
                <th className="px-2 py-1.5 w-20 text-right">Tax (%)</th>
                <th className="px-2 py-1.5 w-28 text-right">Total (৳)</th>
                <th className="px-2 py-1.5 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    <Package className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-1.5" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300 text-xs">No items added to this purchase order</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Select a PR/RFQ above or use Quick Add / Catalog to add products.</p>
                  </td>
                </tr>
              ) : (
                lines.map((line, index) => (
                  <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                    {/* Product & Variant */}
                    <td className="px-2 py-1.5">
                      <div className="font-semibold text-slate-900 dark:text-white text-xs">
                        {line.productName}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mb-1">SKU: {line.sku}</div>
                      <div className="max-w-[220px]">
                        <ProductVariantSelect
                          productId={line.productId}
                          productName={line.productName}
                          variantId={line.productVariantId}
                          onSelect={(vId, vName, costPrice) => {
                            setLines((prev) => {
                              const next = [...prev];
                              const cur = { ...next[index], productVariantId: vId, variantName: vName };
                              if (costPrice && costPrice > 0) {
                                cur.unitPrice = costPrice;
                                const sub = Math.max(0, cur.quantity * costPrice - cur.discountAmount);
                                cur.taxAmount = Math.round(((sub * cur.taxPercent) / 100) * 100) / 100;
                                cur.totalLineAmount = Math.round((sub + cur.taxAmount) * 100) / 100;
                              }
                              next[index] = cur;
                              return next;
                            });
                          }}
                        />
                      </div>
                    </td>

                    {/* Quantity */}
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={line.quantity}
                        onChange={(e) => updateLine(index, 'quantity', e.target.value)}
                        className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-900 dark:text-white text-center focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                      />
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
                              unitName: opt?.label || 'Pcs',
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

                    {/* Unit Price */}
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitPrice}
                        onChange={(e) => updateLine(index, 'unitPrice', e.target.value)}
                        className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-900 dark:text-white text-right focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                      />
                    </td>

                    {/* Discount */}
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.discountAmount}
                        onChange={(e) => updateLine(index, 'discountAmount', e.target.value)}
                        className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-rose-600 text-right focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono"
                      />
                    </td>

                    {/* Tax % */}
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={line.taxPercent}
                        onChange={(e) => updateLine(index, 'taxPercent', e.target.value)}
                        className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-300 text-right focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                      />
                    </td>

                    {/* Total Line Amount */}
                    <td className="px-2 py-1.5 text-right font-bold text-slate-900 dark:text-white font-mono text-xs">
                      ৳{line.totalLineAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Delete Line */}
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary, Notes & Terms Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Notes & Terms */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-3.5 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Notes & Delivery Remarks
            </h2>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal instructions or delivery remarks..."
              className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-3.5 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Terms & Conditions
            </h2>
            <textarea
              rows={3}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              placeholder="Commercial terms, payment covenants, warranty clauses..."
              className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>
        </div>

        {/* Order Financial Summary Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs p-3.5 space-y-2.5 h-fit">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
            Financial Summary
          </h2>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Items Subtotal:</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">
                ৳{subTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Total Discount:</span>
              <span className="font-semibold text-rose-600 font-mono">
                -৳{discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Estimated Tax:</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">
                +৳{taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span>Shipping & Freight:</span>
              <div className="w-24">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-right font-mono font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                <span className="uppercase">Grand Total:</span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  ৳{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Selection Dialog Modal */}
      {isProductDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Select Product to Add
                </h3>
                <p className="text-xs text-slate-500">
                  Choose from master inventory catalog
                </p>
              </div>
              <button
                onClick={() => setIsProductDialogOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dialog Search & Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search product name or SKU..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300"
              >
                <option value="all">All Categories</option>
                {((categories as any)?.items || (Array.isArray(categories) ? categories : [])).map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Products List */}
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {filteredProducts.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No products matched your search.
                </div>
              ) : (
                filteredProducts.map((p: any) => {
                  const alreadySelected = lines.some((l) => l.productId === p.id);
                  return (
                    <div
                      key={p.id}
                      className="p-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs uppercase">
                          {p.name.substring(0, 2)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-xs">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            SKU: {p.sku || 'N/A'} • Unit: {p.unitName || 'Pcs'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-bold text-slate-900 dark:text-white text-xs">
                            ৳{(p.purchasePrice || p.price || 100).toLocaleString()}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Stock: {p.stockOnHand || p.currentStock || 10}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddProduct(p)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors ${
                            alreadySelected
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-200'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {alreadySelected ? 'Add More' : 'Select'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsProductDialogOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable PO Invoice Preview Modal */}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full p-8 sm:p-12 shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white space-y-6 my-8 print:m-0 print:p-0">
            {/* Modal Controls (Hidden in print) */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 print:hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Purchase Order Document Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  Print Purchase Order
                </button>
                <button
                  onClick={() => setIsPrintPreviewOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                    PO
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
                      ENTERPRISE ERP CORE
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Plot 42, Road 11, Block D, Banani, Dhaka-1213, Bangladesh
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Phone: +880 2 9881122 • VAT Reg: BIN-00192834-01
                </p>
              </div>
              <div className="text-right sm:min-w-[240px]">
                <span className="inline-block px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-2">
                  Purchase Order
                </span>
                <p className="text-2xl font-black text-slate-900 dark:text-white">{poNumber}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Date: {orderDate}</p>
              </div>
            </div>

            {/* Vendor & Delivery Addresses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Vendor / Supplier:
                </p>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{selectedSupplier?.name || 'Selected Vendor'}</p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">{selectedSupplier?.phone || 'Phone: N/A'}</p>
                <p className="text-slate-600 dark:text-slate-400">{selectedSupplier?.email || 'Email: N/A'}</p>
                <p className="text-slate-600 dark:text-slate-400 mt-1">{selectedSupplier?.address || 'Address: Dhaka, Bangladesh'}</p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Delivery Destination:
                </p>
                <p className="font-bold text-slate-900 dark:text-white text-sm">Central Logistics Depot</p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">Expected By: {expectedDeliveryDate}</p>
                <p className="text-slate-600 dark:text-slate-400">Bay 4, Supply Chain Receiving Terminal</p>
                <p className="text-slate-600 dark:text-slate-400 mt-1">Requisition: {requisitionId ? 'Linked PR' : 'Direct Order'}</p>
              </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Item Description</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    <th className="py-2.5 px-3 text-right">Discount</th>
                    <th className="py-2.5 px-3 text-right">Tax (%)</th>
                    <th className="py-2.5 px-3 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {lines.map((l, i) => (
                    <tr key={i}>
                      <td className="py-2.5 px-3 text-slate-400">{i + 1}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {l.productName} <span className="font-normal text-slate-400">({l.sku})</span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-medium text-slate-700 dark:text-slate-300">
                        {l.quantity} {l.unitName || 'Pcs'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        ৳{l.unitPrice.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-rose-600">
                        -৳{l.discountAmount.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {l.taxPercent}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold font-mono text-slate-900 dark:text-white">
                        ৳{l.totalLineAmount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary */}
            <div className="flex justify-end pt-2">
              <div className="w-64 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal:</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-white">৳{subTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span className="font-mono font-medium">-৳{discountAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Tax Amount:</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-white">+৳{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Shipping Cost:</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-white">+৳{Number(shippingCost).toFixed(2)}</span>
                </div>
                <div className="border-t-2 border-slate-300 dark:border-slate-700 my-1" />
                <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white">
                  <span>Grand Total:</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">৳{grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Terms and Signatures */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 space-y-4">
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-300">Terms & Conditions:</p>
                <p className="whitespace-pre-line text-slate-600 dark:text-slate-400 mt-1">{termsAndConditions}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 pt-16 mt-8 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="text-center">
                  <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
                  <p className="font-bold text-slate-900 dark:text-white">Authorized Procurement Officer</p>
                  <p className="text-slate-400">Enterprise ERP Corporation</p>
                </div>

                <div className="text-center">
                  <div className="border-b border-slate-400 w-3/4 mx-auto mb-2"></div>
                  <p className="font-bold text-slate-900 dark:text-white">Supplier Bid Acceptance</p>
                  <p className="text-slate-400">{selectedSupplier?.name || 'Authorized Vendor Signatory'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseOrderCreateEditView;
