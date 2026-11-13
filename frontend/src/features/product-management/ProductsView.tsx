import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, Search, X, Package, AlertCircle, CheckCircle } from 'lucide-react';
import {
  useGetProductsEnhancedQuery,
  useGetCategoriesDropdownQuery,
  useGetBrandsDropdownQuery,
  useGetUnitsDropdownQuery,
  useCreateProductEnhancedMutation,
  useUpdateProductEnhancedMutation,
  useDeleteProductEnhancedMutation,
  useUpdateProductStatusMutation,
} from './productManagementApi';
import type { ProductEnhancedItem } from './productManagementApi';

interface ProductFormData {
  name: string;
  code: string;
  sku: string;
  barcode: string;
  description: string;
  shortDescription: string;
  categoryId: string;
  brandId: string;
  unitId: string;
  purchasePrice: number;
  salePrice: number;
  standardCost: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  publishStatus: string;
  manageStock: boolean;
  soldIndividually: boolean;
  lowStockThreshold: number;
  quantity: number;
  isActive: boolean;
}

const defaultForm: ProductFormData = {
  name: '', code: '', sku: '', barcode: '', description: '', shortDescription: '',
  categoryId: '', brandId: '', unitId: '',
  purchasePrice: 0, salePrice: 0, standardCost: 0,
  minStock: 0, maxStock: 1000, reorderPoint: 10,
  publishStatus: 'publish', manageStock: true, soldIndividually: false,
  lowStockThreshold: 1, quantity: 0, isActive: true,
};

export function ProductsView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductEnhancedItem | null>(null);
  const [form, setForm] = useState<ProductFormData>(defaultForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data, isLoading, isFetching } = useGetProductsEnhancedQuery({ page, search, limit: 15, status: statusFilter || undefined });
  const { data: categoriesDropdown } = useGetCategoriesDropdownQuery();
  const { data: brandsDropdown } = useGetBrandsDropdownQuery();
  const { data: unitsDropdown } = useGetUnitsDropdownQuery();
  const [createProduct, { isLoading: isCreating }] = useCreateProductEnhancedMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductEnhancedMutation();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductEnhancedMutation();
  const [updateProductStatus] = useUpdateProductStatusMutation();

  const products = data?.data ?? [];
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

  const openEdit = (item: ProductEnhancedItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      code: item.code ?? '',
      sku: item.sku ?? '',
      barcode: item.barcode ?? '',
      description: item.description ?? '',
      shortDescription: item.shortDescription ?? '',
      categoryId: item.categoryId ?? '',
      brandId: item.brandId ?? '',
      unitId: item.unitId ?? '',
      purchasePrice: item.purchasePrice ?? 0,
      salePrice: item.salePrice ?? 0,
      standardCost: item.standardCost ?? 0,
      minStock: item.minStock ?? 0,
      maxStock: item.maxStock ?? 1000,
      reorderPoint: item.reorderPoint ?? 10,
      publishStatus: item.publishStatus ?? 'publish',
      manageStock: item.manageStock ?? true,
      soldIndividually: item.soldIndividually ?? false,
      lowStockThreshold: item.lowStockThreshold ?? 1,
      quantity: item.quantity ?? 0,
      isActive: item.isActive ?? true,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await updateProduct({
          id: editingItem.id,
          name: form.name,
          code: form.code || undefined,
          sku: form.sku || undefined,
          barcode: form.barcode || undefined,
          description: form.description || undefined,
          shortDescription: form.shortDescription || undefined,
          categoryId: form.categoryId || undefined,
          brandId: form.brandId || undefined,
          unitId: form.unitId || undefined,
          purchasePrice: form.purchasePrice,
          salePrice: form.salePrice,
          standardCost: form.standardCost,
          minStock: form.minStock,
          maxStock: form.maxStock,
          reorderPoint: form.reorderPoint,
          publishStatus: form.publishStatus,
          manageStock: form.manageStock,
          soldIndividually: form.soldIndividually,
          lowStockThreshold: form.lowStockThreshold,
          quantity: form.quantity,
          isActive: form.isActive,
        }).unwrap();
        showToast('success', t('Product updated successfully.'));
      } else {
        await createProduct({
          code: form.code || `PRD-${Date.now().toString().slice(-6)}`,
          sku: form.sku,
          name: form.name,
          barcode: form.barcode || undefined,
          description: form.description || undefined,
          shortDescription: form.shortDescription || undefined,
          categoryId: form.categoryId || undefined,
          brandId: form.brandId || undefined,
          unitId: form.unitId || undefined,
          purchasePrice: form.purchasePrice,
          salePrice: form.salePrice,
          standardCost: form.standardCost,
          minStock: form.minStock,
          maxStock: form.maxStock,
          reorderPoint: form.reorderPoint,
          publishStatus: form.publishStatus,
          manageStock: form.manageStock,
          soldIndividually: form.soldIndividually,
          lowStockThreshold: form.lowStockThreshold,
          quantity: form.quantity,
        }).unwrap();
        showToast('success', t('Product created successfully.'));
      }
      setIsModalOpen(false);
    } catch (err: any) {
      showToast('error', err?.data?.message || t('An error occurred.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteProduct(deleteId).unwrap();
      showToast('success', t('Product deleted successfully.'));
    } catch (err: any) {
      showToast('error', err?.data?.message || t('An error occurred.'));
    } finally {
      setDeleteId(null);
    }
  };

  const handleToggleStatus = async (item: ProductEnhancedItem) => {
    const newStatus = item.publishStatus === 'publish' ? 'draft' : 'publish';
    try {
      await updateProductStatus({ id: item.id, publishStatus: newStatus }).unwrap();
      showToast('success', t('Product status updated successfully.'));
    } catch (err: any) {
      showToast('error', err?.data?.message || t('An error occurred.'));
    }
  };

  const inputClass = 'w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white text-sm ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="text-indigo-600" size={22} />
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">{t('Products')}</h2>
          <span className="ml-2 bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded-full">{total}</span>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={16} />
          {t('Add Product')}
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('Search products...')}
              className="w-full pl-9 pr-8 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchInput && (
              <button type="button" onClick={handleClearSearch} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>
          <button type="submit" className="px-4 py-2 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-gray-700 dark:text-gray-200 transition-colors">
            {t('Search')}
          </button>
        </form>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">{t('All Statuses')}</option>
          <option value="publish">{t('Published')}</option>
          <option value="draft">{t('Draft')}</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Name')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('SKU')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Category')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Brand')}</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Sale Price')}</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Qty')}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Status')}</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {isLoading || isFetching ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400 dark:text-gray-500">
                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                    <p>{t('No products found')}</p>
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{product.name}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300 font-mono text-xs">{product.sku}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{product.categoryName ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{product.brandName ?? '—'}</td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-gray-100 font-medium">${(product.salePrice ?? 0).toFixed(2)}</td>
                    <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-300">{product.quantity ?? 0}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleStatus(product)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${product.publishStatus === 'publish' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'}`}
                        title={t('Toggle status')}
                      >
                        {product.publishStatus === 'publish' ? t('Published') : t('Draft')}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(product)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                          title={t('Edit')}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteId(product.id)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                          title={t('Delete')}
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-400">
            <span>{t('Page')} {page} {t('of')} {totalPages} ({total} {t('total')})</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 rounded border border-gray-200 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                {t('Prev')}
              </button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 rounded border border-gray-200 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                {t('Next')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {editingItem ? t('Edit Product') : t('Add Product')}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>{t('Name')} <span className="text-red-500">*</span></label>
                  <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className={inputClass} placeholder={t('e.g. Wireless Mouse')} />
                </div>
                <div>
                  <label className={labelClass}>{t('SKU')} <span className="text-red-500">*</span></label>
                  <input type="text" value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} required className={inputClass} placeholder={t('e.g. WM-001')} />
                </div>
                <div>
                  <label className={labelClass}>{t('Code')}</label>
                  <input type="text" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className={inputClass} placeholder={t('Auto-generated if empty')} disabled={!!editingItem} />
                </div>
                <div>
                  <label className={labelClass}>{t('Barcode')}</label>
                  <input type="text" value={form.barcode} onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Category')}</label>
                  <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))} className={inputClass}>
                    <option value="">{t('Select category')}</option>
                    {(categoriesDropdown ?? []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{t('Brand')}</label>
                  <select value={form.brandId} onChange={e => setForm(f => ({ ...f, brandId: e.target.value }))} className={inputClass}>
                    <option value="">{t('Select brand')}</option>
                    {(brandsDropdown ?? []).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{t('Unit')}</label>
                  <select value={form.unitId} onChange={e => setForm(f => ({ ...f, unitId: e.target.value }))} className={inputClass}>
                    <option value="">{t('Select unit')}</option>
                    {(unitsDropdown ?? []).map(u => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{t('Status')}</label>
                  <select value={form.publishStatus} onChange={e => setForm(f => ({ ...f, publishStatus: e.target.value }))} className={inputClass}>
                    <option value="publish">{t('Published')}</option>
                    <option value="draft">{t('Draft')}</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>{t('Purchase Price')}</label>
                  <input type="number" step="0.01" min="0" value={form.purchasePrice} onChange={e => setForm(f => ({ ...f, purchasePrice: parseFloat(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Sale Price')}</label>
                  <input type="number" step="0.01" min="0" value={form.salePrice} onChange={e => setForm(f => ({ ...f, salePrice: parseFloat(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Standard Cost')}</label>
                  <input type="number" step="0.01" min="0" value={form.standardCost} onChange={e => setForm(f => ({ ...f, standardCost: parseFloat(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Quantity')}</label>
                  <input type="number" step="0.01" min="0" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: parseFloat(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Min Stock')}</label>
                  <input type="number" min="0" value={form.minStock} onChange={e => setForm(f => ({ ...f, minStock: parseInt(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Max Stock')}</label>
                  <input type="number" min="0" value={form.maxStock} onChange={e => setForm(f => ({ ...f, maxStock: parseInt(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Reorder Point')}</label>
                  <input type="number" min="0" value={form.reorderPoint} onChange={e => setForm(f => ({ ...f, reorderPoint: parseInt(e.target.value) || 0 }))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>{t('Low Stock Threshold')}</label>
                  <input type="number" step="0.01" min="0" value={form.lowStockThreshold} onChange={e => setForm(f => ({ ...f, lowStockThreshold: parseFloat(e.target.value) || 0 }))} className={inputClass} />
                </div>
              </div>
              <div>
                <label className={labelClass}>{t('Short Description')}</label>
                <input type="text" value={form.shortDescription} onChange={e => setForm(f => ({ ...f, shortDescription: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t('Description')}</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className={inputClass} />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input type="checkbox" checked={form.manageStock} onChange={e => setForm(f => ({ ...f, manageStock: e.target.checked }))} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  {t('Manage Stock')}
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input type="checkbox" checked={form.soldIndividually} onChange={e => setForm(f => ({ ...f, soldIndividually: e.target.checked }))} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  {t('Sold Individually')}
                </label>
                {editingItem && (
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                    {t('Active')}
                  </label>
                )}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 text-sm font-medium border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="flex-1 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors"
                >
                  {isCreating || isUpdating ? t('Saving...') : editingItem ? t('Update') : t('Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <Trash2 className="text-red-600 dark:text-red-400" size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t('Delete Product')}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('This action cannot be undone.')}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                {t('Cancel')}
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 text-sm font-medium bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-lg transition-colors"
              >
                {isDeleting ? t('Deleting...') : t('Delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}