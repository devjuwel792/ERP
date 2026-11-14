import React, { useState, useMemo, useEffect } from 'react';
import {
  FolderTree,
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
  Layers,
  ChevronRight,
} from 'lucide-react';
import {
  useGetCategoriesQuery,
  useGetCategoriesDropdownQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  type CategoryItem,
} from './productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function CategoriesManagementView() {
  // Queries & Mutations
  const { data: categoriesData, isLoading, refetch } = useGetCategoriesQuery({ page: 1, limit: 100 });
  const { data: dropdownData } = useGetCategoriesDropdownQuery();
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation();

  // Form State (Left Column)
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    slug: '',
    parentId: '',
    description: '',
    imageUrl: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Table State (Right Column)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [parentFilter, setParentFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // UI State
  const [isDocOpen, setIsDocOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string | null; name: string }>({
    open: false,
    id: null,
    name: '',
  });

  // Derive consolidated list from database
  const allCategories: CategoryItem[] = useMemo(() => {
    return categoriesData?.data || [];
  }, [categoriesData]);

  // Dropdown options for parent selector
  const parentOptions = useMemo(() => {
    if (dropdownData && dropdownData.length > 0) {
      return dropdownData.filter((c) => c.id !== editingCategory?.id);
    }
    return allCategories
      .filter((c) => c.id !== editingCategory?.id)
      .map((c) => ({ id: c.id, name: c.name }));
  }, [dropdownData, allCategories, editingCategory]);

  // Filtered List
  const filteredCategories = useMemo(() => {
    return allCategories.filter((c) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        c.name.toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.slug || '').toLowerCase().includes(q) ||
        (c.parentName || '').toLowerCase().includes(q);

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && c.isActive) ||
        (statusFilter === 'INACTIVE' && !c.isActive);

      const matchParent =
        parentFilter === 'ALL' ||
        (parentFilter === 'ROOT' && (!c.parentId || c.parentId === 'null')) ||
        c.parentId === parentFilter;

      return matchSearch && matchStatus && matchParent;
    });
  }, [allCategories, searchTerm, statusFilter, parentFilter]);

  // Paginated List
  const totalItems = filteredCategories.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedCategories = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCategories.slice(start, start + pageSize);
  }, [filteredCategories, currentPage, pageSize]);

  // Populate form on edit
  useEffect(() => {
    if (editingCategory) {
      setFormData({
        name: editingCategory.name,
        code: editingCategory.code || '',
        slug: editingCategory.slug || generateSlug(editingCategory.name),
        parentId: editingCategory.parentId || '',
        description: editingCategory.description || '',
        imageUrl: editingCategory.imageUrl || '',
        isActive: editingCategory.isActive,
      });
      setFormErrors({});
    } else {
      setFormData({
        name: '',
        code: '',
        slug: '',
        parentId: '',
        description: '',
        imageUrl: '',
        isActive: true,
      });
      setFormErrors({});
    }
  }, [editingCategory]);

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
    setEditingCategory(null);
    setFormData({
      name: '',
      code: '',
      slug: '',
      parentId: '',
      description: '',
      imageUrl: '',
      isActive: true,
    });
    setFormErrors({});
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Category name is required';
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const parentObj = allCategories.find((c) => c.id === formData.parentId);
    const parentName = formData.parentId ? parentObj?.name || 'Subcategory' : 'Root';

    if (editingCategory) {
      // Update
      try {
        await updateCategory({
          id: editingCategory.id,
          name: formData.name,
          code: formData.code || undefined,
          description: formData.description || undefined,
          imageUrl: formData.imageUrl || undefined,
          parentId: formData.parentId || undefined,
          isActive: formData.isActive,
        }).unwrap();
        refetch();
        toast.success(`Category "${formData.name}" updated successfully.`, 'Category Updated');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.message || 'Failed to update category', 'Update Failed');
      }
      handleCancel();
    } else {
      // Create
      try {
        await createCategory({
          name: formData.name,
          code: formData.code || undefined,
          description: formData.description || undefined,
          imageUrl: formData.imageUrl || undefined,
          parentId: formData.parentId || undefined,
        }).unwrap();
        refetch();
        toast.success(`Category "${formData.name}" created successfully.`, 'Category Created');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.message || 'Failed to create category', 'Creation Failed');
      }
      handleCancel();
    }
  };

  const handleEditClick = (cat: CategoryItem) => {
    setEditingCategory(cat);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (cat: CategoryItem) => {
    const nextStatus = !cat.isActive;
    try {
      await updateCategory({
        id: cat.id,
        name: cat.name,
        code: cat.code,
        description: cat.description,
        imageUrl: cat.imageUrl,
        parentId: cat.parentId,
        isActive: nextStatus,
      }).unwrap();
      refetch();
      toast.success(`Category status updated to ${nextStatus ? 'Active' : 'Inactive'}.`, 'Status Changed');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update category status', 'Error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await deleteCategory(deleteDialog.id).unwrap();
      refetch();
      toast.success(`Category "${deleteDialog.name}" deleted successfully.`, 'Category Deleted');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete category', 'Delete Error');
    } finally {
      if (editingCategory?.id === deleteDialog.id) {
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
              <FolderTree className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                All Categories
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[rgba(74,55,179,0.12)] text-[#4a37b3]">
                  {allCategories.length} Total
                </span>
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Manage hierarchical product categories and taxonomy for your products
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

      {/* DOCUMENTATION DRAWER */}
      {isDocOpen && (
        <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 text-xs space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between font-bold text-purple-900 dark:text-purple-300">
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#4a37b3]" /> Category Management Documentation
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
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">What are Categories?</span>
              <p className="text-[11px] leading-relaxed">
                Categories are hierarchical groupings for organizing products across storefronts, navigation menus, and procurement reporting.
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Parent-Child Hierarchy</span>
              <p className="text-[11px] leading-relaxed">
                Categories can have parent categories. Subcategories automatically inherit taxonomy groupings, simplifying search and POS browsing.
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Slugs & SEO</span>
              <p className="text-[11px] leading-relaxed">
                Slugs are generated from category names to construct clean URLs for digital e-commerce channels.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2-COLUMN SPLIT LAYOUT (1/3 Form, 2/3 Table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: CATEGORY FORM */}
        <div className="col-span-1">
          <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm p-6 sticky top-24">
            <div className="mb-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {editingCategory
                  ? 'Update category details below.'
                  : 'Add a new category to your product catalog.'}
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
                  placeholder="Enter category name"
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

              {/* Parent Category */}
              <div>
                <SearchableSelect
                  label="Parent Category"
                  placeholder="None (Root Category)"
                  searchPlaceholder="Search parent categories..."
                  options={[
                    { value: '', label: 'None (Root Category)' },
                    ...parentOptions.map((parent) => ({
                      value: parent.id,
                      label: parent.name,
                    })),
                  ]}
                  value={formData.parentId}
                  onChange={(val) => setFormData({ ...formData, parentId: val })}
                  isClearable
                />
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
                  placeholder="e.g. CAT-SRV"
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

              {/* Image / Icon URL */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Image / Icon URL
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 flex items-center justify-center overflow-hidden shrink-0">
                    {formData.imageUrl ? (
                      <img
                        src={formData.imageUrl}
                        alt="Category"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <FolderTree className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 px-3 h-10 rounded-md border border-gray-200 dark:border-white/10 text-xs bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none focus:border-[#4a37b3] transition"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of products in this category..."
                  className="w-full p-2.5 rounded-md border border-gray-200 dark:border-white/10 text-xs bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none focus:border-[#4a37b3] transition"
                />
              </div>

              {/* Status Toggle Switch */}
              <div className="pt-2">
                <div className="flex items-center justify-between p-3 rounded-lg border border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-white/5">
                  <div>
                    <span className="block text-xs font-semibold text-gray-800 dark:text-gray-200">
                      Category Status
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
                {editingCategory && (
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
                    : editingCategory
                    ? 'Update Category'
                    : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: CATEGORIES TABLE */}
        <div className="col-span-1 lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm overflow-hidden">
            {/* Table Top Filters */}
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
                  placeholder="Search by name, code, parent..."
                  className="w-full pl-9 pr-3 h-10 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs rounded-md text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-[#4a37b3] transition"
                />
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2">
                <select
                  value={parentFilter}
                  onChange={(e) => {
                    setParentFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-10 px-3 rounded-md border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151529] text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:border-[#4a37b3] cursor-pointer"
                >
                  <option value="ALL">All Hierarchy</option>
                  <option value="ROOT">Root Categories Only</option>
                  {parentOptions.map((p) => (
                    <option key={p.id} value={p.id} className="dark:bg-[#151529] text-gray-900 dark:text-white">
                      Sub: {p.name}
                    </option>
                  ))}
                </select>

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
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Parent Category</th>
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {paginatedCategories.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-500 dark:text-gray-400">
                        <FolderTree className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                        <p className="font-semibold text-sm">No categories found</p>
                        <p className="text-xs text-gray-400 mt-1">Try adjusting your search or add a new category.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedCategories.map((cat, idx) => {
                      const slNumber = (currentPage - 1) * pageSize + idx + 1;
                      const isCurrentlyEditing = editingCategory?.id === cat.id;

                      return (
                        <tr
                          key={cat.id}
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
                                {cat.imageUrl ? (
                                  <img
                                    src={cat.imageUrl}
                                    alt={cat.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <FolderTree className="w-4 h-4 text-[#4a37b3]" />
                                )}
                              </div>
                              <div className="leading-tight">
                                <span className="font-semibold text-gray-900 dark:text-white block">
                                  {cat.name}
                                </span>
                                {cat.description && (
                                  <span className="text-[11px] text-gray-400 truncate max-w-xs block">
                                    {cat.description}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {cat.parentId ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/40">
                                <ChevronRight className="w-3 h-3 text-[#4a37b3]" />
                                {cat.parentName || 'Parent'}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-[11px] italic">Root Category</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {cat.code ? (
                              <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300">
                                {cat.code}
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-gray-500 font-mono text-[11px]">
                            {cat.slug || generateSlug(cat.name)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(cat)}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                                cat.isActive ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-700'
                              }`}
                              title={cat.isActive ? 'Click to Deactivate' : 'Click to Activate'}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                  cat.isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditClick(cat)}
                                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/10 text-blue-600 dark:text-blue-400 transition cursor-pointer"
                                title="Edit Category"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteDialog({
                                    open: true,
                                    id: cat.id,
                                    name: cat.name,
                                  })
                                }
                                className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition cursor-pointer"
                                title="Delete Category"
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
                {Math.min(currentPage * pageSize, totalItems)} of {totalItems} categories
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
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Category</h3>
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
                {isDeleting ? 'Deleting...' : 'Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
