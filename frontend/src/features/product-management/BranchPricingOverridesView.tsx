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
  SlidersHorizontal,
  Package,
  Boxes,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import {
  useGetBranchPricingQuery,
  useOverrideBranchPriceMutation,
  useToggleBranchAvailabilityMutation,
  useResetBranchPriceMutation,
  useBatchUpdateBranchPricingMutation,
  type BranchProductPricingItem,
} from './branchPricingApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useGetCategoriesQuery } from './productManagementApi';
import { useAppSelector } from '../../app/hooks';

export function BranchPricingOverridesView() {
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

  // Sync if branches load
  React.useEffect(() => {
    if (!selectedBranchId && branches.length > 0) {
      const defaultBranch = branches.find((b) => !b.isHeadquarters) || branches[0];
      setSelectedBranchId(defaultBranch.id);
    }
  }, [branches, selectedBranchId]);

  const activeBranch = branches.find((b) => b.id === selectedBranchId) || branches[0];

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'SOLDOUT' | 'OVERRIDDEN'>('ALL');
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('ALL');

  // Toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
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

  // Mutations
  const [overridePrice, { isLoading: isOverriding }] = useOverrideBranchPriceMutation();
  const [toggleAvailability] = useToggleBranchAvailabilityMutation();
  const [resetPrice, { isLoading: isResetting }] = useResetBranchPriceMutation();
  const [batchUpdatePricing, { isLoading: isBatchUpdating }] = useBatchUpdateBranchPricingMutation();

  // Price Modal State
  const [editingItem, setEditingItem] = useState<BranchProductPricingItem | null>(null);
  const [customPriceInput, setCustomPriceInput] = useState<string>('');

  // Filtered in-memory list (if API hasn't debounced yet)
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
          ? p.isAvailable
          : statusFilter === 'SOLDOUT'
          ? !p.isAvailable
          : p.isOverridden;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [products, searchQuery, selectedCategoryTab, statusFilter]);

  // Summary Counts
  const totalCount = products.length;
  const availableCount = products.filter((p) => p.isAvailable).length;
  const soldOutCount = products.filter((p) => !p.isAvailable).length;
  const overriddenCount = products.filter((p) => p.isOverridden).length;

  // Toggle Availability Handler
  const handleToggleAvailability = async (item: BranchProductPricingItem) => {
    const nextVal = !item.isAvailable;
    try {
      await toggleAvailability({
        branchId: selectedBranchId,
        productId: item.productId,
        isAvailable: nextVal,
      }).unwrap();
      showToast(
        `${item.productName} is now ${nextVal ? 'AVAILABLE' : 'MARKED SOLD OUT'} in ${activeBranch?.name}.`
      );
    } catch {
      showToast('Failed to update availability.', 'error');
    }
  };

  // Open Price Override Modal
  const handleOpenPriceModal = (item: BranchProductPricingItem) => {
    setEditingItem(item);
    setCustomPriceInput(item.customPrice ? item.customPrice.toString() : item.baseSalePrice.toString());
  };

  // Submit Price Override
  const handleSubmitPriceOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const parsedPrice = parseFloat(customPriceInput);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      showToast('Please enter a valid price amount.', 'error');
      return;
    }

    try {
      await overridePrice({
        branchId: selectedBranchId,
        productId: editingItem.productId,
        customPrice: parsedPrice,
      }).unwrap();
      showToast(
        `Custom price of ৳${parsedPrice.toLocaleString()} set for ${editingItem.productName} in ${activeBranch?.name}.`
      );
      setEditingItem(null);
    } catch {
      showToast('Failed to save branch price override.', 'error');
    }
  };

  // Reset to HQ Base Price
  const handleResetPrice = async (item: BranchProductPricingItem) => {
    try {
      await resetPrice({
        branchId: selectedBranchId,
        productId: item.productId,
      }).unwrap();
      showToast(`${item.productName} reverted to HQ base price of ৳${item.baseSalePrice.toLocaleString()}.`);
    } catch {
      showToast('Failed to reset price.', 'error');
    }
  };

  // Batch mark all available / sold out
  const handleBatchAvailability = async (isAvail: boolean) => {
    if (filteredProducts.length === 0) return;
    try {
      const items = filteredProducts.map((p) => ({
        productId: p.productId,
        isAvailable: isAvail,
      }));
      await batchUpdatePricing({
        branchId: selectedBranchId,
        items,
      }).unwrap();
      showToast(`Updated ${items.length} products to ${isAvail ? 'AVAILABLE' : 'SOLD OUT'}.`);
    } catch {
      showToast('Batch update failed.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 p-6 space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium transition-all duration-300 ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          {toast.type === 'success' ? <Check className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Building2 className="w-3.5 h-3.5" />
              HQ Catalog & Branch Price Overrides
            </span>
            <span className="text-xs text-slate-400 font-medium">|</span>
            <span className="text-xs font-medium text-slate-500">Local-First Multi-Branch Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Branch Pricing & Availability Matrix
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            HQ central catalog: Control branch price overrides, mark out-of-stock items, and audit margins per operational location.
          </p>
        </div>

        {/* Branch Context Selector in Header */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
            <span className="text-xs font-bold text-slate-500 pl-2">Branch:</span>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="appearance-none pl-3 pr-8 py-1.5 bg-white text-slate-800 text-sm font-bold rounded-xl border border-slate-200 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.isHeadquarters ? '🏢 HQ: ' : '📍 '}
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => refetch()}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Refresh pricing"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Catalog Items</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Master catalog products</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Available in Branch</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{availableCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Active for POS & ordering</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sold Out / Offline</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">{soldOutCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Hidden from branch register</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Price Overridden</p>
            <h3 className="text-2xl font-bold text-purple-600 mt-1">{overriddenCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Custom branch markup / promo</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Tag className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Category Tabs */}
      <div className="space-y-3">
        {/* Category Tab Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategoryTab('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategoryTab === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            All Categories ({totalCount})
          </button>
          {categories.map((cat: any) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryTab(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategoryTab === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search, Status Filters & Batch Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex flex-1 items-center gap-3 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search products by name, code, SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Status Pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(['ALL', 'AVAILABLE', 'SOLDOUT', 'OVERRIDDEN'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {st === 'ALL'
                    ? 'All'
                    : st === 'AVAILABLE'
                    ? 'Available'
                    : st === 'SOLDOUT'
                    ? 'Sold Out'
                    : 'Overridden'}
                </button>
              ))}
            </div>
          </div>

          {/* Batch Quick Controls */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => handleBatchAvailability(true)}
              disabled={isBatchUpdating}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors"
            >
              Mark All Available
            </button>
            <button
              onClick={() => handleBatchAvailability(false)}
              disabled={isBatchUpdating}
              className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
            >
              Mark All Sold Out
            </button>
          </div>
        </div>
      </div>

      {/* Products Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-500">Fetching branch pricing & availability...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-dashed border-slate-300 text-center">
          <Package className="w-10 h-10 text-slate-400 mb-2" />
          <h3 className="text-base font-bold text-slate-800">No Products Found</h3>
          <p className="text-xs text-slate-500 mt-1">Try switching categories or clearing search filters.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Product & SKU</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Branch Stock</th>
                  <th className="px-5 py-3.5">HQ Base Price</th>
                  <th className="px-5 py-3.5">Branch Price</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const hasCustom = p.customPrice != null;
                  const delta = hasCustom ? p.effectivePrice - p.baseSalePrice : 0;
                  const deltaPercent =
                    p.baseSalePrice > 0 ? ((delta / p.baseSalePrice) * 100).toFixed(1) : '0';

                  return (
                    <tr
                      key={p.productId}
                      className={`hover:bg-slate-50/60 transition-colors ${
                        !p.isAvailable ? 'bg-slate-50/30 opacity-70' : ''
                      }`}
                    >
                      {/* Product Name & SKU */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Package className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 leading-tight">
                              {p.productName}
                            </h4>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-xs text-slate-400 font-semibold">
                                {p.sku || p.productCode}
                              </span>
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm">
                                {p.unitName}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-5 py-4">
                        <span className="text-xs font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {p.categoryName}
                        </span>
                      </td>

                      {/* Stock On Hand */}
                      <td className="px-5 py-4 font-mono font-bold text-slate-800">
                        {p.stockOnHand} {p.unitName}
                      </td>

                      {/* HQ Base Price */}
                      <td className="px-5 py-4">
                        <div className="text-xs">
                          <span className="font-mono font-semibold text-slate-600">
                            ৳{p.baseSalePrice.toLocaleString()}
                          </span>
                          <span className="block text-[10px] text-slate-400">HQ Master Price</span>
                        </div>
                      </td>

                      {/* Branch Effective Price */}
                      <td className="px-5 py-4">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono font-bold text-sm ${
                                hasCustom ? 'text-purple-700' : 'text-slate-800'
                              }`}
                            >
                              ৳{p.effectivePrice.toLocaleString()}
                            </span>

                            {hasCustom && (
                              <span
                                className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-sm ${
                                  delta >= 0
                                    ? 'bg-purple-100 text-purple-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {delta >= 0 ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                                {delta >= 0 ? '+' : ''}৳{delta.toLocaleString()} ({deltaPercent}%)
                              </span>
                            )}
                          </div>

                          <span className="text-[10px] text-slate-400">
                            {hasCustom ? 'Branch Price Override' : 'Inheriting HQ Base Price'}
                          </span>
                        </div>
                      </td>

                      {/* Availability Switch */}
                      <td className="px-5 py-4">
                        <button
                          onClick={() => handleToggleAvailability(p)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all shadow-2xs ${
                            p.isAvailable
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              p.isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                            }`}
                          />
                          {p.isAvailable ? 'Available' : 'Sold Out'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenPriceModal(p)}
                            className="px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>Override</span>
                          </button>

                          {hasCustom && (
                            <button
                              onClick={() => handleResetPrice(p)}
                              disabled={isResetting}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
                              title="Reset to HQ Base Price"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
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
      )}

      {/* OVERRIDE PRICE MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Branch Price Override</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {editingItem.productName} ({activeBranch?.name})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPriceOverride} className="p-6 space-y-4">
              {/* Cost & HQ Price Reference Strip */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400">HQ Master Price:</span>
                  <p className="font-mono font-bold text-slate-800 text-sm mt-0.5">
                    ৳{editingItem.baseSalePrice.toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Unit Purchase Cost:</span>
                  <p className="font-mono font-bold text-slate-800 text-sm mt-0.5">
                    ৳{editingItem.purchasePrice.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Custom Price Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Custom Branch Price (৳) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                    ৳
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={customPriceInput}
                    onChange={(e) => setCustomPriceInput(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono font-bold focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                    required
                  />
                </div>
              </div>

              {/* Quick Markup Shortcuts */}
              <div>
                <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Quick Markup Shortcuts
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: '+5% HQ', val: (editingItem.baseSalePrice * 1.05).toFixed(2) },
                    { label: '+10% HQ', val: (editingItem.baseSalePrice * 1.1).toFixed(2) },
                    { label: '-5% Promo', val: (editingItem.baseSalePrice * 0.95).toFixed(2) },
                    { label: 'Reset HQ', val: editingItem.baseSalePrice.toFixed(2) },
                  ].map((btn, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCustomPriceInput(btn.val)}
                      className="px-2 py-1.5 bg-slate-100 hover:bg-purple-50 hover:text-purple-700 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview of Variance */}
              {customPriceInput && (
                <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-100 flex items-center justify-between text-xs">
                  <span className="text-purple-800 font-medium">Variance from Base Price:</span>
                  <span className="font-mono font-bold text-purple-900">
                    {parseFloat(customPriceInput) - editingItem.baseSalePrice >= 0 ? '+' : ''}
                    ৳{(parseFloat(customPriceInput) - editingItem.baseSalePrice).toFixed(2)} (
                    {(
                      ((parseFloat(customPriceInput) - editingItem.baseSalePrice) /
                        (editingItem.baseSalePrice || 1)) *
                      100
                    ).toFixed(1)}
                    %)
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isOverriding}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2"
                >
                  {isOverriding ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Save Override</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
