import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus, Pencil, Trash2, Search, X, Package, AlertCircle, CheckCircle,
  Eye, Barcode, Tag, Layers, Scale, DollarSign, Sliders, Check, HelpCircle,
  Building2, MapPin, Factory, Upload
} from 'lucide-react';
import { BulkProductImportModal } from './BulkProductImportModal';
import { useAppSelector } from '../../app/hooks';
import { useGetBranchesQuery } from '../organization/organizationApi';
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
import { toast } from '../../context/ToastContext';

export function ProductsView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [selectedProductDetails, setSelectedProductDetails] = useState<ProductEnhancedItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);

  const { data, refetch } = useGetProductsEnhancedQuery({ page, search, limit: 30, status: statusFilter || undefined });
  const { data: categoriesDropdown } = useGetCategoriesDropdownQuery();
  const { data: brandsDropdown } = useGetBrandsDropdownQuery();
  const { data: unitsDropdown } = useGetUnitsDropdownQuery();

  const [createProduct, { isLoading: isCreating }] = useCreateProductEnhancedMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductEnhancedMutation();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductEnhancedMutation();
  const [updateProductStatus] = useUpdateProductStatusMutation();

  const currentBranchId = useAppSelector((state) => state.auth.currentBranchId);
  const { data: branches = [] } = useGetBranchesQuery();
  const currentBranch = useMemo(() => {
    if (!currentBranchId || currentBranchId === 'all') return null;
    return branches.find(b => b.id === currentBranchId) || null;
  }, [branches, currentBranchId]);

  const productsList = useMemo(() => {
    return data?.data || [];
  }, [data]);

  const filteredProducts = useMemo(() => {
    return productsList.filter(p => {
      const q = search.toLowerCase();
      const matchSearch =
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q) ||
        (p.brandName || '').toLowerCase().includes(q);
      const matchCategory = !categoryFilter || p.categoryId === categoryFilter;
      const matchBrand = !brandFilter || p.brandId === brandFilter;
      const matchStatus = !statusFilter || p.publishStatus === statusFilter;
      return matchSearch && matchCategory && matchBrand && matchStatus;
    });
  }, [productsList, search, categoryFilter, brandFilter, statusFilter]);

  const categories = categoriesDropdown || [];
  const brands = brandsDropdown || [];
  const units = unitsDropdown || [];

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
    navigate('/product-management/products/create');
  };

  const openEdit = (item: ProductEnhancedItem) => {
    navigate(`/product-management/products/${item.id}/edit`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteProduct(deleteId).unwrap();
      refetch();
      toast.success('Product deleted successfully.', 'Deleted');
    } catch (err: any) {
      toast.error(err?.data?.message || 'An error occurred.', 'Delete Error');
    } finally {
      setDeleteId(null);
    }
  };

  const handleToggleStatus = async (item: ProductEnhancedItem) => {
    const nextStatus = item.publishStatus === 'publish' ? 'draft' : 'publish';
    try {
      await updateProductStatus({ id: item.id, publishStatus: nextStatus }).unwrap();
      refetch();
      toast.success(`Product status set to ${nextStatus}.`, 'Status Updated');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update status', 'Error');
    }
  };

  const totalValue = filteredProducts.reduce((sum, p) => sum + (p.quantity * p.salePrice), 0);
  const lowStockCount = filteredProducts.filter(p => p.quantity <= p.lowStockThreshold).length;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Package className="text-blue-600 dark:text-blue-400" size={24} />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Product Catalog & SKUs</h1>
            <span className="bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {filteredProducts.length} Items
            </span>

            {/* Active Branch Context Pill */}
            {currentBranch ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                <MapPin className="w-3 h-3 text-blue-600" /> Branch: {currentBranch.name} ({currentBranch.code})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                <Building2 className="w-3 h-3 text-indigo-600" /> HQ Overview (All Branches)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Master SKU inventory, pricing matrix, barcode assignments, stock thresholds, and multi-attribute variants
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowBulkImportModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Upload size={15} className="text-indigo-500" /> Bulk CSV Import
          </button>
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
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* Documentation Drawer */}
      {isDocOpen && (
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs space-y-2">
          <div className="flex justify-between items-center font-bold text-blue-900 dark:text-blue-300">
            <span>📖 Product Management Specifications</span>
            <button onClick={() => setIsDocOpen(false)} className="text-blue-500 hover:text-blue-700 cursor-pointer"><X size={14} /></button>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Products support both <strong>Simple Products</strong> and <strong>Variable Products</strong>. Each SKU includes standard purchase costing, retail pricing, minimum safety buffer, and low stock threshold alarms. You can categorize items under multi-level categories, associate brand logos, and attach custom unit conversions.
          </p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Catalog SKUs', value: productsList.length, color: 'text-slate-900 dark:text-white' },
          { label: 'Published & Active', value: productsList.filter(p => p.publishStatus === 'publish').length, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Low Stock Alerts', value: lowStockCount, color: 'text-rose-600 dark:text-rose-400' },
          { label: 'Inventory Valuation', value: `৳${(totalValue / 1000000).toFixed(2)}M`, color: 'text-blue-600 dark:text-blue-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">{card.label}</div>
            <div className={`text-2xl font-extrabold ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Search & Multi-Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by SKU, name, code, barcode, brand..."
            className="w-full pl-10 pr-9 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchInput && (
            <button type="button" onClick={handleClearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X size={14} />
            </button>
          )}
        </div>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
        >
          <option value="" className="dark:bg-slate-900 text-slate-900 dark:text-white">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id} className="dark:bg-slate-900 text-slate-900 dark:text-white">{c.name}</option>)}
        </select>
        <select
          value={brandFilter}
          onChange={e => setBrandFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
        >
          <option value="" className="dark:bg-slate-900 text-slate-900 dark:text-white">All Brands</option>
          {brands.map(b => <option key={b.id} value={b.id} className="dark:bg-slate-900 text-slate-900 dark:text-white">{b.name}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
        >
          <option value="" className="dark:bg-slate-900 text-slate-900 dark:text-white">All Status</option>
          <option value="publish" className="dark:bg-slate-900 text-slate-900 dark:text-white">Published</option>
          <option value="draft" className="dark:bg-slate-900 text-slate-900 dark:text-white">Draft</option>
          <option value="archived" className="dark:bg-slate-900 text-slate-900 dark:text-white">Archived</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
              <tr className="text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="text-left px-4 py-3 font-semibold">SKU & Code</th>
                <th className="text-left px-4 py-3 font-semibold">Product Name</th>
                <th className="text-left px-4 py-3 font-semibold">Category / Brand</th>
                <th className="text-right px-4 py-3 font-semibold">Cost (৳)</th>
                <th className="text-right px-4 py-3 font-semibold">Sale Price (৳)</th>
                <th className="text-center px-4 py-3 font-semibold">Stock Qty</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                    <p>No products match your criteria</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.quantity <= p.lowStockThreshold;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400">{p.sku}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{p.code}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white max-w-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate">{p.name}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase shrink-0 ${
                            p.productType === 'manufactured'
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}>
                            {p.productType === 'manufactured' ? 'Mfg' : 'Trd'}
                          </span>
                        </div>
                        {p.shortDescription && <div className="text-[10px] text-slate-400 font-normal truncate">{p.shortDescription}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">{p.categoryName || 'General'}</div>
                        <div className="text-[10px] text-slate-400">{p.brandName || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-600 dark:text-slate-300">
                        {p.purchasePrice.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {p.salePrice.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-full text-[10px] ${
                          isLow
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {p.quantity} {p.unitSymbol || 'pcs'}
                          {isLow && <span className="text-[9px]">⚠️ Low</span>}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            p.publishStatus === 'publish'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          ● {p.publishStatus}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedProductDetails(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition cursor-pointer"
                            title="Quick View"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition cursor-pointer"
                            title="Edit Product"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteId(p.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                            title="Delete Product"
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



      {/* Quick Details View Modal */}
      {selectedProductDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                  {selectedProductDetails.sku}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1.5">{selectedProductDetails.name}</h3>
              </div>
              <button onClick={() => setSelectedProductDetails(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Category:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedProductDetails.categoryName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Manufacturer Brand:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedProductDetails.brandName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Barcode / EAN-13:</span>
                <span className="font-mono text-slate-900 dark:text-white">{selectedProductDetails.barcode || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Purchase Cost:</span>
                <span className="font-mono text-slate-900 dark:text-white">৳ {selectedProductDetails.purchasePrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Retail Sale Price:</span>
                <span className="font-mono font-bold text-emerald-600 text-sm">৳ {selectedProductDetails.salePrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">In Stock:</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedProductDetails.quantity} {selectedProductDetails.unitSymbol}</span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => setSelectedProductDetails(null)}
                className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 transition cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const p = selectedProductDetails;
                  setSelectedProductDetails(null);
                  openEdit(p);
                }}
                className="flex-1 px-4 py-2 bg-[#4eb529] hover:bg-[#3d9221] text-white rounded-xl font-bold transition cursor-pointer shadow"
              >
                Edit Specification
              </button>
            </div>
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
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Delete Product</h3>
                <p className="text-slate-500 mt-0.5">Are you sure you want to remove this SKU from catalog?</p>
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
      <BulkProductImportModal
        isOpen={showBulkImportModal}
        onClose={() => setShowBulkImportModal(false)}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
