import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Package,
  Layers,
  Building2,
  Calendar,
  FileSpreadsheet,
  RefreshCw,
  Truck,
  CreditCard,
  DollarSign,
} from 'lucide-react';
import {
  useGetSupplierQuotationByIdQuery,
  useCreateSupplierQuotationFullMutation,
  useUpdateSupplierQuotationFullMutation,
  useGetSuppliersQuery,
  useGetPurchaseRequisitionsDropdownQuery,
  useGetRfqsDropdownQuery,
  useGetRfqByIdQuery,
  type CreateSupplierQuotationLinePayload,
} from './purchasingApi';
import {
  useGetProductsDropdownQuery,
  useGetUnitsDropdownQuery,
} from '../product-management/productManagementApi';
import { useToast } from '../../context/ToastContext';
import { SearchableSelect, type SelectOption } from '../../components/ui/SearchableSelect';

interface FormItem {
  id?: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  taxAmount: number;
  discountRate: number;
  discountAmount: number;
  isDiscountFixedTk?: boolean;
  totalPrice: number;
  remarks?: string;
  unitId?: string;
  unitName: string;
}

export function SupplierQuotationCreateEditView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const initialRfqId = searchParams.get('rfqId') || '';
  const toast = useToast();
  const isEditing = Boolean(id);
  const [supplierSearch, setSupplierSearch] = useState('');

  // Queries
  const { data: quotationDetail, isLoading: isLoadingQuotation } = useGetSupplierQuotationByIdQuery(
    { id: id! },
    { skip: !isEditing }
  );

  const { data: suppliersData, isFetching: isFetchingSuppliers } = useGetSuppliersQuery({
    search: supplierSearch || undefined,
  });
  const suppliers = suppliersData || [];

  const { data: requisitionsDropdown } = useGetPurchaseRequisitionsDropdownQuery();
  const requisitions = requisitionsDropdown || [];

  const { data: rfqsDropdown } = useGetRfqsDropdownQuery();
  const rfqs = rfqsDropdown || [];

  const { data: productsData } = useGetProductsDropdownQuery();
  const products = productsData || [];

  const { data: unitsData } = useGetUnitsDropdownQuery();
  const units = unitsData || [];

  // Mutations
  const [createQuotation, { isLoading: isCreating }] = useCreateSupplierQuotationFullMutation();
  const [updateQuotation, { isLoading: isUpdating }] = useUpdateSupplierQuotationFullMutation();

  // Form State
  const [quotationNo, setQuotationNo] = useState('');
  const [rfqId, setRfqId] = useState(initialRfqId);
  const [supplierId, setSupplierId] = useState('');
  const [requisitionId, setRequisitionId] = useState('');

  const rfqOptions = useMemo<SelectOption[]>(
    () =>
      rfqs.map((r) => ({
        value: r.id,
        label: r.rfqCode,
        sublabel: `${r.office} • ${r.rfqType} (${r.itemsCount} Items)`,
      })),
    [rfqs]
  );

  const supplierOptions = useMemo<SelectOption[]>(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        sublabel: s.code || s.phone || undefined,
      })),
    [suppliers]
  );

  const requisitionOptions = useMemo<SelectOption[]>(
    () =>
      requisitions.map((r) => ({
        value: r.id,
        label: r.requisitionNo,
        sublabel: `${r.department} • Est: ৳${r.totalEstimated.toLocaleString()}`,
      })),
    [requisitions]
  );

  // Selected RFQ Detail query
  const { data: rfqDetail } = useGetRfqByIdQuery(rfqId, { skip: !rfqId });

  // Auto-populate line items from RFQ
  useEffect(() => {
    if (rfqDetail && rfqDetail.items && rfqDetail.items.length > 0 && !isEditing) {
      setItems(
        rfqDetail.items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          quantity: Number(i.quantity) || 1,
          unitPrice: 0,
          taxRate: 5,
          taxAmount: 0,
          discountRate: 0,
          discountAmount: 0,
          isDiscountFixedTk: false,
          totalPrice: 0,
          remarks: i.specification || '',
          unitId: '',
          unitName: i.uom || 'Pcs',
        }))
      );
      if (rfqDetail.requisitionId) {
        setRequisitionId(rfqDetail.requisitionId);
      }
    }
  }, [rfqDetail, isEditing]);
  const [quotationDate, setQuotationDate] = useState(new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState('');
  const [currency, setCurrency] = useState('BDT');
  const [paymentTerms, setPaymentTerms] = useState('Net 30 Days');
  const [deliveryTerms, setDeliveryTerms] = useState('FOB Factory Warehouse');
  const [deliveryLocation, setDeliveryLocation] = useState('Central Logistics Depot, Dhaka');
  const [leadTimeDays, setLeadTimeDays] = useState(7);

  // Additional Charges
  const [shippingCharges, setShippingCharges] = useState<number>(0);
  const [freightCharges, setFreightCharges] = useState<number>(0);
  const [vatAmount, setVatAmount] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number>(0);
  const [supplierNotes, setSupplierNotes] = useState('');

  // Line items
  const [items, setItems] = useState<FormItem[]>([
    {
      productId: '',
      productName: '',
      quantity: 1,
      unitPrice: 0,
      taxRate: 0,
      taxAmount: 0,
      discountRate: 0,
      discountAmount: 0,
      totalPrice: 0,
      remarks: '',
      unitId: '',
      unitName: 'Pcs',
    },
  ]);

  const generateQuotationNo = () => {
    const d = new Date();
    const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
    const rand = String(Math.floor(Math.random() * 900) + 100);
    setQuotationNo(`QT-${ym}-${rand}`);
  };

  useEffect(() => {
    if (!isEditing && !quotationNo) {
      generateQuotationNo();
    }
  }, [isEditing]);

  useEffect(() => {
    if (quotationDetail) {
      setQuotationNo(quotationDetail.quotationNo || '');
      setSupplierId(quotationDetail.supplierId || '');
      setRequisitionId(quotationDetail.requisitionId || '');
      setQuotationDate(
        quotationDetail.quotationDate
          ? new Date(quotationDetail.quotationDate).toISOString().split('T')[0]
          : ''
      );
      setValidUntil(
        quotationDetail.validUntil
          ? new Date(quotationDetail.validUntil).toISOString().split('T')[0]
          : ''
      );
      setCurrency(quotationDetail.currency || 'BDT');
      setPaymentTerms(quotationDetail.paymentTerms || '');
      setDeliveryTerms(quotationDetail.deliveryTerms || '');
      setDeliveryLocation(quotationDetail.deliveryLocation || '');
      setLeadTimeDays(quotationDetail.leadTimeDays || 7);
      setShippingCharges(Number(quotationDetail.shippingCharges) || 0);
      setFreightCharges(Number(quotationDetail.freightCharges) || 0);
      setVatAmount(Number(quotationDetail.vatAmount) || 0);
      setOtherCharges(Number(quotationDetail.otherCharges) || 0);
      setSupplierNotes(quotationDetail.supplierNotes || '');

      if (quotationDetail.items && quotationDetail.items.length > 0) {
        setItems(
          quotationDetail.items.map((i) => ({
            id: i.id,
            productId: i.productId,
            productName: i.productName,
            quantity: Number(i.quantity) || 1,
            unitPrice: Number(i.unitPrice) || 0,
            taxRate: Number(i.taxRate) || 0,
            taxAmount: Number(i.taxAmount) || 0,
            discountRate: Number(i.discountRate) || 0,
            discountAmount: Number(i.discountAmount) || 0,
            totalPrice: Number(i.totalPrice) || 0,
            remarks: i.remarks || '',
            unitId: i.unitId || '',
            unitName: i.unitName || 'Pcs',
          }))
        );
      }
    }
  }, [quotationDetail]);

  // Calculations
  const itemsSubtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0);
  }, [items]);

  const extraCharges = useMemo(() => {
    return (
      (Number(shippingCharges) || 0) +
      (Number(freightCharges) || 0) +
      (Number(vatAmount) || 0) +
      (Number(otherCharges) || 0)
    );
  }, [shippingCharges, freightCharges, vatAmount, otherCharges]);

  const grandTotal = itemsSubtotal + extraCharges;

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        productId: '',
        productName: '',
        quantity: 1,
        unitPrice: 0,
        taxRate: 0,
        taxAmount: 0,
        discountRate: 0,
        discountAmount: 0,
        totalPrice: 0,
        remarks: '',
        unitId: '',
        unitName: 'Pcs',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof FormItem, value: any) => {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[index], [field]: value };

      if (field === 'productId') {
        const prod = products.find((p) => p.id === value);
        if (prod) {
          item.productName = prod.name;
          if (prod.costPrice) item.unitPrice = Number(prod.costPrice);
          if (prod.unitId) item.unitId = prod.unitId;
        }
      }

      if (field === 'unitId') {
        const u = units.find((x) => x.id === value);
        if (u) item.unitName = u.name;
      }

      const qty = Number(item.quantity) || 0;
      const price = Number(item.unitPrice) || 0;
      const baseTotal = qty * price;

      if (field === 'taxRate' || field === 'quantity' || field === 'unitPrice') {
        const tRate = field === 'taxRate' ? Number(value || 0) : Number(item.taxRate || 0);
        item.taxRate = tRate;
        item.taxAmount = (baseTotal * tRate) / 100;
      }

      if (field === 'discountRate' || field === 'isDiscountFixedTk' || field === 'quantity' || field === 'unitPrice') {
        const isFixed = field === 'isDiscountFixedTk' ? Boolean(value) : Boolean(item.isDiscountFixedTk);
        item.isDiscountFixedTk = isFixed;
        const discVal = field === 'discountRate' ? Number(value || 0) : Number(item.discountRate || 0);
        item.discountRate = discVal;
        if (isFixed) {
          item.discountAmount = discVal;
        } else {
          item.discountAmount = (baseTotal * discVal) / 100;
        }
      }

      item.totalPrice = Math.max(0, baseTotal + (Number(item.taxAmount) || 0) - (Number(item.discountAmount) || 0));

      next[index] = item;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!quotationNo.trim()) {
      toast.warning('Please enter or generate a quotation number.');
      return;
    }
    if (!supplierId) {
      toast.warning('Please select a supplier.');
      return;
    }

    const validItems = items.filter((i) => i.productId && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      toast.warning('Please add at least one valid line item with product and quantity.');
      return;
    }

    const payload = {
      quotationNo: quotationNo.trim(),
      supplierId,
      rfqId: rfqId || undefined,
      requisitionId: requisitionId || undefined,
      quotationDate: quotationDate ? new Date(quotationDate).toISOString() : new Date().toISOString(),
      validUntil: validUntil ? new Date(validUntil).toISOString() : undefined,
      currency,
      paymentTerms,
      deliveryTerms,
      deliveryLocation,
      leadTimeDays: Number(leadTimeDays) || 7,
      subTotal: itemsSubtotal,
      shippingCharges: Number(shippingCharges) || 0,
      freightCharges: Number(freightCharges) || 0,
      vatAmount: Number(vatAmount) || 0,
      otherCharges: Number(otherCharges) || 0,
      totalAmount: grandTotal,
      supplierNotes,
      items: validItems.map((i) => ({
        productId: i.productId,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        taxRate: Number(i.taxRate) || 0,
        taxAmount: Number(i.taxAmount) || 0,
        discountRate: Number(i.discountRate) || 0,
        discountAmount: Number(i.discountAmount) || 0,
        isDiscountFixedTk: Boolean(i.isDiscountFixedTk),
        totalPrice: Number(i.totalPrice),
        remarks: i.remarks,
        unitId: i.unitId || undefined,
      })),
    };

    try {
      if (isEditing) {
        await updateQuotation({ id: id!, data: payload }).unwrap();
        toast.success('Supplier quotation updated successfully!');
      } else {
        await createQuotation(payload).unwrap();
        toast.success('Supplier quotation created successfully!');
      }
      navigate('/purchasing/quotations');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save supplier quotation');
    }
  };

  if (isLoadingQuotation) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm">Loading supplier quotation details...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/purchasing/quotations')}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isEditing ? 'Edit Supplier Quotation' : 'Log Supplier Quotation'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditing
                ? `Update quotation ${quotationNo} and pricing line items`
                : 'Capture vendor pricing proposals, delivery timeframes & commercial conditions'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/purchasing/quotations')}
            className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating || isUpdating}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs disabled:opacity-60"
          >
            {isCreating || isUpdating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isEditing ? 'Update Quotation' : 'Save Quotation'}
          </button>
        </div>
      </div>

      {/* Main Vendor & Requisition Details Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Building2 className="w-4 h-4 text-purple-600" /> Quotation & Vendor Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Quotation Number */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Quotation Number <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={quotationNo}
                onChange={(e) => setQuotationNo(e.target.value)}
                placeholder="QT-YYYYMM-###"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {!isEditing && (
                <button
                  type="button"
                  onClick={generateQuotationNo}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors shrink-0"
                >
                  Generate
                </button>
              )}
            </div>
          </div>

          {/* RFQ Selection (Searchable DB Dropdown) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Select RFQ Tender
            </label>
            <SearchableSelect
              size="sm"
              options={rfqOptions}
              value={rfqId}
              onChange={(val) => setRfqId(val)}
              placeholder="Direct Entry (No RFQ Link)"
              searchPlaceholder="Search RFQ code..."
              isClearable
            />
          </div>

          {/* Supplier (Searchable DB Dropdown) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Supplier / Vendor <span className="text-rose-500">*</span>
            </label>
            <SearchableSelect
              size="sm"
              options={supplierOptions}
              value={supplierId}
              onChange={(val) => setSupplierId(val)}
              onSearchChange={setSupplierSearch}
              isLoading={isFetchingSuppliers}
              placeholder="-- Choose Vendor --"
              searchPlaceholder="Search supplier in DB..."
            />
          </div>

          {/* Requisition Reference (Searchable DB Dropdown) */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Purchase Requisition (PR) Reference
            </label>
            <SearchableSelect
              size="sm"
              options={requisitionOptions}
              value={requisitionId}
              onChange={(val) => setRequisitionId(val)}
              placeholder="Direct Quotation (No PR Link)"
              searchPlaceholder="Search PR #..."
              isClearable
            />
          </div>

          {/* Quotation Date */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Quotation Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={quotationDate}
              onChange={(e) => setQuotationDate(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Valid Until */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Valid Until Date
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Currency */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Quotation Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="BDT">BDT (৳ - Bangladeshi Taka)</option>
              <option value="USD">USD ($ - US Dollar)</option>
              <option value="EUR">EUR (€ - Euro)</option>
            </select>
          </div>

          {/* Lead Time Days */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Lead Time (Delivery Days)
            </label>
            <input
              type="number"
              min="1"
              value={leadTimeDays}
              onChange={(e) => setLeadTimeDays(parseInt(e.target.value) || 1)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Payment Terms */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Payment Terms
            </label>
            <input
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="e.g. Net 30 Days, 50% Advance, COD"
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Delivery Terms */}
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Delivery Terms / Incoterms
            </label>
            <input
              type="text"
              value={deliveryTerms}
              onChange={(e) => setDeliveryTerms(e.target.value)}
              placeholder="e.g. FOB Factory, Ex-Warehouse, Door-to-Door"
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Delivery Location */}
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Delivery Location / Warehouse Destination
          </label>
          <input
            type="text"
            value={deliveryLocation}
            onChange={(e) => setDeliveryLocation(e.target.value)}
            placeholder="e.g. Central Logistics Depot, Plot 14, Tejgaon I/A, Dhaka"
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Quoted Line Items Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-purple-600" /> Quoted Item Pricing Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Enter unit bids, discounts, and applicable taxes per product item.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 min-w-[240px]">Product</th>
                <th className="py-3 px-3 w-24">Qty</th>
                <th className="py-3 px-3 w-32">Unit Price (৳)</th>
                <th className="py-3 px-3 w-28">Tax %</th>
                <th className="py-3 px-3 w-28">Disc %</th>
                <th className="py-3 px-4 w-36 text-right">Line Total (৳)</th>
                <th className="py-3 px-4 min-w-[160px]">Remarks</th>
                <th className="py-3 px-3 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item, index) => (
                <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <select
                      required
                      value={item.productId}
                      onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choose Product --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.sku ? `(${p.sku})` : ''}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-3 px-3">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none"
                    />
                  </td>

                  <td className="py-3 px-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none"
                    />
                  </td>

                  <td className="py-3 px-3">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={item.taxRate}
                      onChange={(e) => handleItemChange(index, 'taxRate', parseFloat(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </td>

                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step={item.isDiscountFixedTk ? '1' : '0.5'}
                        value={item.discountRate}
                        onChange={(e) => handleItemChange(index, 'discountRate', parseFloat(e.target.value) || 0)}
                        placeholder={item.isDiscountFixedTk ? 'Tk' : '%'}
                        className="w-20 px-2 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none"
                      />
                      <label className="flex items-center gap-1 text-[11px] font-bold text-slate-500 cursor-pointer whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={Boolean(item.isDiscountFixedTk)}
                          onChange={(e) => handleItemChange(index, 'isDiscountFixedTk', e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-blue-600 border-slate-300"
                        />
                        tk
                      </label>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                    ৳{(Number(item.totalPrice) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>

                  <td className="py-3 px-4">
                    <input
                      type="text"
                      value={item.remarks || ''}
                      onChange={(e) => handleItemChange(index, 'remarks', e.target.value)}
                      placeholder="Brand / Model / Spec..."
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                  </td>

                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      disabled={items.length <= 1}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Commercial Surcharges & Financial Summary Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Surcharges & Notes */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <Truck className="w-4 h-4 text-blue-600" /> Commercial Logistics & Tax Adjustments
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Shipping Charges (৳)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={shippingCharges}
                onChange={(e) => setShippingCharges(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Freight & Cargo (৳)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={freightCharges}
                onChange={(e) => setFreightCharges(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Header VAT / Tax (৳)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={vatAmount}
                onChange={(e) => setVatAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                Other Levies / Insurance (৳)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={otherCharges}
                onChange={(e) => setOtherCharges(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
              Supplier Notes & Commercial Conditions
            </label>
            <textarea
              value={supplierNotes}
              onChange={(e) => setSupplierNotes(e.target.value)}
              rows={2}
              placeholder="Warranty terms, validity extension conditions, payment guarantees..."
              className="w-full p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
        </div>

        {/* Reactive Financial Summary */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <DollarSign className="w-4 h-4 text-emerald-600" /> Quotation Bid Summary
            </h3>

            <div className="space-y-2.5 text-sm pt-2">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  ৳{itemsSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Shipping & Freight:</span>
                <span>৳{(Number(shippingCharges) + Number(freightCharges)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>VAT / Tax Surcharges:</span>
                <span>৳{(Number(vatAmount) + Number(otherCharges)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="border-t-2 border-slate-200 dark:border-slate-700 pt-3 flex justify-between items-center">
                <span className="font-bold text-slate-900 dark:text-white text-base uppercase">
                  Grand Total Bid:
                </span>
                <span className="font-black text-2xl text-emerald-600 dark:text-emerald-400">
                  ৳{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate('/purchasing/quotations')}
              className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs disabled:opacity-60"
            >
              {isCreating || isUpdating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isEditing ? 'Update Quotation' : 'Save Quotation Bid'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export default SupplierQuotationCreateEditView;

