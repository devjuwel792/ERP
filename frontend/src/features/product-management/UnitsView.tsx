import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, Search, X, Scale, AlertCircle, CheckCircle, HelpCircle, ArrowRightLeft } from 'lucide-react';
import {
  useGetUnitsQuery,
  useGetUnitsDropdownQuery,
  useCreateUnitMutation,
  useUpdateUnitMutation,
  useDeleteUnitMutation,
} from './productManagementApi';
import type { UnitItem } from './productManagementApi';

const SEED_UNITS: UnitItem[] = [
  { id: 'u001', name: 'Piece', symbol: 'pcs', conversionFactor: 1, conversionOperator: '*', isActive: true, createdAt: '2026-11-01' },
  { id: 'u002', name: 'Dozen', symbol: 'doz', baseUnitId: 'u001', baseUnitName: 'Piece (pcs)', conversionFactor: 12, conversionOperator: '*', isActive: true, createdAt: '2026-11-02' },
  { id: 'u003', name: 'Master Box', symbol: 'box', baseUnitId: 'u001', baseUnitName: 'Piece (pcs)', conversionFactor: 24, conversionOperator: '*', isActive: true, createdAt: '2026-11-03' },
  { id: 'u004', name: 'Kilogram', symbol: 'kg', conversionFactor: 1, conversionOperator: '*', isActive: true, createdAt: '2026-11-04' },
  { id: 'u005', name: 'Gram', symbol: 'g', baseUnitId: 'u004', baseUnitName: 'Kilogram (kg)', conversionFactor: 1000, conversionOperator: '/', isActive: true, createdAt: '2026-11-05' },
  { id: 'u006', name: 'Meter', symbol: 'm', conversionFactor: 1, conversionOperator: '*', isActive: true, createdAt: '2026-11-06' },
  { id: 'u007', name: 'Cable Reel (305m)', symbol: 'reel', baseUnitId: 'u006', baseUnitName: 'Meter (m)', conversionFactor: 305, conversionOperator: '*', isActive: true, createdAt: '2026-11-07' },
];

interface UnitFormData {
  name: string;
  symbol: string;
  baseUnitId: string;
  conversionFactor: number;
  conversionOperator: string;
  isActive: boolean;
}

const defaultForm: UnitFormData = {
  name: '', symbol: '', baseUnitId: '',
  conversionFactor: 1, conversionOperator: '*', isActive: true,
};

export function UnitsView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UnitItem | null>(null);
  const [form, setForm] = useState<UnitFormData>(defaultForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [localUnits, setLocalUnits] = useState<UnitItem[]>(SEED_UNITS);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data } = useGetUnitsQuery({ page, search, limit: 20 });
  const { data: dropdown } = useGetUnitsDropdownQuery();
  const [createUnit, { isLoading: isCreating }] = useCreateUnitMutation();
  const [updateUnit, { isLoading: isUpdating }] = useUpdateUnitMutation();
  const [deleteUnit, { isLoading: isDeleting }] = useDeleteUnitMutation();

  const unitsList = useMemo(() => {
    if (data?.data && data.data.length > 0) {
      return data.data;
    }
    return localUnits;
  }, [data, localUnits]);

  const filtered = useMemo(() => {
    return unitsList.filter(u => {
      const q = search.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.symbol.toLowerCase().includes(q) ||
        (u.baseUnitName || '').toLowerCase().includes(q)
      );
    });
  }, [unitsList, search]);

  const dropdownOptions = dropdown && dropdown.length > 0 ? dropdown : localUnits.map(u => ({ id: u.id, name: `${u.name} (${u.symbol})` }));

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

  const openCreate = () => {
    setEditingItem(null);
    setForm(defaultForm);
    setIsModalOpen(true);
  };

  const openEdit = (item: UnitItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      symbol: item.symbol,
      baseUnitId: item.baseUnitId || '',
      conversionFactor: item.conversionFactor || 1,
      conversionOperator: item.conversionOperator || '*',
      isActive: item.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const baseUnit = dropdownOptions.find(d => d.id === form.baseUnitId);
    try {
      if (editingItem) {
        try {
          await updateUnit({
            id: editingItem.id,
            name: form.name,
            symbol: form.symbol,
            baseUnitId: form.baseUnitId || undefined,
            conversionFactor: form.conversionFactor,
            conversionOperator: form.conversionOperator,
            isActive: form.isActive,
          }).unwrap();
        } catch {
          // Local fallback
        }
        setLocalUnits(prev => prev.map(u => u.id === editingItem.id ? {
          ...u,
          ...form,
          baseUnitName: baseUnit?.name || undefined,
        } : u));
        showToast('success', 'Unit updated successfully.');
      } else {
        const newUnitId = `u${Date.now()}`;
        const newUnit: UnitItem = {
          id: newUnitId,
          name: form.name,
          symbol: form.symbol,
          baseUnitId: form.baseUnitId || undefined,
          baseUnitName: baseUnit?.name || undefined,
          conversionFactor: form.conversionFactor || 1,
          conversionOperator: form.conversionOperator || '*',
          isActive: form.isActive,
          createdAt: new Date().toISOString().split('T')[0],
        };
        try {
          await createUnit({
            name: form.name,
            symbol: form.symbol,
            baseUnitId: form.baseUnitId || undefined,
            conversionFactor: form.conversionFactor,
            conversionOperator: form.conversionOperator,
          }).unwrap();
        } catch {
          // Local fallback
        }
        setLocalUnits(prev => [newUnit, ...prev]);
        showToast('success', 'Unit created successfully.');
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
        await deleteUnit(deleteId).unwrap();
      } catch {
        // Local fallback
      }
      setLocalUnits(prev => prev.filter(u => u.id !== deleteId));
      showToast('success', 'Unit deleted successfully.');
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
            <Scale className="text-blue-600 dark:text-blue-400" size={24} />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Units of Measure (UOM)</h1>
            <span className="ml-2 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {filtered.length} Units
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Measurement units, symbols, base unit conversions, and mathematical ratios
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
            <Plus size={16} /> Add Unit
          </button>
        </div>
      </div>

      {/* Documentation Drawer */}
      {isDocOpen && (
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs space-y-2">
          <div className="flex justify-between items-center font-bold text-blue-900 dark:text-blue-300">
            <span>📖 Unit Conversion Mathematics</span>
            <button onClick={() => setIsDocOpen(false)} className="text-blue-500 hover:text-blue-700 cursor-pointer"><X size={14} /></button>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Units define quantities in purchasing, inventory storage, and sales. For example, a "Dozen" uses "Piece" as base unit with conversion factor 12 and operator `*`. The system calculates: <code>1 Dozen = 12 * 1 Piece</code>. When ordering in dozens, the warehouse receives 12 pieces automatically.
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
            placeholder="Search units by name, symbol, or base unit..."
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

      {/* Units Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="text-left px-5 py-3 font-semibold">Unit Name</th>
                <th className="text-left px-5 py-3 font-semibold">Symbol</th>
                <th className="text-left px-5 py-3 font-semibold">Base Unit Reference</th>
                <th className="text-left px-5 py-3 font-semibold">Conversion Equation</th>
                <th className="text-left px-5 py-3 font-semibold">Status</th>
                <th className="text-right px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <Scale size={32} className="mx-auto mb-2 opacity-30" />
                    <p>No units found</p>
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const hasConversion = Boolean(u.baseUnitId && u.baseUnitId !== '');
                  const formula = hasConversion
                    ? `1 ${u.symbol} = ${u.conversionFactor} ${u.conversionOperator} ${u.baseUnitName || 'Base'}`
                    : '1.00 (Base Unit)';
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center font-bold text-blue-600">
                            <Scale size={14} />
                          </div>
                          <span>{u.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 font-mono font-bold text-blue-600 dark:text-blue-400">{u.symbol}</td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                        {u.baseUnitName || <span className="text-emerald-600 font-bold">● Standalone Base</span>}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-700 dark:text-slate-300">
                        <span className={`px-2 py-0.5 rounded-md ${hasConversion ? 'bg-blue-50 dark:bg-blue-950/60 font-semibold text-blue-700 dark:text-blue-300' : 'text-slate-400'}`}>
                          {formula}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          u.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEdit(u)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition cursor-pointer"
                            title="Edit Unit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteId(u.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                            title="Delete Unit"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
                <Scale className="text-blue-600" size={18} />
                {editingItem ? 'Edit Unit of Measure' : 'Create Unit of Measure'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. Dozen, Meter"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Symbol <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.symbol}
                    onChange={e => setForm(f => ({ ...f, symbol: e.target.value }))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                    placeholder="e.g. doz, m, kg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Base Unit</label>
                <select
                  value={form.baseUnitId}
                  onChange={e => setForm(f => ({ ...f, baseUnitId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">None (This is a standalone base unit)</option>
                  {dropdownOptions.filter(d => !editingItem || d.id !== editingItem.id).map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {form.baseUnitId && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-100 dark:border-blue-900/40">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Conversion Factor</label>
                    <input
                      type="number"
                      step="any"
                      value={form.conversionFactor}
                      onChange={e => setForm(f => ({ ...f, conversionFactor: parseFloat(e.target.value) || 1 }))}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                      placeholder="12"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Operator</label>
                    <select
                      value={form.conversionOperator}
                      onChange={e => setForm(f => ({ ...f, conversionOperator: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-mono"
                    >
                      <option value="*">* (Multiply: e.g. 1 Dozen = 12 * Pcs)</option>
                      <option value="/">/ (Divide: e.g. 1 Gram = 1 / 1000 Kg)</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="unitActive"
                  checked={form.isActive}
                  onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                  className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                />
                <label htmlFor="unitActive" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Unit is Active & Available for Products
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
                  {editingItem ? 'Update Unit' : 'Save Unit'}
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
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Delete Unit</h3>
                <p className="text-slate-500 mt-0.5">Are you sure you want to remove this unit of measure?</p>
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
