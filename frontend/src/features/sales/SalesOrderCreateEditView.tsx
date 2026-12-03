import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  useGetSalesOrderByIdQuery,
  useGetQuotationByIdQuery,
  useCreateSalesOrderMutation,
  useUpdateSalesOrderMutation,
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
import { useModulePermission } from '../security/useModulePermission';

interface OrderLineItem {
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

export function SalesOrderCreateEditView() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const quotationIdParam = searchParams.get('quotationId') || '';
  const isEditing = Boolean(id);
  const toast = useToast();
  const perms = useModulePermission('Sales.Orders');

  const { data: orderDetail, isLoading: loadingExisting } = useGetSalesOrderByIdQuery(
    { id: id || '' },
    { skip: !isEditing }
  );
  const { data: quotationDetail } = useGetQuotationByIdQuery(quotationIdParam, {
    skip: isEditing || !quotationIdParam,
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

  const productById = useMemo(() => {
    const map: Record<string, any> = {};
    products.forEach((p: any) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  const [createOrder, { isLoading: isCreating }] = useCreateSalesOrderMutation();
  const [updateOrder, { isLoading: isUpdating }] = useUpdateSalesOrderMutation();

  const [orderNumber, setOrderNumber] = useState(
    () => `SO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [branchId, setBranchId] = useState('');
  const [branchName, setBranchName] = useState('');
  const [quotationId, setQuotationId] = useState('');
  const [quotationNumber, setQuotationNumber] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryDate, setDeliveryDate] = useState(
    new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0]
  );
  const [referenceNo, setReferenceNo] = useState('');
  const [salesPerson, setSalesPerson] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Net 30 Days');
  const [deliveryTerms, setDeliveryTerms] = useState('Ex-Warehouse');
  const [shippingCost, setShippingCost] = useState(0);
  const [status, setStatus] = useState('Draft');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (isEditing && orderDetail?.order && !hydrated) {
      const o = orderDetail.order;
      setOrderNumber(o.orderNumber || '');
      setCustomerId(o.customerId || '');
      setCustomerName(o.customerName || '');
      setBranchId(o.branchId || '');
      setBranchName(o.branchName || '');
      setQuotationId(o.quotationId || '');
      setQuotationNumber(o.quotationNumber || '');
      setOrderDate(o.orderDate ? String(o.orderDate).slice(0, 10) : new Date().toISOString().split('T')[0]);
      setDeliveryDate(o.deliveryDate ? String(o.deliveryDate).slice(0, 10) : '');
      setReferenceNo(o.referenceNo || '');
      setSalesPerson(o.salesPerson || '');
      setPaymentTerms(o.paymentTerms || 'Net 30 Days');
      setDeliveryTerms(o.deliveryTerms || 'Ex-Warehouse');
      setShippingCost(Number(o.shippingCost) || 0);
      setStatus(o.status || 'Draft');
      setNotes(o.notes || '');
      const loadedItems: OrderLineItem[] = (orderDetail.items || []).map((it: any, idx: number) => ({
        id: it.id || `row-${idx}-${Date.now()}`,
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
      }));
      setItems(loadedItems);
      setHydrated(true);
    } else if (!isEditing && quotationDetail?.quotation && !hydrated) {
      const q = quotationDetail.quotation;
      setCustomerId(q.customerId || '');
      setCustomerName(q.customerName || '');
      setBranchId(q.branchId || '');
      setBranchName(q.branchName || '');
      setQuotationId(q.id || '');
      setQuotationNumber(q.quotationNumber || '');
      setReferenceNo(q.referenceNo || q.quotationNumber || '');
      setSalesPerson(q.salesPerson || '');
      setPaymentTerms(q.paymentTerms || 'Net 30 Days');
      setDeliveryTerms(q.deliveryTerms || 'Ex-Warehouse');
      setShippingCost(Number(q.shippingCost) || 0);
      setNotes(q.notes || `Converted from Quotation ${q.quotationNumber}`);
      const loadedItems: OrderLineItem[] = (quotationDetail.items || []).map((it: any, idx: number) => ({
        id: `qrow-${idx}-${Date.now()}`,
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
      }));
      setItems(loadedItems);
      setHydrated(true);
    }
  }, [isEditing, orderDetail, quotationDetail, hydrated]);

  const customerOptions = useMemo<SelectOption[]>(
    () =>
      customers.map((c: any) => ({
        value: c.id,
        label: c.name,
        sublabel: c.phone || c.email || c.code || undefined,
      })),
    [customers]
  );

  const branchOptions = useMemo<SelectOption[]>(
    () =>
      branches.map((b: any) => ({
        value: b.id,
        label: b.name,
        sublabel: b.code || undefined,
      })),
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

  const recalcRow = (row: OrderLineItem): OrderLineItem => {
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
        unitId: '',
        unitName: '',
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

  const updateRow = (rowId: string, patch: Partial<OrderLineItem>) => {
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
  const grandTotal = useMemo(
    () => Math.max(0, subTotal - totalDiscount + totalTax + (Number(shippingCost) || 0)),
    [subTotal, totalDiscount, totalTax, shippingCost]
  );

  const handleSave = async (targetStatus?: string) => {
    if (!customerName.trim() && !customerId) {
      toast.error('Please select a customer.');
      return;
    }
    if (items.length === 0) {
      toast.error('Please add at least one line item.');
      return;
    }
    const resolvedCustomerName =
      customerName.trim() || customers.find((c: any) => c.id === customerId)?.name || 'Customer';
    const resolvedBranchName =
      branchName.trim() || branches.find((b: any) => b.id === branchId)?.name || 'Head Office';

    const payload = {
      orderNumber,
      customerId: customerId || null,
      customerName: resolvedCustomerName,
      branchId: branchId || null,
      branchName: resolvedBranchName,
      quotationId: quotationId || null,
      quotationNumber: quotationNumber || null,
      orderDate,
      deliveryDate,
      referenceNo,
      salesPerson,
      paymentTerms,
      deliveryTerms,
      subTotal: Number(subTotal.toFixed(2)),
      discountAmount: Number(totalDiscount.toFixed(2)),
      taxAmount: Number(totalTax.toFixed(2)),
      shippingCost: Number(shippingCost) || 0,
      totalAmount: Number(grandTotal.toFixed(2)),
      status: targetStatus || status,
      notes,
      items: items.map((it) => ({
        productId: it.productId || null,
        productName: it.productName,
        productVariantId: it.productVariantId || null,
        variantName: it.variantName || null,
        unitId: it.unitId || null,
        unitName: it.unitName || 'Pcs',
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
        discountRate: Number(it.discountRate) || 0,
        discountAmount: Number(it.discountAmount) || 0,
        taxRate: Number(it.taxRate) || 0,
        taxAmount: Number(it.taxAmount) || 0,
        totalPrice: Number(it.totalPrice) || 0,
        remarks: it.remarks || '',
      })),
    };

    try {
      if (isEditing && id) {
        await updateOrder({ id, ...payload }).unwrap();
        toast.success('Sales Order updated successfully.');
        navigate(`/sales/orders/${id}`);
      } else {
        const res = await createOrder(payload).unwrap();
        const createdId = res?.data || res;
        toast.success('Sales Order created successfully.');
        navigate(createdId ? `/sales/orders/${createdId}` : '/sales/orders');
      }
    } catch {
      toast.error('Failed to save sales order.');
    }
  };

  if (isEditing && loadingExisting) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const canSave = isEditing ? perms.canUpdate : perms.canCreate;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/sales/orders')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              {isEditing ? `Edit Sales Order (${orderNumber})` : 'New Sales Order'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {quotationNumber
                ? `Converting from Quotation ${quotationNumber}`
                : 'Select product to auto-fill base unit, compatible conversional units, tax rate & stock'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/sales/orders')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" /> Cancel
          </button>
          {canSave && (
            <>
              <button
                type="button"
                disabled={isCreating || isUpdating}
                onClick={() => handleSave('Draft')}
                className="px-4 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={isCreating || isUpdating}
                onClick={() => handleSave(perms.canApprove ? 'Confirmed' : 'Draft')}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                {(isCreating || isUpdating) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {isEditing ? 'Update Order' : perms.canApprove ? 'Save & Confirm' : 'Submit Order'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Header Details */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">SO Number</label>
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-semibold text-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Customer <span className="text-rose-500">*</span>
          </label>
          <SearchableSelect
            size="sm"
            placeholder="Select Customer..."
            value={customerId}
            onChange={(val) => {
              setCustomerId(val || '');
              const c = customers.find((x: any) => x.id === val);
              if (c) setCustomerName(c.name);
            }}
            options={customerOptions}
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Building2 className="w-3 h-3" /> Branch
          </label>
          <SearchableSelect
            size="sm"
            placeholder="Select Branch..."
            value={branchId}
            onChange={(val) => {
              setBranchId(val || '');
              const b = branches.find((x: any) => x.id === val);
              if (b) setBranchName(b.name);
            }}
            options={branchOptions}
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          >
            <option value="Draft">Draft</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Processing">Processing</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" /> Order Date
          </label>
          <input
            type="date"
            value={orderDate}
            onChange={(e) => setOrderDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
            <Truck className="w-3 h-3" /> Delivery Due Date
          </label>
          <input
            type="date"
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Reference No</label>
          <input
            type="text"
            placeholder="PO / Inquiry Ref"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sales Person</label>
          <input
            type="text"
            placeholder="Assigned Rep"
            value={salesPerson}
            onChange={(e) => setSalesPerson(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-visible">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" /> Order Line Items
          </h2>
          <button
            type="button"
            onClick={handleAddRow}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="px-3 py-2.5 w-60">Product</th>
                <th className="px-3 py-2.5 w-44">Variant</th>
                <th className="px-3 py-2.5 w-44">Unit</th>
                <th className="px-3 py-2.5 w-20 text-right">Qty</th>
                <th className="px-3 py-2.5 w-28 text-right">Unit Price</th>
                <th className="px-3 py-2.5 w-20 text-right">Disc %</th>
                <th className="px-3 py-2.5 w-20 text-right">Tax %</th>
                <th className="px-3 py-2.5 w-28 text-right">Line Total</th>
                <th className="px-3 py-2.5 w-10 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    Click &ldquo;Add Item&rdquo; to add products to this sales order.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="px-3 py-2">
                      <SearchableSelect
                        size="sm"
                        placeholder="Select Product..."
                        value={row.productId}
                        onChange={(v) => updateRow(row.id, { productId: v || '' })}
                        options={productOptions}
                      />
                      {row.productId && (() => {
                        const avail = row.variantStock !== undefined ? row.variantStock : (stockByProductId[row.productId] ?? 0);
                        if (avail <= 0) {
                          return (
                            <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              <AlertTriangle className="w-3 h-3 shrink-0" /> Out of stock (0 avail.)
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
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-800 dark:text-slate-100">
                      ৳ {row.totalPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.id !== row.id))}
                        className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded"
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

      {/* Terms & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
                <CreditCard className="w-3 h-3" /> Payment Terms
              </label>
              <input
                type="text"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
                <Truck className="w-3 h-3" /> Delivery Terms
              </label>
              <input
                type="text"
                value={deliveryTerms}
                onChange={(e) => setDeliveryTerms(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Order Notes / Instructions</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions, special packaging, or internal notes..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-xs">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span className="font-mono font-semibold">৳ {subTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Discount</span>
            <span className="font-mono text-rose-600">- ৳ {totalDiscount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Tax / VAT</span>
            <span className="font-mono">+ ৳ {totalTax.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
            <span>Shipping Cost</span>
            <input
              type="number"
              min="0"
              value={shippingCost}
              onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
              className="w-28 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-right font-mono"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-bold text-slate-900 dark:text-white">
            <span>Grand Total</span>
            <span className="font-mono text-blue-600">৳ {grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SalesOrderCreateEditView;

