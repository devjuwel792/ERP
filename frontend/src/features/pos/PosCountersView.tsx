import React, { useState, useMemo } from 'react';
import {
  Store,
  Plus,
  RefreshCw,
  Printer,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Power,
  Pencil,
  Search,
  Building2,
  DollarSign,
  ArrowDownRight,
  ArrowUpLeft,
  SlidersHorizontal,
  ChevronRight,
  Layers,
  X,
  Check,
} from 'lucide-react';
import {
  useGetCountersQuery,
  useCreateCounterMutation,
  useUpdateCounterMutation,
  useDeleteCounterMutation,
  useToggleCounterStatusMutation,
  useGetCashMovementsQuery,
  useLogCashMovementMutation,
  type PosCounterItem,
} from './posApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useAppSelector } from '../../app/hooks';

export function PosCountersView() {
  const currentBranchId = useAppSelector((state) => state.auth.currentBranchId);
  const { data: branches = [] } = useGetBranchesQuery();

  // Branch Filter (empty = all branches consolidated view for HQ)
  const [selectedBranchId, setSelectedBranchId] = useState<string>(currentBranchId || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Active Toast notification
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Queries
  const {
    data: counters = [],
    isLoading,
    refetch,
  } = useGetCountersQuery(selectedBranchId ? { branchId: selectedBranchId } : undefined);

  // Mutations
  const [createCounter, { isLoading: isCreating }] = useCreateCounterMutation();
  const [updateCounter, { isLoading: isUpdating }] = useUpdateCounterMutation();
  const [deleteCounter, { isLoading: isDeleting }] = useDeleteCounterMutation();
  const [toggleCounterStatus] = useToggleCounterStatusMutation();

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCounter, setEditingCounter] = useState<PosCounterItem | null>(null);
  const [deleteConfirmCounter, setDeleteConfirmCounter] = useState<PosCounterItem | null>(null);

  // Cash Movement Drawer State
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

  // Create Form State
  const [createForm, setCreateForm] = useState({
    branchId: selectedBranchId || branches[0]?.id || '',
    counterName: '',
    counterCode: '',
    printerName: 'EPSON-TM-T82III',
    defaultPaymentMethod: 'CASH',
    description: '',
  });

  // Edit Form State
  const [editForm, setEditForm] = useState({
    counterName: '',
    printerName: 'EPSON-TM-T82III',
    defaultPaymentMethod: 'CASH',
    description: '',
    isActive: true,
  });

  // Filtered counters
  const filteredCounters = useMemo(() => {
    return counters.filter((c) => {
      const matchesSearch =
        c.counterName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.counterCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.branchName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.description || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' ? true : statusFilter === 'ACTIVE' ? c.isActive : !c.isActive;

      return matchesSearch && matchesStatus;
    });
  }, [counters, searchQuery, statusFilter]);

  // Statistics
  const totalCount = counters.length;
  const activeCount = counters.filter((c) => c.isActive).length;
  const offlineCount = totalCount - activeCount;
  const uniqueBranches = new Set(counters.map((c) => c.branchId)).size;

  // Handle open create modal
  const handleOpenCreateModal = () => {
    const targetBranch = branches.find((b) => b.id === (selectedBranchId || branches[0]?.id));
    const nextNum = counters.filter((c) => c.branchId === targetBranch?.id).length + 1;
    const branchCode = targetBranch?.code || 'BR';

    setCreateForm({
      branchId: targetBranch?.id || '',
      counterName: `Counter 0${nextNum} - Express Desk`,
      counterCode: `CTR-${branchCode}-0${nextNum}`,
      printerName: 'EPSON-TM-T82III',
      defaultPaymentMethod: 'CASH',
      description: `Point of sale billing terminal for ${targetBranch?.name || 'branch'}`,
    });
    setShowCreateModal(true);
  };

  // Submit Create Counter
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.branchId || !createForm.counterName || !createForm.counterCode) {
      showToast('Please fill all required fields.', 'error');
      return;
    }

    try {
      await createCounter(createForm).unwrap();
      showToast('New POS Counter registered successfully!');
      setShowCreateModal(false);
    } catch (err: any) {
      showToast(err?.data?.message || err?.message || 'Failed to create counter.', 'error');
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (counter: PosCounterItem) => {
    setEditingCounter(counter);
    setEditForm({
      counterName: counter.counterName,
      printerName: counter.printerName || 'EPSON-TM-T82III',
      defaultPaymentMethod: counter.defaultPaymentMethod || 'CASH',
      description: counter.description || '',
      isActive: counter.isActive,
    });
  };

  // Submit Edit Counter
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCounter) return;

    try {
      await updateCounter({
        id: editingCounter.id,
        ...editForm,
      }).unwrap();
      showToast('Counter hardware and configuration updated.');
      setEditingCounter(null);
    } catch (err: any) {
      showToast(err?.data?.message || err?.message || 'Failed to update counter.', 'error');
    }
  };

  // Toggle active status
  const handleToggleStatus = async (counter: PosCounterItem) => {
    try {
      await toggleCounterStatus({ id: counter.id, isActive: !counter.isActive }).unwrap();
      showToast(`Counter ${counter.counterCode} is now ${!counter.isActive ? 'ONLINE' : 'OFFLINE'}.`);
    } catch (err: any) {
      showToast('Could not change counter status.', 'error');
    }
  };

  // Confirm delete
  const handleDelete = async () => {
    if (!deleteConfirmCounter) return;
    try {
      await deleteCounter(deleteConfirmCounter.id).unwrap();
      showToast(`Counter ${deleteConfirmCounter.counterCode} deleted.`);
      setDeleteConfirmCounter(null);
    } catch (err: any) {
      showToast(err?.data?.message || err?.message || 'Failed to delete counter.', 'error');
    }
  };

  // Log movement
  const handleLogMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashDrawerCounter) return;
    try {
      await logMovement({
        counterId: cashDrawerCounter.id,
        movementType: movementForm.movementType,
        amount: Number(movementForm.amount),
        reason: movementForm.reason,
      }).unwrap();
      showToast(`Movement registered: ${movementForm.movementType.toUpperCase()} ৳${movementForm.amount}`);
      setMovementForm({ movementType: 'cash_in', amount: 1000, reason: '' });
      refetchMovements();
    } catch (err: any) {
      showToast('Failed to record movement.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 p-6 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium transition-all duration-300 ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          {toast.type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Store className="w-3.5 h-3.5" />
              HQ POS & Branch Counters Center
            </span>
            <span className="text-xs text-slate-400 font-medium">|</span>
            <span className="text-xs font-medium text-slate-500">Centralized Desk Governance</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Billing Counters & POS Desks
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            HQ master control: Provision, monitor, and manage physical cashier counters across all operational branches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Branch Switcher Select */}
          <div className="relative">
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="appearance-none pl-9 pr-9 py-2 bg-slate-50 hover:bg-slate-100/80 text-slate-800 text-sm font-semibold rounded-xl border border-slate-200 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            >
              <option value="">🏢 All Branches (HQ Consolidated View)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.isHeadquarters ? '🏢 ' : '📍 '}
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            onClick={() => refetch()}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Refresh counters"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl shadow-xs hover:shadow-md transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            <span>Add Counter</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Counters</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Configured POS terminals</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active / Online</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{activeCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Ready for cashier checkout</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Offline / Inactive</p>
            <h3 className="text-2xl font-bold text-amber-600 mt-1">{offlineCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Closed or maintenance</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Power className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Branches Covered</p>
            <h3 className="text-2xl font-bold text-indigo-600 mt-1">{uniqueBranches}</h3>
            <p className="text-xs text-slate-500 mt-1">Out of {branches.length} operational hubs</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and View Controls Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-1 items-center gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search counter, code, branch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  statusFilter === filter
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {filter === 'ALL' ? 'All Desks' : filter === 'ACTIVE' ? 'Active' : 'Offline'}
              </button>
            ))}
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-end sm:self-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'grid'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Grid Cards
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              viewMode === 'table'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Data Table
          </button>
        </div>
      </div>

      {/* Counters Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-500">Loading branch counters & POS desks...</p>
        </div>
      ) : filteredCounters.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-dashed border-slate-300 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <Store className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Billing Counters Found</h3>
          <p className="text-sm text-slate-500 max-w-sm mt-1">
            {searchQuery
              ? `No counters matched "${searchQuery}". Try clearing search.`
              : 'No counters currently provisioned for this branch filter.'}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition-all"
          >
            Provision First Counter
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCounters.map((counter) => (
            <div
              key={counter.id}
              className={`bg-white rounded-2xl border transition-all duration-200 hover:shadow-md flex flex-col justify-between ${
                counter.isActive
                  ? 'border-slate-200/90 shadow-xs'
                  : 'border-slate-200/60 bg-slate-50/40 opacity-80'
              }`}
            >
              <div className="p-5">
                {/* Top card row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm ${
                        counter.isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {counter.counterCode.split('-').pop() || '01'}
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900 leading-tight">
                        {counter.counterName}
                      </h4>
                      <p className="text-xs font-mono font-semibold text-slate-500 mt-0.5">
                        {counter.counterCode}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      counter.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        counter.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                    {counter.isActive ? 'Online' : 'Offline'}
                  </span>
                </div>

                {/* Branch attribution badge */}
                <div className="mt-4 flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="truncate">
                    <span className="text-xs font-semibold text-slate-800">
                      {counter.branchName}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-1.5">
                      ({counter.branchCode})
                    </span>
                  </div>
                </div>

                {/* Specs */}
                <div className="mt-3.5 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Printer className="w-3.5 h-3.5" /> Thermal Printer:
                    </span>
                    <span className="font-medium text-slate-700">{counter.printerName || 'None'}</span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> Default Method:
                    </span>
                    <span className="font-semibold text-slate-800">
                      {counter.defaultPaymentMethod}
                    </span>
                  </div>

                  {counter.description && (
                    <p className="text-xs text-slate-500 pt-1 italic line-clamp-2">
                      {counter.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Bottom Actions Bar */}
              <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 rounded-b-2xl flex items-center justify-between gap-2">
                <button
                  onClick={() => setCashDrawerCounter(counter)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Cash Float & Movements</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleStatus(counter)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      counter.isActive
                        ? 'text-amber-600 hover:bg-amber-50 border-amber-200'
                        : 'text-emerald-600 hover:bg-emerald-50 border-emerald-200'
                    }`}
                    title={counter.isActive ? 'Deactivate Counter' : 'Activate Counter'}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleOpenEdit(counter)}
                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg border border-slate-200 transition-colors"
                    title="Edit Hardware & Settings"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setDeleteConfirmCounter(counter)}
                    className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-rose-200 transition-colors"
                    title="Delete Counter"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* DATA TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Counter Code</th>
                  <th className="px-5 py-3.5">Desk Name</th>
                  <th className="px-5 py-3.5">Branch Location</th>
                  <th className="px-5 py-3.5">Thermal Printer</th>
                  <th className="px-5 py-3.5">Default Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCounters.map((counter) => (
                  <tr key={counter.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-slate-900">
                      {counter.counterCode}
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {counter.counterName}
                      {counter.description && (
                        <p className="text-xs text-slate-400 font-normal">{counter.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{counter.branchName}</span>
                        <span className="text-xs font-mono text-slate-400">({counter.branchCode})</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">
                      {counter.printerName || '—'}
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {counter.defaultPaymentMethod}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          counter.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            counter.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {counter.isActive ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setCashDrawerCounter(counter)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg border border-indigo-200"
                          title="Float & Movements"
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(counter)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200"
                          title="Toggle Status"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(counter)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmCounter(counter)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-rose-200"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE COUNTER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Provision New POS Counter</h3>
                  <p className="text-xs text-slate-500">Deploy a physical cashier checkout station</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {/* Branch Allocation */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Target Branch *
                </label>
                <select
                  value={createForm.branchId}
                  onChange={(e) => {
                    const bId = e.target.value;
                    const b = branches.find((br) => br.id === bId);
                    const bCode = b?.code || 'BR';
                    const nextNum = counters.filter((c) => c.branchId === bId).length + 1;
                    setCreateForm({
                      ...createForm,
                      branchId: bId,
                      counterCode: `CTR-${bCode}-0${nextNum}`,
                    });
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  required
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code}) {b.isHeadquarters ? '— HQ' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Counter Name *
                  </label>
                  <input
                    type="text"
                    value={createForm.counterName}
                    onChange={(e) => setCreateForm({ ...createForm, counterName: e.target.value })}
                    placeholder="e.g. Counter 01 - Main"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Counter Code *
                  </label>
                  <input
                    type="text"
                    value={createForm.counterCode}
                    onChange={(e) => setCreateForm({ ...createForm, counterCode: e.target.value })}
                    placeholder="CTR-HQ-01"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Receipt Printer
                  </label>
                  <select
                    value={createForm.printerName}
                    onChange={(e) => setCreateForm({ ...createForm, printerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="EPSON-TM-T82III">EPSON TM-T82III (Thermal 80mm)</option>
                    <option value="STAR-TSP143IV">Star TSP143IV USB/LAN</option>
                    <option value="BIXOLON-SRP-330">Bixolon SRP-330II</option>
                    <option value="ZEBRA-ZD420">Zebra ZD420 Barcode & Slip</option>
                    <option value="NETWORK-RAW">Generic ESC/POS Network Printer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Default Payment
                  </label>
                  <select
                    value={createForm.defaultPaymentMethod}
                    onChange={(e) => setCreateForm({ ...createForm, defaultPaymentMethod: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="CASH">Cash Drawer</option>
                    <option value="CARD">Debit / Credit POS Terminal</option>
                    <option value="BKASH">bKash Merchant QR</option>
                    <option value="NAGAD">Nagad Direct Gateway</option>
                    <option value="MULTI">Multi-tender / Mixed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Description / Location Notes
                </label>
                <textarea
                  rows={2}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  placeholder="e.g. Ground floor showroom entrance desk, register #2"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2"
                >
                  {isCreating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Save Counter</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT COUNTER MODAL */}
      {editingCounter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Configure {editingCounter.counterCode}
                  </h3>
                  <p className="text-xs text-slate-500">Edit counter hardware & preferences</p>
                </div>
              </div>
              <button
                onClick={() => setEditingCounter(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Counter Name *
                </label>
                <input
                  type="text"
                  value={editForm.counterName}
                  onChange={(e) => setEditForm({ ...editForm, counterName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Receipt Printer
                  </label>
                  <select
                    value={editForm.printerName}
                    onChange={(e) => setEditForm({ ...editForm, printerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="EPSON-TM-T82III">EPSON TM-T82III</option>
                    <option value="STAR-TSP143IV">Star TSP143IV</option>
                    <option value="BIXOLON-SRP-330">Bixolon SRP-330II</option>
                    <option value="ZEBRA-ZD420">Zebra ZD420</option>
                    <option value="NETWORK-RAW">Generic ESC/POS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Default Payment
                  </label>
                  <select
                    value={editForm.defaultPaymentMethod}
                    onChange={(e) => setEditForm({ ...editForm, defaultPaymentMethod: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="CASH">Cash Drawer</option>
                    <option value="CARD">Debit / Credit POS</option>
                    <option value="BKASH">bKash QR</option>
                    <option value="NAGAD">Nagad Gateway</option>
                    <option value="MULTI">Multi-tender</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Description / Location Notes
                </label>
                <textarea
                  rows={2}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="editIsActive"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 text-emerald-600 rounded-sm border-slate-300 focus:ring-emerald-500"
                />
                <label htmlFor="editIsActive" className="text-sm font-semibold text-slate-800">
                  Active (Ready for cashiers to open shift)
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCounter(null)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2"
                >
                  {isUpdating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CASH MOVEMENTS DRAWER */}
      {cashDrawerCounter && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-250">
            <div>
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {cashDrawerCounter.counterName}
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      {cashDrawerCounter.counterCode} • {cashDrawerCounter.branchName}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setCashDrawerCounter(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Cash Movement Form */}
              <div className="p-6 border-b border-slate-100 bg-indigo-50/30">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                  Register Cash Movement
                </h4>
                <form onSubmit={handleLogMovementSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Type
                      </label>
                      <select
                        value={movementForm.movementType}
                        onChange={(e) => setMovementForm({ ...movementForm, movementType: e.target.value as any })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                      >
                        <option value="cash_in">Cash In (Float)</option>
                        <option value="cash_out">Cash Out (Drop)</option>
                        <option value="expense">Petty Expense</option>
                        <option value="adjustment">Drawer Adjustment</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Amount (৳)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={movementForm.amount}
                        onChange={(e) => setMovementForm({ ...movementForm, amount: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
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
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs placeholder:text-slate-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingMovement}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2"
                  >
                    {isLoggingMovement ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>Record Cash Movement</span>
                  </button>
                </form>
              </div>

              {/* Movement History */}
              <div className="p-6 overflow-y-auto max-h-[calc(100vh-370px)]">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                  Recent Drawer Movements
                </h4>
                {movements.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No cash movements registered for this counter yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {movements.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                              m.movementType === 'cash_in'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {m.movementType === 'cash_in' ? (
                              <ArrowDownRight className="w-4 h-4" />
                            ) : (
                              <ArrowUpLeft className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 capitalize">
                              {m.movementType.replace('_', ' ')}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {m.reason || 'General register transaction'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-bold ${
                              m.movementType === 'cash_in' ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {m.movementType === 'cash_in' ? '+' : '-'}৳{m.amount.toLocaleString()}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 text-center">
              <button
                onClick={() => setCashDrawerCounter(null)}
                className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Close Drawer Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmCounter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 p-6 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Delete Counter?</h3>
            <p className="text-xs text-slate-500 mt-1">
              Are you sure you want to delete <span className="font-bold text-slate-800">{deleteConfirmCounter.counterName}</span> ({deleteConfirmCounter.counterCode})?
              Cash movements linked to this counter will also be removed.
            </p>
            <div className="flex items-center gap-3 justify-center mt-5">
              <button
                onClick={() => setDeleteConfirmCounter(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
