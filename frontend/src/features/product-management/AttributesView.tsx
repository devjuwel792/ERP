import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, Search, X, Settings2, AlertCircle, CheckCircle, ChevronDown, ChevronUp, Palette } from 'lucide-react';
import {
  useGetAttributesQuery,
  useGetAttributeByIdQuery,
  useCreateAttributeMutation,
  useUpdateAttributeMutation,
  useDeleteAttributeMutation,
  useAddAttributeValueMutation,
  useUpdateAttributeValueMutation,
  useDeleteAttributeValueMutation,
} from './productManagementApi';
import type { AttributeItem, AttributeValueItem } from './productManagementApi';

// ---- Attribute Values Panel ----
function AttributeValuesPanel({ attributeId, tenantAttributeName }: { attributeId: string; tenantAttributeName: string }) {
  const { t } = useTranslation();
  const { data: attr, isLoading } = useGetAttributeByIdQuery(attributeId);
  const [addValue, { isLoading: isAdding }] = useAddAttributeValueMutation();
  const [updateValue, { isLoading: isUpdating }] = useUpdateAttributeValueMutation();
  const [deleteValue, { isLoading: isDeleting }] = useDeleteAttributeValueMutation();
  const [newValue, setNewValue] = useState('');
  const [newColor, setNewColor] = useState('#6366f1');
  const [editingValue, setEditingValue] = useState<AttributeValueItem | null>(null);
  const [editForm, setEditForm] = useState({ value: '', hexColor: '' });
  const [deleteValueId, setDeleteValueId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const values = attr?.values ?? [];

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 2500);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim()) return;
    try {
      await addValue({ attributeId, value: newValue.trim(), hexColor: newColor }).unwrap();
      setNewValue('');
      setNewColor('#6366f1');
      showToast('success', 'Value added.');
    } catch (err: any) {
      showToast('error', err?.data?.message || 'Error adding value.');
    }
  };

  const handleEditSave = async () => {
    if (!editingValue) return;
    try {
      await updateValue({ attributeId, valueId: editingValue.id, value: editForm.value, hexColor: editForm.hexColor }).unwrap();
      setEditingValue(null);
      showToast('success', 'Value updated.');
    } catch (err: any) {
      showToast('error', err?.data?.message || 'Error updating value.');
    }
  };

  const handleDelete = async () => {
    if (!deleteValueId) return;
    try {
      await deleteValue({ attributeId, valueId: deleteValueId }).unwrap();
      showToast('success', 'Value deleted.');
    } catch (err: any) {
      showToast('error', err?.data?.message || 'Error deleting value.');
    } finally {
      setDeleteValueId(null);
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 px-4 py-4">
      {toast && (
        <div className={`mb-3 flex items-center gap-2 px-3 py-2 rounded-lg text-white text-xs ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.type === 'success' ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
          {toast.message}
        </div>
      )}
      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
        <Palette size={14} className="text-indigo-500" />
        {t('Values for')}: <span className="text-indigo-600 dark:text-indigo-400">{tenantAttributeName}</span>
      </h4>

      {/* Add new value form */}
      <form onSubmit={handleAdd} className="flex items-center gap-2 mb-4">
        <input
          type="text" value={newValue} onChange={e => setNewValue(e.target.value)}
          placeholder={t('New value...')}
          className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)} className="w-9 h-9 rounded-lg cursor-pointer border border-gray-300 dark:border-gray-600" title={t('Pick color')} />
        <button type="submit" disabled={isAdding || !newValue.trim()} className="flex items-center gap-1 px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg transition-colors">
          <Plus size={14} />
          {t('Add')}
        </button>
      </form>

      {/* Values list */}
      {isLoading ? (
        <div className="text-sm text-gray-400">{t('Loading...')}</div>
      ) : values.length === 0 ? (
        <div className="text-sm text-gray-400 py-2">{t('No values yet. Add one above.')}</div>
      ) : (
        <div className="space-y-1">
          {values.map(v => (
            <div key={v.id} className="flex items-center justify-between bg-white dark:bg-gray-800 px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700">
              {editingValue?.id === v.id ? (
                <div className="flex items-center gap-2 flex-1 mr-2">
                  <input type="text" value={editForm.value} onChange={e => setEditForm(f => ({ ...f, value: e.target.value }))} className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                  <input type="color" value={editForm.hexColor} onChange={e => setEditForm(f => ({ ...f, hexColor: e.target.value }))} className="w-8 h-8 rounded cursor-pointer border border-gray-300" />
                  <button onClick={handleEditSave} disabled={isUpdating} className="px-2 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50">{t('Save')}</button>
                  <button onClick={() => setEditingValue(null)} className="px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">{t('Cancel')}</button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    {v.hexColor && <div className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: v.hexColor }} />}
                    <span className="text-sm text-gray-800 dark:text-gray-200">{v.value}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${v.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500'}`}>{v.isActive ? t('Active') : t('Inactive')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditingValue(v); setEditForm({ value: v.value, hexColor: v.hexColor ?? '#6366f1' }); }} className="p-1 rounded text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"><Pencil size={13} /></button>
                    <button onClick={() => setDeleteValueId(v.id)} className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"><Trash2 size={13} /></button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Delete value confirm */}
      {deleteValueId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-xs p-5">
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">{t('Delete this attribute value?')}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteValueId(null)} className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">{t('Cancel')}</button>
              <button onClick={handleDelete} disabled={isDeleting} className="flex-1 px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg">{isDeleting ? t('Deleting...') : t('Delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Main View ----
export function AttributesView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AttributeItem | null>(null);
  const [form, setForm] = useState({ name: '', code: '', isActive: true });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data, isLoading, isFetching } = useGetAttributesQuery({ page, search, limit: 15 });
  const [createAttribute, { isLoading: isCreating }] = useCreateAttributeMutation();
  const [updateAttribute, { isLoading: isUpdating }] = useUpdateAttributeMutation();
  const [deleteAttribute, { isLoading: isDeleting }] = useDeleteAttributeMutation();

  const attributes = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const openCreate = () => {
    setEditingItem(null);
    setForm({ name: '', code: '', isActive: true });
    setIsModalOpen(true);
  };

  const openEdit = (item: AttributeItem) => {
    setEditingItem(item);
    setForm({ name: item.name, code: item.code ?? '', isActive: item.isActive });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await updateAttribute({ id: editingItem.id, name: form.name, code: form.code || undefined, isActive: form.isActive }).unwrap();
        showToast('success', 'Attribute updated successfully.');
      } else {
        await createAttribute({ name: form.name, code: form.code || undefined }).unwrap();
        showToast('success', 'Attribute created successfully.');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      showToast('error', err?.data?.message || 'An error occurred.');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAttribute(deleteId).unwrap();
      showToast('success', 'Attribute deleted successfully.');
      if (expandedId === deleteId) setExpandedId(null);
    } catch (err: any) {
      showToast('error', err?.data?.message || 'An error occurred.');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white text-sm ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 className="text-indigo-600" size={22} />
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">{t('Attributes')}</h2>
          <span className="ml-2 bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded-full">{total}</span>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus size={16} />
          {t('Add Attribute')}
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder={t('Search attributes...')} className="w-full pl-9 pr-8 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          {searchInput && <button type="button" onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={14} /></button>}
        </div>
        <button type="submit" className="px-4 py-2 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-gray-700 dark:text-gray-200 transition-colors">{t('Search')}</button>
      </form>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
        {isLoading || isFetching ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded-lg animate-pulse" />)}
          </div>
        ) : attributes.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Settings2 size={32} className="mx-auto mb-2 opacity-30" />
            <p>{t('No attributes found')}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {attributes.map(attr => (
              <div key={attr.id}>
                <div className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                  <div className="flex items-center gap-3 flex-1">
                    <button
                      onClick={() => setExpandedId(expandedId === attr.id ? null : attr.id)}
                      className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                      aria-label={expandedId === attr.id ? t('Collapse') : t('Expand')}
                    >
                      {expandedId === attr.id ? <ChevronUp size={16} className="text-indigo-600" /> : <ChevronDown size={16} className="text-gray-400" />}
                    </button>
                    <div>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{attr.name}</span>
                      {attr.code && <span className="ml-2 text-xs text-gray-400 font-mono">{attr.code}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${attr.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'}`}>
                      {attr.isActive ? t('Active') : t('Inactive')}
                    </span>
                    <button
                      onClick={() => setExpandedId(expandedId === attr.id ? null : attr.id)}
                      className="text-xs text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:underline"
                    >
                      {t('Manage Values')}
                    </button>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(attr)} className="p-1.5 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors" title={t('Edit')}><Pencil size={15} /></button>
                      <button onClick={() => setDeleteId(attr.id)} className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors" title={t('Delete')}><Trash2 size={15} /></button>
                    </div>
                  </div>
                </div>
                {expandedId === attr.id && (
                  <AttributeValuesPanel attributeId={attr.id} tenantAttributeName={attr.name} />
                )}
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400">
            <span>{t('Page')} {page} {t('of')} {totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 rounded border border-gray-200 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">{t('Prev')}</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 rounded border border-gray-200 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">{t('Next')}</button>
            </div>
          </div>
        )}
      </div>

      {/* Attribute Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{editingItem ? t('Edit Attribute') : t('Add Attribute')}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('Name')} <span className="text-red-500">*</span></label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder={t('e.g. Color, Size')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('Code')}</label>
                <input type="text" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="COLOR" />
              </div>
              {editingItem && (
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'}`}>
                    <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <span className="text-sm text-gray-700 dark:text-gray-300">{form.isActive ? t('Active') : t('Inactive')}</span>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">{t('Cancel')}</button>
                <button type="submit" disabled={isCreating || isUpdating} className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors">
                  {isCreating || isUpdating ? t('Saving...') : editingItem ? t('Update') : t('Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center"><Trash2 className="text-red-600" size={20} /></div>
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t('Delete Attribute')}</h3>
                <p className="text-sm text-gray-500">{t('All values will also be deleted.')}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">{t('Cancel')}</button>
              <button onClick={handleDelete} disabled={isDeleting} className="flex-1 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-lg">{isDeleting ? t('Deleting...') : t('Delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
