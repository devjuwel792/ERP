import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, Search, X, Settings2, Palette, HelpCircle, Layers } from 'lucide-react';
import {
  useGetAttributesQuery,
  useCreateAttributeMutation,
  useUpdateAttributeMutation,
  useDeleteAttributeMutation,
  useAddAttributeValueMutation,
  useDeleteAttributeValueMutation,
} from './productManagementApi';
import type { AttributeItem, AttributeValueItem } from './productManagementApi';
import { toast } from '../../context/ToastContext';

export function AttributesView() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [selectedAttrForValues, setSelectedAttrForValues] = useState<AttributeItem | null>(null);
  const [editingItem, setEditingItem] = useState<AttributeItem | null>(null);
  const [form, setForm] = useState({ name: '', code: '', isActive: true });
  const [newValueForm, setNewValueForm] = useState({ value: '', hexColor: '#2563eb' });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, refetch } = useGetAttributesQuery({ page: 1, search, limit: 100 });
  const [createAttribute, { isLoading: isCreating }] = useCreateAttributeMutation();
  const [updateAttribute, { isLoading: isUpdating }] = useUpdateAttributeMutation();
  const [deleteAttribute, { isLoading: isDeleting }] = useDeleteAttributeMutation();
  const [addAttributeValue, { isLoading: isAddingVal }] = useAddAttributeValueMutation();
  const [deleteAttributeValue, { isLoading: isDeletingVal }] = useDeleteAttributeValueMutation();

  const attributesList = useMemo(() => {
    return data?.data || [];
  }, [data]);

  const filtered = useMemo(() => {
    return attributesList.filter(a => {
      const q = search.toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        (a.code || '').toLowerCase().includes(q) ||
        (a.values || []).some(v => v.value.toLowerCase().includes(q))
      );
    });
  }, [attributesList, search]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearch('');
  };

  const openCreate = () => {
    setEditingItem(null);
    setForm({ name: '', code: '', isActive: true });
    setIsModalOpen(true);
  };

  const openEdit = (item: AttributeItem) => {
    setEditingItem(item);
    setForm({ name: item.name, code: item.code || '', isActive: item.isActive });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await updateAttribute({ id: editingItem.id, ...form }).unwrap();
        refetch();
        toast.success('Attribute updated successfully.', 'Updated');
      } else {
        await createAttribute({ name: form.name, code: form.code || undefined }).unwrap();
        refetch();
        toast.success('Attribute created successfully.', 'Created');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'An error occurred.', 'Error');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAttribute(deleteId).unwrap();
      refetch();
      toast.success('Attribute deleted successfully.', 'Deleted');
    } catch (err: any) {
      toast.error(err?.data?.message || 'An error occurred.', 'Error');
    } finally {
      setDeleteId(null);
    }
  };

  const handleAddValue = async (attributeId: string) => {
    if (!newValueForm.value.trim()) return;
    try {
      await addAttributeValue({
        attributeId,
        value: newValueForm.value.trim(),
        hexColor: newValueForm.hexColor,
      }).unwrap();
      refetch();
      setNewValueForm({ value: '', hexColor: '#2563eb' });
      toast.success('Attribute value added.', 'Value Added');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to add attribute value', 'Error');
    }
  };

  const handleDeleteValue = async (attributeId: string, valueId: string) => {
    try {
      await deleteAttributeValue({ attributeId, valueId }).unwrap();
      refetch();
      toast.success('Attribute value removed.', 'Value Removed');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete value', 'Error');
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Settings2 className="text-blue-600 dark:text-blue-400" size={24} />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Product Attributes & Variants</h1>
            <span className="ml-2 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {filtered.length} Attributes
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Variable product attributes (color, size, storage), value pills, and multi-variant matrix rules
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
            <Plus size={16} /> Add Attribute
          </button>
        </div>
      </div>

      {/* Documentation Drawer */}
      {isDocOpen && (
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs space-y-2">
          <div className="flex justify-between items-center font-bold text-blue-900 dark:text-blue-300">
            <span>📖 Product Attributes Guide</span>
            <button onClick={() => setIsDocOpen(false)} className="text-blue-500 hover:text-blue-700 cursor-pointer"><X size={14} /></button>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Attributes define the dynamic dimensions of variable products (e.g., Color, Size, Storage, RAM). Each attribute can hold multiple values with optional hex color swatches for visual selector buttons in POS and the web shop.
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
            placeholder="Search attributes by name, code, or value..."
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

      {/* Attributes Grid / List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <Settings2 size={32} className="mx-auto mb-2 opacity-30" />
            <p>No attributes found</p>
          </div>
        ) : (
          filtered.map((attr) => (
            <div key={attr.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 hover:border-blue-400 dark:hover:border-blue-600 transition flex flex-col justify-between space-y-4">
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                      {attr.code}
                    </span>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base mt-1.5">{attr.name}</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(attr)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition cursor-pointer"
                      title="Edit Attribute"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => setDeleteId(attr.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                      title="Delete Attribute"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Values Pills */}
                <div className="mt-3.5 space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                    <span>Registered Values:</span>
                    <span>{(attr.values || []).length} values</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(attr.values || []).map((val) => (
                      <span
                        key={val.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                      >
                        {val.hexColor && (
                          <span
                            className="w-3 h-3 rounded-full border border-black/10 shrink-0"
                            style={{ backgroundColor: val.hexColor }}
                          />
                        )}
                        <span>{val.value}</span>
                        <button
                          onClick={() => handleDeleteValue(attr.id, val.id)}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer ml-0.5"
                          title="Remove value"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    {(attr.values || []).length === 0 && (
                      <span className="text-xs text-slate-400 italic">No values defined yet</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Add Value Form */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Add value to ${attr.name}...`}
                  value={selectedAttrForValues?.id === attr.id ? newValueForm.value : ''}
                  onFocus={() => setSelectedAttrForValues(attr)}
                  onChange={(e) => {
                    setSelectedAttrForValues(attr);
                    setNewValueForm(f => ({ ...f, value: e.target.value }));
                  }}
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="color"
                  value={selectedAttrForValues?.id === attr.id ? newValueForm.hexColor : '#2563eb'}
                  onFocus={() => setSelectedAttrForValues(attr)}
                  onChange={(e) => {
                    setSelectedAttrForValues(attr);
                    setNewValueForm(f => ({ ...f, hexColor: e.target.value }));
                  }}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent shrink-0"
                  title="Color Swatch"
                />
                <button
                  type="button"
                  onClick={() => handleAddValue(attr.id)}
                  className="px-3 py-1.5 bg-[#4eb529] hover:bg-[#3d9221] text-white text-xs font-bold rounded-xl transition cursor-pointer shrink-0 shadow-xs"
                >
                  ＋ Add
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Attribute Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings2 className="text-blue-600" size={18} />
                {editingItem ? 'Edit Attribute' : 'Create New Attribute'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Attribute Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value, code: f.code || e.target.value.toUpperCase().replace(/\s+/g, '_') }))}
                  required
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Color, Size, Storage, Voltage"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Attribute Code</label>
                <input
                  type="text"
                  value={form.code}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono"
                  placeholder="COLOR, SIZE, RAM"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="attrActive"
                  checked={form.isActive}
                  onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))}
                  className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                />
                <label htmlFor="attrActive" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Attribute is Active & Available for Variants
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
                  {editingItem ? 'Update Attribute' : 'Save Attribute'}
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
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Delete Attribute</h3>
                <p className="text-slate-500 mt-0.5">Deleting will remove all variant values attached.</p>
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
