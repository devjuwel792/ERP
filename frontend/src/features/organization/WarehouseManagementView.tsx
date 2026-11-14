import React, { useState, useMemo } from 'react';
import {
  Warehouse as WarehouseIcon,
  Plus,
  Search,
  Edit2,
  Trash2,
  MapPin,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  AlertTriangle,
  Save,
  Building2,
  SlidersHorizontal,
  Package
} from 'lucide-react';
import {
  useGetWarehousesQuery,
  useGetBranchesQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useDeleteWarehouseMutation,
  type WarehouseItem
} from './organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

export const WarehouseManagementView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Dialog & Delete Modal state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseItem | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; warehouse: WarehouseItem | null }>({
    open: false,
    warehouse: null,
  });

  // Queries & Mutations
  const { data: warehouses = [], isLoading, isFetching, refetch } = useGetWarehousesQuery();
  const { data: branches = [] } = useGetBranchesQuery();

  const [createWarehouse, { isLoading: isCreating }] = useCreateWarehouseMutation();
  const [updateWarehouse, { isLoading: isUpdating }] = useUpdateWarehouseMutation();
  const [deleteWarehouse, { isLoading: isDeleting }] = useDeleteWarehouseMutation();

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    branchId: '',
    address: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Map of branch ID to Branch
  const branchMap = useMemo(() => {
    const map = new Map<string, string>();
    branches.forEach((b) => map.set(b.id, b.name));
    return map;
  }, [branches]);

  // Open Add Dialog
  const handleOpenAdd = () => {
    setEditingWarehouse(null);
    setFormData({
      name: '',
      code: '',
      branchId: branches[0]?.id || '',
      address: '',
      isActive: true,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (w: WarehouseItem) => {
    setEditingWarehouse(w);
    setFormData({
      name: w.name,
      code: w.code,
      branchId: w.branchId || branches[0]?.id || '',
      address: w.address || '',
      isActive: w.isActive,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Auto-generate code
  const handleNameChange = (name: string) => {
    setFormData((prev) => {
      const updated = { ...prev, name };
      if (!editingWarehouse) {
        updated.code = name
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 10);
      }
      return updated;
    });
    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }));
  };

  // Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Warehouse name is required';
    if (!formData.code.trim()) errors.code = 'Warehouse code is required';
    if (!formData.branchId) errors.branchId = 'Assigned branch is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingWarehouse) {
        await updateWarehouse({
          id: editingWarehouse.id,
          name: formData.name,
          address: formData.address,
          isActive: formData.isActive,
        }).unwrap();
        toast.success(`Warehouse "${formData.name}" has been updated successfully.`, 'Warehouse Updated');
      } else {
        await createWarehouse({
          branchId: formData.branchId,
          code: formData.code,
          name: formData.name,
          address: formData.address,
        }).unwrap();
        toast.success(`Warehouse "${formData.name}" added to system.`, 'Warehouse Created');
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not save warehouse.', 'Operation Failed');
    }
  };

  // Toggle active status
  const handleToggleStatus = async (w: WarehouseItem) => {
    try {
      await updateWarehouse({
        id: w.id,
        name: w.name,
        address: w.address,
        isActive: !w.isActive,
      }).unwrap();
      toast.success(
        `Warehouse "${w.name}" status updated.`,
        w.isActive ? 'Warehouse Deactivated' : 'Warehouse Activated'
      );
    } catch (err: any) {
      toast.error(err?.data?.message || 'Unable to update status.', 'Update Failed');
    }
  };

  // Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!deleteModal.warehouse) return;
    try {
      await deleteWarehouse(deleteModal.warehouse.id).unwrap();
      toast.success(`Warehouse "${deleteModal.warehouse.name}" has been removed.`, 'Warehouse Deleted');
      setDeleteModal({ open: false, warehouse: null });
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete warehouse.', 'Delete Failed');
    }
  };

  // Filtered warehouses
  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((w) => {
      const matchSearch =
        searchTerm.trim() === '' ||
        w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        w.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (w.address && w.address.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchBranch = !branchFilter || w.branchId === branchFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && w.isActive) ||
        (statusFilter === 'inactive' && !w.isActive);
      return matchSearch && matchBranch && matchStatus;
    });
  }, [warehouses, searchTerm, branchFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: warehouses.length,
      active: warehouses.filter((w) => w.isActive).length,
      inactive: warehouses.filter((w) => !w.isActive).length,
    };
  }, [warehouses]);

  // Branch options for select
  const branchFilterOptions = useMemo(() => {
    return [
      { value: '', label: 'All Branches' },
      ...branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
    ];
  }, [branches]);

  const formBranchOptions = useMemo(() => {
    return branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` }));
  }, [branches]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <WarehouseIcon className="w-7 h-7 text-[#4a37b3]" />
            Warehouse Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage storage depots, physical distribution centers, and branch inventory locations.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin text-[#4a37b3]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#4a37b3] hover:bg-[#3d2ca0] text-white text-sm font-semibold rounded-lg shadow-sm hover:shadow transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Warehouse
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Warehouses
            </span>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#4a37b3]">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active Storage Hubs
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.active}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Inactive Hubs
            </span>
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-400">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-500 dark:text-gray-400">{stats.inactive}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#151529] p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search warehouses by name, code, or location..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3] focus:border-transparent transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {branches.length > 0 && (
            <div className="w-48">
              <SearchableSelect
                options={branchFilterOptions}
                value={branchFilter}
                onChange={setBranchFilter}
                placeholder="Filter by Branch"
              />
            </div>
          )}

          <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-1">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                statusFilter === 'all'
                  ? 'bg-white dark:bg-[#151529] text-[#4a37b3] shadow-sm font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                statusFilter === 'active'
                  ? 'bg-white dark:bg-[#151529] text-emerald-600 shadow-sm font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                statusFilter === 'inactive'
                  ? 'bg-white dark:bg-[#151529] text-gray-500 shadow-sm font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Inactive
            </button>
          </div>
        </div>
      </div>

      {/* Warehouses Table */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
            <p className="text-sm">Loading warehouses from database...</p>
          </div>
        ) : filteredWarehouses.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <WarehouseIcon className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">No warehouses found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              {searchTerm || branchFilter || statusFilter !== 'all'
                ? 'Try adjusting your search criteria or filters.'
                : 'Create your first storage depot or distribution center.'}
            </p>
            {!searchTerm && !branchFilter && statusFilter === 'all' && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#4a37b3] text-white text-sm font-medium rounded-lg hover:bg-[#3d2ca0]"
              >
                <Plus className="w-4 h-4" />
                Add Warehouse
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">Warehouse Name</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Linked Branch</th>
                  <th className="py-3.5 px-4">Address / Location</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                {filteredWarehouses.map((w) => (
                  <tr
                    key={w.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-blue-50 dark:bg-[#1a233a] text-blue-600 dark:text-blue-400 font-bold text-xs uppercase">
                          {w.code.slice(0, 2) || 'WH'}
                        </div>
                        <span>{w.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-gray-600 dark:text-gray-400">
                      {w.code}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        <Building2 className="w-3.5 h-3.5 text-gray-400" />
                        {branchMap.get(w.branchId) || 'Assigned Branch'}
                      </span>
                    </td>
                    <td className="py-4 px-4 max-w-xs truncate text-xs text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{w.address || 'Standard Location'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(w)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                          w.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200'
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            w.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        />
                        {w.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(w)}
                          className="p-1.5 text-gray-500 hover:text-[#4a37b3] dark:text-gray-400 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Edit Warehouse"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ open: true, warehouse: w })}
                          className="p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete Warehouse"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Warehouse Dialog */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingWarehouse ? 'Edit Warehouse' : 'Add New Warehouse'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure warehouse storage facility details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Warehouse Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Central Distribution Depot"
                  className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                    formErrors.name ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                  }`}
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>
                )}
              </div>

              {/* Code & Branch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Warehouse Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    disabled={!!editingWarehouse}
                    placeholder="e.g. WH-01"
                    className={`w-full px-3.5 py-2.5 text-sm font-mono bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      editingWarehouse ? 'opacity-70 cursor-not-allowed' : ''
                    } ${formErrors.code ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}
                  />
                  {formErrors.code && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.code}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Parent Branch <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={formBranchOptions}
                    value={formData.branchId}
                    onChange={(val) => setFormData({ ...formData, branchId: val })}
                    placeholder="Select Branch"
                    disabled={!!editingWarehouse}
                  />
                  {formErrors.branchId && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.branchId}</p>
                  )}
                </div>
              </div>

              {/* Location Address */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Physical Location / Address
                </label>
                <textarea
                  rows={3}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Plot/Shed details, Industrial zone, City..."
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] resize-none"
                />
              </div>

              {/* Active Toggle */}
              <label className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300"
                />
                <div>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    Active Storage Status
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Warehouse accepts inventory receipts and dispatches
                  </p>
                </div>
              </label>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsDialogOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#4a37b3] hover:bg-[#3d2ca0] rounded-lg shadow-sm transition-all disabled:opacity-50"
                >
                  {isCreating || isUpdating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {editingWarehouse ? 'Update Warehouse' : 'Save Warehouse'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && deleteModal.warehouse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white">
              Delete Warehouse
            </h3>
            <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
              Are you sure you want to delete warehouse{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                "{deleteModal.warehouse.name}" ({deleteModal.warehouse.code})
              </span>
              ? Ensure there is zero stock on hand before deleting.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, warehouse: null })}
                className="px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-all disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
