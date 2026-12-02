import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, Loader2, X } from 'lucide-react';
import {
  useCreateEcomSalesCartMutation,
  useGetEcomSalesCartByIdQuery,
  useUpdateEcomSalesCartMutation,
} from './ecommerceSalesApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { useGetWarehousesQuery } from '../organization/organizationApi';
import { useGetProductsDropdownQuery } from '../product-management/productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';

export interface EcomSalesCartFormViewProps {
  cartId?: string | null;
  isModal?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
}

export function EcomSalesCartFormView({ cartId, isModal = false, onClose, onSuccess }: EcomSalesCartFormViewProps = {}) {
  const { id: paramId } = useParams<{ id?: string }>();
  const resolvedId = cartId !== undefined ? cartId || undefined : paramId;
  const isEdit = Boolean(resolvedId);
  const navigate = useNavigate();
  const toast = useToast();

  const { data: customers = [] } = useGetCustomersQuery();
  const { data: warehouses = [] } = useGetWarehousesQuery();
  const { data: products = [] } = useGetProductsDropdownQuery();
  const { data: existing, isLoading: loadingExisting } = useGetEcomSalesCartByIdQuery(resolvedId || '', { skip: !isEdit });

  const [createCart, { isLoading: isCreating }] = useCreateEcomSalesCartMutation();
  const [updateCart, { isLoading: isUpdating }] = useUpdateEcomSalesCartMutation();

  const [customerId, setCustomerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<{ id: string; productId: string; quantity: number; unitPrice: number }[]>([]);

  useEffect(() => {
    if (!isEdit && warehouses.length > 0 && !warehouseId) {
      setWarehouseId(warehouses[0].id);
    }
  }, [isEdit, warehouses, warehouseId]);

  useEffect(() => {
    if (isEdit && existing?.cart) {
      const c = existing.cart;
      setCustomerId(c.customer_id || '');
      setWarehouseId(c.warehouse_id || '');
      setStatus(c.status || 'ACTIVE');
      setDiscountAmount(Number(c.discount_amount || 0));
      setTaxAmount(Number(c.tax_amount || 0));
      setNotes(c.notes || '');
      setItems(
        (existing.items || []).map((it: any) => ({
          id: it.id || `ci-${Math.random()}`,
          productId: it.product_id,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unit_price) || 0,
        }))
      );
    }
  }, [isEdit, existing]);

  const subTotal = useMemo(() => items.reduce((s, i) => s + i.quantity * i.unitPrice, 0), [items]);
  const grandTotal = Math.max(0, subTotal - discountAmount + taxAmount);

  const handleSave = async () => {
    if (items.length === 0 || items.some((i) => !i.productId || i.quantity <= 0)) {
      toast.error('Please add at least one product item.');
      return;
    }
    try {
      const payload = {
        customerId: customerId || null,
        warehouseId: warehouseId || null,
        status,
        discountAmount,
        taxAmount,
        notes,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
      };
      if (isEdit && resolvedId) {
        await updateCart({ id: resolvedId, body: payload }).unwrap();
        toast.success('Cart updated successfully.');
      } else {
        await createCart(payload).unwrap();
        toast.success('Cart created successfully.');
      }
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/ecommerce/sales-carts');
      }
    } catch {
      toast.error('Failed to save cart.');
    }
  };

  if (isEdit && loadingExisting) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!isModal && (
            <button onClick={() => navigate('/ecommerce/sales-carts')} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700">
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {isEdit ? 'Edit Sales Cart' : 'Create Sales Cart'}
          </h1>
        </div>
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

      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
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
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
            <option value="ACTIVE">Active</option>
            <option value="CHECKOUT">Checkout</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-bold uppercase text-slate-700 dark:text-slate-300">Cart Items ({items.length})</h2>
          <button
            type="button"
            onClick={() => setItems((p) => [...p, { id: `ci-${Date.now()}`, productId: '', quantity: 1, unitPrice: 0 }])}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>

        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
              <th className="px-2 py-2">Product</th>
              <th className="px-2 py-2 w-24 text-center">Qty</th>
              <th className="px-2 py-2 w-28 text-right">Unit Price</th>
              <th className="px-2 py-2 w-28 text-right">Total</th>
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
                    onChange={(v) => {
                      const prod = products.find((p: any) => p.id === v) as any;
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === it.id
                            ? { ...x, productId: v || '', unitPrice: prod ? Number(prod.salePrice || prod.price || 0) : x.unitPrice }
                            : x
                        )
                      );
                    }}
                    options={products.map((p: any) => ({ value: p.id, label: p.name, sublabel: p.sku }))}
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min="1"
                    value={it.quantity}
                    onChange={(e) =>
                      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, quantity: parseFloat(e.target.value) || 1 } : x)))
                    }
                    className="w-full px-1.5 py-1 border border-slate-200 dark:border-slate-700 rounded text-center bg-slate-50 dark:bg-slate-800"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min="0"
                    value={it.unitPrice}
                    onChange={(e) =>
                      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, unitPrice: parseFloat(e.target.value) || 0 } : x)))
                    }
                    className="w-full px-1.5 py-1 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
                  />
                </td>
                <td className="px-2 py-1.5 text-right font-mono font-semibold">৳{(it.quantity * it.unitPrice).toLocaleString()}</td>
                <td className="px-2 py-1.5 text-center">
                  <button type="button" onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))} className="text-rose-500 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-col sm:flex-row justify-between items-end gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
          <input
            type="text"
            placeholder="Cart notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full sm:w-80 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
          />
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-slate-500">Grand Total</div>
              <div className="text-base font-bold text-indigo-600 font-mono">৳{grandTotal.toLocaleString()}</div>
            </div>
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
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
            >
              <Save className="w-4 h-4" />
              Save Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
