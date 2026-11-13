import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, Search, X, FolderTree, AlertCircle, CheckCircle, ChevronRight, HelpCircle } from 'lucide-react';
import {
  useGetCategoriesQuery,
  useGetCategoriesDropdownQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} from './productManagementApi';
import type { CategoryItem } from './productManagementApi';

const SEED_CATEGORIES: CategoryItem[] = [
  { id: 'cat001', name: 'Computer Servers & Hardware', code: 'CAT-SRV', slug: 'computer-servers-hardware', parentName: 'Root', description: 'Enterprise rack servers, blade chassis, and tower systems', imageUrl: '', isActive: true, createdAt: '2026-11-01' },
  { id: 'cat002', name: 'Networking & Telecom', code: 'CAT-NET', slug: 'networking-telecom', parentName: 'Root', description: 'Switches, routers, wireless access points, and fiber gear', imageUrl: '', isActive: true, createdAt: '2026-11-02' },
  { id: 'cat003', name: 'Power Backup & UPS Systems', code: 'CAT-PWR', slug: 'power-backup-ups', parentName: 'Root', description: 'Online double-conversion UPS, PDU strips, and battery racks', imageUrl: '', isActive: true, createdAt: '2026-11-03' },
  { id: 'cat004', name: 'Cables & Structured Cabling', code: 'CAT-CAB', slug: 'cables-structured-cabling', parentId: 'cat002', parentName: 'Networking & Telecom', description: 'Cat6A STP cables, fiber patch cords, and keystones', imageUrl: '', isActive: true, createdAt: '2026-11-04' },
  { id: 'cat005', name: 'Office Ergonomics & Furniture', code: 'CAT-FUR', slug: 'office-ergonomics-furniture', parentName: 'Root', description: 'Motorized standing desks, mesh task chairs, and monitor arms', imageUrl: '', isActive: true, createdAt: '2026-11-05' },
  { id: 'cat006', name: 'Manufacturing Raw Materials', code: 'CAT-RAW', slug: 'manufacturing-raw-materials', parentName: 'Root', description: 'Solid copper wire, LSZH compounds, and aluminum ingots', imageUrl: '', isActive: true, createdAt: '2026-11-06' },
];

interface CategoryFormData {
  name: string;
  code: string;
  slug: string;
  description: string;
  imageUrl: string;
  parentId: string;
  isActive: boolean;
}

const defaultForm: CategoryFormData = { name: '', code: '', slug: '', description: '', imageUrl: '', parentId: '', isActive: true };

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function CategoriesManagementView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryItem | null>(null);
  const [form, setForm] = useState<CategoryFormData>(defaultForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [localCategories, setLocalCategories] = useState<CategoryItem[]>(SEED_CATEGORIES);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data } = useGetCategoriesQuery({ page, search, limit: 20 });
  const { data: dropdown } = useGetCategoriesDropdownQuery();
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation();

  const categoriesList = useMemo(() => {
    if (data?.data && data.data.length > 0) {
      return data.data;
    }
    return localCategories;
  }, [data, localCategories]);

  const filtered = useMemo(() => {
    return categoriesList.filter(c => {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.slug || '').toLowerCase().includes(q) ||
        (c.parentName || '').toLowerCase().includes(q)
      );
    });
  }, [categoriesList, search]);

  const dropdownOptions = dropdown && dropdown.length > 0 ? dropdown : localCategories.map(c => ({ id: c.id, name: c.name }));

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

  const openEdit = (item: CategoryItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      code: item.code ?? '',
      slug: item.slug ?? generateSlug(item.name),
      description: item.description ?? '',
      imageUrl: item.imageUrl ?? '',
      parentId: item.parentId ?? '',
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parent = dropdownOptions.find(d => d.id === form.parentId);
    try {
      if (editingItem) {
        try {
          await updateCategory({
            id: editingItem.id,
            name: form.name,
            code: form.code || undefined,
            description: form.description || undefined,
            imageUrl: form.imageUrl || undefined,
            parentId: form.parentId || undefined,
            isActive: form.isActive,
          }).unwrap();
        } catch {
          // Local fallback
        }
        setLocalCategories(prev => prev.map(c => c.id === editingItem.id ? {
          ...c,
          ...form,
          parentName: parent?.name || 'Root',
        } : c));
        showToast('success', 'Category updated successfully.');
      } else {
        const newCatId = `cat${Date.now()}`;
        const newCat: CategoryItem = {
          id: newCatId,
          name: form.name,
          code: form.code || `CAT-${form.name.slice(0, 3).toUpperCase()}`,
          slug: form.slug || generateSlug(form.name),
          parentId: form.parentId || undefined,
          parentName: parent?.name || 'Root',
          description: form.description,
          imageUrl: form.imageUrl,
          isActive: form.isActive,
          createdAt: new Date().toISOString().split('T')[0],
        };
        try {
          await createCategory({
            name: form.name,
            code: form.code || undefined,
            description: form.description || undefined,
            imageUrl: form.imageUrl || undefined,
            parentId: form.parentId || undefined,
          }).unwrap();
        } catch {
          // Local fallback
        }
        setLocalCategories(prev => [newCat, ...prev]);
        showToast('success', 'Category created successfully.');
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
        await deleteCategory(deleteId).unwrap();
      } catch {
        // Local fallback
      }
      setLocalCategories(prev => prev.filter(c => c.id !== deleteId));
      showToast('success', 'Category deleted successfully.');
    } catch (err: any) {
      showToast('error', err?.data?.message || 'An error occurred.');
    } finally {
      setDeleteId(null);
    }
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
            <FolderTree className="text-blue-600 dark:text-blue-400" size={24} />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Product Categories</h1>
            <span className="ml-2 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {filtered.length} Categories
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hierarchical category tree, parent-child taxonomy, and navigation grouping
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
            <Plus size={16} /> Add Category
          </button>
        </div>
      </div>

      {/* Documentation Drawer */}
      {isDocOpen && (
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs space-y-2">
          <div className="flex justify-between items-center font-bold text-blue-900 dark:text-blue-300">
            <span>📖 Category Hierarchy Guide</span>
            <button onClick={() => setIsDocOpen(false)} className="text-blue-500 hover:text-blue-700 cursor-pointer"><X size={14} /></button>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Categories form the taxonomy tree of products. You can create top-level root categories or assign sub-categories to an existing parent. Each category carries a unique slug for e-commerce search engines and storefront routing.
          </p>
        </div>
      )}

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search categories by name, code, parent or slug..."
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

      {/* Categories Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="text-left px-5 py-3 font-semibold">Category Name</th>
                <th className="text-left px-5 py-3 font-semibold">Code</th>
                <th className="text-left px-5 py-3 font-semibold">Parent Taxonomy</th>
                <th className="text-left px-5 py-3 font-semibold">Slug</th>
                <th className="text-left px-5 py-3 font-semibold">Status</th>
                <th className="text-right px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <FolderTree size={32} className="mx-auto mb-2 opacity-30" />
                    <p>No categories found</p>
                  </td>
                </tr>
              ) : (
                filtered.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center font-bold text-blue-600">
                          <FolderTree size={14} />
                        </div>
                        <div>
                          <div>{cat.name}</div>
                          {cat.description && <div className="text-[10px] text-slate-400 font-normal line-clamp-1">{cat.description}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono font-bold text-slate-600 dark:text-slate-300">{cat.code ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                        {cat.parentName && cat.parentName !== 'Root' ? (
                          <>
                            <span className="text-slate-400">{cat.parentName}</span>
                            <ChevronRight size={12} className="text-blue-500" />
                          </>
                        ) : (
                          <span className="text-emerald-600 font-bold">● Root Level</span>
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-500 dark:text-slate-400">{cat.slug ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        cat.isActive
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(cat)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition cursor-pointer"
                          title="Edit Category"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteId(cat.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                          title="Delete Category"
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
                <FolderTree className="text-blue-600" size={18} />
                {editingItem ? 'Edit Category' : 'Create New Category'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => handleNameChange(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Networking Gear"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Category Code</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono"
                    placeholder="CAT-NET"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-[11px]"
                    placeholder="networking-gear"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Parent Category</label>
                <select
                  value={form.parentId}
                  onChange={e => setForm(f => ({ ...f, parentId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">None (Top-Level Root Category)</option>
                  {dropdownOptions.filter(d => !editingItem || d.id !== editingItem.id).map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Category scope and application..."
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="catActive"
                  checked={form.isActive}
                  onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                  className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                />
                <label htmlFor="catActive" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Category is Active & Visible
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
                  {editingItem ? 'Update Category' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-6 text-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Delete Category</h3>
                <p className="text-slate-500 mt-0.5">Are you sure you want to remove this category?</p>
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
