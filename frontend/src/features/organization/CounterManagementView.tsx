import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  Edit2,
  Trash2,
  Printer,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  AlertTriangle,
  Save,
  Building2,
  Banknote,
  SlidersHorizontal,
  Store,
  ArrowDownRight,
  ArrowUpLeft,
  DollarSign
} from 'lucide-react';
import {
  useGetCountersQuery,
  useGetBranchesQuery,
  useCreateCounterMutation,
  useUpdateCounterMutation,
  useDeleteCounterMutation,
  type PosCounterItem
} from './organizationApi';
import {
  useGetCashMovementsQuery,
  useLogCashMovementMutation,
} from '../pos/posApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

export const CounterManagementView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Dialog & Delete Modal State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCounter, setEditingCounter] = useState<PosCounterItem | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; counter: PosCounterItem | null }>({
    open: false,
    counter: null,
  });

  // Cash Drawer Movements Drawer State (Merged from PosCountersView)
  const [cashDrawerCounter, setCashDrawerCounter] = useState<PosCounterItem | null>(null);
  const { data: movements = [], refetch: refetchMovements } = useGetCashMovementsQuery(
    cashDrawerCounter?.id || '',
    { skip: !cashDrawerCounter }
  );
  const [logMovement, { isLoading: isLoggingMovement }] = useLogCashMovementMutation();
  const [movementForm, setMovementForm] = useState({
    movementType: 'cash_in' as 'cash_in' | 'cash_out' | 'expense' | 'adjustment',
    amount: 1000,
    reason: '',
  });

  const handleLogCashMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashDrawerCounter || movementForm.amount <= 0) return;
    try {
      await logMovement({
        counterId: cashDrawerCounter.id,
        movementType: movementForm.movementType,
        amount: Number(movementForm.amount),
        reason: movementForm.reason || 'Cash movement audit',
      }).unwrap();
      toast.success(
        `Recorded ${movementForm.movementType.toUpperCase()} of ৳${movementForm.amount.toLocaleString()} for ${cashDrawerCounter.counterName}`,
        'Cash Movement Logged'
      );
      setMovementForm({ movementType: 'cash_in', amount: 1000, reason: '' });
      refetchMovements();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to log cash movement.', 'Error');
    }
  };

  // Queries & Mutations
  const { data: counters = [], isLoading, isFetching, refetch } = useGetCountersQuery();
  const { data: branches = [] } = useGetBranchesQuery();

  const [createCounter, { isLoading: isCreating }] = useCreateCounterMutation();
  const [updateCounter, { isLoading: isUpdating }] = useUpdateCounterMutation();
  const [deleteCounter, { isLoading: isDeleting }] = useDeleteCounterMutation();

  // Form State
  const [formData, setFormData] = useState({
    counterName: '',
    counterCode: '',
    branchId: '',
    printerName: 'EPSON-TM-T82III',
    defaultPaymentMethod: 'CASH',
    description: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Branch map
  const branchMap = useMemo(() => {
    const map = new Map<string, string>();
    branches.forEach((b) => map.set(b.id, b.name));
    return map;
  }, [branches]);

  // Open Add Dialog
  const handleOpenAdd = () => {
    setEditingCounter(null);
    setFormData({
      counterName: '',
      counterCode: '',
      branchId: branches[0]?.id || '',
      printerName: 'EPSON-TM-T82III',
      defaultPaymentMethod: 'CASH',
      description: '',
      isActive: true,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (c: PosCounterItem) => {
    setEditingCounter(c);
    setFormData({
      counterName: c.counterName,
      counterCode: c.counterCode,
      branchId: c.branchId || branches[0]?.id || '',
      printerName: c.printerName || 'EPSON-TM-T82III',
      defaultPaymentMethod: c.defaultPaymentMethod || 'CASH',
      description: c.description || '',
      isActive: c.isActive,
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // Auto-generate code
  const handleNameChange = (name: string) => {
    setFormData((prev) => {
      const updated = { ...prev, counterName: name };
      if (!editingCounter) {
        updated.counterCode = name
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 10);
      }
      return updated;
    });
    if (formErrors.counterName) setFormErrors((prev) => ({ ...prev, counterName: '' }));
  };

  // Form Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.counterName.trim()) errors.counterName = 'Counter name is required';
    if (!formData.counterCode.trim()) errors.counterCode = 'Counter code is required';
    if (!formData.branchId) errors.branchId = 'Branch allocation is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingCounter) {
        await updateCounter({
          id: editingCounter.id,
          counterName: formData.counterName,
          printerName: formData.printerName,
          defaultPaymentMethod: formData.defaultPaymentMethod,
          description: formData.description,
          isActive: formData.isActive,
        }).unwrap();
        toast.success(`POS Counter "${formData.counterName}" updated.`, 'Counter Updated');
      } else {
        await createCounter({
          branchId: formData.branchId,
          counterName: formData.counterName,
          counterCode: formData.counterCode,
          printerName: formData.printerName,
          defaultPaymentMethod: formData.defaultPaymentMethod,
          description: formData.description,
        }).unwrap();
        toast.success(`POS Counter "${formData.counterName}" created.`, 'Counter Created');
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not save counter.', 'Operation Failed');
    }
  };

  // Toggle active status
  const handleToggleStatus = async (c: PosCounterItem) => {
    try {
      await updateCounter({
        id: c.id,
        counterName: c.counterName,
        printerName: c.printerName,
        defaultPaymentMethod: c.defaultPaymentMethod,
        description: c.description,
        isActive: !c.isActive,
      }).unwrap();
      toast.success(
        `POS Counter "${c.counterName}" status updated.`,
        c.isActive ? 'Counter Deactivated' : 'Counter Activated'
      );
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not update status.', 'Update Failed');
    }
  };

  // Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!deleteModal.counter) return;
    try {
      await deleteCounter(deleteModal.counter.id).unwrap();
      toast.success(`POS Counter "${deleteModal.counter.counterName}" removed.`, 'Counter Deleted');
      setDeleteModal({ open: false, counter: null });
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete counter.', 'Delete Failed');
    }
  };

  // Filtered list
  const filteredCounters = useMemo(() => {
    return counters.filter((c) => {
      const matchSearch =
        searchTerm.trim() === '' ||
        c.counterName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.counterCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.branchName && c.branchName.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchBranch = !branchFilter || c.branchId === branchFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.isActive) ||
        (statusFilter === 'inactive' && !c.isActive);
      return matchSearch && matchBranch && matchStatus;
    });
  }, [counters, searchTerm, branchFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: counters.length,
      active: counters.filter((c) => c.isActive).length,
      inactive: counters.filter((c) => !c.isActive).length,
    };
  }, [counters]);

  // Select Options
  const branchFilterOptions = useMemo(() => {
    return [
      { value: '', label: 'All Branches' },
      ...branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
    ];
  }, [branches]);

  const formBranchOptions = useMemo(() => {
    return branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` }));
  }, [branches]);

  const paymentMethodOptions = [
    { value: 'CASH', label: 'CASH (Cash in Hand)' },
    { value: 'CARD', label: 'CARD (Visa / Mastercard POS)' },
    { value: 'MFS_BKASH', label: 'bKash Merchant Pay' },
    { value: 'MFS_NAGAD', label: 'Nagad Pay' },
    { value: 'MULTI', label: 'Split / Multi-tender' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Store className="w-7 h-7 text-[#4a37b3]" />
            POS Cash Counters & Terminals
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Configure retail checkouts, cash drawers, thermal receipt printers, and branch billing counters.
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
            Add Counter
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total POS Counters
            </span>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#4a37b3]">
              <Store className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active Checkouts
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
              Inactive Counters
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
            placeholder="Search counters by name, code, or branch..."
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

      {/* Counters Table */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
            <p className="text-sm">Loading counters from database...</p>
          </div>
        ) : filteredCounters.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <Store className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">No counters found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              {searchTerm || branchFilter || statusFilter !== 'all'
                ? 'Try adjusting your search criteria or filters.'
                : 'Configure cash registers for your retail showroom or sales point.'}
            </p>
            {!searchTerm && !branchFilter && statusFilter === 'all' && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#4a37b3] text-white text-sm font-medium rounded-lg hover:bg-[#3d2ca0]"
              >
                <Plus className="w-4 h-4" />
                Add POS Counter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">Counter Name</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Branch Location</th>
                  <th className="py-3.5 px-4">Receipt Printer</th>
                  <th className="py-3.5 px-4">Default Tender</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                {filteredCounters.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-purple-50 dark:bg-[#1f1b3d] text-[#4a37b3] font-bold text-xs uppercase">
                          {c.counterCode.slice(0, 2) || 'CT'}
                        </div>
                        <div>
                          <div className="font-semibold">{c.counterName}</div>
                          {c.description && (
                            <div className="text-xs text-gray-400">{c.description}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-gray-600 dark:text-gray-400">
                      {c.counterCode}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        <Building2 className="w-3.5 h-3.5 text-gray-400" />
                        {c.branchName || branchMap.get(c.branchId) || 'Branch Terminal'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-gray-600 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Printer className="w-3.5 h-3.5 text-gray-400" />
                        {c.printerName || 'Default ESC/POS'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                        <Banknote className="w-3 h-3" />
                        {c.defaultPaymentMethod || 'CASH'}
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
                          onClick={() => setCashDrawerCounter(c)}
                          className="p-1.5 text-gray-500 hover:text-emerald-600 dark:text-gray-400 dark:hover:text-emerald-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Cash Drawer Movements & Float"
                        >
                          <Banknote className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 text-gray-500 hover:text-[#4a37b3] dark:text-gray-400 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Edit Counter"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ open: true, counter: c })}
                          className="p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete Counter"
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

      {/* Add / Edit Counter Dialog */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingCounter ? 'Edit POS Counter' : 'Add New Cash Counter'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure checkout lane hardware and branch mapping.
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
              {/* Counter Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Counter Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.counterName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Counter 01 - Cashier Desk"
                  className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                    formErrors.counterName ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                  }`}
                />
                {formErrors.counterName && (
                  <p className="mt-1 text-xs text-red-500">{formErrors.counterName}</p>
                )}
              </div>

              {/* Code & Branch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Counter Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.counterCode}
                    onChange={(e) =>
                      setFormData({ ...formData, counterCode: e.target.value.toUpperCase() })
                    }
                    disabled={!!editingCounter}
                    placeholder="e.g. CTR-01"
                    className={`w-full px-3.5 py-2.5 text-sm font-mono bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      editingCounter ? 'opacity-70 cursor-not-allowed' : ''
                    } ${formErrors.counterCode ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}
                  />
                  {formErrors.counterCode && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.counterCode}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Assigned Branch <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={formBranchOptions}
                    value={formData.branchId}
                    onChange={(val) => setFormData({ ...formData, branchId: val })}
                    placeholder="Select Branch"
                    disabled={!!editingCounter}
                  />
                  {formErrors.branchId && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.branchId}</p>
                  )}
                </div>
              </div>

              {/* Printer & Payment Method */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    POS Printer Model
                  </label>
                  <input
                    type="text"
                    value={formData.printerName}
                    onChange={(e) => setFormData({ ...formData, printerName: e.target.value })}
                    placeholder="e.g. EPSON-TM-T82III"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Default Payment Method
                  </label>
                  <SearchableSelect
                    options={paymentMethodOptions}
                    value={formData.defaultPaymentMethod}
                    onChange={(val) => setFormData({ ...formData, defaultPaymentMethod: val })}
                    placeholder="Default Method"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Counter Description / Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Ground floor main entrance register..."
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
                    Active Counter Status
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Cashiers can open shift sessions on this counter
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
                      {editingCounter ? 'Update Counter' : 'Save Counter'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && deleteModal.counter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white">
              Delete POS Counter
            </h3>
            <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
              Are you sure you want to delete counter{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                "{deleteModal.counter.counterName}" ({deleteModal.counter.counterCode})
              </span>
              ? Ensure there are no open cashier shifts linked to this lane.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, counter: null })}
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

      {/* Cash Drawer Movements Drawer (Merged from PosCountersView) */}
      {cashDrawerCounter && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#151529] w-full max-w-md h-full shadow-2xl border-l border-gray-200 dark:border-gray-800 flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-250">
            <div>
              <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-900/40">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-[#1f1b3d] text-[#4a37b3] flex items-center justify-center">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      {cashDrawerCounter.counterName}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {cashDrawerCounter.counterCode} • {cashDrawerCounter.branchName || branchMap.get(cashDrawerCounter.branchId) || 'Branch Terminal'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCashDrawerCounter(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Cash Movement Form */}
              <div className="p-6 border-b border-gray-200 dark:border-gray-800 bg-purple-50/20 dark:bg-[#1f1b3d]/20">
                <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-3">
                  Register Cash Movement
                </h4>
                <form onSubmit={handleLogCashMovement} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Type
                      </label>
                      <select
                        value={movementForm.movementType}
                        onChange={(e) => setMovementForm({ ...movementForm, movementType: e.target.value as any })}
                        className="w-full px-3 py-1.5 bg-white dark:bg-[#1c1c36] border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                      >
                        <option value="cash_in">Cash In (Float)</option>
                        <option value="cash_out">Cash Out (Drop)</option>
                        <option value="expense">Petty Expense</option>
                        <option value="adjustment">Drawer Adjustment</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                        Amount (৳)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={movementForm.amount}
                        onChange={(e) => setMovementForm({ ...movementForm, amount: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 bg-white dark:bg-[#1c1c36] border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-bold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Reason (e.g. Opening float replenishment)..."
                      value={movementForm.reason}
                      onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white dark:bg-[#1c1c36] border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingMovement}
                    className="w-full py-2 bg-[#4a37b3] hover:bg-[#3d2ca0] text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isLoggingMovement ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>Record Cash Movement</span>
                  </button>
                </form>
              </div>

              {/* Movement History */}
              <div className="p-6 overflow-y-auto max-h-[calc(100vh-370px)]">
                <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-3">
                  Recent Drawer Movements
                </h4>
                {movements.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-6">
                    No cash movements registered for this counter yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {movements.map((m: any) => (
                      <div
                        key={m.id}
                        className="p-3 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-gray-200 dark:border-gray-700/60 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                              m.movementType === 'cash_in'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            }`}
                          >
                            {m.movementType === 'cash_in' ? (
                              <ArrowDownRight className="w-4 h-4" />
                            ) : (
                              <ArrowUpLeft className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white capitalize">
                              {m.movementType.replace('_', ' ')}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">
                              {m.reason || 'General register transaction'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-bold ${
                              m.movementType === 'cash_in' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {m.movementType === 'cash_in' ? '+' : '-'}৳{m.amount.toLocaleString()}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-900/40 border-t border-gray-200 dark:border-gray-800 text-center">
              <button
                type="button"
                onClick={() => setCashDrawerCounter(null)}
                className="w-full py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-semibold rounded-xl transition-colors"
              >
                Close Drawer Panel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
