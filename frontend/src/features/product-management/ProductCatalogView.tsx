import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package,
  Plus,
  Search,
  Filter,
  Grid,
  List,
  Pencil,
  Trash2,
  ExternalLink,
  Layers,
  Tag,
  DollarSign,
  Boxes,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Building2,
  Sliders,
  Sparkles,
  RefreshCw,
  Eye,
  Check,
  X,
  Factory,
  Hash,
  Upload,
  QrCode,
  FileText,
} from 'lucide-react';
import {
  useGetProductsEnhancedQuery,
  useGetCategoriesDropdownQuery,
  useGetBrandsDropdownQuery,
  useDeleteProductEnhancedMutation,
  useUpdateProductStatusMutation,
  useGetProductSerialsQuery,
  useGetProductExtrasQuery,
  type ProductEnhancedItem,
} from './productManagementApi';
import { BulkProductImportModal } from './BulkProductImportModal';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useAppSelector } from '../../app/hooks';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function ProductCatalogView() {
  const { confirm } = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const currentBranchId = useAppSelector((state) => state.auth.currentBranchId);
  const { data: branches = [] } = useGetBranchesQuery();
  const activeBranch = branches.find((b) => b.id === currentBranchId) || branches[0];

  // Queries
  const { data: productsData, isLoading, refetch } = useGetProductsEnhancedQuery({ page: 1, limit: 100 });
  const { data: categories = [] } = useGetCategoriesDropdownQuery();
  const { data: brands = [] } = useGetBrandsDropdownQuery();

  const [deleteProduct] = useDeleteProductEnhancedMutation();
  const [updateStatus] = useUpdateProductStatusMutation();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('view') === 'table' ? 'TABLE' : 'GRID';

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('ALL');
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>(initialMode);
  const [previewProduct, setPreviewProduct] = useState<ProductEnhancedItem | null>(null);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);

  const { data: previewSerials = [] } = useGetProductSerialsQuery(previewProduct?.id || '', {
    skip: !previewProduct?.id || !previewProduct?.isSerialProduct,
  });
  const { data: previewExtras } = useGetProductExtrasQuery(previewProduct?.id || '', {
    skip: !previewProduct?.id,
  });

  const parsedPreviewSpecs = useMemo(() => {
    try {
      const list = JSON.parse(previewExtras?.specificationsJson || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [previewExtras]);

  const parsedPreviewDocs = useMemo(() => {
    try {
      const list = JSON.parse(previewExtras?.documentsJson || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [previewExtras]);

  const handleSetViewMode = (mode: 'GRID' | 'TABLE') => {
    setViewMode(mode);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (mode === 'TABLE') next.set('view', 'table');
      else next.delete('view');
      return next;
    }, { replace: true });
  };

  const rawProducts: ProductEnhancedItem[] = useMemo(() => {
    if (!productsData) return [];
    if (Array.isArray(productsData)) return productsData;
    if (Array.isArray((productsData as any).data)) return (productsData as any).data;
    if (Array.isArray((productsData as any).items)) return (productsData as any).items;
    return [];
  }, [productsData]);

  // Filtered
  const filteredProducts = useMemo(() => {
    return rawProducts.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.barcode && p.barcode.includes(searchQuery));

      const matchCategory =
        selectedCategoryTab === 'ALL' || p.categoryId === selectedCategoryTab;

      const matchBrand =
        selectedBrandFilter === 'ALL' || p.brandId === selectedBrandFilter;

      const qty = p.quantity ?? 0;
      const lowThreshold = p.lowStockThreshold ?? 5;
      const matchStock =
        stockFilter === 'ALL'
          ? true
          : stockFilter === 'IN_STOCK'
          ? qty > lowThreshold
          : stockFilter === 'LOW_STOCK'
          ? qty > 0 && qty <= lowThreshold
          : qty <= 0;

      return matchSearch && matchCategory && matchBrand && matchStock;
    });
  }, [rawProducts, searchQuery, selectedCategoryTab, selectedBrandFilter, stockFilter]);

  // KPIs
  const totalValuation = useMemo(() => {
    return rawProducts.reduce((acc, p) => acc + (p.salePrice || 0) * (p.quantity || 0), 0);
  }, [rawProducts]);

  const outOfStockCount = useMemo(() => {
    return rawProducts.filter((p) => (p.quantity || 0) <= 0).length;
  }, [rawProducts]);

  const activeCatalogCount = useMemo(() => {
    return rawProducts.filter((p) => p.publishStatus === 'publish' && p.isActive).length;
  }, [rawProducts]);

  const handleDelete = async (id: string, name: string) => {
    const confirmed = await confirm({
      title: 'Delete Product?',
      message: `Are you sure you want to delete product "${name}"? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      identifier: name,
    });
    if (!confirmed) return;

    try {
      await deleteProduct(id).unwrap();
      refetch();
      toast.success('Product deleted successfully');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete product.');
    }
  };

  const handleToggleStatus = async (p: ProductEnhancedItem) => {
    const nextStatus = p.publishStatus === 'publish' ? 'draft' : 'publish';
    try {
      await updateStatus({ id: p.id, publishStatus: nextStatus }).unwrap();
      refetch();
      toast.success(`Product status updated to ${nextStatus}.`);
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER & ACTIONS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#e9ebec] dark:border-[#2a2f34]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded bg-[var(--color-primary-soft,rgba(74,55,179,0.1))] text-[var(--color-primary,#4a37b3)] flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#212529] dark:text-[#ced4da] tracking-tight flex items-center gap-2">
                Product Catalog &amp; Master
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--color-primary-soft,rgba(74,55,179,0.12))] text-[var(--color-primary,#4a37b3)]">
                  Unified Catalog &amp; SKUs
                </span>
              </h1>
              <p className="text-[12px] text-[#878a99] mt-0.5">
                Centralized multi-category product catalog, master SKU inventory, multi-attributes, and branch pricing visibility.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowBulkImportModal(true)}
            className="h-9 px-3.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[#495057] dark:text-[#ced4da] text-[12px] font-semibold hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4 text-indigo-600" />
            <span>Bulk CSV Import</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/product-management/branch-pricing')}
            className="h-9 px-3.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[#495057] dark:text-[#ced4da] text-[12px] font-semibold hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Building2 className="w-4 h-4 text-[#878a99]" />
            <span>Branch Pricing &amp; Availability</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/product-management/products/create')}
            className="btn-vz-primary text-[12px] h-9 px-4 font-semibold flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="vz-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#878a99] uppercase tracking-wider">Total Products</span>
            <div className="w-8 h-8 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#212529] dark:text-[#ced4da] mt-2">
            {rawProducts.length}
          </div>
          <div className="text-[11px] text-[#878a99] mt-1">Across all categories</div>
        </div>

        <div className="vz-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#878a99] uppercase tracking-wider">Active Published</span>
            <div className="w-8 h-8 rounded bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
            {activeCatalogCount}
          </div>
          <div className="text-[11px] text-[#878a99] mt-1">Available for order &amp; POS</div>
        </div>

        <div className="vz-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#878a99] uppercase tracking-wider">Out of Stock</span>
            <div className="w-8 h-8 rounded bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-2">
            {outOfStockCount}
          </div>
          <div className="text-[11px] text-[#878a99] mt-1">Needs purchase requisition</div>
        </div>

        <div className="vz-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#878a99] uppercase tracking-wider">Catalog Valuation</span>
            <div className="w-8 h-8 rounded bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#212529] dark:text-[#ced4da] mt-2">
            ৳{totalValuation.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-[#878a99] mt-1">Current inventory value</div>
        </div>
      </div>

      {/* CATEGORY TABS (Central Menu Pattern from Reference Project) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#e9ebec] dark:border-[#2a2f34] text-[12px]">
        <button
          type="button"
          onClick={() => setSelectedCategoryTab('ALL')}
          className={`px-3.5 py-2 rounded font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
            selectedCategoryTab === 'ALL'
              ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
              : 'text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c]'
          }`}
        >
          <span>All Categories</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
            selectedCategoryTab === 'ALL' ? 'bg-white/25 text-white' : 'bg-[#e9ebec] dark:bg-[#31363c] text-[#878a99]'
          }`}>
            {rawProducts.length}
          </span>
        </button>

        {categories.map((cat: any) => {
          const count = rawProducts.filter((p) => p.categoryId === cat.id).length;
          const isSelected = selectedCategoryTab === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryTab(cat.id)}
              className={`px-3.5 py-2 rounded font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[var(--color-primary,#4a37b3)] text-white shadow-xs'
                  : 'text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c]'
              }`}
            >
              <span>{cat.name}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                isSelected ? 'bg-white/25 text-white' : 'bg-[#e9ebec] dark:bg-[#31363c] text-[#878a99]'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* FILTER & VIEW CONTROLS */}
      <div className="vz-card p-3.5 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 w-full md:w-auto flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#878a99]" />
            <input
              type="text"
              placeholder="Search product name, SKU, code, barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-[12px] bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34] rounded focus:outline-none"
            />
          </div>

          <select
            value={selectedBrandFilter}
            onChange={(e) => setSelectedBrandFilter(e.target.value)}
            className="h-9 px-3 text-[12px] bg-white dark:bg-[#151529] border border-[#e9ebec] dark:border-white/10 rounded text-gray-800 dark:text-gray-200 cursor-pointer"
          >
            <option value="ALL" className="dark:bg-[#151529] text-gray-900 dark:text-white">All Brands</option>
            {brands.map((b: any) => (
              <option key={b.id} value={b.id} className="dark:bg-[#151529] text-gray-900 dark:text-white">{b.name}</option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as any)}
            className="h-9 px-3 text-[12px] bg-white dark:bg-[#151529] border border-[#e9ebec] dark:border-white/10 rounded text-gray-800 dark:text-gray-200 cursor-pointer"
          >
            <option value="ALL" className="dark:bg-[#151529] text-gray-900 dark:text-white">All Stock Statuses</option>
            <option value="IN_STOCK" className="dark:bg-[#151529] text-gray-900 dark:text-white">In Stock (&gt; 5)</option>
            <option value="LOW_STOCK" className="dark:bg-[#151529] text-gray-900 dark:text-white">Low Stock (1-5)</option>
            <option value="OUT_OF_STOCK" className="dark:bg-[#151529] text-gray-900 dark:text-white">Out of Stock (0)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <span className="text-[11px] text-[#878a99]">
            Showing <strong className="text-[#212529] dark:text-[#ced4da]">{filteredProducts.length}</strong> of {rawProducts.length} items
          </span>

          {/* Unified Mode Switcher: Catalog Cards vs Master Table */}
          <div className="flex items-center bg-[#f3f6f9] dark:bg-[#31363c] p-0.5 rounded-lg border border-[#e9ebec] dark:border-[#2a2f34]">
            <button
              type="button"
              onClick={() => handleSetViewMode('GRID')}
              title="Visual Storefront Catalog Cards"
              className={`px-3 py-1.5 text-[11px] font-semibold rounded flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'GRID'
                  ? 'bg-white dark:bg-[#262a2f] text-[var(--color-primary,#4a37b3)] shadow-xs font-bold'
                  : 'text-[#878a99] hover:text-[#495057] dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Catalog Cards</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('TABLE')}
              title="Detailed Master Products Data Table"
              className={`px-3 py-1.5 text-[11px] font-semibold rounded flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'TABLE'
                  ? 'bg-white dark:bg-[#262a2f] text-[var(--color-primary,#4a37b3)] shadow-xs font-bold'
                  : 'text-[#878a99] hover:text-[#495057] dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Master Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="w-8 h-8 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[#878a99] hover:text-[#495057] flex items-center justify-center transition cursor-pointer"
            title="Refresh Catalog"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* CATALOG GRID VIEW (Reference CentralMenu Pattern) */}
      {viewMode === 'GRID' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((p) => {
            const qty = p.quantity ?? 0;
            const lowThreshold = p.lowStockThreshold ?? 5;
            const isOutOfStock = qty <= 0;
            const isLowStock = qty > 0 && qty <= lowThreshold;
            const isPublished = p.publishStatus === 'publish' && p.isActive;

            return (
              <div
                key={p.id}
                className="vz-card flex flex-col justify-between hover:shadow-md transition-shadow group overflow-hidden"
              >
                <div>
                  {/* Top Image / Banner */}
                  <div className="h-32 bg-[#f3f6f9] dark:bg-[#31363c] relative flex items-center justify-center border-b border-[#e9ebec] dark:border-[#2a2f34] overflow-hidden">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-center shadow-xs text-[var(--color-primary,#4a37b3)] group-hover:scale-105 transition-transform">
                        <Package className="w-8 h-8" />
                      </div>
                    )}

                    {/* Status Badge */}
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(p)}
                      title="Click to toggle publish status"
                      className={`absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer transition ${
                        isPublished
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {isPublished ? '● Published' : '○ Draft'}
                    </button>

                    {/* SKU pill */}
                    <span className="absolute bottom-2 left-2.5 text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-black/60 text-white backdrop-blur-xs">
                      {p.sku}
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2.5">
                    {/* Category, Brand, Variants & Production Type */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${
                        p.productType === 'manufactured'
                          ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      }`}>
                        {p.productType === 'manufactured' ? <Factory className="w-3 h-3" /> : <Boxes className="w-3 h-3" />}
                        {p.productType === 'manufactured' ? 'Manufactured' : 'Trading'}
                      </span>
                      {p.isSerialProduct && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                          <Hash className="w-2.5 h-2.5" /> SERIAL
                        </span>
                      )}
                      {p.variants && p.variants.length > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                          {p.variants.length} Variants
                        </span>
                      )}
                      {p.categoryName && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--color-primary-soft,rgba(74,55,179,0.1))] text-[var(--color-primary,#4a37b3)]">
                          {p.categoryName}
                        </span>
                      )}
                      {p.brandName && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#878a99] border border-[#e9ebec] dark:border-[#2a2f34]">
                          {p.brandName}
                        </span>
                      )}
                    </div>

                    {/* Product Title */}
                    <h3
                      onClick={() => setPreviewProduct(p)}
                      className="text-[14px] font-bold text-[#212529] dark:text-[#ced4da] line-clamp-1 hover:text-[var(--color-primary,#4a37b3)] cursor-pointer transition"
                      title={p.name}
                    >
                      {p.name}
                    </h3>

                    <p className="text-[11px] text-[#878a99] line-clamp-2 leading-relaxed">
                      {p.shortDescription || p.description || 'Enterprise catalog SKU registered in master item inventory.'}
                    </p>

                    {/* Price and Stock row */}
                    <div className="pt-2 border-t border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-[#878a99] block">Base Price</span>
                        <div className="text-[15px] font-extrabold text-[var(--color-primary,#4a37b3)]">
                          ৳{p.salePrice.toLocaleString('en-IN')}
                          <span className="text-[10px] text-[#878a99] font-normal ml-0.5">/{p.unitSymbol || 'unit'}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-[#878a99] block">Stock on Hand</span>
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded ${
                          isOutOfStock
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                            : isLowStock
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        }`}>
                          {isOutOfStock ? 'Out of Stock' : `${qty} in stock`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-[#2a2f34] border-t border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/product-management/branch-pricing')}
                    className="text-[11px] font-semibold text-[var(--color-primary,#4a37b3)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Branch Overrides</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/product-management/products/${p.id}/edit`)}
                      className="w-7 h-7 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[#878a99] hover:text-[#212529] dark:hover:text-white flex items-center justify-center transition cursor-pointer"
                      title="Edit Product"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.name)}
                      className="w-7 h-7 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* DATA TABLE VIEW */
        <div className="vz-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-vz">
              <thead>
                <tr>
                  <th>SKU &amp; Code</th>
                  <th>Product Name</th>
                  <th>Category / Brand</th>
                  <th>Cost (৳)</th>
                  <th>Sale Price (৳)</th>
                  <th>Stock Qty</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const qty = p.quantity ?? 0;
                  const isPublished = p.publishStatus === 'publish' && p.isActive;
                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="font-mono font-bold text-[11px] block text-[#212529] dark:text-[#ced4da]">{p.sku}</span>
                        <span className="text-[10px] text-[#878a99]">{p.code}</span>
                      </td>
                      <td>
                        <div className="font-semibold text-[#212529] dark:text-[#ced4da] flex items-center gap-1.5">
                          <span>{p.name}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                            p.productType === 'manufactured'
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}>
                            {p.productType === 'manufactured' ? 'Mfg' : 'Trd'}
                          </span>
                          {p.isSerialProduct && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              SERIAL
                            </span>
                          )}
                          {p.variants && p.variants.length > 0 && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                              {p.variants.length} VAR
                            </span>
                          )}
                        </div>
                        {p.shortDescription && (
                          <div className="text-[11px] text-[#878a99] truncate max-w-xs">{p.shortDescription}</div>
                        )}
                      </td>
                      <td>
                        <span className="text-[11px] block font-medium">{p.categoryName || 'General'}</span>
                        <span className="text-[10px] text-[#878a99]">{p.brandName || 'Unbranded'}</span>
                      </td>
                      <td className="font-mono">৳{(p.purchasePrice || 0).toLocaleString('en-IN')}</td>
                      <td className="font-mono font-bold text-[var(--color-primary,#4a37b3)]">৳{(p.salePrice || 0).toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                          qty <= 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {qty} {p.unitSymbol || 'pcs'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(p)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                            isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isPublished ? '● Published' : '○ Draft'}
                        </button>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewProduct(p)}
                            className="p-1 rounded text-[#878a99] hover:text-[#212529] dark:hover:text-white"
                            title="Quick Preview"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/product-management/branch-pricing')}
                            className="p-1 rounded text-[var(--color-primary,#4a37b3)] hover:bg-[var(--color-primary-soft,rgba(74,55,179,0.1))] transition"
                            title="Branch Pricing Overrides"
                          >
                            <Building2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/product-management/products/${p.id}/edit`)}
                            className="p-1 rounded text-[#878a99] hover:text-[#212529] dark:hover:text-white"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id, p.name)}
                            className="p-1 rounded text-rose-500 hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCT PREVIEW MODAL */}
      {previewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="max-w-lg w-full bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between bg-[#f3f6f9] dark:bg-[#31363c]">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[var(--color-primary,#4a37b3)]" />
                <h3 className="font-bold text-[14px] text-[#212529] dark:text-[#ced4da]">Product Catalog Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                className="w-7 h-7 rounded flex items-center justify-center text-[#878a99] hover:text-[#212529] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[12px] max-h-[75vh] overflow-y-auto">
              <div className="flex items-start gap-3">
                {previewProduct.imageUrl && (
                  <img
                    src={previewProduct.imageUrl}
                    alt={previewProduct.name}
                    className="w-16 h-16 rounded-lg object-cover border border-[#e9ebec] dark:border-[#2a2f34] shrink-0"
                  />
                )}
                <div>
                  <span className="text-[10px] font-mono text-[#878a99] block">{previewProduct.sku}</span>
                  <h2 className="text-base font-bold text-[#212529] dark:text-white">{previewProduct.name}</h2>
                  <p className="text-[#878a99] mt-1">{previewProduct.description || 'No detailed description provided.'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34]">
                <div>
                  <span className="text-[10px] text-[#878a99]">Base Sale Price</span>
                  <div className="text-lg font-bold text-[var(--color-primary,#4a37b3)]">৳{previewProduct.salePrice.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">Purchase / Cost</span>
                  <div className="text-lg font-bold text-[#495057] dark:text-[#ced4da]">৳{previewProduct.purchasePrice.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">Category</span>
                  <div className="font-semibold text-[#495057] dark:text-[#ced4da]">{previewProduct.categoryName || 'General'}</div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">Brand</span>
                  <div className="font-semibold text-[#495057] dark:text-[#ced4da]">{previewProduct.brandName || 'Unbranded'}</div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">Unit (UOM)</span>
                  <div className="font-semibold text-[#495057] dark:text-[#ced4da]">
                    {previewProduct.unitSymbol || 'PCS'}
                    {previewProduct.purchaseUnitSymbol ? ` (Buy: ${previewProduct.purchaseUnitSymbol})` : ''}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">VAT / Warranty</span>
                  <div className="font-semibold text-[#495057] dark:text-[#ced4da]">
                    {previewProduct.taxRate ?? 15}% Tax • {previewProduct.warrantyMonths ?? 0} Mo
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">Operational Type</span>
                  <div className="font-semibold text-[#495057] dark:text-[#ced4da] capitalize">
                    {previewProduct.productType === 'manufactured' ? '🏭 Manufactured (BOM)' : '📦 Unmanufactured (Trading)'}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-[#878a99]">Tracking Type</span>
                  <div className="font-semibold text-[#495057] dark:text-[#ced4da]">
                    {previewProduct.isSerialProduct ? '🔢 Serialized (Serial Tracked)' : '📦 Standard (Quantity Tracked)'}
                  </div>
                </div>
              </div>

              {Array.isArray(previewProduct.galleryUrls) && previewProduct.galleryUrls.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase text-[#878a99]">
                    Media Gallery ({previewProduct.galleryUrls.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {previewProduct.galleryUrls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`${previewProduct.name} gallery ${idx + 1}`}
                        className="w-14 h-14 rounded-lg object-cover border border-[#e9ebec] dark:border-[#2a2f34]"
                      />
                    ))}
                  </div>
                </div>
              )}

              {(previewProduct.slug || previewExtras?.qrCode) && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34]">
                  <div>
                    <span className="text-[10px] text-[#878a99]">Catalog Slug</span>
                    <div className="font-mono text-[11px] font-semibold text-[#495057] dark:text-[#ced4da] truncate">
                      /{previewProduct.slug || '—'}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#878a99] flex items-center gap-1">
                      <QrCode className="w-3 h-3 text-indigo-500" /> QR Payload
                    </span>
                    <div className="font-mono text-[11px] font-semibold text-[#495057] dark:text-[#ced4da] truncate">
                      {previewExtras?.qrCode || previewProduct.sku}
                    </div>
                  </div>
                </div>
              )}

              {parsedPreviewSpecs.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase text-[#878a99]">
                    Technical Specifications ({parsedPreviewSpecs.length})
                  </div>
                  <div className="border border-[#e9ebec] dark:border-[#2a2f34] rounded overflow-hidden">
                    <table className="w-full text-[11px]">
                      <tbody className="divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                        {parsedPreviewSpecs.map((sp: any, idx: number) => (
                          <tr key={idx}>
                            <td className="px-2.5 py-1.5 font-semibold text-[#878a99] w-2/5">{sp.key}</td>
                            <td className="px-2.5 py-1.5 text-[#212529] dark:text-[#ced4da]">{sp.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {parsedPreviewDocs.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase text-[#878a99]">
                    Datasheets &amp; Documents ({parsedPreviewDocs.length})
                  </div>
                  <div className="space-y-1">
                    {parsedPreviewDocs.map((doc: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34]"
                      >
                        <span className="flex items-center gap-1.5 font-medium">
                          <FileText className="w-3.5 h-3.5 text-indigo-500" />
                          {doc.title || doc.url}
                        </span>
                        <span className="text-[10px] font-semibold text-[#878a99]">{doc.type || 'Doc'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {previewProduct.variants && previewProduct.variants.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase text-[#878a99]">
                    Product Variants ({previewProduct.variants.length})
                  </div>
                  <div className="border border-[#e9ebec] dark:border-[#2a2f34] rounded overflow-hidden">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-[#f3f6f9] dark:bg-[#31363c] text-[#878a99]">
                        <tr>
                          <th className="px-2.5 py-1.5">Variant</th>
                          <th className="px-2.5 py-1.5">SKU</th>
                          <th className="px-2.5 py-1.5 text-right">Price</th>
                          <th className="px-2.5 py-1.5 text-right">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                        {previewProduct.variants.map((v, i) => (
                          <tr key={v.id || i}>
                            <td className="px-2.5 py-1.5 font-medium">{v.variantName}</td>
                            <td className="px-2.5 py-1.5 font-mono text-[10px]">{v.sku}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono">৳{Number(v.price || 0).toLocaleString()}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono">{v.currentStock ?? 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {previewProduct.isSerialProduct && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-[#878a99]">
                      Registered Serials ({previewSerials.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewProduct(null);
                        navigate('/purchasing/reports/war-serial-registry');
                      }}
                      className="text-[11px] font-semibold text-[var(--color-primary,#4a37b3)] hover:underline"
                    >
                      Open Serial Registry →
                    </button>
                  </div>
                  {previewSerials.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34]">
                      {previewSerials.map((sn) => (
                        <span
                          key={sn.id}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34]"
                        >
                          {sn.serialNumber} <span className="text-[#878a99]">({sn.status})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#878a99]">No serial numbers registered yet.</p>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = previewProduct.id;
                  setPreviewProduct(null);
                  navigate(`/product-management/products/${id}/edit`);
                }}
                className="btn-vz-primary h-9 px-4 text-[12px]"
              >
                Edit Product
              </button>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                className="h-9 px-4 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[12px] font-medium"
              >
                Close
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
