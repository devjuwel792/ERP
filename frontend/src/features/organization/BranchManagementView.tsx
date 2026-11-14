import React, { useState, useMemo, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  XCircle,
  Building,
  ShieldCheck,
  Store,
  Warehouse,
  Filter,
  RefreshCw,
  X,
  AlertTriangle,
  Save,
  Check,
  Radio,
  SlidersHorizontal,
  ExternalLink
} from 'lucide-react';
import {
  useGetBranchesQuery,
  useGetCompaniesQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useDeleteBranchMutation,
  type BranchItem
} from './organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setCurrentBranch } from '../../store/authSlice';

export const BranchManagementView: React.FC = () => {
  const dispatch = useAppDispatch();
  const currentBranchId = useAppSelector((state) => state.auth.currentBranchId);

  const [searchTerm, setSearchTerm] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchItem | null>(null);

  // Delete modal state
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; branch: BranchItem | null }>({
    open: false,
    branch: null,
  });

  // Queries & Mutations
  const { data: branches = [], isLoading, isFetching, refetch } = useGetBranchesQuery();
  const { data: companies = [] } = useGetCompaniesQuery();

  const [createBranch, { isLoading: isCreating }] = useCreateBranchMutation();
  const [updateBranch, { isLoading: isUpdating }] = useUpdateBranchMutation();
  const [deleteBranch, { isLoading: isDeleting }] = useDeleteBranchMutation();

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    companyId: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    managerName: '',
    branchType: 'RetailShowroom',
    isHeadquarters: false,
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Auto-fill companyId if available
  useEffect(() => {
    if (!formData.companyId && companies.length > 0) {
      setFormData((prev) => ({ ...prev, companyId: companies[0].id }));
    }
  }, [companies, formData.companyId]);

  // Open add dialog
  const handleOpenAdd = () => {
    setEditingBranch(null);
    setFormData({
      name: '',
      code: '',
      companyId: companies[0]?.id || '',
      phone: '',
      email: '',
      city: '',
      address: '',
      managerName: '',
      branchType: 'RetailShowroom',
      isHeadquarters: false,
      isActive: true,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Open edit dialog
  const handleOpenEdit = (branch: BranchItem) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      code: branch.code,
      companyId: branch.companyId || companies[0]?.id || '',
      phone: branch.phone || '',
      email: branch.email || '',
      city: branch.city || '',
      address: branch.address || '',
      managerName: branch.managerName || '',
      branchType: branch.branchType || 'RetailShowroom',
      isHeadquarters: branch.isHeadquarters || false,
      isActive: branch.isActive,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Handle auto-generation of code
  const handleNameChange = (newName: string) => {
    setFormData((prev) => {
      const updated = { ...prev, name: newName };
      if (!editingBranch) {
        updated.code = newName
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 12);
      }
      return updated;
    });
    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }));
  };

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Branch name is required';
    if (!formData.code.trim()) errors.code = 'Branch code is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit create or edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingBranch) {
        await updateBranch({
          id: editingBranch.id,
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          city: formData.city,
          address: formData.address,
          managerName: formData.managerName,
          branchType: formData.branchType,
          isHeadquarters: formData.isHeadquarters,
          isActive: formData.isActive,
        }).unwrap();
        toast.success(`Branch "${formData.name}" has been successfully updated.`, 'Branch Updated');
      } else {
        await createBranch({
          companyId: formData.companyId,
          name: formData.name,
          code: formData.code,
          phone: formData.phone,
          email: formData.email,
          city: formData.city,
          address: formData.address,
          managerName: formData.managerName,
          branchType: formData.branchType,
          isHeadquarters: formData.isHeadquarters,
        }).unwrap();
        toast.success(`New branch "${formData.name}" successfully added.`, 'Branch Created');
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Could not save branch.', 'Operation Failed');
    }
  };

  // Toggle active status directly
  const handleToggleStatus = async (branch: BranchItem) => {
    try {
      await updateBranch({
        id: branch.id,
        name: branch.name,
        isActive: !branch.isActive,
      }).unwrap();
      toast.success(
        `Status for "${branch.name}" set to ${!branch.isActive ? 'Active' : 'Inactive'}.`,
        branch.isActive ? 'Branch Deactivated' : 'Branch Activated'
      );
    } catch (err: any) {
      toast.error(err?.data?.message || 'Unable to update branch status.', 'Status Update Failed');
    }
  };

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deleteModal.branch) return;
    try {
      await deleteBranch(deleteModal.branch.id).unwrap();
      toast.success(`Branch "${deleteModal.branch.name}" was successfully removed.`, 'Branch Deleted');
      setDeleteModal({ open: false, branch: null });
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete branch.', 'Delete Failed');
    }
  };

  // Branch Session Context Switching (Merged from BranchListView)
  const handleSwitchBranch = (branch: BranchItem) => {
    dispatch(setCurrentBranch(branch.id));
    toast.success(`Active ERP Branch Context switched to: ${branch.name}`, 'Branch Context Switched');
  };

  const handleSwitchToHQ = () => {
    dispatch(setCurrentBranch(''));
    toast.success('Switched to Corporate Headquarters (Consolidated All-Branch View).', 'HQ Context Activated');
  };

  // Filtered list
  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      const matchSearch =
        searchTerm.trim() === '' ||
        b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (b.city && b.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (b.phone && b.phone.includes(searchTerm));
      const matchCompany = !companyFilter || b.companyId === companyFilter;
      const matchType = typeFilter === 'all' || b.branchType === typeFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && b.isActive) ||
        (statusFilter === 'inactive' && !b.isActive);
      return matchSearch && matchCompany && matchType && matchStatus;
    });
  }, [branches, searchTerm, companyFilter, typeFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: branches.length,
      active: branches.filter((b) => b.isActive).length,
      inactive: branches.filter((b) => !b.isActive).length,
      headquarters: branches.filter((b) => b.isHeadquarters).length,
    };
  }, [branches]);

  // Company options for select
  const companyOptions = useMemo(() => {
    return [
      { value: '', label: 'All Companies' },
      ...companies.map((c) => ({ value: c.id, label: `${c.name} (${c.code})` })),
    ];
  }, [companies]);

  const formCompanyOptions = useMemo(() => {
    return companies.map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }));
  }, [companies]);

  const branchTypeOptions = [
    { value: 'RetailShowroom', label: 'Retail Showroom' },
    { value: 'Headquarters', label: 'Headquarters' },
    { value: 'CorporateOffice', label: 'Corporate Office' },
    { value: 'RegionalHub', label: 'Regional Hub' },
    { value: 'DepotWarehouse', label: 'Depot / Distribution Warehouse' },
    { value: 'FactoryPlant', label: 'Factory / Production Plant' },
  ];

  const branchFilterTypeOptions = [
    { value: 'all', label: 'All Branch Types' },
    ...branchTypeOptions,
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Building className="w-7 h-7 text-[#4a37b3]" />
            Branch Management
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Configure enterprise branches, showrooms, regional hubs, and governance rules.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {currentBranchId && (
            <button
              type="button"
              onClick={handleSwitchToHQ}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200 dark:border-blue-800"
              title="Switch to Group Headquarters Consolidated View"
            >
              <ShieldCheck className="w-4 h-4" />
              HQ Consolidated View
            </button>
          )}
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
            Add Branch
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Branches
            </span>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#4a37b3]">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active Branches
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
              Headquarters
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.headquarters}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Inactive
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
            placeholder="Search branches by name, code, city, phone..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3] focus:border-transparent transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <SearchableSelect
              options={branchFilterTypeOptions}
              value={typeFilter}
              onChange={setTypeFilter}
              placeholder="Filter by Type"
            />
          </div>

          {companies.length > 1 && (
            <div className="w-48">
              <SearchableSelect
                options={companyOptions}
                value={companyFilter}
                onChange={setCompanyFilter}
                placeholder="Filter by Company"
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

      {/* Branches Table */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
            <p className="text-sm">Loading branches from database...</p>
          </div>
        ) : filteredBranches.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <Building className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">No branches found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              {searchTerm || companyFilter || statusFilter !== 'all'
                ? 'Try adjusting your search query or filters to find what you are looking for.'
                : 'Get started by creating your first organizational branch or office.'}
            </p>
            {!searchTerm && !companyFilter && statusFilter === 'all' && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#4a37b3] text-white text-sm font-medium rounded-lg hover:bg-[#3d2ca0]"
              >
                <Plus className="w-4 h-4" />
                Add First Branch
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">Branch Name</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Address / City</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                {filteredBranches.map((branch) => (
                  <tr
                    key={branch.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-purple-50 dark:bg-[#1f1b3d] text-[#4a37b3] font-bold text-xs uppercase">
                          {branch.code.slice(0, 2) || 'BR'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span>{branch.name}</span>
                            {branch.isHeadquarters && (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                                HQ
                              </span>
                            )}
                            {branch.id === currentBranchId && (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                Active Context
                              </span>
                            )}
                          </div>
                          {branch.managerName && (
                            <div className="text-xs text-gray-400 mt-0.5">
                              Mgr: {branch.managerName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-gray-600 dark:text-gray-400">
                      {branch.code}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        {branch.branchType || 'RetailShowroom'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-0.5 text-xs text-gray-600 dark:text-gray-400">
                        {branch.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            <span>{branch.phone}</span>
                          </div>
                        )}
                        {branch.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-gray-400" />
                            <span>{branch.email}</span>
                          </div>
                        )}
                        {!branch.phone && !branch.email && <span className="text-gray-400">—</span>}
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs truncate text-xs text-gray-600 dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{branch.address || branch.city || 'No address set'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(branch)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                          branch.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200'
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            branch.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        />
                        {branch.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleSwitchBranch(branch)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            branch.id === currentBranchId
                              ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                          title={branch.id === currentBranchId ? 'Currently Active Session Branch' : 'Set as Active Session Branch Context'}
                        >
                          <Radio className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(branch)}
                          className="p-1.5 text-gray-500 hover:text-[#4a37b3] dark:text-gray-400 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Edit Branch"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ open: true, branch })}
                          className="p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete Branch"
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

      {/* Add / Edit Branch Dialog Modal */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingBranch ? 'Edit Branch' : 'Add New Branch'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {editingBranch
                    ? 'Update branch parameters and contact info.'
                    : 'Provision a new branch with unique code and organization linkage.'}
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

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Branch Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Branch Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Uttara Commercial Branch"
                    className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      formErrors.name ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>
                  )}
                </div>

                {/* Branch Code */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Branch Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    disabled={!!editingBranch}
                    placeholder="e.g. UT-01"
                    className={`w-full px-3.5 py-2.5 text-sm font-mono bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      editingBranch ? 'opacity-70 cursor-not-allowed' : ''
                    } ${formErrors.code ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}
                  />
                  {formErrors.code && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.code}</p>
                  )}
                </div>
              </div>

              {/* Company & Branch Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Company Linkage
                  </label>
                  <SearchableSelect
                    options={formCompanyOptions}
                    value={formData.companyId}
                    onChange={(val) => setFormData({ ...formData, companyId: val })}
                    placeholder="Select Company"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Branch Type
                  </label>
                  <SearchableSelect
                    options={branchTypeOptions}
                    value={formData.branchType}
                    onChange={(val) => setFormData({ ...formData, branchType: val })}
                    placeholder="Select Type"
                  />
                </div>
              </div>

              {/* Contact info: Phone & Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+880 1700-000000"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="branch@company.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>
              </div>

              {/* Manager & City */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Manager In-Charge
                  </label>
                  <input
                    type="text"
                    value={formData.managerName}
                    onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                    placeholder="e.g. Mr. Rafiqul Islam"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    City / Division
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Dhaka, Chittagong, Sylhet"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>
              </div>

              {/* Physical Address */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Physical Address
                </label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Plot / Road, Commercial area, District..."
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] resize-none"
                />
              </div>

              {/* Flags: Headquarters & Active Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <label className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isHeadquarters}
                    onChange={(e) =>
                      setFormData({ ...formData, isHeadquarters: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300"
                  />
                  <div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Corporate Headquarters
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Primary group controlling office
                    </p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300"
                  />
                  <div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Active Status
                    </span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Branch can conduct operational transactions
                    </p>
                  </div>
                </label>
              </div>

              {/* Footer buttons */}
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
                      {editingBranch ? 'Update Branch' : 'Save Branch'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && deleteModal.branch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white">
              Delete Branch
            </h3>
            <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
              Are you sure you want to delete branch{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                "{deleteModal.branch.name}" ({deleteModal.branch.code})
              </span>
              ? This action cannot be reversed if transactions are linked.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, branch: null })}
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
