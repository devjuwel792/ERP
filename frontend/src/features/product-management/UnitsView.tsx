import React, { useState, useMemo, useEffect } from 'react';
import {
  Scale,
  Search,
  Plus,
  Pencil,
  Trash2,
  HelpCircle,
  X,
  CheckCircle2,
  AlertCircle,
  Check,
  RotateCcw,
  Sliders,
  ArrowRightLeft,
  ChevronRight,
  Divide,
  X as MultiplyIcon,
} from 'lucide-react';
import {
  useGetUnitsQuery,
  useGetUnitsDropdownQuery,
  useCreateUnitMutation,
  useUpdateUnitMutation,
  useDeleteUnitMutation,
  type UnitItem,
} from './productManagementApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

export function UnitsView() {
  // Queries & Mutations
  const { data: unitsData, isLoading, refetch } = useGetUnitsQuery({ page: 1, limit: 100 });
  const { data: dropdownData } = useGetUnitsDropdownQuery();
  const [createUnit, { isLoading: isCreating }] = useCreateUnitMutation();
  const [updateUnit, { isLoading: isUpdating }] = useUpdateUnitMutation();
  const [deleteUnit, { isLoading: isDeleting }] = useDeleteUnitMutation();

  // Form State (Left Column)
  const [editingUnit, setEditingUnit] = useState<UnitItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
    baseUnitId: '',
    conversionFactor: 1,
    conversionOperator: '*',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Table State (Right Column)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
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
  const allUnits: UnitItem[] = useMemo(() => {
    return unitsData?.data || [];
  }, [unitsData]);

  // Dropdown options for base unit (excluding editing unit)
  const baseUnitOptions = useMemo(() => {
    return allUnits
      .filter((u) => u.id !== editingUnit?.id)
      .map((u) => ({ id: u.id, name: `${u.name} (${u.symbol})`, symbol: u.symbol }));
  }, [allUnits, editingUnit]);

  // Filtered List
  const filteredUnits = useMemo(() => {
    return allUnits.filter((u) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        u.name.toLowerCase().includes(q) ||
        u.symbol.toLowerCase().includes(q) ||
        (u.baseUnitName || '').toLowerCase().includes(q);

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && u.isActive) ||
        (statusFilter === 'INACTIVE' && !u.isActive);

      return matchSearch && matchStatus;
    });
  }, [allUnits, searchTerm, statusFilter]);

  // Paginated List
  const totalItems = filteredUnits.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedUnits = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUnits.slice(start, start + pageSize);
  }, [filteredUnits, currentPage, pageSize]);

  // Populate form on edit
  useEffect(() => {
    if (editingUnit) {
      setFormData({
        name: editingUnit.name,
        symbol: editingUnit.symbol,
        baseUnitId: editingUnit.baseUnitId || '',
        conversionFactor: editingUnit.conversionFactor ?? 1,
        conversionOperator: editingUnit.conversionOperator || '*',
        isActive: editingUnit.isActive,
      });
      setFormErrors({});
    } else {
      setFormData({
        name: '',
        symbol: '',
        baseUnitId: '',
        conversionFactor: 1,
        conversionOperator: '*',
        isActive: true,
      });
      setFormErrors({});
    }
  }, [editingUnit]);

  const handleCancel = () => {
    setEditingUnit(null);
    setFormData({
      name: '',
      symbol: '',
      baseUnitId: '',
      conversionFactor: 1,
      conversionOperator: '*',
      isActive: true,
    });
    setFormErrors({});
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Unit name is required';
    if (!formData.symbol.trim()) errors.symbol = 'Symbol is required';
    if (formData.baseUnitId && (!formData.conversionFactor || formData.conversionFactor <= 0)) {
      errors.conversionFactor = 'Factor must be greater than 0';
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const baseUnitObj = allUnits.find((u) => u.id === formData.baseUnitId);
    const baseUnitName = baseUnitObj ? `${baseUnitObj.name} (${baseUnitObj.symbol})` : undefined;

    if (editingUnit) {
      // Update
      try {
        await updateUnit({
          id: editingUnit.id,
          name: formData.name,
          symbol: formData.symbol,
          baseUnitId: formData.baseUnitId || undefined,
          conversionFactor: formData.baseUnitId ? Number(formData.conversionFactor) : 1,
          conversionOperator: formData.baseUnitId ? formData.conversionOperator : '*',
          isActive: formData.isActive,
        }).unwrap();
        refetch();
        toast.success(`Unit "${formData.name}" updated successfully.`, 'Unit Updated');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.message || 'Failed to update unit', 'Update Failed');
      }
      handleCancel();
    } else {
      // Create
      try {
        await createUnit({
          name: formData.name,
          symbol: formData.symbol,
          baseUnitId: formData.baseUnitId || undefined,
          conversionFactor: formData.baseUnitId ? Number(formData.conversionFactor) : 1,
          conversionOperator: formData.baseUnitId ? formData.conversionOperator : '*',
        }).unwrap();
        refetch();
        toast.success(`Unit "${formData.name}" created successfully.`, 'Unit Created');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.message || 'Failed to create unit', 'Creation Failed');
      }
      handleCancel();
    }
  };

  const handleEditClick = (unit: UnitItem) => {
    setEditingUnit(unit);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (unit: UnitItem) => {
    const nextStatus = !unit.isActive;
    try {
      await updateUnit({
        id: unit.id,
        name: unit.name,
        symbol: unit.symbol,
        baseUnitId: unit.baseUnitId,
        conversionFactor: unit.conversionFactor,
        conversionOperator: unit.conversionOperator,
        isActive: nextStatus,
      }).unwrap();
      refetch();
      toast.success(`Unit status updated to ${nextStatus ? 'Active' : 'Inactive'}.`, 'Status Changed');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update unit status', 'Error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await deleteUnit(deleteDialog.id).unwrap();
      refetch();
      toast.success(`Unit "${deleteDialog.name}" deleted successfully.`, 'Unit Deleted');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete unit', 'Delete Error');
    } finally {
      if (editingUnit?.id === deleteDialog.id) {
        handleCancel();
      }
      setDeleteDialog({ open: false, id: null, name: '' });
    }
  };

  const selectedBaseUnit = allUnits.find((u) => u.id === formData.baseUnitId);

  return (
    <div className="space-y-6">
      {/* TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-white/10">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[rgba(74,55,179,0.1)] text-[#4a37b3] flex items-center justify-center font-bold shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                All Units of Measure
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[rgba(74,55,179,0.12)] text-[#4a37b3]">
                  {allUnits.length} Total
                </span>
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Manage units, abbreviations, and conversion ratios for inventory tracking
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
              <HelpCircle className="w-4 h-4 text-[#4a37b3]" /> Unit of Measure Documentation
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
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">What are Units?</span>
              <p className="text-[11px] leading-relaxed">
                Units define standard measurement quantities for product purchase, stock counting, and sale (e.g., pcs, kg, doz, meter).
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Base vs Derived Units</span>
              <p className="text-[11px] leading-relaxed">
                A Base Unit has no parent. A derived unit converts to a base unit using a multiplier or divider (e.g., 1 Box = 24 Pieces).
              </p>
            </div>
            <div className="p-3 bg-white dark:bg-white/5 rounded-lg border border-purple-100 dark:border-white/5">
              <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Conversion Operator</span>
              <p className="text-[11px] leading-relaxed">
                Multiply (*) multiplies base units (1 Dozen = 12 * 1 Piece). Divide (/) divides base units (1 Gram = 1 / 1000 Kilogram).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2-COLUMN SPLIT LAYOUT (1/3 Form, 2/3 Table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: UNIT FORM */}
        <div className="col-span-1">
          <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-white/10 shadow-sm p-6 sticky top-24">
            <div className="mb-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {editingUnit ? 'Edit Unit' : 'Add New Unit'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {editingUnit
                  ? 'Update the unit details below.'
                  : 'Add a new unit to your product catalog.'}
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Unit Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Unit Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (formErrors.name) setFormErrors({ ...formErrors, name: '' });
                  }}
                  placeholder="e.g. Kilogram, Piece, Dozen"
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

              {/* Symbol */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Symbol / Abbreviation <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.symbol}
                  onChange={(e) => {
                    setFormData({ ...formData, symbol: e.target.value });
                    if (formErrors.symbol) setFormErrors({ ...formErrors, symbol: '' });
                  }}
                  placeholder="e.g. kg, pcs, doz, m"
                  className={`w-full px-3 h-10 rounded-md border text-sm bg-white dark:bg-white/5 text-gray-900 dark:text-white focus:outline-none transition ${
                    formErrors.symbol
                      ? 'border-rose-500 focus:border-rose-500 ring-1 ring-rose-500/20'
                      : 'border-gray-200 dark:border-white/10 focus:border-[#4a37b3]'
                  }`}
                />
                {formErrors.symbol && (
                  <p className="mt-1 text-xs text-rose-500 font-medium">{formErrors.symbol}</p>
                )}
              </div>

              {/* Base Unit Selector */}
              <div>
                <SearchableSelect
                  label="Base Unit"
                  placeholder="None (Is Base Unit)"
                  searchPlaceholder="Search base unit..."
                  options={[
                    { value: '', label: 'None (Is Base Unit)' },
                    ...baseUnitOptions.map((unit) => ({
                      value: unit.id,
                      label: unit.name,
                    })),
                  ]}
                  value={formData.baseUnitId}
                  onChange={(val) => setFormData({ ...formData, baseUnitId: val })}
                  isClearable
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  Select a base unit if this is a derived conversion unit.
                </span>
              </div>

              {/* Derived Unit Conversion Fields */}
              {formData.baseUnitId && (
                <div className="p-3.5 rounded-lg border border-purple-100 dark:border-purple-950/40 bg-purple-50/50 dark:bg-purple-950/10 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-[#4a37b3]" />
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                      Conversion Settings
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Operator */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Operator
                      </label>
                      <select
                        value={formData.conversionOperator}
                        onChange={(e) => setFormData({ ...formData, conversionOperator: e.target.value })}
                        className="w-full px-2.5 h-9 rounded border border-gray-200 dark:border-white/10 text-xs bg-white dark:bg-[#151529] text-gray-800 dark:text-white focus:outline-none"
                      >
                        <option value="*" className="dark:bg-[#151529] text-gray-900 dark:text-white">* (Multiply)</option>
                        <option value="/" className="dark:bg-[#151529] text-gray-900 dark:text-white">/ (Divide)</option>
                      </select>
                    </div>

                    {/* Factor */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Factor
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0.0001"
                        value={formData.conversionFactor}
                        onChange={(e) => setFormData({ ...formData, conversionFactor: Number(e.target.value) })}
                        className="w-full px-2.5 h-9 rounded border border-gray-200 dark:border-white/10 text-xs bg-white dark:bg-white/5 text-gray-800 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Formula Preview */}
                  <div className="p-2 rounded bg-white dark:bg-white/5 border border-purple-100 dark:border-white/5 text-[11px] text-gray-600 dark:text-gray-300 font-mono">
                    1 {formData.symbol || 'unit'} = {formData.conversionFactor || 1}{' '}
                    {formData.conversionOperator}{' '}
                    {selectedBaseUnit ? selectedBaseUnit.symbol : 'base'}
                  </div>
                </div>
              )}

              {/* Status Toggle Switch */}
              <div className="pt-2">
                <div className="flex items-center justify-between p-3 rounded-lg border border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-white/5">
                  <div>
                    <span className="block text-xs font-semibold text-gray-800 dark:text-gray-200">
                      Unit Status
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      {formData.isActive ? 'Active (Available for Products)' : 'Inactive (Archived)'}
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
                {editingUnit && (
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
                    : editingUnit
                    ? 'Update Unit'
                    : 'Create Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: UNITS TABLE */}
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
                  placeholder="Search by name, symbol, base unit..."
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
                    <th className="py-3 px-4">Unit Name</th>
                    <th className="py-3 px-4">Symbol</th>
                    <th className="py-3 px-4">Base Unit</th>
                    <th className="py-3 px-4">Formula Ratio</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {paginatedUnits.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-500 dark:text-gray-400">
                        <Scale className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                        <p className="font-semibold text-sm">No units of measure found</p>
                        <p className="text-xs text-gray-400 mt-1">Try adjusting your search or add a new unit.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedUnits.map((unit, idx) => {
                      const slNumber = (currentPage - 1) * pageSize + idx + 1;
                      const isCurrentlyEditing = editingUnit?.id === unit.id;

                      return (
                        <tr
                          key={unit.id}
                          className={`hover:bg-gray-50/80 dark:hover:bg-white/5 transition ${
                            isCurrentlyEditing ? 'bg-purple-50/60 dark:bg-purple-950/20' : ''
                          }`}
                        >
                          <td className="py-3 px-4 text-center text-gray-500 font-medium">
                            {slNumber}
                          </td>
                          <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            {unit.name}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded font-mono text-[11px] font-bold bg-[rgba(74,55,179,0.08)] text-[#4a37b3] border border-[rgba(74,55,179,0.15)]">
                              {unit.symbol}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {unit.baseUnitName ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-gray-700 dark:text-gray-300">
                                <ChevronRight className="w-3 h-3 text-[#4a37b3]" />
                                {unit.baseUnitName}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50">
                                Base Unit
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-gray-600 dark:text-gray-300">
                            {unit.baseUnitId ? (
                              <span>
                                1 {unit.symbol} = {unit.conversionFactor} {unit.conversionOperator}{' '}
                                {unit.baseUnitName?.split('(')[1]?.replace(')', '') || 'base'}
                              </span>
                            ) : (
                              <span className="text-gray-400">— (1.0)</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(unit)}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                                unit.isActive ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-700'
                              }`}
                              title={unit.isActive ? 'Click to Deactivate' : 'Click to Activate'}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                  unit.isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditClick(unit)}
                                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-white/10 text-blue-600 dark:text-blue-400 transition cursor-pointer"
                                title="Edit Unit"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteDialog({
                                    open: true,
                                    id: unit.id,
                                    name: unit.name,
                                  })
                                }
                                className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition cursor-pointer"
                                title="Delete Unit"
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
                {Math.min(currentPage * pageSize, totalItems)} of {totalItems} units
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
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Delete Unit</h3>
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
                {isDeleting ? 'Deleting...' : 'Delete Unit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
