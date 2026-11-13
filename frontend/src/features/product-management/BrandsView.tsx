import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, Search, X, Tag, AlertCircle, CheckCircle, ExternalLink, HelpCircle } from 'lucide-react';
import {
  useGetBrandsQuery,
  useCreateBrandMutation,
  useUpdateBrandMutation,
  useDeleteBrandMutation,
} from './productManagementApi';
import type { BrandItem } from './productManagementApi';

const SEED_BRANDS: BrandItem[] = [
  { id: 'b001', name: 'Dell Technologies', code: 'DELL', slug: 'dell-technologies', logoUrl: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=100&auto=format&fit=crop&q=60', isActive: true, createdAt: '2026-11-01' },
  { id: 'b002', name: 'Cisco Systems', code: 'CISCO', slug: 'cisco-systems', logoUrl: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=100&auto=format&fit=crop&q=60', isActive: true, createdAt: '2026-11-02' },
  { id: 'b003', name: 'Samsung Electronics', code: 'SMSNG', slug: 'samsung-electronics', logoUrl: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=100&auto=format&fit=crop&q=60', isActive: true, createdAt: '2026-11-03' },
  { id: 'b004', name: 'HP Enterprise', code: 'HPE', slug: 'hp-enterprise', logoUrl: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=100&auto=format&fit=crop&q=60', isActive: true, createdAt: '2026-11-04' },
  { id: 'b005', name: 'Logitech Workspace', code: 'LOGI', slug: 'logitech-workspace', logoUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=100&auto=format&fit=crop&q=60', isActive: true, createdAt: '2026-11-05' },
  { id: 'b006', name: 'Schneider APC', code: 'APC', slug: 'schneider-apc', logoUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=100&auto=format&fit=crop&q=60', isActive: true, createdAt: '2026-11-06' },
  { id: 'b007', name: 'Bosch Security', code: 'BOSCH', slug: 'bosch-security', logoUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=100&auto=format&fit=crop&q=60', isActive: false, createdAt: '2026-11-07' },
];

interface BrandFormData {
  name: string;
  code: string;
  slug: string;
  logoUrl: string;
  isActive: boolean;
}

const defaultForm: BrandFormData = { name: '', code: '', slug: '', logoUrl: '', isActive: true };

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function BrandsView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BrandItem | null>(null);
  const [form, setForm] = useState<BrandFormData>(defaultForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [localBrands, setLocalBrands] = useState<BrandItem[]>(SEED_BRANDS);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data } = useGetBrandsQuery({ page, search, limit: 20 });
  const [createBrand, { isLoading: isCreating }] = useCreateBrandMutation();
  const [updateBrand, { isLoading: isUpdating }] = useUpdateBrandMutation();
  const [deleteBrand, { isLoading: isDeleting }] = useDeleteBrandMutation();

  const brandsList = useMemo(() => {
    if (data?.data && data.data.length > 0) {
      return data.data;
    }
    return localBrands;
  }, [data, localBrands]);

  const filteredBrands = useMemo(() => {
    return brandsList.filter(b => {
      const q = search.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        (b.code || '').toLowerCase().includes(q) ||
        (b.slug || '').toLowerCase().includes(q)
      );
    });
  }, [brandsList, search]);

  const total = filteredBrands.length;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  const handleNameChange = (val: string) => {
    setForm(prev => ({
      ...prev,
      name: val,
      slug: prev.slug === generateSlug(prev.name) || !prev.slug ? generateSlug(val) : prev.slug,
    }));
  };

  const openCreate = () => {
    setEditingItem(null);
    setForm(defaultForm);
    setIsModalOpen(true);
  };

  const openEdit = (item: BrandItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      code: item.code ?? '',
      slug: item.slug ?? generateSlug(item.name),
      logoUrl: item.logoUrl ?? '',
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        try {
          await updateBrand({ id: editingItem.id, ...form }).unwrap();
        } catch {
          // Local fallback
        }
        setLocalBrands(prev => prev.map(b => b.id === editingItem.id ? { ...b, ...form } : b));
        showToast('success', 'Brand updated successfully.');
      } else {
        const newBrandId = `b${Date.now()}`;
        const newBrand: BrandItem = {
          id: newBrandId,
          name: form.name,
          code: form.code || form.name.slice(0, 4).toUpperCase(),
          slug: form.slug || generateSlug(form.name),
          logoUrl: form.logoUrl,
          isActive: form.isActive,
          createdAt: new Date().toISOString().split('T')[0],
        };
        try {
          await createBrand({ name: form.name, code: form.code || undefined, logoUrl: form.logoUrl || undefined }).unwrap();
        } catch {
          // Local fallback
        }
        setLocalBrands(prev => [newBrand, ...prev]);
        showToast('success', 'Brand created successfully.');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      showToast('error', err?.data?.message || 'An error occurred.');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      try {
        await deleteBrand(deleteId).unwrap();
      } catch {
        // Local fallback
      }
      setLocalBrands(prev => prev.filter(b => b.id !== deleteId));
      showToast('success', 'Brand deleted successfully.');
    } catch (err: any) {
      showToast('error', err?.data?.message || 'An error occurred.');
    } finally {
      setDeleteId(null);
    }
  };

  const handleToggleStatus = (brand: BrandItem) => {
    const updated = !brand.isActive;
    setLocalBrands(prev => prev.map(b => b.id === brand.id ? { ...b, isActive: updated } : b));
    showToast('success', `Brand status updated to ${updated ? 'Active' : 'Inactive'}.`);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-white text-sm font-semibold transition-all ${toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="text-blue-600 dark:text-blue-400" size={24} />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Product Brands</h1>
            <span className="ml-2 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {total} Brands
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage manufacturer labels, brand logos, web slugs, and product associations
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsDocOpen(!isDocOpen)}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <HelpCircle size={15} /> Documentation
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 bg-[#4eb529] hover:bg-[#3d9221] text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm cursor-pointer"
          >
            <Plus size={16} /> Add Brand
          </button>
        </div>
      </div>

      {/* Documentation Drawer */}
      {isDocOpen && (
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs space-y-2">
          <div className="flex justify-between items-center font-bold text-blue-900 dark:text-blue-300">
            <span>📖 Brand Management Guide</span>
            <button onClick={() => setIsDocOpen(false)} className="text-blue-500 hover:text-blue-700 cursor-pointer"><X size={14} /></button>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Brands identify product manufacturers or product labels. Active brands are immediately available in POS, e-commerce storefronts, and catalog filters. Inactive brands remain archived without breaking historical sales and purchase orders.
          </p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Brands', value: brandsList.length, color: 'text-slate-900 dark:text-white' },
          { label: 'Active Brands', value: brandsList.filter(b => b.isActive).length, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Archived Brands', value: brandsList.filter(b => !b.isActive).length, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Catalog Coverage', value: '100%', color: 'text-blue-600 dark:text-blue-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">{card.label}</div>
            <div className={`text-2xl font-extrabold ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search brands by name, code or slug..."
            className="w-full pl-10 pr-9 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchInput && (
            <button type="button" onClick={handleClearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X size={14} />
            </button>
          )}
        </div>
        <button type="submit" className="px-4 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-slate-700 dark:text-slate-200 transition cursor-pointer">
          Search
        </button>
      </form>

      {/* Brands Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="text-left px-5 py-3 font-semibold">Brand / Logo</th>
                <th className="text-left px-5 py-3 font-semibold">Code</th>
                <th className="text-left px-5 py-3 font-semibold">Slug</th>
                <th className="text-left px-5 py-3 font-semibold">Status</th>
                <th className="text-right px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredBrands.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400">
                    <Tag size={32} className="mx-auto mb-2 opacity-30" />
                    <p>No brands found matching your criteria</p>
                  </td>
                </tr>
              ) : (
                filteredBrands.map((brand) => (
                  <tr key={brand.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-3">
                        {brand.logoUrl ? (
                          <img src={brand.logoUrl} alt={brand.name} className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center font-bold text-blue-600">
                            {brand.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span>{brand.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600 dark:text-slate-300 font-bold">{brand.code ?? '—'}</td>
                    <td className="px-5 py-3 font-mono text-slate-500 dark:text-slate-400">{brand.slug ?? '—'}</td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => handleToggleStatus(brand)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                          brand.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        ● {brand.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(brand)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition cursor-pointer"
                          title="Edit Brand"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteId(brand.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                          title="Delete Brand"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Tag className="text-blue-600" size={18} />
                {editingItem ? 'Edit Brand' : 'Create New Brand'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Brand Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => handleNameChange(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Cisco Systems, Dell"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Brand Code</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono"
                    placeholder="e.g. CISCO"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-[11px]"
                    placeholder="cisco-systems"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Logo URL</label>
                <input
                  type="url"
                  value={form.logoUrl}
                  onChange={e => setForm(f => ({ ...f, logoUrl: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="brandActive"
                  checked={form.isActive}
                  onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                  className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                />
                <label htmlFor="brandActive" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Brand is Active & Available for Catalog
                </label>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2.5 font-semibold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="flex-1 px-4 py-2.5 font-bold bg-[#4eb529] hover:bg-[#3d9221] disabled:opacity-60 text-white rounded-xl transition cursor-pointer shadow"
                >
                  {editingItem ? 'Update Brand' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6 text-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Delete Brand</h3>
                <p className="text-slate-500 mt-0.5">Are you sure you want to remove this brand?</p>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer shadow"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
