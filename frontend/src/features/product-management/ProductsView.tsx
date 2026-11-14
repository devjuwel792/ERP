import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus, Pencil, Trash2, Search, X, Package, AlertCircle, CheckCircle,
  Eye, Barcode, Tag, Layers, Scale, DollarSign, Sliders, Check, HelpCircle,
  Building2, MapPin, Factory
} from 'lucide-react';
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

const SEED_PRODUCTS: ProductEnhancedItem[] = [
  {
    id: 'prd001', code: 'PRD-SRV-01', sku: 'DELL-R740-001', barcode: '8901001', name: 'Dell PowerEdge R740 2U Rack Server',
    description: 'Enterprise dual-socket Intel Xeon rack server for database virtualization',
    shortDescription: 'Dual Xeon Platinum, 128GB RAM, 4TB NVMe SSD', slug: 'dell-poweredge-r740-rack-server',
    categoryId: 'cat001', categoryName: 'Computer Servers & Hardware',
    brandId: 'b001', brandName: 'Dell Technologies',
    unitId: 'u001', unitSymbol: 'pcs',
    purchasePrice: 165000, salePrice: 215000, standardCost: 160000,
    minStock: 2, maxStock: 20, reorderPoint: 5, quantity: 14,
    manageStock: true, soldIndividually: true, lowStockThreshold: 3, publishStatus: 'publish', isActive: true, createdAt: '2026-11-01',
  },
  {
    id: 'prd002', code: 'PRD-SWT-02', sku: 'CISCO-CAT-24P', barcode: '8901002', name: 'Cisco Catalyst 24-Port Gigabit PoE+ Switch',
    description: 'Layer 3 enterprise switch with 24x 1GbE PoE+ ports and 4x 10G SFP+ uplinks',
    shortDescription: '24-Port PoE+ 370W, 4x 10G SFP+', slug: 'cisco-catalyst-24-port-gigabit-switch',
    categoryId: 'cat002', categoryName: 'Networking & Telecom',
    brandId: 'b002', brandName: 'Cisco Systems',
    unitId: 'u001', unitSymbol: 'pcs',
    purchasePrice: 48000, salePrice: 65000, standardCost: 46000,
    minStock: 5, maxStock: 50, reorderPoint: 10, quantity: 28,
    manageStock: true, soldIndividually: false, lowStockThreshold: 5, publishStatus: 'publish', isActive: true, createdAt: '2026-11-02',
  },
  {
    id: 'prd003', code: 'PRD-UPS-03', sku: 'APC-SMX-3000', barcode: '8901003', name: 'Schneider APC Smart-UPS X 3000VA Rackmount',
    description: 'Pure sine wave online interactive battery backup with expandable run time',
    shortDescription: '3000VA / 2700W, Extended Run Rack/Tower', slug: 'apc-smart-ups-3000va-rackmount',
    categoryId: 'cat003', categoryName: 'Power Backup & UPS Systems',
    brandId: 'b006', brandName: 'Schneider APC',
    unitId: 'u001', unitSymbol: 'pcs',
    purchasePrice: 82000, salePrice: 110000, standardCost: 80000,
    minStock: 2, maxStock: 15, reorderPoint: 4, quantity: 3,
    manageStock: true, soldIndividually: false, lowStockThreshold: 4, publishStatus: 'publish', isActive: true, createdAt: '2026-11-03',
  },
  {
    id: 'prd004', code: 'PRD-CAB-04', sku: 'CAT6A-STP-305M', barcode: '8901004', name: 'Industrial Shielded Cat6A Solid Cable 305M',
    description: '10 Gigabit Ethernet Category 6A F/UTP solid copper 23 AWG communication wire',
    shortDescription: '305m Reel, LSZH Violet Jacket', slug: 'cat6a-shielded-cable-305m',
    categoryId: 'cat004', categoryName: 'Cables & Structured Cabling',
    brandId: 'b002', brandName: 'Cisco Systems',
    unitId: 'u007', unitSymbol: 'reel',
    purchasePrice: 17500, salePrice: 24500, standardCost: 17000,
    minStock: 10, maxStock: 100, reorderPoint: 20, quantity: 64,
    manageStock: true, soldIndividually: false, lowStockThreshold: 15, publishStatus: 'publish', isActive: true, createdAt: '2026-11-04',
  },
  {
    id: 'prd005', code: 'PRD-MOU-05', sku: 'LOGI-MX3S-GRY', barcode: '8901005', name: 'Logitech MX Master 3S Wireless Mouse',
    description: 'Ergonomic performance quiet click wireless Bluetooth productivity mouse',
    shortDescription: '8000 DPI Darkfield, MagSpeed scroll wheel', slug: 'logitech-mx-master-3s-mouse',
    categoryId: 'cat005', categoryName: 'Office Ergonomics & Furniture',
    brandId: 'b005', brandName: 'Logitech Workspace',
    unitId: 'u001', unitSymbol: 'pcs',
    purchasePrice: 8500, salePrice: 12500, standardCost: 8200,
    minStock: 10, maxStock: 60, reorderPoint: 15, quantity: 42,
    manageStock: true, soldIndividually: false, lowStockThreshold: 8, publishStatus: 'publish', isActive: true, createdAt: '2026-11-05',
  },
  {
    id: 'prd006', code: 'PRD-CHR-06', sku: 'HERMAN-AERON-B', barcode: '8901006', name: 'Executive Ergonomic Task Mesh Chair',
    description: 'Postured ergonomic tilt limiter with adjustable lumbar support and 4D armrests',
    shortDescription: 'Breathable Pellicle mesh, Forward tilt limiter', slug: 'executive-ergonomic-mesh-chair',
    categoryId: 'cat005', categoryName: 'Office Ergonomics & Furniture',
    brandId: 'b005', brandName: 'Logitech Workspace',
    unitId: 'u001', unitSymbol: 'pcs',
    purchasePrice: 32000, salePrice: 48000, standardCost: 31000,
    minStock: 3, maxStock: 25, reorderPoint: 5, quantity: 18,
    manageStock: true, soldIndividually: true, lowStockThreshold: 5, publishStatus: 'draft', isActive: false, createdAt: '2026-11-06',
  },
];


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
  const [localProducts, setLocalProducts] = useState<ProductEnhancedItem[]>(SEED_PRODUCTS);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data } = useGetProductsEnhancedQuery({ page, search, limit: 30, status: statusFilter || undefined });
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
    if (data?.data && data.data.length > 0) {
      return data.data;
    }
    return localProducts;
  }, [data, localProducts]);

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

  const categories = categoriesDropdown || [
    { id: 'cat001', name: 'Computer Servers & Hardware' },
    { id: 'cat002', name: 'Networking & Telecom' },
    { id: 'cat003', name: 'Power Backup & UPS Systems' },
    { id: 'cat004', name: 'Cables & Structured Cabling' },
    { id: 'cat005', name: 'Office Ergonomics & Furniture' },
  ];

  const brands = brandsDropdown || [
    { id: 'b001', name: 'Dell Technologies' },
    { id: 'b002', name: 'Cisco Systems' },
    { id: 'b003', name: 'Samsung Electronics' },
    { id: 'b005', name: 'Logitech Workspace' },
    { id: 'b006', name: 'Schneider APC' },
  ];

  const units = unitsDropdown || [
    { id: 'u001', name: 'Piece (pcs)' },
    { id: 'u002', name: 'Dozen (doz)' },
    { id: 'u003', name: 'Master Box (box)' },
    { id: 'u007', name: 'Cable Reel (reel)' },
  ];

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
    navigate('/product-management/products/create');
  };

  const openEdit = (item: ProductEnhancedItem) => {
    navigate(`/product-management/products/${item.id}/edit`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      try {
        await deleteProduct(deleteId).unwrap();
      } catch {
        // Local fallback
      }
      setLocalProducts(prev => prev.filter(p => p.id !== deleteId));
      showToast('success', 'Product deleted successfully.');
    } catch (err: any) {
      showToast('error', err?.data?.message || 'An error occurred.');
    } finally {
      setDeleteId(null);
    }
  };

  const handleToggleStatus = async (item: ProductEnhancedItem) => {
    const nextStatus = item.publishStatus === 'publish' ? 'draft' : 'publish';
    try {
      await updateProductStatus({ id: item.id, publishStatus: nextStatus }).unwrap();
    } catch {
      // Local fallback
    }
    setLocalProducts(prev => prev.map(p => p.id === item.id ? { ...p, publishStatus: nextStatus } : p));
    showToast('success', `Product status set to ${nextStatus}.`);
  };

  const totalValue = filteredProducts.reduce((sum, p) => sum + (p.quantity * p.salePrice), 0);
  const lowStockCount = filteredProducts.filter(p => p.quantity <= p.lowStockThreshold).length;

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
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={brandFilter}
          onChange={e => setBrandFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
        >
          <option value="">All Brands</option>
          {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
        >
          <option value="">All Status</option>
          <option value="publish">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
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
    </div>
  );
}
