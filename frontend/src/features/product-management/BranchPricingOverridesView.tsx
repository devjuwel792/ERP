import React, { useState, useMemo } from 'react';
import {
  Tag,
  DollarSign,
  Building2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Search,
  Filter,
  Check,
  X,
  TrendingDown,
  TrendingUp,
  Layers,
  Sparkles,
  RefreshCw,
  Package,
  Boxes,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Sliders,
  Pencil,
} from 'lucide-react';
import {
  useGetBranchPricingQuery,
  useOverrideBranchPriceMutation,
  useToggleBranchAvailabilityMutation,
  useToggleBranchVisibilityMutation,
  useResetBranchPriceMutation,
  useOverrideBranchVariantPriceMutation,
  useToggleBranchVariantAvailabilityMutation,
  useToggleBranchVariantVisibilityMutation,
  useResetBranchVariantPriceMutation,
  type BranchProductPricingItem,
  type BranchVariantPricingItem,
} from './branchPricingApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useGetCategoriesQuery } from './productManagementApi';
import { useAppSelector } from '../../app/hooks';
import { toast as toastService } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function BranchPricingOverridesView() {
  const { confirm } = useConfirm();
  const currentBranchId = useAppSelector((state) => state.auth.currentBranchId);
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: categoriesData } = useGetCategoriesQuery({});
  const categories: any[] = useMemo(() => {
    if (!categoriesData) return [];
    if (Array.isArray(categoriesData)) return categoriesData;
    if (Array.isArray((categoriesData as any).data)) return (categoriesData as any).data;
    if (Array.isArray((categoriesData as any).data?.items)) return (categoriesData as any).data.items;
    if (Array.isArray((categoriesData as any).items)) return (categoriesData as any).items;
    return [];
  }, [categoriesData]);

  // Default to current branch or first operational branch
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    currentBranchId || branches.find((b) => !b.isHeadquarters)?.id || branches[0]?.id || ''
  );

  React.useEffect(() => {
    if (!selectedBranchId && branches.length > 0) {
      const defaultBranch = branches.find((b) => !b.isHeadquarters) || branches[0];
      setSelectedBranchId(defaultBranch.id);
    }
  }, [branches, selectedBranchId]);

  const activeBranch = branches.find((b) => b.id === selectedBranchId) || branches[0];

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'SOLDOUT' | 'HIDDEN' | 'OVERRIDDEN'>('ALL');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('ALL');
  const [expandedProductIds, setExpandedProductIds] = useState<Record<string, boolean>>({});

  // Toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (type === 'error') {
      toastService.error(message);
    } else {
      toastService.success(message);
    }
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Queries
  const {
    data: products = [],
    isLoading,
    refetch,
  } = useGetBranchPricingQuery(
    {
      branchId: selectedBranchId,
      categoryId: selectedCategoryTab !== 'ALL' ? selectedCategoryTab : undefined,
      statusFilter,
      search: searchQuery || undefined,
    },
    { skip: !selectedBranchId }
  );

  // Product Mutations
  const [overridePrice, { isLoading: isOverriding }] = useOverrideBranchPriceMutation();
  const [toggleAvailability] = useToggleBranchAvailabilityMutation();
  const [toggleVisibility] = useToggleBranchVisibilityMutation();
  const [resetPrice, { isLoading: isResetting }] = useResetBranchPriceMutation();

  // Variant Mutations
  const [overrideVariantPrice] = useOverrideBranchVariantPriceMutation();
  const [toggleVariantAvailability] = useToggleBranchVariantAvailabilityMutation();
  const [toggleVariantVisibility] = useToggleBranchVariantVisibilityMutation();
  const [resetVariantPrice] = useResetBranchVariantPriceMutation();

  // Price Modal State
  const [editingItem, setEditingItem] = useState<BranchProductPricingItem | null>(null);
  const [customPriceInput, setCustomPriceInput] = useState<string>('');

  const [editingVariant, setEditingVariant] = useState<{ product: BranchProductPricingItem; variant: BranchVariantPricingItem } | null>(null);
  const [customVariantPriceInput, setCustomVariantPriceInput] = useState<string>('');

  const toggleExpand = (productId: string) => {
    setExpandedProductIds((prev) => ({ ...prev, [productId]: !prev[productId] }));
  };

  // Filtered in-memory list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.productCode.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory =
        selectedCategoryTab === 'ALL' || p.categoryId === selectedCategoryTab;

      const matchStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'AVAILABLE'
          ? p.isAvailable && !p.isHidden
          : statusFilter === 'SOLDOUT'
          ? !p.isAvailable && !p.isHidden
          : statusFilter === 'HIDDEN'
          ? p.isHidden
          : p.isOverridden;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [products, searchQuery, selectedCategoryTab, statusFilter]);

  // Handle Product Price Save
  const handleSavePrice = async () => {
    if (!editingItem || !selectedBranchId) return;
    const priceVal = parseFloat(customPriceInput);
    if (isNaN(priceVal) || priceVal < 0) {
      showToast('Please enter a valid positive price number.', 'error');
      return;
    }

    try {
      await overridePrice({
        branchId: selectedBranchId,
        productId: editingItem.productId,
        customPrice: priceVal,
      }).unwrap();
      showToast(`Branch custom price for "${editingItem.productName}" updated to ৳${priceVal.toLocaleString('en-IN')}`);
      setEditingItem(null);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to update branch price.', 'error');
    }
  };

  // Handle Variant Price Save
  const handleSaveVariantPrice = async () => {
    if (!editingVariant || !selectedBranchId) return;
    const priceVal = parseFloat(customVariantPriceInput);
    if (isNaN(priceVal) || priceVal < 0) {
      showToast('Please enter a valid positive price number.', 'error');
      return;
    }

    try {
      await overrideVariantPrice({
        branchId: selectedBranchId,
        variantId: editingVariant.variant.variantId,
        customPrice: priceVal,
      }).unwrap();
      showToast(`Variant "${editingVariant.variant.variantName}" price in ${activeBranch.name} set to ৳${priceVal.toLocaleString('en-IN')}`);
      setEditingVariant(null);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to update variant price.', 'error');
    }
  };

  // Toggle Product Availability
  const handleToggleProductAvailability = async (p: BranchProductPricingItem) => {
    try {
      const nextVal = !p.isAvailable;
      await toggleAvailability({
        branchId: selectedBranchId,
        productId: p.productId,
        isAvailable: nextVal,
      }).unwrap();
      showToast(nextVal ? `"${p.productName}" marked AVAILABLE in ${activeBranch.name}` : `"${p.productName}" marked SOLD OUT in ${activeBranch.name}`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to toggle availability.', 'error');
    }
  };

  // Toggle Product Visibility (Show / Hide in Branch Catalog)
  const handleToggleProductVisibility = async (p: BranchProductPricingItem) => {
    try {
      const nextHidden = !p.isHidden;
      await toggleVisibility({
        branchId: selectedBranchId,
        productId: p.productId,
        isHidden: nextHidden,
      }).unwrap();
      showToast(nextHidden ? `"${p.productName}" HIDDEN from ${activeBranch.name} catalog` : `"${p.productName}" VISIBLE in ${activeBranch.name} catalog`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to toggle visibility.', 'error');
    }
  };

  // Reset Product Price
  const handleResetProductPrice = async (p: BranchProductPricingItem) => {
    const confirmed = await confirm({
      title: 'Revert to Base Price?',
      message: `Revert "${p.productName}" to central base price (৳${p.baseSalePrice.toLocaleString('en-IN')}) for ${activeBranch.name}?`,
      type: 'warning',
      confirmText: 'Yes, Revert Price',
      cancelText: 'Cancel',
      identifier: p.sku || p.productCode,
    });
    if (!confirmed) return;

    try {
      await resetPrice({ branchId: selectedBranchId, productId: p.productId }).unwrap();
      showToast(`Reverted "${p.productName}" to central catalog base price.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to reset price.', 'error');
    }
  };

  // Toggle Variant Availability
  const handleToggleVariantAvailability = async (v: BranchVariantPricingItem) => {
    try {
      const nextVal = !v.isAvailable;
      await toggleVariantAvailability({
        branchId: selectedBranchId,
        variantId: v.variantId,
        isAvailable: nextVal,
      }).unwrap();
      showToast(nextVal ? `Variant "${v.variantName}" marked AVAILABLE` : `Variant "${v.variantName}" marked SOLD OUT`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to toggle variant availability.', 'error');
    }
  };

  // Toggle Variant Visibility
  const handleToggleVariantVisibility = async (v: BranchVariantPricingItem) => {
    try {
      const nextHidden = !v.isHidden;
      await toggleVariantVisibility({
        branchId: selectedBranchId,
        variantId: v.variantId,
        isHidden: nextHidden,
      }).unwrap();
      showToast(nextHidden ? `Variant "${v.variantName}" HIDDEN from this branch` : `Variant "${v.variantName}" VISIBLE at this branch`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to toggle variant visibility.', 'error');
    }
  };

  // Reset Variant Price
  const handleResetVariantPrice = async (v: BranchVariantPricingItem) => {
    const confirmed = await confirm({
      title: 'Revert Variant Price?',
      message: `Revert variant "${v.variantName}" to central base price (৳${v.basePrice.toLocaleString('en-IN')})?`,
      type: 'warning',
      confirmText: 'Yes, Revert Price',
      cancelText: 'Cancel',
      identifier: v.sku || v.barcode,
    });
    if (!confirmed) return;

    try {
      await resetVariantPrice({ branchId: selectedBranchId, variantId: v.variantId }).unwrap();
      showToast(`Variant "${v.variantName}" price reverted to central catalog.`);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to reset variant price.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* TOAST ALERT */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded shadow-xl text-white text-[13px] font-medium transition-all ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#e9ebec] dark:border-[#2a2f34]">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded bg-[var(--color-primary-soft,rgba(78,181,41,0.1))] text-[var(--color-primary,#4eb529)]">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-[#212529] dark:text-[#ced4da] tracking-tight">
                Branch Catalog, Pricing &amp; Visibility Overrides
              </h1>
              <p className="text-[12px] text-[#878a99] mt-0.5">
                Manage branch-specific sales prices, out-of-stock statuses, and hide/show catalog items &amp; variants per branch.
              </p>
            </div>
          </div>
        </div>

        {/* BRANCH PICKER SELECT */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <label className="text-[12px] font-semibold text-[#878a99] whitespace-nowrap">
            Selected Branch:
          </label>
          <div className="relative min-w-[240px]">
            <Building2 className="w-4 h-4 text-[var(--color-primary,#4eb529)] absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full h-10 pl-9 pr-8 text-[13px] font-semibold bg-white dark:bg-[#151529] border border-[#e9ebec] dark:border-white/10 rounded shadow-xs text-[#212529] dark:text-white focus:outline-none cursor-pointer"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id} className="dark:bg-[#151529] text-gray-900 dark:text-white">
                  {b.name} ({b.code}){b.isHeadquarters ? ' ★ HQ' : ''}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="w-10 h-10 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[#878a99] hover:text-[#212529] flex items-center justify-center transition cursor-pointer"
            title="Refresh Branch Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* METRIC STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="vz-card p-3">
          <span className="text-[10px] uppercase font-bold text-[#878a99] tracking-wider block">Branch</span>
          <span className="text-[14px] font-bold text-[#212529] dark:text-[#ced4da] truncate block mt-0.5">{activeBranch?.name || 'Selected Branch'}</span>
        </div>
        <div className="vz-card p-3">
          <span className="text-[10px] uppercase font-bold text-[#878a99] tracking-wider block">Total Catalog Items</span>
          <span className="text-[16px] font-extrabold text-[#212529] dark:text-[#ced4da] block mt-0.5">{products.length}</span>
        </div>
        <div className="vz-card p-3">
          <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider block">Available</span>
          <span className="text-[16px] font-extrabold text-emerald-600 block mt-0.5">{products.filter((p) => p.isAvailable && !p.isHidden).length}</span>
        </div>
        <div className="vz-card p-3">
          <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider block">Price Overridden</span>
          <span className="text-[16px] font-extrabold text-amber-600 block mt-0.5">{products.filter((p) => p.isOverridden).length}</span>
        </div>
        <div className="vz-card p-3">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Hidden at Branch</span>
          <span className="text-[16px] font-extrabold text-slate-500 block mt-0.5">{products.filter((p) => p.isHidden).length}</span>
        </div>
      </div>

      {/* CATEGORY TABS (Central Menu / Reference Style) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#e9ebec] dark:border-[#2a2f34] text-[12px]">
        <button
          type="button"
          onClick={() => setSelectedCategoryTab('ALL')}
          className={`px-3 py-1.5 rounded font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
            selectedCategoryTab === 'ALL'
              ? 'bg-[var(--color-primary,#4eb529)] text-white shadow-xs'
              : 'text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c]'
          }`}
        >
          <span>All Categories</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
            selectedCategoryTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-[#e9ebec] dark:bg-[#31363c] text-[#878a99]'
          }`}>
            {products.length}
          </span>
        </button>

        {categories.map((c: any) => {
          const count = products.filter((p) => p.categoryId === c.id).length;
          const isSelected = selectedCategoryTab === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategoryTab(c.id)}
              className={`px-3 py-1.5 rounded font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[var(--color-primary,#4eb529)] text-white shadow-xs'
                  : 'text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c]'
              }`}
            >
              <span>{c.name}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                isSelected ? 'bg-white/20 text-white' : 'bg-[#e9ebec] dark:bg-[#31363c] text-[#878a99]'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* FILTER CONTROLS */}
      <div className="vz-card p-3.5 flex flex-col md:flex-row items-center justify-between gap-3 text-[12px]">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#878a99]" />
          <input
            type="text"
            placeholder="Search by product name, SKU or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-[12px] bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34] rounded focus:outline-none"
          />
        </div>

        {/* STATUS FILTER BUTTONS */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          {[
            { id: 'ALL', label: 'All Items' },
            { id: 'AVAILABLE', label: 'Available' },
            { id: 'SOLDOUT', label: 'Sold Out' },
            { id: 'HIDDEN', label: 'Hidden (Branch)' },
            { id: 'OVERRIDDEN', label: 'Price Overridden' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-2.5 py-1.5 rounded text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-[var(--color-primary,#4eb529)] text-white shadow-xs'
                  : 'border border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99] hover:bg-[#f3f3f9] dark:hover:bg-[#31363c]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* OVERRIDES DATA TABLE */}
      <div className="vz-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-vz">
            <thead>
              <tr>
                <th className="w-8"></th>
                <th>Product SKU &amp; Name</th>
                <th>Category</th>
                <th>HQ Base Price</th>
                <th>Branch Effective Price</th>
                <th>Stock (Branch)</th>
                <th>Availability</th>
                <th>Branch Visibility</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-[#878a99]">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-[var(--color-primary,#4eb529)]" />
                      <span>Loading branch overrides...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-[#878a99]">
                    No catalog items found matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const hasVariants = p.variants && p.variants.length > 0;
                  const isExpanded = !!expandedProductIds[p.productId];
                  const diff = p.isOverridden ? p.effectivePrice - p.baseSalePrice : 0;
                  const diffPercent = p.baseSalePrice > 0 ? (diff / p.baseSalePrice) * 100 : 0;

                  return (
                    <React.Fragment key={p.productId}>
                      {/* MAIN PRODUCT ROW */}
                      <tr className={`${p.isHidden ? 'opacity-60 bg-slate-50/50 dark:bg-slate-900/30' : ''}`}>
                        {/* Expand Toggle */}
                        <td>
                          {hasVariants ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(p.productId)}
                              className="p-1 rounded text-[#878a99] hover:text-[#212529] dark:hover:text-white transition cursor-pointer"
                              title={isExpanded ? 'Collapse Variants' : 'Expand Attribute Variants'}
                            >
                              {isExpanded ? <ChevronDown className="w-4 h-4 text-[var(--color-primary,#4eb529)]" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                          ) : null}
                        </td>

                        {/* SKU & Name */}
                        <td>
                          <div className="flex items-center gap-2">
                            <div>
                              <div className="font-bold text-[#212529] dark:text-[#ced4da] flex items-center gap-1.5">
                                <span>{p.productName}</span>
                                {hasVariants && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                    {p.variants?.length} Variants
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-mono text-[#878a99] block">
                                {p.sku} • {p.productCode}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td>
                          <span className="text-[11px] font-medium text-[#495057] dark:text-[#ced4da]">
                            {p.categoryName}
                          </span>
                        </td>

                        {/* Base Price */}
                        <td className="font-mono text-[12px] text-[#878a99]">
                          ৳{p.baseSalePrice.toLocaleString('en-IN')}
                        </td>

                        {/* Effective Price */}
                        <td>
                          <div className="flex items-center gap-1.5">
                            <span className={`font-mono text-[13px] font-extrabold ${
                              p.isOverridden ? 'text-amber-600 dark:text-amber-400' : 'text-[#212529] dark:text-[#ced4da]'
                            }`}>
                              ৳{p.effectivePrice.toLocaleString('en-IN')}
                            </span>
                            {p.isOverridden && (
                              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded flex items-center gap-0.5 ${
                                diff > 0
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                              }`}>
                                {diff > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                {diff > 0 ? '+' : ''}{diffPercent.toFixed(1)}%
                              </span>
                            )}
                          </div>
                          {p.isOverridden && (
                            <span className="text-[10px] text-amber-600 block mt-0.5 font-medium">
                              ● Custom Branch Price
                            </span>
                          )}
                        </td>

                        {/* Stock on Hand */}
                        <td className="font-mono text-[12px]">
                          <span className={`font-bold ${p.stockOnHand <= 0 ? 'text-rose-600' : 'text-[#495057] dark:text-[#ced4da]'}`}>
                            {p.stockOnHand} {p.unitName}
                          </span>
                        </td>

                        {/* Availability Toggle */}
                        <td>
                          <button
                            type="button"
                            onClick={() => handleToggleProductAvailability(p)}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
                              p.isAvailable
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {p.isAvailable ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                            <span>{p.isAvailable ? 'In Stock' : 'Sold Out'}</span>
                          </button>
                        </td>

                        {/* Visibility (Show / Hide in Branch Catalog) */}
                        <td>
                          <button
                            type="button"
                            onClick={() => handleToggleProductVisibility(p)}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
                              p.isHidden
                                ? 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                            }`}
                            title={p.isHidden ? 'Click to show product in this branch' : 'Click to hide product from this branch'}
                          >
                            {p.isHidden ? <EyeOff className="w-3.5 h-3.5 text-slate-500" /> : <Eye className="w-3.5 h-3.5 text-blue-600" />}
                            <span>{p.isHidden ? 'Hidden' : 'Visible'}</span>
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(p);
                                setCustomPriceInput(p.effectivePrice.toString());
                              }}
                              className="px-2.5 py-1 rounded bg-[var(--color-primary-soft,rgba(78,181,41,0.1))] text-[var(--color-primary,#4eb529)] text-[11px] font-semibold hover:bg-[var(--color-primary,#4eb529)] hover:text-white transition cursor-pointer"
                            >
                              Edit Price
                            </button>

                            {p.isOverridden && (
                              <button
                                type="button"
                                onClick={() => handleResetProductPrice(p)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                                title="Reset to Central Base Price"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* EXPANDED VARIANT / ATTRIBUTE ROWS */}
                      {isExpanded && hasVariants && (
                        <tr className="bg-[#f8f9fa] dark:bg-[#1a1d21]/60">
                          <td colSpan={9} className="p-0 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                            <div className="p-4 pl-12 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#878a99] flex items-center gap-1.5">
                                  <Sliders className="w-3.5 h-3.5 text-[var(--color-primary,#4eb529)]" />
                                  <span>Attribute Variations for {p.productName} ({p.variants?.length} Items)</span>
                                </span>
                                <span className="text-[10px] text-[#878a99]">
                                  Override price, availability, or hide specific variations for {activeBranch.name}
                                </span>
                              </div>

                              <div className="vz-card overflow-hidden bg-white dark:bg-[#262a2f]">
                                <table className="w-full text-[11px] border-collapse">
                                  <thead>
                                    <tr className="bg-[#f3f6f9] dark:bg-[#31363c] text-[#878a99] border-b border-[#e9ebec] dark:border-[#2a2f34]">
                                      <th className="px-3 py-2 text-left font-semibold uppercase">Variant Option</th>
                                      <th className="px-3 py-2 text-left font-semibold uppercase">SKU</th>
                                      <th className="px-3 py-2 text-left font-semibold uppercase">Base Price</th>
                                      <th className="px-3 py-2 text-left font-semibold uppercase">Branch Price</th>
                                      <th className="px-3 py-2 text-left font-semibold uppercase">Stock</th>
                                      <th className="px-3 py-2 text-left font-semibold uppercase">Availability</th>
                                      <th className="px-3 py-2 text-left font-semibold uppercase">Branch Visibility</th>
                                      <th className="px-3 py-2 text-right font-semibold uppercase">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
                                    {p.variants?.map((v) => {
                                      const vDiff = v.isOverridden ? v.effectivePrice - v.basePrice : 0;
                                      return (
                                        <tr key={v.variantId} className={`${v.isHidden ? 'opacity-60 bg-slate-50 dark:bg-slate-900/40' : ''}`}>
                                          <td className="px-3 py-2 font-bold text-[#212529] dark:text-[#ced4da]">
                                            {v.variantName}
                                          </td>
                                          <td className="px-3 py-2 font-mono text-[#878a99]">
                                            {v.sku}
                                          </td>
                                          <td className="px-3 py-2 font-mono text-[#878a99]">
                                            ৳{v.basePrice.toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-3 py-2">
                                            <div className="flex items-center gap-1.5 font-mono font-bold">
                                              <span className={v.isOverridden ? 'text-amber-600' : 'text-[#212529] dark:text-[#ced4da]'}>
                                                ৳{v.effectivePrice.toLocaleString('en-IN')}
                                              </span>
                                              {v.isOverridden && (
                                                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-100 text-amber-800">
                                                  Override
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="px-3 py-2 font-mono">
                                            {v.currentStock}
                                          </td>
                                          <td className="px-3 py-2">
                                            <button
                                              type="button"
                                              onClick={() => handleToggleVariantAvailability(v)}
                                              className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                                                v.isAvailable
                                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                                              }`}
                                            >
                                              {v.isAvailable ? 'Available' : 'Sold Out'}
                                            </button>
                                          </td>
                                          <td className="px-3 py-2">
                                            <button
                                              type="button"
                                              onClick={() => handleToggleVariantVisibility(v)}
                                              className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition flex items-center gap-1 ${
                                                v.isHidden
                                                  ? 'bg-slate-100 text-slate-600 border border-slate-300'
                                                  : 'bg-blue-50 text-blue-700 border border-blue-200'
                                              }`}
                                            >
                                              {v.isHidden ? <EyeOff className="w-3 h-3 text-slate-500" /> : <Eye className="w-3 h-3 text-blue-600" />}
                                              <span>{v.isHidden ? 'Hidden' : 'Visible'}</span>
                                            </button>
                                          </td>
                                          <td className="px-3 py-2 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingVariant({ product: p, variant: v });
                                                  setCustomVariantPriceInput(v.effectivePrice.toString());
                                                }}
                                                className="px-2 py-0.5 rounded bg-[var(--color-primary-soft,rgba(78,181,41,0.1))] text-[var(--color-primary,#4eb529)] text-[10px] font-semibold hover:bg-[var(--color-primary,#4eb529)] hover:text-white transition cursor-pointer"
                                              >
                                                Edit Price
                                              </button>
                                              {v.isOverridden && (
                                                <button
                                                  type="button"
                                                  onClick={() => handleResetVariantPrice(v)}
                                                  className="p-1 rounded text-rose-500 hover:bg-rose-50"
                                                  title="Reset Variant Price"
                                                >
                                                  <RotateCcw className="w-3 h-3" />
                                                </button>
                                              )}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT PRODUCT PRICE MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="max-w-md w-full bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between bg-[#f3f6f9] dark:bg-[#31363c]">
              <div>
                <h3 className="font-bold text-[14px] text-[#212529] dark:text-[#ced4da]">
                  Set Branch Custom Price
                </h3>
                <p className="text-[11px] text-[#878a99] mt-0.5">
                  Branch: <strong className="text-[var(--color-primary,#4eb529)]">{activeBranch.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-7 h-7 rounded flex items-center justify-center text-[#878a99] hover:text-[#212529] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[12px]">
              <div>
                <label className="text-[10px] font-bold text-[#878a99] uppercase tracking-wider block">Product</label>
                <div className="font-bold text-[13px] text-[#212529] dark:text-[#ced4da] mt-0.5">{editingItem.productName}</div>
                <div className="text-[11px] font-mono text-[#878a99]">{editingItem.sku}</div>
              </div>

              <div className="p-3 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34] flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-[#878a99] block">HQ Base Price</span>
                  <div className="text-sm font-extrabold text-[#495057] dark:text-[#ced4da]">
                    ৳{editingItem.baseSalePrice.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#878a99] block">Current Branch Price</span>
                  <div className="text-sm font-extrabold text-[var(--color-primary,#4eb529)]">
                    ৳{editingItem.effectivePrice.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-1">
                  New Custom Price for {activeBranch.name} (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={customPriceInput}
                  onChange={(e) => setCustomPriceInput(e.target.value)}
                  className="w-full h-10 px-3 text-[14px] font-mono font-bold bg-white dark:bg-[#262a2f] border border-[#ced4da] dark:border-[#2a2f34] rounded focus:outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div className="p-4 border-t border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="h-9 px-4 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[12px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isOverriding}
                onClick={handleSavePrice}
                className="btn-vz-primary h-9 px-4 text-[12px]"
              >
                Save Branch Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT VARIANT PRICE MODAL */}
      {editingVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="max-w-md w-full bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between bg-[#f3f6f9] dark:bg-[#31363c]">
              <div>
                <h3 className="font-bold text-[14px] text-[#212529] dark:text-[#ced4da]">
                  Set Branch Variant Price
                </h3>
                <p className="text-[11px] text-[#878a99] mt-0.5">
                  Branch: <strong className="text-[var(--color-primary,#4eb529)]">{activeBranch.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingVariant(null)}
                className="w-7 h-7 rounded flex items-center justify-center text-[#878a99] hover:text-[#212529] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[12px]">
              <div>
                <label className="text-[10px] font-bold text-[#878a99] uppercase tracking-wider block">Variant Item</label>
                <div className="font-bold text-[13px] text-[#212529] dark:text-[#ced4da] mt-0.5">{editingVariant.variant.variantName}</div>
                <div className="text-[11px] font-mono text-[#878a99]">Parent: {editingVariant.product.productName}</div>
              </div>

              <div className="p-3 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34] flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-[#878a99] block">Base Variant Price</span>
                  <div className="text-sm font-extrabold text-[#495057] dark:text-[#ced4da]">
                    ৳{editingVariant.variant.basePrice.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#878a99] block">Current Branch Price</span>
                  <div className="text-sm font-extrabold text-[var(--color-primary,#4eb529)]">
                    ৳{editingVariant.variant.effectivePrice.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#495057] dark:text-[#ced4da] block mb-1">
                  New Variant Price for {activeBranch.name} (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={customVariantPriceInput}
                  onChange={(e) => setCustomVariantPriceInput(e.target.value)}
                  className="w-full h-10 px-3 text-[14px] font-mono font-bold bg-white dark:bg-[#262a2f] border border-[#ced4da] dark:border-[#2a2f34] rounded focus:outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div className="p-4 border-t border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingVariant(null)}
                className="h-9 px-4 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-white dark:bg-[#262a2f] text-[12px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveVariantPrice}
                className="btn-vz-primary h-9 px-4 text-[12px]"
              >
                Save Variant Price
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
