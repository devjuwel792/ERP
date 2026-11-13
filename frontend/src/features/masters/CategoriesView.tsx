import { useState, useMemo, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { Tags, Plus, X, Search, AlertCircle, Layers } from 'lucide-react';

export interface CategoryItem {
  id: string;
  name: string;
  code: string;
  parentCategory: string;
  itemCount: number;
  vatRate: number;
  status: 'Active' | 'Inactive';
}

const SEED_CATEGORIES: CategoryItem[] = [
  { id: 'CAT001', name: 'Computer Servers & Hardware', code: 'CAT-SRV', parentCategory: 'IT Infrastructure', itemCount: 18, vatRate: 7.5, status: 'Active' },
  { id: 'CAT002', name: 'Networking & Telecom', code: 'CAT-NET', parentCategory: 'IT Infrastructure', itemCount: 34, vatRate: 7.5, status: 'Active' },
  { id: 'CAT003', name: 'Power Backup & UPS Systems', code: 'CAT-PWR', parentCategory: 'Electrical Systems', itemCount: 12, vatRate: 15.0, status: 'Active' },
  { id: 'CAT004', name: 'Office Ergonomics & Furniture', code: 'CAT-FUR', parentCategory: 'Workplace Facilities', itemCount: 25, vatRate: 15.0, status: 'Active' },
  { id: 'CAT005', name: 'Raw Manufacturing Inputs', code: 'CAT-RAW', parentCategory: 'Production Materials', itemCount: 60, vatRate: 5.0, status: 'Active' },
  { id: 'CAT006', name: 'Cables & Structured Wiring', code: 'CAT-CAB', parentCategory: 'Networking & Telecom', itemCount: 42, vatRate: 7.5, status: 'Active' },
];

export function CategoriesView() {
  const [categories, setCategories] = useState<CategoryItem[]>(SEED_CATEGORIES);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', parentCategory: 'IT Infrastructure', vatRate: '7.5' });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await apiClient.get<any[]>('/masters/categories');
      if (Array.isArray(data) && data.length > 0) {
        const mapped: CategoryItem[] = data.map((c) => ({
          id: c.id,
          name: c.name,
          code: c.code,
          parentCategory: 'Enterprise Root',
          itemCount: 1,
          vatRate: 5,
          status: 'Active',
        }));
        setCategories(mapped);
      }
    } catch {
      // Keep lively seed categories
    }
  };

  const filtered = useMemo(() => {
    return categories.filter(c =>
      (c.name + ' ' + c.code + ' ' + c.parentCategory).toLowerCase().includes(search.toLowerCase())
    );
  }, [categories, search]);

  const handleCreate = () => {
    if (!form.name || !form.code) return;
    const newCat: CategoryItem = {
      id: `CAT${Date.now()}`,
      name: form.name,
      code: form.code.toUpperCase(),
      parentCategory: form.parentCategory || 'Enterprise Root',
      itemCount: 0,
      vatRate: Number(form.vatRate) || 7.5,
      status: 'Active',
    };
    setCategories(prev => [newCat, ...prev]);
    setForm({ name: '', code: '', parentCategory: 'IT Infrastructure', vatRate: '7.5' });
    setShowModal(false);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Tags className="w-6 h-6 text-blue-500" />
            Product Categories & Tax Hierarchy
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Category tax classes, general ledger accounting maps, and catalog taxonomies
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Categories', value: categories.length, color: 'text-slate-900 dark:text-white' },
          { label: 'Active SKUs Mapped', value: categories.reduce((s, c) => s + c.itemCount, 0), color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Avg VAT Rate', value: `${(categories.reduce((s, c) => s + c.vatRate, 0) / (categories.length || 1)).toFixed(1)}%`, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Parent Groups', value: new Set(categories.map(c => c.parentCategory)).size, color: 'text-purple-600 dark:text-purple-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">{card.label}</div>
            <div className={`text-2xl font-extrabold ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search categories by name, code, parent..."
          className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      {/* Categories Grid/Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No categories match your search
          </div>
        ) : filtered.map(c => (
          <div key={c.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 hover:border-blue-400 dark:hover:border-blue-600 transition">
            <div className="flex justify-between items-start mb-2">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                  {c.code}
                </span>
                <h3 className="font-bold text-slate-900 dark:text-white mt-1.5 text-sm">{c.name}</h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                {c.status}
              </span>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex justify-between">
                <span>Parent Taxonomy:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">{c.parentCategory}</span>
              </div>
              <div className="flex justify-between">
                <span>Standard VAT / Tax:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{c.vatRate}%</span>
              </div>
              <div className="flex justify-between">
                <span>Linked Catalog SKUs:</span>
                <span className="font-bold text-slate-900 dark:text-white">{c.itemCount} items</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Category Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Tags className="w-5 h-5 text-blue-500" /> New Product Category
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Category Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Industrial Automation Components"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Category Code *</label>
                <input
                  value={form.code}
                  onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
                  placeholder="e.g. CAT-AUT"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none uppercase font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Parent Category</label>
                  <input
                    value={form.parentCategory}
                    onChange={e => setForm(p => ({ ...p, parentCategory: e.target.value }))}
                    placeholder="IT Infrastructure"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">VAT Rate (%)</label>
                  <input
                    type="number"
                    value={form.vatRate}
                    onChange={e => setForm(p => ({ ...p, vatRate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
              >
                Create Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
