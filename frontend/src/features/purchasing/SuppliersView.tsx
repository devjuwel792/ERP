import React, { useState, useMemo } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit,
  Trash2,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Users,
  ShieldCheck,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  type SupplierItem,
} from './purchasingApi';
import { useModulePermission } from '../security/useModulePermission';

export function SuppliersView() {
  const perms = useModulePermission('Purchasing.Suppliers');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form Fields
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [creditLimit, setCreditLimit] = useState('0');
  const [isActive, setIsActive] = useState(true);

  // Notification
  const [toastMessage, setToastMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  // Queries & Mutations
  const { data: suppliers, isLoading, refetch, isFetching } = useGetSuppliersQuery();
  const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: isUpdating }] = useUpdateSupplierMutation();
  const [deleteSupplier, { isLoading: isDeleting }] = useDeleteSupplierMutation();

  const showToast = (text: string, isError = false) => {
    setToastMessage({ text, isError });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const openCreateModal = () => {
    setEditingSupplier(null);
    const randomCode = `SUPP-${Math.floor(100 + Math.random() * 900)}`;
    setCode(randomCode);
    setName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setTaxNumber('');
    setCreditLimit('500000');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (supplier: SupplierItem) => {
    setEditingSupplier(supplier);
    setCode(supplier.code);
    setName(supplier.name);
    setEmail(supplier.email || '');
    setPhone(supplier.phone || '');
    setAddress(supplier.address || '');
    setTaxNumber(supplier.taxNumber || '');
    setCreditLimit(supplier.creditLimit?.toString() || '0');
    setIsActive(supplier.isActive);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Supplier name is required.', true);
      return;
    }

    try {
      if (editingSupplier) {
        await updateSupplier({
          id: editingSupplier.id,
          data: {
            name,
            email: email || undefined,
            phone: phone || undefined,
            address: address || undefined,
            creditLimit: parseFloat(creditLimit) || 0,
            isActive,
          },
        }).unwrap();
        showToast('Supplier updated successfully.');
      } else {
        await createSupplier({
          code,
          name,
          email: email || undefined,
          phone: phone || undefined,
          address: address || undefined,
          taxNumber: taxNumber || undefined,
          creditLimit: parseFloat(creditLimit) || 0,
        }).unwrap();
        showToast('Supplier created successfully.');
      }
      setIsModalOpen(false);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to save supplier.', true);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      await deleteSupplier(deleteConfirmId).unwrap();
      showToast('Supplier deleted successfully.');
      setDeleteConfirmId(null);
      refetch();
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to delete supplier.', true);
    }
  };

  const filteredSuppliers = useMemo(() => {
    const list = suppliers || [];
    return list.filter((s) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q));

      let matchesTab = true;
      if (activeTab === 'ACTIVE') matchesTab = s.isActive;
      if (activeTab === 'INACTIVE') matchesTab = !s.isActive;

      let matchesStatus = true;
      if (statusFilter === 'active') matchesStatus = s.isActive;
      if (statusFilter === 'inactive') matchesStatus = !s.isActive;

      return matchesSearch && matchesTab && matchesStatus;
    });
  }, [suppliers, searchTerm, activeTab, statusFilter]);

  // Paginated Slice
  const totalItems = filteredSuppliers.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedSuppliers = filteredSuppliers.slice(startIndex, startIndex + rowsPerPage);

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Supplier Code,Supplier Name,Phone,Email,Tax Number,Address,Credit Limit (BDT),Status']
        .concat(
          filteredSuppliers.map((s, idx) =>
            [
              idx + 1,
              s.code,
              `"${s.name}"`,
              s.phone || '',
              s.email || '',
              s.taxNumber || '',
              `"${s.address || ''}"`,
              s.creditLimit || 0,
              s.isActive ? 'Active' : 'Inactive',
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Suppliers_List_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5">
      {/* Toast */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded shadow-lg border text-sm font-medium animate-in fade-in ${
            toastMessage.isError
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          }`}
        >
          {toastMessage.isError ? (
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          )}
          <span>{toastMessage.text}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">Suppliers & Vendors</h1>
        <div className="flex items-center gap-2">
          {/* Live Search Input */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search...."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          {perms.canExport && (
            <button
              onClick={handleExcelExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded-lg shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          )}

          {/* Add Supplier Button */}
          {perms.canCreate && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded-lg shadow-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Supplier</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`pb-2 transition ${
            activeTab === 'ALL'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          ALL SUPPLIERS
        </button>
        <button
          onClick={() => setActiveTab('ACTIVE')}
          className={`pb-2 transition ${
            activeTab === 'ACTIVE'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          ACTIVE VENDORS
        </button>
        <button
          onClick={() => setActiveTab('INACTIVE')}
          className={`pb-2 transition ${
            activeTab === 'INACTIVE'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          INACTIVE VENDORS
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => refetch()}
              className="px-5 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold rounded shadow-xs transition"
            >
              View
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none">
                <th className="px-2 py-1.5 text-center w-10">SL</th>
                <th className="px-2 py-1.5 text-center w-24">Actions</th>
                <th className="px-2 py-1.5">Code</th>
                <th className="px-2 py-1.5">Supplier Name</th>
                <th className="px-2 py-1.5">Phone</th>
                <th className="px-2 py-1.5">Email</th>
                <th className="px-2 py-1.5">Tax / BIN</th>
                <th className="px-2 py-1.5">Address</th>
                <th className="px-2 py-1.5 text-right">Credit Limit (BDT)</th>
                <th className="px-2 py-1.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#2a2f34]">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      Loading suppliers...
                    </div>
                  </td>
                </tr>
              ) : paginatedSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No suppliers found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedSuppliers.map((supplier, idx) => {
                  const sl = startIndex + idx + 1;

                  return (
                    <tr key={supplier.id} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                      <td className="px-2 py-1 text-center text-slate-500 dark:text-slate-400">{sl}</td>
                      <td className="px-2 py-1 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                          {perms.canUpdate && (
                            <button
                              onClick={() => openEditModal(supplier)}
                              className="hover:text-blue-600 transition"
                              title="Edit Supplier"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {perms.canDelete && (
                            <button
                              onClick={() => setDeleteConfirmId(supplier.id)}
                              className="hover:text-rose-600 transition"
                              title="Delete Supplier"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap font-mono font-medium text-blue-700">
                        {supplier.code}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap font-medium text-slate-800 dark:text-white">
                        {supplier.name}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {supplier.phone || '—'}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {supplier.email || '—'}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                        {supplier.taxNumber || '—'}
                      </td>
                      <td className="px-2 py-1 text-slate-600 dark:text-slate-400 max-w-[200px] truncate" title={supplier.address}>
                        {supplier.address || '—'}
                      </td>
                      <td className="px-2 py-1 text-right whitespace-nowrap font-medium text-slate-800 dark:text-white">
                        {(supplier.creditLimit || 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium border ${
                            supplier.isActive
                              ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 dark:bg-[#31363c] text-slate-700 dark:text-[#ced4da] border-slate-200 dark:border-[#2a2f34]'
                          }`}
                        >
                          {supplier.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredSuppliers.length > 0 && (
              <tfoot className="sticky bottom-0 z-10">
                <tr className="bg-slate-50 dark:bg-[#1f2226] border-t-2 border-slate-200 dark:border-[#2a2f34] font-bold text-xs">
                  <td colSpan={8} className="px-2 py-1.5 text-right text-slate-700 dark:text-[#ced4da]">
                    Total ({filteredSuppliers.length} Suppliers):
                  </td>
                  <td className="px-2 py-1.5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    ৳{filteredSuppliers.reduce((sum, s) => sum + (Number(s.creditLimit) || 0), 0).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-end gap-6 px-3 py-1.5 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs bg-white dark:bg-[#262a2f] text-slate-700 dark:text-[#ced4da]"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <span>
            {totalItems === 0
              ? '0-0 of 0'
              : `${startIndex + 1}-${Math.min(startIndex + rowsPerPage, totalItems)} of ${totalItems}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-40 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Supplier Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-xl w-full max-w-lg overflow-hidden text-slate-800 dark:text-white">
            <div className="px-5 py-3.5 bg-[#f8fafc] dark:bg-[#1a1d21] border-b border-slate-200 dark:border-[#2a2f34] flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {editingSupplier ? 'Edit Supplier' : 'Register New Supplier'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Supplier Code *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingSupplier)}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-[#1f2226] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Supplier Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dell Bangladesh Ltd"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+8801700000000"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@supplier.com"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Physical Office Address
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot 12, Gulshan Avenue, Dhaka"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    TIN / BIN / Tax Number
                  </label>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="e.g. 1928374650"
                    className="w-full px-2.5 py-1.5 font-mono bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Credit Limit (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded text-slate-800 dark:text-white focus:outline-hidden focus:border-[var(--color-primary)] text-xs"
                  />
                </div>
              </div>

              {editingSupplier && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="is-active-chk"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-slate-300 dark:border-[#2a2f34] text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is-active-chk" className="font-medium text-slate-700 dark:text-[#ced4da] text-xs">
                    Vendor is active and eligible for purchase orders
                  </label>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-[#2a2f34]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-50 dark:bg-[#1f2226] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-4 py-1.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded text-xs font-semibold shadow-xs disabled:opacity-50 transition"
                >
                  {isCreating || isUpdating ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded max-w-sm w-full p-5 border border-slate-200 dark:border-[#2a2f34] shadow-xl space-y-3 text-slate-800 dark:text-white">
            <div className="flex items-center gap-2 text-rose-600">
              <Trash2 className="w-5 h-5" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Delete Supplier?</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to remove this vendor? Existing purchase invoices will retain their historical links.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3.5 py-1.5 border border-slate-300 dark:border-[#2a2f34] rounded text-xs font-semibold text-slate-700 dark:text-[#ced4da] hover:bg-slate-50 dark:bg-[#1f2226]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuppliersView;
