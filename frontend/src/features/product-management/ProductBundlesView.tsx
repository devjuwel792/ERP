import React, { useMemo, useState } from 'react';
import { PackagePlus, Plus, Search, Edit, Trash2, X, Save, Loader2 } from 'lucide-react';
import {
  useGetProductBundlesQuery,
  useCreateProductBundleMutation,
  useUpdateProductBundleMutation,
  useDeleteProductBundleMutation,
  useGetProductsDropdownQuery,
} from './productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

interface BundleLineItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
}

export function ProductBundlesView() {
  const toast = useToast();
  const { confirm } = useConfirm();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bundleCode, setBundleCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [bundlePrice, setBundlePrice] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [items, setItems] = useState<BundleLineItem[]>([]);

  const { data: bundles = [], isLoading, refetch } = useGetProductBundlesQuery({
    search: search || undefined,
  });
  const { data: productsData } = useGetProductsDropdownQuery({});
  const products = (productsData as any)?.data || productsData || [];

  const [createBundle, { isLoading: isCreating }] = useCreateProductBundleMutation();
  const [updateBundle, { isLoading: isUpdating }] = useUpdateProductBundleMutation();
  const [deleteBundle] = useDeleteProductBundleMutation();

  const calculatedValue = useMemo(
    () => items.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
    [items]
  );

  const openAdd = () => {
    setEditingId(null);
    setBundleCode(`KIT-${Math.floor(1000 + Math.random() * 9000)}`);
    setName('');
    setDescription('');
    setDiscountPercent(0);
    setBundlePrice(0);
    setIsActive(true);
    setItems([{ id: `bi-${Date.now()}`, productId: '', quantity: 1, unitPrice: 0 }]);
    setModalOpen(true);
  };

  const openEdit = async (b: any) => {
    setEditingId(b.id);
    setBundleCode(b.bundleCode || '');
    setName(b.name || '');
    setDescription(b.description || '');
    setDiscountPercent(Number(b.discountPercent || 0));
    setBundlePrice(Number(b.bundlePrice || 0));
    setIsActive(b.isActive ?? true);
    try {
      const token = localStorage.getItem('erp_access_token') || '';
      const res = await fetch(`/api/v1/product-management/bundles/${b.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then((r) => r.json());
      if (res?.success && res.data?.items) {
        setItems(
          res.data.items.map((it: any) => ({
            id: it.id || `bi-${Math.random()}`,
            productId: it.productId,
            quantity: Number(it.quantity) || 1,
            unitPrice: Number(it.unitPrice) || 0,
          }))
        );
      }
    } catch {
      setItems([]);
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Bundle name is required.');
      return;
    }
    const validItems = items.filter((i) => i.productId && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Please add at least one component product.');
      return;
    }
    const finalPrice =
      bundlePrice > 0
        ? bundlePrice
        : Math.max(0, calculatedValue * (1 - (Number(discountPercent) || 0) / 100));

    try {
      const payload = {
        bundleCode,
        name,
        description,
        bundlePrice: Math.round(finalPrice * 100) / 100,
        discountPercent,
        isActive,
        items: validItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      };
      if (editingId) {
        await updateBundle({ id: editingId, body: payload }).unwrap();
        toast.success('Product bundle updated.');
      } else {
        await createBundle(payload).unwrap();
        toast.success('Product bundle created.');
      }
      setModalOpen(false);
      refetch();
    } catch {
      toast.error('Failed to save product bundle.');
    }
  };

  const handleDelete = async (b: any) => {
    const ok = await confirm({
      title: 'Delete Bundle',
      message: `Are you sure you want to delete bundle "${b.name}"?`,
      confirmText: 'Delete',
    });
    if (!ok) return;
    try {
      await deleteBundle(b.id).unwrap();
      toast.success('Bundle deleted.');
      refetch();
    } catch {
      toast.error('Failed to delete bundle.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-indigo-600" />
            Product Bundles &amp; Kits
          </h1>
          <p className="text-xs text-slate-500">Create combo kits &amp; multi-product bundles with special pricing</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Bundle / Kit
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search bundles by name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : bundles.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No product bundles / kits found. Click "Create Bundle / Kit" to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-3 py-2.5">Bundle Code</th>
                  <th className="px-3 py-2.5">Bundle / Kit Name</th>
                  <th className="px-3 py-2.5 text-center">Components</th>
                  <th className="px-3 py-2.5 text-right">Discount %</th>
                  <th className="px-3 py-2.5 text-right">Bundle Price</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bundles.map((b: any) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-mono font-semibold text-indigo-600">{b.bundleCode}</td>
                    <td className="px-3 py-2.5 font-semibold">{b.name}</td>
                    <td className="px-3 py-2.5 text-center font-mono">{b.itemCount}</td>
                    <td className="px-3 py-2.5 text-right font-mono">{Number(b.discountPercent || 0)}%</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold">৳{Number(b.bundlePrice || 0).toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {b.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEdit(b)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDelete(b)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">{editingId ? 'Edit Product Bundle / Kit' : 'Create Product Bundle / Kit'}</h3>
              <button onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Bundle Code</label>
                <input value={bundleCode} onChange={(e) => setBundleCode(e.target.value)} disabled={Boolean(editingId)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Bundle / Kit Name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Office Starter Kit" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase text-[11px] text-slate-600 dark:text-slate-300">Bundle Components</span>
                <button
                  type="button"
                  onClick={() => setItems((p) => [...p, { id: `bi-${Date.now()}`, productId: '', quantity: 1, unitPrice: 0 }])}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-semibold"
                >
                  <Plus className="w-3 h-3" /> Add Component
                </button>
              </div>
              {items.map((it) => (
                <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-6">
                    <SearchableSelect
                      size="sm"
                      placeholder="Select Product..."
                      value={it.productId}
                      onChange={(v) => {
                        const prod = products.find((p: any) => p.id === v) as any;
                        setItems((prev) =>
                          prev.map((x) =>
                            x.id === it.id ? { ...x, productId: v || '', unitPrice: prod ? Number(prod.salePrice || prod.price || 0) : x.unitPrice } : x
                          )
                        );
                      }}
                      options={products.map((p: any) => ({ value: p.id, label: p.name, sublabel: p.sku }))}
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="1"
                      value={it.quantity}
                      onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, quantity: parseFloat(e.target.value) || 1 } : x)))}
                      className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-center bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      min="0"
                      value={it.unitPrice}
                      onChange={(e) => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, unitPrice: parseFloat(e.target.value) || 0 } : x)))}
                      className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded text-right font-mono bg-slate-50 dark:bg-slate-800"
                    />
                  </div>
                  <div className="col-span-1 text-center">
                    <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="text-rose-500 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className="block font-semibold mb-1">Components Total</label>
                <div className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-mono font-bold">৳{calculatedValue.toLocaleString()}</div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Bundle Discount %</label>
                <input type="number" min="0" max="100" value={discountPercent} onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Override Price (৳)</label>
                <input type="number" min="0" value={bundlePrice} onChange={(e) => setBundlePrice(parseFloat(e.target.value) || 0)} placeholder="Auto" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg">Cancel</button>
              <button disabled={isCreating || isUpdating} onClick={handleSave} className="inline-flex items-center gap-1 px-4 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold">
                <Save className="w-3.5 h-3.5" /> Save Bundle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
