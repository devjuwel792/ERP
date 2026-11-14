import React, { useState, useMemo } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  AlertTriangle,
  Save,
  Building,
  CreditCard,
  Coins,
  ShieldCheck,
  Globe2
} from 'lucide-react';
import {
  useGetCompaniesQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
  type Company
} from './organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

export const CompanyManagementView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Dialog & Delete Modal states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; company: Company | null }>({
    open: false,
    company: null,
  });

  // Queries & Mutations
  const { data: companies = [], isLoading, isFetching, refetch } = useGetCompaniesQuery();
  const [createCompany, { isLoading: isCreating }] = useCreateCompanyMutation();
  const [updateCompany, { isLoading: isUpdating }] = useUpdateCompanyMutation();
  const [deleteCompany, { isLoading: isDeleting }] = useDeleteCompanyMutation();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    taxNumber: '',
    currencyCode: 'BDT',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Open Add Dialog
  const handleOpenAdd = () => {
    setEditingCompany(null);
    setFormData({
      name: '',
      code: '',
      taxNumber: '',
      currencyCode: 'BDT',
      isActive: true,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (c: Company) => {
    setEditingCompany(c);
    setFormData({
      name: c.name,
      code: c.code,
      taxNumber: c.taxNumber || '',
      currencyCode: c.currencyCode || 'BDT',
      isActive: c.isActive,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Auto-generate code
  const handleNameChange = (name: string) => {
    setFormData((prev) => {
      const updated = { ...prev, name };
      if (!editingCompany) {
        updated.code = name
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 8);
      }
      return updated;
    });
    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }));
  };

  // Form Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Company name is required';
    if (!formData.code.trim()) errors.code = 'Company code is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingCompany) {
        await updateCompany({
          id: editingCompany.id,
          name: formData.name,
          taxNumber: formData.taxNumber,
          currencyCode: formData.currencyCode,
          isActive: formData.isActive,
        }).unwrap();
        toast.success(`Company "${formData.name}" details updated successfully.`, 'Company Updated');
      } else {
        await createCompany({
          name: formData.name,
          code: formData.code,
          taxNumber: formData.taxNumber,
          currencyCode: formData.currencyCode,
        }).unwrap();
        toast.success(`Company "${formData.name}" added to enterprise platform.`, 'Company Created');
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not save company.', 'Operation Failed');
    }
  };

  // Toggle active status
  const handleToggleStatus = async (c: Company) => {
    try {
      await updateCompany({
        id: c.id,
        name: c.name,
        taxNumber: c.taxNumber,
        currencyCode: c.currencyCode,
        isActive: !c.isActive,
      }).unwrap();
      toast.success(
        `Status for "${c.name}" changed.`,
        c.isActive ? 'Company Deactivated' : 'Company Activated'
      );
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not update status.', 'Update Failed');
    }
  };

  // Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!deleteModal.company) return;
    try {
      await deleteCompany({ id: deleteModal.company.id }).unwrap();
      toast.success(`Company "${deleteModal.company.name}" has been removed.`, 'Company Deleted');
      setDeleteModal({ open: false, company: null });
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete company.', 'Delete Failed');
    }
  };

  // Filtered list
  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const matchSearch =
        searchTerm.trim() === '' ||
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.taxNumber && c.taxNumber.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.isActive) ||
        (statusFilter === 'inactive' && !c.isActive);
      return matchSearch && matchStatus;
    });
  }, [companies, searchTerm, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: companies.length,
      active: companies.filter((c) => c.isActive).length,
      inactive: companies.filter((c) => !c.isActive).length,
      totalBranches: companies.reduce((acc, c) => acc + (c.branchCount || 0), 0),
    };
  }, [companies]);

  const currencyOptions = [
    { value: 'BDT', label: 'BDT - Bangladeshi Taka (৳)' },
    { value: 'USD', label: 'USD - US Dollar ($)' },
    { value: 'EUR', label: 'EUR - Euro (€)' },
    { value: 'GBP', label: 'GBP - British Pound (£)' },
    { value: 'SAR', label: 'SAR - Saudi Riyal' },
    { value: 'AED', label: 'AED - UAE Dirham' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-[#4a37b3]" />
            Company Entities & Headquarters
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise legal entities, multi-company fiscal setups, and group corporate governance.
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
            Add Company
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Companies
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
              Active Entities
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
              Total Branches
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Building className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.totalBranches}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Base Currency
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">BDT (৳)</div>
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
            placeholder="Search companies by name, code, or tax/VAT ID..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3] focus:border-transparent transition-all"
          />
        </div>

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

      {/* Companies Table */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
            <p className="text-sm">Loading corporate entities from database...</p>
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">No companies found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              {searchTerm || statusFilter !== 'all'
                ? 'Try adjusting your search criteria.'
                : 'Create your primary group company entity to manage branches and operations.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">Company Name</th>
                  <th className="py-3.5 px-4">Entity Code</th>
                  <th className="py-3.5 px-4">Tax / VAT ID</th>
                  <th className="py-3.5 px-4">Currency</th>
                  <th className="py-3.5 px-4">Branches</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                {filteredCompanies.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-900 dark:text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-[#1f1b3d] text-[#4a37b3] font-bold flex items-center justify-center text-sm border border-purple-100 dark:border-purple-900/50 shadow-sm">
                          {c.code.slice(0, 3) || 'COR'}
                        </div>
                        <div>
                          <div className="font-semibold">{c.name}</div>
                          <div className="text-xs text-gray-400">Enterprise Entity</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {c.code}
                    </td>
                    <td className="py-4 px-4 text-xs text-gray-600 dark:text-gray-400">
                      {c.taxNumber ? (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <CreditCard className="w-3.5 h-3.5 text-gray-400" />
                          {c.taxNumber}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        {c.currencyCode || 'BDT'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                        <Building className="w-3.5 h-3.5" />
                        {c.branchCount || 0} Branches
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(c)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                          c.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200'
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            c.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        />
                        {c.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 text-gray-500 hover:text-[#4a37b3] dark:text-gray-400 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Edit Company"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ open: true, company: c })}
                          className="p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete Company"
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

      {/* Add / Edit Company Dialog */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingCompany ? 'Edit Company Entity' : 'Add New Company'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure legal business organization credentials.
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
              {/* Company Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Company Legal Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Apex Holdings Bangladesh Ltd."
                  className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                    formErrors.name ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                  }`}
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>
                )}
              </div>

              {/* Code & Currency */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Company Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    disabled={!!editingCompany}
                    placeholder="e.g. APEX-BD"
                    className={`w-full px-3.5 py-2.5 text-sm font-mono bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      editingCompany ? 'opacity-70 cursor-not-allowed' : ''
                    } ${formErrors.code ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}
                  />
                  {formErrors.code && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.code}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Default Currency
                  </label>
                  <SearchableSelect
                    options={currencyOptions}
                    value={formData.currencyCode}
                    onChange={(val) => setFormData({ ...formData, currencyCode: val })}
                    placeholder="Currency"
                  />
                </div>
              </div>

              {/* Tax / VAT Number */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Tax / VAT Registration Number (BIN / TIN)
                </label>
                <input
                  type="text"
                  value={formData.taxNumber}
                  onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                  placeholder="e.g. BIN-002918273619"
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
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
                    Active Entity Status
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Company can consolidate branch general ledgers and records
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
                      {editingCompany ? 'Update Company' : 'Save Company'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && deleteModal.company && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white">
              Delete Company Entity
            </h3>
            <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
              Are you sure you want to delete company{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                "{deleteModal.company.name}" ({deleteModal.company.code})
              </span>
              ? All attached branches, chart of accounts, and ledger references must be re-routed.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, company: null })}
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
