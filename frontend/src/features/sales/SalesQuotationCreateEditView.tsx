import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Building2,
  Calendar,
  FileSpreadsheet,
  Truck,
  CreditCard,
  Loader2,
  Layers,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  useGetQuotationByIdQuery,
  useCreateQuotationMutation,
  useUpdateQuotationMutation,
} from './salesApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import {
  useGetProductsDropdownQuery,
  useGetProductsEnhancedQuery,
  useGetUnitsDropdownQuery,
} from '../product-management/productManagementApi';
import { SearchableSelect, type SelectOption } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';
import { getCompatibleUnitOptions } from '../../utils/unitConversion';
import { useToast } from '../../context/ToastContext';

interface QuoteLineItem {
  id: string;
  productId: string;
  productName: string;
  productVariantId?: string;
  variantName?: string;
  variantStock?: number;
  unitId?: string;
  unitName: string;
  quantity: number;
  unitPrice: number;
  discountRate: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalPrice: number;
  remarks?: string;
}

export interface SalesQuotationCreateEditViewProps {
  quotationId?: string | null;
  isModal?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
}

export function SalesQuotationCreateEditView({
  quotationId,
  isModal = false,
  onClose,
  onSuccess,
}: SalesQuotationCreateEditViewProps = {}) {
  const navigate = useNavigate();
  const { id: paramId } = useParams<{ id?: string }>();
  const id = quotationId !== undefined ? quotationId || undefined : paramId;
  const isEditing = Boolean(id);
  const toast = useToast();

  const { data: quotationDetail, isLoading: loadingExisting } = useGetQuotationByIdQuery(id || '', {
    skip: !isEditing,
  });
  const { data: customers = [] } = useGetCustomersQuery();
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: products = [] } = useGetProductsDropdownQuery();
  const { data: productsPage } = useGetProductsEnhancedQuery({ limit: 500 });
  const { data: units = [] } = useGetUnitsDropdownQuery();

  const stockByProductId = useMemo(() => {
    const map: Record<string, number> = {};
    const list = Array.isArray(productsPage?.data) ? productsPage.data : [];
    list.forEach((p: any) => {
      map[p.id] = Number(p.currentStock ?? p.quantity ?? 0);
    });
    return map;
  }, [productsPage]);

  const [createQuotation, { isLoading: isCreating }] = useCreateQuotationMutation();
  const [updateQuotation, { isLoading: isUpdating }] = useUpdateQuotationMutation();

  const [quotationNumber, setQuotationNumber] = useState(
    () => `QT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [branchId, setBranchId] = useState('');
  const [branchName, setBranchName] = useState('');
  const [quotationDate, setQuotationDate] = useState(new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
  );
  const [referenceNo, setReferenceNo] = useState('');
  const [salesPerson, setSalesPerson] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Net 30 Days');
  const [deliveryTerms, setDeliveryTerms] = useState('Ex-Warehouse');
  const [deliveryDays, setDeliveryDays] = useState(3);
  const [currency, setCurrency] = useState('BDT');
  const [status, setStatus] = useState('Draft');
  const [shippingCost, setShippingCost] = useState(0);
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Prices are valid until the expiration date mentioned above.\n2. Goods once sold will be governed by standard warranty terms.'
  );
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<QuoteLineItem[]>([]);

  useEffect(() => {
    if (!isEditing && branches.length > 0 && !branchId) {
      setBranchId(branches[0].id);
      setBranchName(branches[0].name);
    }
  }, [isEditing, branches, branchId]);

  useEffect(() => {
    if (isEditing && quotationDetail?.quotation) {
      const q = quotationDetail.quotation;
      setQuotationNumber(q.quotationNumber || '');
      setCustomerId(q.customerId || '');
      setCustomerName(q.customerName || '');
      setBranchId(q.branchId || '');
      setBranchName(q.branchName || '');
      setQuotationDate(q.quotationDate || new Date().toISOString().split('T')[0]);
      setValidUntil(q.validUntil || new Date().toISOString().split('T')[0]);
      setReferenceNo(q.referenceNo || '');
      setSalesPerson(q.salesPerson || '');
      setPaymentTerms(q.paymentTerms || 'Net 30 Days');
      setDeliveryTerms(q.deliveryTerms || 'Ex-Warehouse');
      setDeliveryDays(Number(q.deliveryDays || 0));
      setCurrency(q.currency || 'BDT');
      setStatus(q.status || 'Draft');
      setShippingCost(Number(q.shippingCost || 0));
      setTermsAndConditions(q.termsAndConditions || '');
      setNotes(q.notes || '');
      setItems(
        (quotationDetail.items || []).map((it: any) => ({
          id: it.id || `qi-${Math.random()}`,
          productId: it.productId || '',
          productName: it.productName || '',
          productVariantId: it.productVariantId || undefined,
          variantName: it.variantName || undefined,
          unitId: it.unitId || undefined,
          unitName: it.unitName || 'Pcs',
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          discountRate: Number(it.discountRate) || 0,
          discountAmount: Number(it.discountAmount) || 0,
          taxRate: Number(it.taxRate) || 0,
          taxAmount: Number(it.taxAmount) || 0,
          totalPrice: Number(it.totalPrice) || 0,
          remarks: it.remarks || '',
        }))
      );
    }
  }, [isEditing, quotationDetail]);

  const customerOptions = useMemo<SelectOption[]>(
    () =>
      customers.map((c: any) => ({
        value: c.id,
        label: c.name,
        sublabel: c.phone || c.code || undefined,
      })),
    [customers]
  );

  const branchOptions = useMemo<SelectOption[]>(
    () => branches.map((b: any) => ({ value: b.id, label: b.name })),
    [branches]
  );

  const productOptions = useMemo<SelectOption[]>(
    () =>
      products.map((p: any) => ({
        value: p.id,
        label: p.name,
        sublabel: p.sku || undefined,
      })),
    [products]
  );

  const productById = useMemo(() => {
    const map: Record<string, any> = {};
    products.forEach((p: any) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  const recalcRow = (row: QuoteLineItem): QuoteLineItem => {
    const base = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
    const discAmt = row.discountRate > 0 ? (base * row.discountRate) / 100 : Number(row.discountAmount) || 0;
    const afterDisc = Math.max(0, base - discAmt);
    const taxAmt = (afterDisc * (Number(row.taxRate) || 0)) / 100;
    return {
      ...row,
      discountAmount: Number(discAmt.toFixed(2)),
      taxAmount: Number(taxAmt.toFixed(2)),
      totalPrice: Number((afterDisc + taxAmt).toFixed(2)),
    };
  };

  const handleAddRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.random()}`,
        productId: '',
        productName: '',
        unitId: units[0]?.id || '',
        unitName: units[0]?.name || 'Pcs',
        quantity: 1,
        unitPrice: 0,
        discountRate: 0,
        discountAmount: 0,
        taxRate: 0,
        taxAmount: 0,
        totalPrice: 0,
        remarks: '',
      },
    ]);
  };

  const updateRow = (rowId: string, patch: Partial<QuoteLineItem>) => {
    setItems((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const next = { ...row, ...patch };
        if (patch.productId !== undefined) {
          const prod = products.find((p: any) => p.id === patch.productId) as any;
          if (prod) {
            next.productName = prod.name || '';
            next.unitPrice = Number(prod.salePrice || prod.price || prod.costPrice || 0);
            next.taxRate = Number(prod.taxRate ?? 0);
            if (prod.unitId) {
              next.unitId = prod.unitId;
              const u = units.find((x: any) => x.id === prod.unitId) as any;
              next.unitName = u ? u.name : (prod.unitSymbol || next.unitName);
            }
          }
        }
        if (patch.unitId !== undefined) {
          const u = units.find((x: any) => x.id === patch.unitId) as any;
          if (u) next.unitName = u.name;
        }
        return recalcRow(next);
      })
    );
  };

  const subTotal = useMemo(
    () => items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0),
    [items]
  );
  const totalDiscount = useMemo(
    () => items.reduce((s, i) => s + (Number(i.discountAmount) || 0), 0),
    [items]
  );
  const totalTax = useMemo(
    () => items.reduce((s, i) => s + (Number(i.taxAmount) || 0), 0),
    [items]
  );
  const grandTotal = Math.max(0, subTotal - totalDiscount + totalTax + (Number(shippingCost) || 0));

  const handleSave = async () => {
    if (!customerName.trim() && !customerId) {
      toast.error('Please select or enter a customer.');
      return;
    }
    if (items.length === 0 || items.some((i) => !i.productId || i.quantity <= 0)) {
      toast.error('Please add at least one valid product item.');
      return;
    }

    const lowStockRows = items.filter((i) => {
      const avail = i.variantStock ?? stockByProductId[i.productId] ?? 0;
      return avail <= 0 || i.quantity > avail;
    });
    if (lowStockRows.length > 0) {
      toast.warning(`Stock warning: ${lowStockRows.map((r) => r.productName || 'Item').join(', ')} has insufficient/zero stock.`);
    }

    const resolvedCustomerName =
      customerName || (customers.find((c: any) => c.id === customerId) as any)?.name || 'Customer';

    const payload = {
      quotationNumber,
      customerId: customerId || null,
      customerName: resolvedCustomerName,
      branchId: branchId || null,
      branchName: branchName || null,
      quotationDate,
      validUntil,
      referenceNo: referenceNo || null,
      salesPerson: salesPerson || null,
      paymentTerms,
      deliveryTerms,
      deliveryDays: Number(deliveryDays) || 0,
      currency,
      subTotal,
      totalDiscount,
      totalTax,
      shippingCost: Number(shippingCost) || 0,
      totalAmount: grandTotal,
      status,
      termsAndConditions,
      notes,
      items: items.map((it) => ({
        productId: it.productId || null,
        productName: it.productName,
        productVariantId: it.productVariantId || null,
        variantName: it.variantName || null,
        unitId: it.unitId || null,
        unitName: it.unitName,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        discountRate: Number(it.discountRate) || 0,
        discountAmount: Number(it.discountAmount) || 0,
        taxRate: Number(it.taxRate) || 0,
        taxAmount: Number(it.taxAmount) || 0,
        totalPrice: Number(it.totalPrice) || 0,
        remarks: it.remarks || null,
      })),
    };

    try {
      if (isEditing && id) {
        await updateQuotation({ id, body: payload }).unwrap();
        toast.success('Sales quotation updated successfully.');
        if (onSuccess) onSuccess();
        else navigate(`/quotations/${id}`);
      } else {
        const res = await createQuotation(payload).unwrap();
        toast.success('Sales quotation created successfully.');
        if (onSuccess) onSuccess();
        else if (res?.data) navigate(`/quotations/${res.data}`);
        else navigate('/quotations');
      }
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save sales quotation.');
    }
  };

  if (isEditing && loadingExisting) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          {!isModal && (
            <button
              type="button"
              onClick={() => navigate('/quotations')}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              {isEditing ? `Edit Sales Quotation (${quotationNumber})` : 'Create Sales Quotation'}
            </h1>
            <p className="text-xs text-slate-500">
              Full database-backed customer quotation with product variants, tax, discount & terms
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (isModal && onClose ? onClose() : navigate('/quotations'))}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isCreating || isUpdating}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs"
          >
            <Save className="w-4 h-4" />
            {isEditing ? 'Update Quotation' : 'Save Quotation'}
          </button>
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Header Fields Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs shadow-xs">
        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Quotation Number *
          </label>
          <input
            type="text"
            value={quotationNumber}
            onChange={(e) => setQuotationNumber(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
          />
        </div>

        <SearchableSelect
          label="Customer *"
          size="sm"
          placeholder="Select Customer..."
          value={customerId}
          onChange={(v) => {
            setCustomerId(v || '');
            const c = customers.find((x: any) => x.id === v) as any;
            if (c) setCustomerName(c.name);
          }}
          options={customerOptions}
        />

        <SearchableSelect
          label="Branch / Office"
          size="sm"
          isClearable
          placeholder="Select Branch..."
          value={branchId}
          onChange={(v) => {
            setBranchId(v || '');
            const b = branches.find((x: any) => x.id === v) as any;
            setBranchName(b?.name || '');
          }}
          options={branchOptions}
        />

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-blue-500" /> Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="ConvertedToSO">ConvertedToSO</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-blue-500" /> Quotation Date *
          </label>
          <input
            type="date"
            value={quotationDate}
            onChange={(e) => setQuotationDate(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-amber-500" /> Valid Until *
          </label>
          <input
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Sales Person
          </label>
          <input
            type="text"
            placeholder="Assigned sales rep..."
            value={salesPerson}
            onChange={(e) => setSalesPerson(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Reference / Inquiry #
          </label>
          <input
            type="text"
            placeholder="Optional inquiry ref..."
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5 text-emerald-500" /> Payment Terms
          </label>
          <input
            type="text"
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-indigo-500" /> Delivery Terms
          </label>
          <input
            type="text"
            value={deliveryTerms}
            onChange={(e) => setDeliveryTerms(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Delivery Lead Days
          </label>
          <input
            type="number"
            min="0"
            value={deliveryDays}
            onChange={(e) => setDeliveryDays(parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-slate-500" /> Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="BDT">BDT (৳)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
          </select>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Quoted Product Line Items ({items.length})
          </h2>
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Product Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[960px]">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5 w-10">#</th>
                <th className="px-3 py-2.5 w-60">Product *</th>
                <th className="px-3 py-2.5 w-44">Variant</th>
                <th className="px-3 py-2.5 w-32">Unit</th>
                <th className="px-3 py-2.5 w-20 text-right">Qty</th>
                <th className="px-3 py-2.5 w-28 text-right">Unit Price</th>
                <th className="px-3 py-2.5 w-24 text-right">Disc %</th>
                <th className="px-3 py-2.5 w-24 text-right">Tax %</th>
                <th className="px-3 py-2.5 w-28 text-right">Line Total</th>
                <th className="px-3 py-2.5 w-12 text-center">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No items added yet. Click &quot;Add Product Row&quot; to begin building the quotation.
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="px-3 py-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="px-3 py-2">
                      <SearchableSelect
                        size="sm"
                        placeholder="Select Product..."
                        value={row.productId}
                        onChange={(v) => updateRow(row.id, { productId: v || '', productVariantId: undefined, variantStock: undefined })}
                        options={productOptions}
                      />
                      {row.productId && (() => {
                        const avail = row.variantStock ?? stockByProductId[row.productId] ?? 0;
                        if (avail <= 0) {
                          return (
                            <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              <AlertTriangle className="w-3 h-3 shrink-0" /> Out of stock (0)
                            </div>
                          );
                        }
                        if (row.quantity > avail) {
                          return (
                            <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="w-3 h-3 shrink-0" /> Low stock ({avail} avail.)
                            </div>
                          );
                        }
                        return (
                          <div className="mt-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            Stock: {avail}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-2">
                      <ProductVariantSelect
                        productId={row.productId}
                        productName={row.productName}
                        variantId={row.productVariantId}
                        onSelect={(vid, vname, _cost, vstock) =>
                          updateRow(row.id, {
                            productVariantId: vid || undefined,
                            variantName: vname || undefined,
                            variantStock: vstock,
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <SearchableSelect
                        size="sm"
                        placeholder="Unit"
                        value={row.unitId || ''}
                        onChange={(v) => updateRow(row.id, { unitId: v || '' })}
                        options={getCompatibleUnitOptions(units, productById[row.productId]?.unitId, row.unitId)}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) => updateRow(row.id, { quantity: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-right font-mono"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        value={row.unitPrice}
                        onChange={(e) => updateRow(row.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-right font-mono"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={row.discountRate}
                        onChange={(e) => updateRow(row.id, { discountRate: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-right font-mono"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={row.taxRate}
                        onChange={(e) => updateRow(row.id, { taxRate: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-right font-mono"
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {row.totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.id !== row.id))}
                        className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded"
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

      {/* Terms + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs shadow-xs">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Terms &amp; Conditions
            </label>
            <textarea
              rows={3}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Internal Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal remarks..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
            Quotation Summary ({currency})
          </h3>
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal:</span>
            <span className="font-mono font-semibold">{subTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Total Discount:</span>
            <span className="font-mono text-rose-600">-{totalDiscount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Total Tax:</span>
            <span className="font-mono text-emerald-600">+{totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Shipping / Delivery:</span>
            <input
              type="number"
              min="0"
              value={shippingCost}
              onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
              className="w-28 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-between text-sm font-bold border-t border-slate-200 dark:border-slate-800 pt-2.5">
            <span>Grand Total:</span>
            <span className="font-mono text-blue-600">{currency} {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
