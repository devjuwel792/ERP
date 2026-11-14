import React, { useState, useMemo, useEffect } from 'react';
import {
  Tag,
  Search,
  Plus,
  Pencil,
  Trash2,
  HelpCircle,
  X,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Check,
  RotateCcw,
  Sliders,
  ExternalLink,
} from 'lucide-react';
import {
  useGetBrandsQuery,
  useCreateBrandMutation,
  useUpdateBrandMutation,
  useDeleteBrandMutation,
  useUpdateBrandStatusMutation,
  type BrandItem,
} from './productManagementApi';
import { toast } from '../../context/ToastContext';

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function BrandsView() {
  // Queries & Mutations
  const { data: brandsData, isLoading, refetch } = useGetBrandsQuery({ page: 1, limit: 100 });
  const [createBrand, { isLoading: isCreating }] = useCreateBrandMutation();
  const [updateBrand, { isLoading: isUpdating }] = useUpdateBrandMutation();
  const [deleteBrand, { isLoading: isDeleting }] = useDeleteBrandMutation();
  const [updateStatus] = useUpdateBrandStatusMutation();

  // Form State (Left Column)
  const [editingBrand, setEditingBrand] = useState<BrandItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    slug: '',
    logoUrl: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Table State (Right Column)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // UI state
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string | null; name: string }>({
    open: false,
    id: null,
    name: '',
  });

  // Derive consolidated list from database
  const allBrands: BrandItem[] = useMemo(() => {
    return brandsData?.data || [];
  }, [brandsData]);

  // Filtered List
  const filteredBrands = useMemo(() => {
    return allBrands.filter((b) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        b.name.toLowerCase().includes(q) ||
        (b.code || '').toLowerCase().includes(q) ||
        (b.slug || '').toLowerCase().includes(q);

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && b.isActive) ||
        (statusFilter === 'INACTIVE' && !b.isActive);

      return matchSearch && matchStatus;
    });
  }, [allBrands, searchTerm, statusFilter]);

  // Paginated List
  const totalItems = filteredBrands.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedBrands = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBrands.slice(start, start + pageSize);
  }, [filteredBrands, currentPage, pageSize]);

  // When editingBrand changes, populate formData
  useEffect(() => {
    if (editingBrand) {
      setFormData({
        name: editingBrand.name,
        code: editingBrand.code || '',
        slug: editingBrand.slug || generateSlug(editingBrand.name),
        logoUrl: editingBrand.logoUrl || '',
        isActive: editingBrand.isActive,
      });
      setFormErrors({});
    } else {
      setFormData({
        name: '',
        code: '',
        slug: '',
        logoUrl: '',
        isActive: true,
      });
      setFormErrors({});
    }
  }, [editingBrand]);

  const handleNameChange = (val: string) => {
    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: prev.slug === generateSlug(prev.name) || !prev.slug ? generateSlug(val) : prev.slug,
    }));
    if (formErrors.name) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next.name;
        return next;
      });
    }
  };

  const handleCancel = () => {
    setEditingBrand(null);
    setFormData({
      name: '',
      code: '',
      slug: '',
      logoUrl: '',
      isActive: true,
    });
    setFormErrors({});
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Brand name is required';
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (editingBrand) {
      // Update
      try {
        await updateBrand({
          id: editingBrand.id,
          name: formData.name,
          code: formData.code || undefined,
          logoUrl: formData.logoUrl || undefined,
          isActive: formData.isActive,
        }).unwrap();
        refetch();
        toast.success(`Brand "${formData.name}" updated successfully.`, 'Brand Updated');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.message || 'Failed to update brand', 'Update Failed');
      }
      handleCancel();
    } else {
      // Create
      try {
        await createBrand({
          name: formData.name,
          code: formData.code || undefined,
          logoUrl: formData.logoUrl || undefined,
        }).unwrap();
        refetch();
        toast.success(`Brand "${formData.name}" created successfully.`, 'Brand Created');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.message || 'Failed to create brand', 'Creation Failed');
      }
      handleCancel();
    }
  };

  const handleEditClick = (brand: BrandItem) => {
    setEditingBrand(brand);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (brand: BrandItem) => {
    const nextStatus = !brand.isActive;
    try {
      await updateStatus({ id: brand.id, isActive: nextStatus }).unwrap();
      refetch();
      toast.success(`Brand status updated to ${nextStatus ? 'Active' : 'Inactive'}.`, 'Status Changed');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update brand status', 'Error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await deleteBrand(deleteDialog.id).unwrap();
      refetch();
      toast.success(`Brand "${deleteDialog.name}" deleted successfully.`, 'Brand Deleted');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete brand', 'Delete Error');
    } finally {
      if (editingBrand?.id === deleteDialog.id) {
        handleCancel();
      }
      setDeleteDialog({ open: false, id: null, name: '' });
    }
  };

  return (
    <div className="space-y-6">
      {/* TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-white/10">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[rgba(74,55,179,0.1)] text-[#4a37b3] flex items-center justify-center font-bold shadow-xs">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                All Brands
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[rgba(74,55,179,0.12)] text-[#4a37b3]">
                  {allBrands.length} Total
                </span>
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Manage brands and manufacturer labels for your products
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsDocOpen(!isDocOpen)}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs"
          >
            <HelpCircle className="w-4 h-4 text-gray-500" />
            <span>Documentation</span>
          </button>
        </div>
      </div>

      {/* DOCUMENTATION DRAWER (Matching e-commerce-template) */}
      {isDocOpen && (
        <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 text-xs space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between font-bold text-purple-900 dark:text-purple-300">
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#4a37b3]" /> Brand Management Documentation
            </span>
            <button
              onClick={() => setIsDocOpen(false)}
              className="text-purple-500 hover:text-purple-700 dark:hover:text-purple-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-600 dark:text-slate-400">
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">What are Brands?</span>
              <p className="text-[11px] leading-relaxed">
                Brands identify product manufacturers or product labels, organizing product catalog filtering in POS and e-commerce storefronts.
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Brand Status</span>
              <p className="text-[11px] leading-relaxed">
                Active brands are selectable during product creation. Inactive brands are hidden from storefront filters while preserving historical orders.
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Brand Management</span>
              <p className="text-[11px] leading-relaxed">
                Manage names, slugs, and logos seamlessly. Slugs are auto-generated to keep URLs search-engine friendly.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2-COLUMN SPLIT LAYOUT (Matching e-commerce-template: 1/3 Form, 2/3 Table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: BRAND FORM */}
        <div className="col-span-1">
          <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm p-6 sticky top-24">
            <div className="mb-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {editingBrand ? 'Edit Brand' : 'Add New Brand'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {editingBrand
                  ? 'Update the brand details below.'
                  : 'Add a new brand to your product catalog.'}
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Enter brand name"
                  className={`w-full px-3 h-10 rounded-md border text-sm bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none transition ${
                    formErrors.name
                      ? 'border-rose-500 focus:border-rose-500 ring-1 ring-rose-500/20'
                      : 'border-gray-200 dark:border-white/10 focus:border-[#4a37b3]'
                  }`}
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-rose-500 font-medium">{formErrors.name}</p>
                )}
              </div>

              {/* Code */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Code
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. DELL, CISCO"
                  className="w-full px-3 h-10 rounded-md border border-gray-200 dark:border-white/10 text-sm bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none focus:border-[#4a37b3] transition uppercase"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="auto-generated-slug"
                  className="w-full px-3 h-10 rounded-md border border-gray-200 dark:border-white/10 text-xs font-mono bg-gray-50 dark:bg-white/5 text-gray-600 dark:text-gray-300 focus:outline-none focus:border-[#4a37b3] transition"
                />
              </div>

              {/* Logo URL / Image */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Brand Logo / Image
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 flex items-center justify-center overflow-hidden shrink-0">
                    {formData.logoUrl ? (
                      <img
                        src={formData.logoUrl}
                        alt="Logo"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.logoUrl}
                    onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                    placeholder="Paste image URL (https://...)"
                    className="flex-1 px-3 h-10 rounded-md border border-gray-200 dark:border-white/10 text-xs bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none focus:border-[#4a37b3] transition"
                  />
                </div>
              </div>

              {/* Status Toggle Switch */}
              <div className="pt-2">
                <div className="flex items-center justify-between p-3 rounded-lg border border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-white/5">
                  <div>
                    <span className="block text-xs font-semibold text-gray-800 dark:text-gray-200">
                      Brand Status
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      {formData.isActive ? 'Active (Visible in Catalog)' : 'Inactive (Archived)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                      formData.isActive ? 'bg-[#4a37b3]' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.isActive ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3">
                {editingBrand && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 h-10 rounded-md border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-white/5 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 h-10 rounded-md bg-[#4a37b3] hover:bg-[#3d2c99] text-white text-xs font-semibold transition cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {isCreating
                    ? 'Creating...'
                    : isUpdating
                    ? 'Updating...'
                    : editingBrand
                    ? 'Update Brand'
                    : 'Create Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: BRANDS TABLE */}
        <div className="col-span-1 lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm overflow-hidden">
            {/* Table Top Filters (Search + Status Filter) */}
            <div className="p-4 border-b border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search by name or slug..."
                  className="w-full pl-9 pr-3 h-10 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs rounded-md text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-[#4a37b3] transition"
                />
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="h-10 px-3 rounded-md border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151529] text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:border-[#4a37b3] cursor-pointer"
                >
                  <option value="ALL" className="dark:bg-[#151529] text-gray-900 dark:text-white">All Status</option>
                  <option value="ACTIVE" className="dark:bg-[#151529] text-gray-900 dark:text-white">Active Only</option>
                  <option value="INACTIVE" className="dark:bg-[#151529] text-gray-900 dark:text-white">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 uppercase font-semibold text-[11px] tracking-wider">
                    <th className="py-3 px-4 w-12 text-center">SL</th>
                    <th className="py-3 px-4">Brand</th>
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {paginatedBrands.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-500 dark:text-gray-400">
                        <Tag className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                        <p className="font-semibold text-sm">No brands found</p>
                        <p className="text-xs text-gray-400 mt-1">Try adjusting your search or add a new brand.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedBrands.map((brand, idx) => {
                      const slNumber = (currentPage - 1) * pageSize + idx + 1;
                      const isCurrentlyEditing = editingBrand?.id === brand.id;

                      return (
                        <tr
                          key={brand.id}
                          className={`hover:bg-gray-50/80 dark:hover:bg-white/5 transition ${
                            isCurrentlyEditing ? 'bg-purple-50/60 dark:bg-purple-950/20' : ''
                          }`}
                        >
                          <td className="py-3 px-4 text-center text-gray-500 font-medium">
                            {slNumber}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                                {brand.logoUrl ? (
                                  <img
                                    src={brand.logoUrl}
                                    alt={brand.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <span className="font-bold text-xs text-[#4a37b3]">
                                    {brand.name.slice(0, 2).toUpperCase()}
                                  </span>
                                )}
                              </div>
                              <div className="leading-tight">
                                <span className="font-semibold text-gray-900 dark:text-white block">
                                  {brand.name}
                                </span>
                                <span className="text-[11px] text-gray-400">
                                  ID: {brand.id}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {brand.code ? (
                              <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300">
                                {brand.code}
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-gray-500 font-mono text-[11px]">
                            {brand.slug || generateSlug(brand.name)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(brand)}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                                brand.isActive ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-700'
                              }`}
                              title={brand.isActive ? 'Click to Deactivate' : 'Click to Activate'}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                  brand.isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditClick(brand)}
                                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/10 text-blue-600 dark:text-blue-400 transition cursor-pointer"
                                title="Edit Brand"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteDialog({
                                    open: true,
                                    id: brand.id,
                                    name: brand.name,
                                  })
                                }
                                className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition cursor-pointer"
                                title="Delete Brand"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

            {/* Pagination */}
            <div className="p-4 border-t border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
              <div>
                Showing {(currentPage - 1) * pageSize + 1} to{' '}
                {Math.min(currentPage * pageSize, totalItems)} of {totalItems} brands
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span>Rows:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="h-8 px-2 rounded border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-gray-700 dark:text-gray-300"
                  >
                    {[5, 10, 20, 50].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="px-2.5 py-1 rounded border border-gray-200 dark:border-white/10 text-xs disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    Prev
                  </button>
                  <span className="px-2 text-xs font-medium">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    className="px-2.5 py-1 rounded border border-gray-200 dark:border-white/10 text-xs disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteDialog.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-white/10 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Brand</h3>
                <p className="text-xs text-gray-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300">
              Are you sure you want to permanently delete <strong className="text-gray-900 dark:text-white">"{deleteDialog.name}"</strong>?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteDialog({ open: false, id: null, name: '' })}
                className="px-4 py-2 rounded-md border border-gray-200 dark:border-white/10 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Brand'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
