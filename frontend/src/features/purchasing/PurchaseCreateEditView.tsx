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
  ChevronDown,
  ChevronUp,
  Barcode,
  X,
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
import { useGetWarehousesQuery, useGetStorageLocationsDropdownQuery } from '../organization/organizationApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery,
  useLazyGetProductByBarcodeQuery,
} from '../product-management/productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';
import { useModulePermission } from '../security/useModulePermission';

interface FormItemLine {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  sku: string;
  productVariantId?: string;
  variantName?: string;
  isSerialProduct?: boolean;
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
  isTaxInclusive?: boolean;
  totalTax: number;
  total: number;
  batchNumber: string;
  lotNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  isWarranty: boolean;
  warrantyMonths: number;
  warrantyStartDate: string;
  warrantyEndDate: string;
  serialNumbers: string[];
  serialDraft: string;
  storageLocationId?: string;
  storageLocation: string;
  remarks?: string;
}

function addMonthsToDate(dateStr: string, months: number): string {
  if (!dateStr || !months || months <= 0) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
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
  const [triggerBarcodeLookup] = useLazyGetProductByBarcodeQuery();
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

  // Form State: Items & Expandable Details
  const [items, setItems] = useState<FormItemLine[]>([]);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [barcodeQuery, setBarcodeQuery] = useState('');

  const { data: storageLocations = [] } = useGetStorageLocationsDropdownQuery(
    warehouseId ? { warehouseId } : undefined
  );

  // Form State: Summary
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [overallDiscountType, setOverallDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [overallDiscountValue, setOverallDiscountValue] = useState<number>(0);

  // Form State: Multi-Payment Splits (create mode only)
  const [paymentSplits, setPaymentSplits] = useState<
    Array<{ id: string; amount: number; paymentMethod: string; referenceNo: string; note: string }>
  >([{ id: 'pay-1', amount: 0, paymentMethod: 'Cash', referenceNo: '', note: '' }]);

  const paidAmount = useMemo(
    () => paymentSplits.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [paymentSplits]
  );

  const handleAddPaymentSplit = () => {
    setPaymentSplits((prev) => [
      ...prev,
      {
        id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        amount: 0,
        paymentMethod: 'Bank Transfer',
        referenceNo: '',
        note: '',
      },
    ]);
  };

  const handleUpdatePaymentSplit = (
    id: string,
    field: 'amount' | 'paymentMethod' | 'referenceNo' | 'note',
    value: string | number
  ) => {
    setPaymentSplits((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleRemovePaymentSplit = (id: string) => {
    setPaymentSplits((prev) => (prev.length > 1 ? prev.filter((p) => p.id !== id) : prev));
  };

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
    if (selectedGrn.shippingCost != null) setShippingCost(Number(selectedGrn.shippingCost) || 0);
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
            lotNumber: l.lotNumber || '',
            manufacturingDate: l.manufacturingDate ? String(l.manufacturingDate).split('T')[0] : '',
            expiryDate: l.expiryDate ? String(l.expiryDate).split('T')[0] : '',
            isWarranty: Boolean(l.isWarranty),
            warrantyMonths: Number(l.warrantyPeriodMonths) || 0,
            warrantyStartDate: l.warrantyStartDate ? String(l.warrantyStartDate).split('T')[0] : '',
            warrantyEndDate: l.warrantyEndDate ? String(l.warrantyEndDate).split('T')[0] : '',
            serialNumbers: Array.isArray(l.serialNumbers) ? l.serialNumbers : [],
            serialDraft: '',
            storageLocationId: l.storageLocationId || undefined,
            storageLocation: l.storageLocation || '',
            isSerialProduct: Boolean(l.isSerialProduct),
            variantName: l.variantName || '',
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
            lotNumber: '',
            manufacturingDate: '',
            expiryDate: '',
            isWarranty: false,
            warrantyMonths: 0,
            warrantyStartDate: '',
            warrantyEndDate: '',
            serialNumbers: [],
            serialDraft: '',
            storageLocation: '',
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
            lotNumber: (i as any).lotNumber || '',
            manufacturingDate: (i as any).manufacturingDate ? String((i as any).manufacturingDate).split('T')[0] : '',
            expiryDate: i.expiryDate ? i.expiryDate.split('T')[0] : '',
            isWarranty: Boolean(i.isWarranty),
            warrantyMonths: i.warrantyMonths || 0,
            warrantyStartDate: (i as any).warrantyStartDate ? String((i as any).warrantyStartDate).split('T')[0] : '',
            warrantyEndDate: (i as any).warrantyEndDate ? String((i as any).warrantyEndDate).split('T')[0] : '',
            serialNumbers: Array.isArray((i as any).serialNumbers) ? (i as any).serialNumbers : [],
            serialDraft: '',
            storageLocationId: (i as any).storageLocationId || undefined,
            storageLocation: (i as any).storageLocation || '',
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
    tVal: number,
    isTaxInclusive = false
  ) => {
    const base = Math.max(0, qty * cost);
    let totalDiscount = 0;
    if (dType === 'percentage') {
      totalDiscount = (base * dVal) / 100;
    } else {
      totalDiscount = dVal;
    }
    totalDiscount = Math.min(base, totalDiscount);

    const afterDiscount = Math.max(0, base - totalDiscount);
    let totalTax = 0;
    if (isTaxInclusive) {
      totalTax =
        tType === 'percentage'
          ? afterDiscount - afterDiscount / (1 + tVal / 100)
          : Math.min(afterDiscount, tVal);
    } else {
      totalTax = tType === 'percentage' ? (afterDiscount * tVal) / 100 : tVal;
    }

    const total = Math.max(0, isTaxInclusive ? afterDiscount : afterDiscount + totalTax);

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
      lotNumber: '',
      manufacturingDate: '',
      expiryDate: '',
      isWarranty: Boolean((prod as any)?.isWarranty),
      warrantyMonths: Number((prod as any)?.warrantyMonths) || 0,
      warrantyStartDate: (prod as any)?.isWarranty ? purchaseDate : '',
      warrantyEndDate:
        (prod as any)?.isWarranty && Number((prod as any)?.warrantyMonths) > 0
          ? addMonthsToDate(purchaseDate, Number((prod as any)?.warrantyMonths))
          : '',
      serialNumbers: [],
      serialDraft: '',
      storageLocation: '',
      isSerialProduct: Boolean((prod as any)?.isSerialProduct),
    };
    setItems([...items, newItem]);
  };

  const handleBarcodeScan = async () => {
    const code = barcodeQuery.trim();
    if (!code) return;
    try {
      const res = await triggerBarcodeLookup(code).unwrap();
      if (res?.id) {
        const existingIdx = items.findIndex((i) => i.productId === res.id);
        if (existingIdx >= 0) {
          handleUpdateItem(items[existingIdx].id, 'quantity', (items[existingIdx].quantity || 0) + 1);
        } else {
          handleAddItem(res.id);
        }
        setBarcodeQuery('');
      }
    } catch {
      setErrorMessage(`No product found for barcode "${code}".`);
    }
  };

  const addSerialToLine = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const val = item.serialDraft.trim();
        if (!val) return item;
        if (item.serialNumbers.some((s) => s.toLowerCase() === val.toLowerCase())) {
          setErrorMessage(`Duplicate serial number "${val}".`);
          return item;
        }
        return { ...item, serialNumbers: [...item.serialNumbers, val], serialDraft: '' };
      })
    );
  };

  const removeSerialFromLine = (id: string, serialIndex: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, serialNumbers: item.serialNumbers.filter((_, idx) => idx !== serialIndex) }
          : item
      )
    );
  };

  // Update item field
  const handleUpdateItem = (id: string, field: keyof FormItemLine, value: any) => {
    setItems(
      items.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, [field]: value };

        // If product changed, update name, sku, costPrice, warranty, serial flag
        if (field === 'productId') {
          const prod = products?.find((p) => p.id === value) as any;
          if (prod) {
            updated.productName = prod.name;
            updated.sku = prod.sku || '';
            updated.productCode = prod.code || '';
            updated.productVariantId = undefined;
            updated.variantName = '';
            if (prod.unitId) updated.unitId = prod.unitId;
            if (prod.costPrice) updated.unitCost = Number(prod.costPrice);
            updated.isSerialProduct = Boolean(prod.isSerialProduct);
            updated.isWarranty = Boolean(prod.isWarranty);
            updated.warrantyMonths = Number(prod.warrantyMonths) || 0;
            if (updated.isWarranty) {
              updated.warrantyStartDate = updated.warrantyStartDate || purchaseDate;
              updated.warrantyEndDate =
                updated.warrantyMonths > 0
                  ? addMonthsToDate(updated.warrantyStartDate, updated.warrantyMonths)
                  : '';
            }
          }
        }

        if (field === 'isWarranty' && value === true) {
          updated.warrantyStartDate = updated.warrantyStartDate || purchaseDate;
          if (updated.warrantyMonths > 0) {
            updated.warrantyEndDate = addMonthsToDate(updated.warrantyStartDate, updated.warrantyMonths);
          }
        }
        if (field === 'warrantyMonths' || field === 'warrantyStartDate') {
          if (updated.isWarranty && updated.warrantyMonths > 0 && (updated.warrantyStartDate || purchaseDate)) {
            updated.warrantyEndDate = addMonthsToDate(
              updated.warrantyStartDate || purchaseDate,
              Number(updated.warrantyMonths) || 0
            );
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
          updated.taxValue,
          Boolean(updated.isTaxInclusive)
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
    const lineDiscounts = items.reduce((sum, item) => sum + item.totalDiscount, 0);
    const afterLineDisc = Math.max(0, subTotal - lineDiscounts);
    const overallDiscount =
      overallDiscountType === 'percentage'
        ? (afterLineDisc * (Number(overallDiscountValue) || 0)) / 100
        : Math.min(afterLineDisc, Number(overallDiscountValue) || 0);
    const totalDiscount = lineDiscounts + overallDiscount;
    const totalTax = items.reduce((sum, item) => sum + item.totalTax, 0);
    const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const grandTotal = Math.max(0, subTotal - totalDiscount + totalTax + Number(shippingCost || 0));
    const due = Math.max(0, grandTotal - Number(paidAmount || 0));

    return {
      subTotal: Math.round(subTotal * 100) / 100,
      lineDiscounts: Math.round(lineDiscounts * 100) / 100,
      overallDiscount: Math.round(overallDiscount * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      totalQty,
      grandTotal: Math.round(grandTotal * 100) / 100,
      dueAmount: Math.round(due * 100) / 100,
    };
  }, [items, shippingCost, paidAmount, overallDiscountType, overallDiscountValue]);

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
      lotNumber: item.lotNumber || undefined,
      manufacturingDate: item.manufacturingDate || undefined,
      expiryDate: item.expiryDate || undefined,
      isWarranty: item.isWarranty,
      warrantyMonths: item.warrantyMonths,
      warrantyStartDate: item.isWarranty ? item.warrantyStartDate || purchaseDate : undefined,
      warrantyEndDate: item.isWarranty ? item.warrantyEndDate || undefined : undefined,
      serialNumbers: item.serialNumbers.length > 0 ? item.serialNumbers : undefined,
      storageLocationId: item.storageLocationId || undefined,
      storageLocation: item.storageLocation || undefined,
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
          payments: paymentSplits
            .filter((p) => Number(p.amount) > 0)
            .map((p) => ({
              amount: Number(p.amount),
              paymentMethod: p.paymentMethod,
              referenceNo: p.referenceNo || undefined,
              note: p.note || undefined,
              paymentDate: new Date().toISOString(),
            })),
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
    <div className="space-y-2.5">
      {/* Alerts */}
      {successMessage && (
        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl shadow-xs dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="text-xs font-medium">{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 px-3 py-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl shadow-xs dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span className="text-xs font-medium">{errorMessage}</span>
        </div>
      )}

      {/* Top Header - Compact GRN Style */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/purchasing/purchases')}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditMode ? `Edit Purchase Bill: ${invoiceNo}` : 'Purchase Bill / Invoice'}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isEditMode
                ? 'Update invoice lines, warehouse destination and pricing'
                : goodsReceivedNoteId
                ? 'Linked to GRN (3-Way Match & Payment tracking — stock already updated by GRN)'
                : 'Direct vendor purchase bill (auto-updates warehouse stock on save)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/purchasing/purchases')}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="purchase-form"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {isCreating || isUpdating
                ? 'Saving...'
                : isEditMode
                ? 'Update Purchase Bill'
                : goodsReceivedNoteId
                ? 'Save Purchase Bill'
                : 'Save Bill & Update Stock'}
            </span>
          </button>
        </div>
      </div>

      <form id="purchase-form" onSubmit={handleSubmit} className="space-y-2.5">
        {/* Section 1: Purchase Header & Logistics (Compact GRN Card) */}
        <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* GRN Reference */}
            <div>
              <SearchableSelect
                label="GRN Reference (3-Way Match)"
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
                label="Purchase Order (Optional)"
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
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Invoice / Bill No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="e.g. PUR-20261114-1029"
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Purchase Date */}
            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Bill Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Purchase Status */}
            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Status
              </label>
              <select
                value={purchaseStatus}
                onChange={(e) => setPurchaseStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="received">Received</option>
                <option value="pending">Pending</option>
                <option value="ordered">Ordered</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {/* Document URL / Notes compact */}
            <div>
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-0.5">
                Notes / Bill Attachment URL
              </label>
              <input
                type="text"
                placeholder="Notes or https://.../bill.pdf"
                value={notes || documentUrl}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.startsWith('http://') || v.startsWith('https://')) {
                    setDocumentUrl(v);
                  } else {
                    setNotes(v);
                  }
                }}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Purchase Line Items Table (Compact GRN Style + Barcode + Expandable Warranty/Variant/Serial/Bin) */}
        <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-emerald-600" />
              Purchase Line Items ({items.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
                <Barcode className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={barcodeQuery}
                  onChange={(e) => setBarcodeQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleBarcodeScan();
                    }
                  }}
                  placeholder="Scan barcode & Enter..."
                  className="w-36 bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => handleAddItem()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded-lg border border-emerald-200 dark:border-emerald-800 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-5 text-center">
              <Package className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">No items added yet</p>
              <button
                type="button"
                onClick={() => handleAddItem()}
                className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold shadow-xs hover:bg-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Product
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    <th className="px-2 py-2 w-60">Product *</th>
                    <th className="px-2 py-2 w-16 text-center">Qty *</th>
                    <th className="px-2 py-2 w-24 text-center">Unit</th>
                    <th className="px-2 py-2 w-24 text-right">Cost (৳) *</th>
                    <th className="px-2 py-2 w-28 text-right">Discount</th>
                    <th className="px-2 py-2 w-28 text-right">Tax (VAT)</th>
                    <th className="px-2 py-2 w-32">Batch / Expiry</th>
                    <th className="px-2 py-2 w-28 text-right">Total (৳)</th>
                    <th className="px-1.5 py-2 w-16 text-center">More</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {items.map((item) => {
                    const isExpanded = Boolean(expandedRows[item.id]);
                    return (
                      <React.Fragment key={item.id}>
                        <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          {/* Product select */}
                          <td className="px-2 py-1.5">
                            <SearchableSelect
                              size="sm"
                              placeholder="Select Product..."
                              value={item.productId}
                              onChange={(val) => handleUpdateItem(item.id, 'productId', val)}
                              options={(products || []).map((p) => ({
                                value: p.id,
                                label: p.name,
                                sublabel: p.sku || undefined,
                              }))}
                            />
                          </td>

                          {/* Quantity */}
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              required
                              value={item.quantity}
                              onChange={(e) => handleUpdateItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                              className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-bold text-slate-900 dark:text-white text-center"
                            />
                          </td>

                          {/* Unit */}
                          <td className="px-2 py-1.5">
                            <SearchableSelect
                              size="sm"
                              placeholder="Unit"
                              value={item.unitId || ''}
                              onChange={(val) => handleUpdateItem(item.id, 'unitId', val)}
                              options={(units || []).map((u) => ({
                                value: u.id,
                                label: u.name,
                              }))}
                            />
                          </td>

                          {/* Unit Cost */}
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              value={item.unitCost}
                              onChange={(e) => handleUpdateItem(item.id, 'unitCost', parseFloat(e.target.value) || 0)}
                              className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono font-medium text-slate-900 dark:text-white text-right"
                            />
                          </td>

                          {/* Discount (% or fixed) */}
                          <td className="px-2 py-1.5">
                            <div className="flex gap-1 justify-end">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.discountValue}
                                onChange={(e) => handleUpdateItem(item.id, 'discountValue', parseFloat(e.target.value) || 0)}
                                className="w-14 px-1 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs text-right font-mono"
                              />
                              <select
                                value={item.discountType}
                                onChange={(e) => handleUpdateItem(item.id, 'discountType', e.target.value)}
                                className="px-1 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[11px]"
                              >
                                <option value="percentage">%</option>
                                <option value="fixed">৳</option>
                              </select>
                            </div>
                          </td>

                          {/* Tax / VAT */}
                          <td className="px-2 py-1.5">
                            <div className="flex gap-1 justify-end">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.taxValue}
                                onChange={(e) => handleUpdateItem(item.id, 'taxValue', parseFloat(e.target.value) || 0)}
                                className="w-14 px-1 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs text-right font-mono"
                              />
                              <select
                                value={item.taxType}
                                onChange={(e) => handleUpdateItem(item.id, 'taxType', e.target.value)}
                                className="px-1 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[11px]"
                              >
                                <option value="percentage">%</option>
                                <option value="fixed">৳</option>
                              </select>
                            </div>
                          </td>

                          {/* Batch & Expiry */}
                          <td className="px-2 py-1.5">
                            <div className="flex gap-1">
                              <input
                                type="text"
                                placeholder="Batch #"
                                value={item.batchNumber}
                                onChange={(e) => handleUpdateItem(item.id, 'batchNumber', e.target.value)}
                                className="w-20 px-1.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-mono"
                              />
                              <input
                                type="date"
                                value={item.expiryDate}
                                onChange={(e) => handleUpdateItem(item.id, 'expiryDate', e.target.value)}
                                className="w-24 px-1 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px]"
                              />
                            </div>
                          </td>

                          {/* Line Total */}
                          <td className="px-2 py-1.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            ৳{item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>

                          {/* Expand More + Delete */}
                          <td className="px-1.5 py-1.5 text-center">
                            <div className="inline-flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => setExpandedRows((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                                className="p-1 text-slate-500 hover:text-blue-600 rounded"
                                title="Variant, Warranty, Lot, Bin & Serials"
                              >
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                                title="Remove item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expandable Compact Details: Variant, Lot, Mfg Date, Bin/Location, Warranty, Serials */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 dark:bg-slate-800/40">
                            <td colSpan={9} className="p-2.5 border-t border-slate-200 dark:border-slate-700">
                              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                                <div>
                                  <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                    Variant
                                  </label>
                                  <ProductVariantSelect
                                    productId={item.productId}
                                    productName={item.productName}
                                    variantId={item.productVariantId}
                                    onSelect={(vId, vName, vCost) => {
                                      setItems((prev) =>
                                        prev.map((row) => {
                                          if (row.id !== item.id) return row;
                                          const newCost = vCost && vCost > 0 ? vCost : row.unitCost;
                                          const calc = recalculateLine(
                                            row.quantity,
                                            newCost,
                                            row.discountType,
                                            row.discountValue,
                                            row.taxType,
                                            row.taxValue
                                          );
                                          return {
                                            ...row,
                                            productVariantId: vId || undefined,
                                            variantName: vName,
                                            unitCost: newCost,
                                            ...calc,
                                          };
                                        })
                                      );
                                    }}
                                  />
                                </div>

                                <div>
                                  <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                    Lot Number
                                  </label>
                                  <input
                                    type="text"
                                    value={item.lotNumber}
                                    onChange={(e) => handleUpdateItem(item.id, 'lotNumber', e.target.value)}
                                    placeholder="LOT-01"
                                    className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono"
                                  />
                                </div>

                                <div>
                                  <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                    Mfg Date
                                  </label>
                                  <input
                                    type="date"
                                    value={item.manufacturingDate}
                                    onChange={(e) => handleUpdateItem(item.id, 'manufacturingDate', e.target.value)}
                                    className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs"
                                  />
                                </div>

                                <div>
                                  <SearchableSelect
                                    label="Bin / Storage Location"
                                    size="sm"
                                    isClearable
                                    placeholder="Select Bin..."
                                    value={item.storageLocationId || ''}
                                    onChange={(val, opt) => {
                                      setItems((prev) =>
                                        prev.map((row) =>
                                          row.id === item.id
                                            ? {
                                                ...row,
                                                storageLocationId: val || undefined,
                                                storageLocation: opt ? `${opt.sublabel ? `${opt.sublabel} - ` : ''}${opt.label}` : '',
                                              }
                                            : row
                                        )
                                      );
                                    }}
                                    options={storageLocations.map((sl) => ({
                                      value: sl.id,
                                      label: sl.name,
                                      sublabel: sl.code,
                                    }))}
                                  />
                                </div>

                                <div className="col-span-2 flex flex-wrap items-end gap-2">
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer pb-1">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(item.isTaxInclusive)}
                                      onChange={(e) => handleUpdateItem(item.id, 'isTaxInclusive', e.target.checked)}
                                      className="rounded border-slate-300"
                                    />
                                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                      Tax Incl.
                                    </span>
                                  </label>

                                  <label className="inline-flex items-center gap-1.5 cursor-pointer pb-1">
                                    <input
                                      type="checkbox"
                                      checked={item.isWarranty}
                                      onChange={(e) => handleUpdateItem(item.id, 'isWarranty', e.target.checked)}
                                      className="rounded border-slate-300"
                                    />
                                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-emerald-600" /> Warranty
                                    </span>
                                  </label>
                                  {item.isWarranty && (
                                    <>
                                      <div className="w-16">
                                        <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                          Months
                                        </label>
                                        <input
                                          type="number"
                                          min="0"
                                          value={item.warrantyMonths}
                                          onChange={(e) => handleUpdateItem(item.id, 'warrantyMonths', parseInt(e.target.value) || 0)}
                                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono"
                                        />
                                      </div>
                                      <div className="w-28">
                                        <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                          Start Date
                                        </label>
                                        <input
                                          type="date"
                                          value={item.warrantyStartDate}
                                          onChange={(e) => handleUpdateItem(item.id, 'warrantyStartDate', e.target.value)}
                                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-[11px]"
                                        />
                                      </div>
                                      <div className="w-28">
                                        <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                                          End Date
                                        </label>
                                        <input
                                          type="date"
                                          value={item.warrantyEndDate}
                                          onChange={(e) => handleUpdateItem(item.id, 'warrantyEndDate', e.target.value)}
                                          className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-[11px]"
                                        />
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Serial Numbers */}
                              {(item.isSerialProduct || item.serialNumbers.length > 0 || !goodsReceivedNoteId) && (
                                <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10px] font-semibold text-slate-500 uppercase">Serials ({item.serialNumbers.length}):</span>
                                  {item.serialNumbers.map((sn, sIdx) => (
                                    <span
                                      key={sn}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded text-[11px] font-mono"
                                    >
                                      {sn}
                                      <button
                                        type="button"
                                        onClick={() => removeSerialFromLine(item.id, sIdx)}
                                        className="hover:text-rose-600"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </span>
                                  ))}
                                  <div className="inline-flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={item.serialDraft}
                                      onChange={(e) => handleUpdateItem(item.id, 'serialDraft', e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          addSerialToLine(item.id);
                                        }
                                      }}
                                      placeholder="Add serial & Enter..."
                                      className="w-36 px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-mono"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => addSerialToLine(item.id)}
                                      className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded text-[11px] font-semibold"
                                    >
                                      + Add
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Section 3 & 4: Summary & Payment (Compact GRN Style) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* Left: Multi-Payment Settlement (create mode only) */}
          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                {isEditMode ? 'Payment Overview' : `Multi-Payment Settlement (${paymentSplits.length})`}
              </h2>
              {!isEditMode && (
                <div className="flex items-center gap-1.5">
                  {totals.grandTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentSplits((prev) =>
                          prev.map((p, idx) =>
                            idx === 0 ? { ...p, amount: totals.grandTotal } : { ...p, amount: 0 }
                          )
                        );
                      }}
                      className="px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 rounded border border-blue-200 dark:border-blue-800"
                    >
                      Pay Full
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddPaymentSplit}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded border border-emerald-200 dark:border-emerald-800"
                  >
                    <Plus className="w-3 h-3" /> Add Split
                  </button>
                </div>
              )}
            </div>

            {isEditMode ? (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg text-xs space-y-1.5">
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
              </div>
            ) : (
              <div className="space-y-1.5">
                {paymentSplits.map((split) => (
                  <div key={split.id} className="grid grid-cols-12 gap-1.5 items-center">
                    <div className="col-span-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={split.amount}
                        onChange={(e) =>
                          handleUpdatePaymentSplit(split.id, 'amount', parseFloat(e.target.value) || 0)
                        }
                        placeholder="Amount"
                        className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono font-semibold text-slate-900 dark:text-white text-right"
                      />
                    </div>
                    <div className="col-span-3">
                      <select
                        value={split.paymentMethod}
                        onChange={(e) => handleUpdatePaymentSplit(split.id, 'paymentMethod', e.target.value)}
                        className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-white"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cheque">Cheque</option>
                        <option value="bKash / Nagad">bKash / Nagad</option>
                        <option value="Corporate Card">Card</option>
                      </select>
                    </div>
                    <div className="col-span-3">
                      <input
                        type="text"
                        placeholder="Ref / Trx #"
                        value={split.referenceNo}
                        onChange={(e) => handleUpdatePaymentSplit(split.id, 'referenceNo', e.target.value)}
                        className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        placeholder="Note"
                        value={split.note}
                        onChange={(e) => handleUpdatePaymentSplit(split.id, 'note', e.target.value)}
                        className="w-full px-1.5 py-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemovePaymentSplit(split.id)}
                        disabled={paymentSplits.length <= 1}
                        className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                        title="Remove payment split"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span className="text-slate-500">
                    Total Paid: <span className="font-mono font-bold text-emerald-600">৳{paidAmount.toLocaleString()}</span>
                  </span>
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
          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              Invoice Calculation Summary
            </h2>

            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between py-0.5">
                <span>Items Subtotal ({totals.totalQty} items):</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  ৳{totals.subTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-between py-0.5">
                <span>Item Discounts:</span>
                <span className="font-mono font-medium text-rose-600 dark:text-rose-400">
                  -৳{totals.lineDiscounts.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex items-center justify-between py-0.5">
                <span>Overall Bill Discount:</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={overallDiscountValue}
                    onChange={(e) => setOverallDiscountValue(parseFloat(e.target.value) || 0)}
                    className="w-20 px-2 py-0.5 text-xs font-mono text-right bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  />
                  <select
                    value={overallDiscountType}
                    onChange={(e) => setOverallDiscountType(e.target.value as 'percentage' | 'fixed')}
                    className="px-1.5 py-0.5 text-[11px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded"
                  >
                    <option value="percentage">%</option>
                    <option value="fixed">৳</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between py-0.5">
                <span>Total Tax (VAT):</span>
                <span className="font-mono font-medium text-slate-500 dark:text-slate-400">
                  +৳{totals.totalTax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex items-center justify-between py-0.5 border-t border-slate-100 dark:border-slate-800 pt-1">
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-slate-400" />
                  Shipping Cost:
                </span>
                <div className="w-28">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={shippingCost}
                    onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1 text-xs font-mono text-right bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center py-1.5 border-t border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white">
                <span className="uppercase">Grand Total:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 text-base font-mono">
                  ৳{totals.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {!isEditMode && (
                <div className="flex justify-between items-center text-[11px] border-t border-slate-100 dark:border-slate-800 pt-1">
                  <span className="text-emerald-600 font-semibold">
                    Paid: <span className="font-mono">৳{Number(paidAmount || 0).toLocaleString()}</span>
                  </span>
                  <span className="text-rose-600 font-bold">
                    Balance Due: <span className="font-mono">৳{totals.dueAmount.toLocaleString()}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default PurchaseCreateEditView;
