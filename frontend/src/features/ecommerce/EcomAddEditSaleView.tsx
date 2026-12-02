import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  ShoppingCart,
  FileText,
  Search,
  CreditCard,
  Loader2,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  useCreateEcomSaleMutation,
  useGetEcomSaleByIdQuery,
  useUpdateEcomSaleMutation,
} from './ecommerceSalesApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import {
  useGetProductsDropdownQuery,
  useGetProductsEnhancedQuery,
  useGetUnitsDropdownQuery,
} from '../product-management/productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { ProductVariantSelect } from '../../components/ui/ProductVariantSelect';
import { getCompatibleUnitOptions } from '../../utils/unitConversion';
import { useToast } from '../../context/ToastContext';

interface SaleFormItem {
  id: string;
  productId: string;
  productName: string;
  productVariantId?: string;
  variantStock?: number;
  unitId?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  serialNumbers: string[];
  serialDraft: string;
}

export interface EcomAddEditSaleViewProps {
  saleId?: string | null;
  isModal?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
}

export function EcomAddEditSaleView({ saleId, isModal = false, onClose, onSuccess }: EcomAddEditSaleViewProps = {}) {
  const { id: paramId } = useParams<{ id?: string }>();
  const resolvedId = saleId !== undefined ? saleId || undefined : paramId;
  const isEdit = Boolean(resolvedId);
  const navigate = useNavigate();
  const toast = useToast();

  const [mode, setMode] = useState<'invoice' | 'pos'>('invoice');
  const [posSearch, setPosSearch] = useState('');

  const { data: customers = [] } = useGetCustomersQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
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
  const { data: existingSale, isLoading: loadingExisting } = useGetEcomSaleByIdQuery(resolvedId || '', {
    skip: !isEdit,
  });

  const [createSale, { isLoading: isCreating }] = useCreateEcomSaleMutation();
  const [updateSale, { isLoading: isUpdating }] = useUpdateEcomSaleMutation();

  const [invoiceNo, setInvoiceNo] = useState(
    () => `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [customerId, setCustomerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [saleTo, setSaleTo] = useState('customer');
  const [salesStatus, setSalesStatus] = useState('completed');
  const [discountValue, setDiscountValue] = useState(0);
  const [taxValue, setTaxValue] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<SaleFormItem[]>([]);

  useEffect(() => {
    if (!isEdit && warehouses.length > 0 && !warehouseId) {
      setWarehouseId(warehouses[0].id);
    }
  }, [isEdit, warehouses, warehouseId]);

  useEffect(() => {
    if (isEdit && existingSale?.sale) {
      const s = existingSale.sale;
      setInvoiceNo(s.invoice_no || '');
      setCustomerId(s.customer_id || '');
      setWarehouseId(s.warehouse_id || '');
      setSaleDate(s.sale_date ? String(s.sale_date).split('T')[0] : new Date().toISOString().split('T')[0]);
      setSaleTo(s.sale_to || 'customer');
      setSalesStatus(s.sales_status || 'pending');
      setDiscountValue(Number(s.total_discount || 0));
      setTaxValue(Number(s.total_tax || 0));
      setShippingCost(Number(s.shipping_cost || 0));
      setPaidAmount(Number(s.paid_amount || 0));
      setNotes(s.notes || '');
      setItems(
        (existingSale.items || []).map((it: any) => ({
          id: it.id || `line-${Math.random()}`,
          productId: it.product_id,
          productName: it.product_name || 'Product',
          productVariantId: it.product_variant_id,
          unitId: it.unit_id,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unit_price) || 0,
          discount: Number(it.discount) || 0,
          tax: Number(it.tax) || 0,
          serialNumbers: it.serial_numbers_json ? JSON.parse(it.serial_numbers_json) : [],
          serialDraft: '',
        }))
      );
    }
  }, [isEdit, existingSale]);

  const subTotal = useMemo(
    () => items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0),
    [items]
  );
  const grandTotal = Math.max(0, subTotal - (Number(discountValue) || 0) + (Number(taxValue) || 0) + (Number(shippingCost) || 0));
  const dueAmount = Math.max(0, grandTotal - (Number(paidAmount) || 0));

  const addEmptyItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: '',
        productName: '',
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        tax: 0,
        serialNumbers: [],
        serialDraft: '',
      },
    ]);
  };

  const addPosProduct = (prod: any) => {
    setItems((prev) => {
      const existing = prev.find((p) => p.productId === prod.id);
      if (existing) {
        return prev.map((p) => (p.productId === prod.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          productId: prod.id,
          productName: prod.name,
          unitId: prod.unitId,
          quantity: 1,
          unitPrice: Number(prod.salePrice || prod.price || 0),
          discount: 0,
          tax: 0,
          serialNumbers: [],
          serialDraft: '',
        },
      ];
    });
  };

  const updateItem = (rowId: string, field: keyof SaleFormItem, val: any) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== rowId) return it;
        const next = { ...it, [field]: val };
        if (field === 'productId') {
          const prod = products.find((p: any) => p.id === val) as any;
          if (prod) {
            next.productName = prod.name;
            next.unitId = prod.unitId;
            next.unitPrice = Number(prod.salePrice || prod.price || 0);
          }
        }
        return next;
      })
    );
  };

  const handleSave = async () => {
    if (items.length === 0 || items.some((i) => !i.productId || i.quantity <= 0)) {
      toast.error('Please add at least one valid product item.');
      return;
    }

    const lowStockItems = items.filter((i) => {
      const avail = i.variantStock ?? stockByProductId[i.productId] ?? 0;
      return avail <= 0 || i.quantity > avail;
    });
    if (lowStockItems.length > 0) {
      toast.warning(`Stock warning: ${lowStockItems.map((i) => i.productName || 'Item').join(', ')} has insufficient/zero stock.`);
    }

    try {
      if (isEdit && resolvedId) {
        await updateSale({
          id: resolvedId,
          body: {
            customerId: customerId || null,
            warehouseId: warehouseId || null,
            salesStatus,
            notes,
          },
        }).unwrap();
        toast.success('Sale updated successfully.');
      } else {
        await createSale({
          invoiceNo,
          customerId: customerId || null,
          warehouseId: warehouseId || null,
          saleDate: new Date(saleDate).toISOString(),
          saleTo,
          subTotal,
          totalDiscount: discountValue,
          totalTax: taxValue,
          shippingCost,
          grandTotal,
          paidAmount,
          salesStatus,
          notes,
          items: items.map((it) => ({
            productId: it.productId,
            productVariantId: it.productVariantId || null,
            unitId: it.unitId || null,
            quantity: Number(it.quantity) || 1,
            unitPrice: Number(it.unitPrice) || 0,
            discount: Number(it.discount) || 0,
            tax: Number(it.tax) || 0,
            total: Math.max(0, it.quantity * it.unitPrice - it.discount + it.tax),
            serialNumbers: it.serialNumbers,
          })),
          payments: paidAmount > 0 ? [{ paymentMethod, amount: paidAmount }] : [],
        }).unwrap();
        toast.success(`Sale ${invoiceNo} created successfully.`);
      }
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/ecommerce/sales');
      }
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save sale.');
    }
  };

  if (isEdit && loadingExisting) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const filteredPosProducts = products.filter(
    (p: any) =>
      !posSearch ||
      p.name?.toLowerCase().includes(posSearch.toLowerCase()) ||
      p.sku?.toLowerCase().includes(posSearch.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!isModal && (
            <button
              onClick={() => navigate('/ecommerce/sales')}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {isEdit ? `Edit Sale (${invoiceNo})` : 'Add New Sale'}
            </h1>
            <p className="text-xs text-slate-500">Create e-commerce invoice or quick POS sale</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
        {!isEdit && (
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setMode('invoice')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md ${
                mode === 'invoice' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Invoice Mode
            </button>
            <button
              onClick={() => setMode('pos')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md ${
                mode === 'pos' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs' : 'text-slate-500'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              POS Grid Mode
            </button>
          </div>
        )}
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        </div>
      </div>

      {/* Sale Information */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Invoice No *</label>
          <input
            type="text"
            value={invoiceNo}
            onChange={(e) => setInvoiceNo(e.target.value)}
            disabled={isEdit}
            className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
          />
        </div>
        <SearchableSelect
          label="Customer"
          size="sm"
          isClearable
          placeholder="Walk-in Customer"
          value={customerId}
          onChange={(v) => setCustomerId(v || '')}
          options={customers.map((c: any) => ({ value: c.id, label: c.name, sublabel: c.phone }))}
        />
        <SearchableSelect
          label="Warehouse"
          size="sm"
          placeholder="Select Warehouse..."
          value={warehouseId}
          onChange={(v) => setWarehouseId(v || '')}
          options={warehouses.map((w: any) => ({ value: w.id, label: w.name }))}
        />
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Sale Date</label>
          <input
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Status</label>
          <select
            value={salesStatus}
            onChange={(e) => setSalesStatus(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* POS Mode vs Invoice Mode */}
      {mode === 'pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto">
              {filteredPosProducts.slice(0, 30).map((p: any) => {
                const avail = stockByProductId[p.id] ?? 0;
                return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addPosProduct(p)}
                  className={`p-3 rounded-lg border text-left transition-all bg-slate-50/50 dark:bg-slate-800/40 ${
                    avail <= 0
                      ? 'border-rose-200 dark:border-rose-900/50 hover:border-rose-400'
                      : 'border-slate-200 dark:border-slate-700 hover:border-indigo-500'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                    {p.name}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{p.sku || 'No SKU'}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs font-bold text-indigo-600">
                      ৳{Number(p.salePrice || p.price || 0).toLocaleString()}
                    </span>
                    <span className={`text-[10px] font-semibold ${avail <= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {avail <= 0 ? 'Out of stock' : `Stock: ${avail}`}
                    </span>
                  </div>
                </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              <h3 className="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                POS Cart ({items.length})
              </h3>
              {items.length === 0 ? (
                <div className="text-xs text-slate-400 py-10 text-center">Click products on the left to add</div>
              ) : (
                items.map((it) => (
                  <div key={it.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{it.productName}</div>
                      <div className="text-[11px] text-slate-500">৳{it.unitPrice}</div>
                    </div>
                    <input
                      type="number"
                      min="1"
                      value={it.quantity}
                      onChange={(e) => updateItem(it.id, 'quantity', parseFloat(e.target.value) || 1)}
                      className="w-14 px-1.5 py-1 border border-slate-200 dark:border-slate-700 rounded text-center bg-white dark:bg-slate-900"
                    />
                    <span className="font-mono font-bold w-20 text-right">
                      ৳{(it.quantity * it.unitPrice).toLocaleString()}
                    </span>
                    <button
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                      className="text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2 text-xs">
              <div className="flex justify-between font-bold text-sm">
                <span>Grand Total:</span>
                <span className="text-indigo-600 font-mono">৳{grandTotal.toLocaleString()}</span>
              </div>
              <button
                type="button"
                disabled={isCreating}
                onClick={() => {
                  setPaidAmount(grandTotal);
                  handleSave();
                }}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" />
                Complete & Save Sale
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              Sale Line Items ({items.length})
            </h2>
            {!isEdit && (
              <button
                type="button"
                onClick={addEmptyItem}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[780px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-2 py-2 w-56">Product *</th>
                  <th className="px-2 py-2 w-40">Variant</th>
                  <th className="px-2 py-2 w-24">Unit</th>
                  <th className="px-2 py-2 w-20 text-center">Qty *</th>
                  <th className="px-2 py-2 w-24 text-right">Price</th>
                  <th className="px-2 py-2 w-36">Serials (comma)</th>
                  <th className="px-2 py-2 w-24 text-right">Total</th>
                  <th className="px-2 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="px-2 py-1.5">
                      <SearchableSelect
                        size="sm"
                        placeholder="Select Product..."
                        value={it.productId}
                        onChange={(v) => updateItem(it.id, 'productId', v)}
                        options={products.map((p: any) => ({ value: p.id, label: p.name, sublabel: p.sku }))}
                      />
                      {it.productId && (() => {
                        const avail = it.variantStock ?? stockByProductId[it.productId] ?? 0;
                        if (avail <= 0) {
                          return (
                            <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              <AlertTriangle className="w-3 h-3 shrink-0" /> Out of stock (0)
                            </div>
                          );
                        }
                        if (it.quantity > avail) {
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
                    <td className="px-2 py-1.5">
                      <ProductVariantSelect
                        productId={it.productId}
                        productName={it.productName}
                        variantId={it.productVariantId}
                        allowCreate={false}
                        onSelect={(vId, _vName, _cost, vStock) => {
                          updateItem(it.id, 'productVariantId', vId || undefined);
                          updateItem(it.id, 'variantStock', vStock);
                        }}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <SearchableSelect
                        size="sm"
                        placeholder="Unit"
                        value={it.unitId || ''}
                        onChange={(v) => updateItem(it.id, 'unitId', v)}
                        options={getCompatibleUnitOptions(
                          units,
                          (products.find((p: any) => p.id === it.productId) as any)?.unitId,
                          it.unitId
                        )}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) => updateItem(it.id, 'quantity', parseFloat(e.target.value) || 1)}
                        className="w-full px-1.5 py-1 border border-slate-200 dark:border-slate-700 rounded text-center bg-slate-50 dark:bg-slate-800"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min="0"
                        value={it.unitPrice}
                        onChange={(e) => updateItem(it.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-1.5 py-1 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        placeholder="SN-01, SN-02"
                        value={it.serialNumbers.join(', ')}
                        onChange={(e) =>
                          updateItem(
                            it.id,
                            'serialNumbers',
                            e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                          )
                        }
                        className="w-full px-1.5 py-1 border border-slate-200 dark:border-slate-700 rounded text-xs bg-slate-50 dark:bg-slate-800"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-semibold">
                      ৳{(it.quantity * it.unitPrice).toLocaleString()}
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                        className="text-rose-500 p-1"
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
      )}

      {/* Payment & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <h3 className="font-bold uppercase text-slate-700 dark:text-slate-300">Payment & Notes</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="cash">Cash</option>
                <option value="bank">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="mfs">Mobile Banking</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Paid Amount (৳)</label>
              <input
                type="number"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-right"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Invoice notes or delivery instructions..."
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <h3 className="font-bold uppercase text-slate-700 dark:text-slate-300">Sale Summary</h3>
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal:</span>
            <span className="font-mono font-semibold">৳{subTotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Discount (৳):</span>
            <input
              type="number"
              min="0"
              value={discountValue}
              onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
              className="w-28 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Tax / VAT (৳):</span>
            <input
              type="number"
              min="0"
              value={taxValue}
              onChange={(e) => setTaxValue(parseFloat(e.target.value) || 0)}
              className="w-28 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Shipping (৳):</span>
            <input
              type="number"
              min="0"
              value={shippingCost}
              onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
              className="w-28 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-between text-sm font-bold border-t border-slate-200 dark:border-slate-700 pt-2">
            <span>Grand Total:</span>
            <span className="font-mono text-indigo-600">৳{grandTotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between font-semibold text-rose-600">
            <span>Due Amount:</span>
            <span className="font-mono">৳{dueAmount.toLocaleString()}</span>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={isCreating || isUpdating}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-xs"
            >
              <Save className="w-4 h-4" />
              {isEdit ? 'Update Sale' : 'Save Sale'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
