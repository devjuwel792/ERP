import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useModulePermission } from '../security/useModulePermission';
import {
  RotateCcw,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  Download,
  Receipt,
  User,
  Building2,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Edit,
  Trash2,
} from 'lucide-react';

export function ReturnsManagementView() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const perms = useModulePermission('Purchasing.PurchaseOrders');
  const [activeTab, setActiveTab] = useState<'purchase' | 'sales' | 'completed' | 'pending'>('purchase');
  const [loading, setLoading] = useState(false);
  const [salesReturns, setSalesReturns] = useState<any[]>([]);
  const [purchaseReturns, setPurchaseReturns] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('2026-10-01');
  const [toDate, setToDate] = useState('2026-11-15');
  const [returnTypeFilter, setReturnTypeFilter] = useState('all');

  // Pagination
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [currentPage, setCurrentPage] = useState(1);

  // New return modal
  const [showModal, setShowModal] = useState(false);
  const [editingReturnId, setEditingReturnId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    returnNumber: `RET-${Date.now().toString().slice(-6)}`,
    partnerId: '33333333-3333-3333-3333-333333333333',
    returnType: 'refund',
    totalAmount: 1500,
    notes: 'Direct return & inventory restock executed.',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.allSettled([
        apiClient.get('/sales/returns'),
        apiClient.get('/purchasing/returns'),
      ]);

      if (sRes.status === 'fulfilled' && Array.isArray(sRes.value)) setSalesReturns(sRes.value);
      if (pRes.status === 'fulfilled' && Array.isArray(pRes.value)) setPurchaseReturns(pRes.value);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingReturnId) {
        if (activeTab === 'sales') {
          await apiClient.put(`/sales/returns/${editingReturnId}`, {
            returnNumber: formData.returnNumber,
            customerId: formData.partnerId,
            returnType: formData.returnType,
            totalRefund: formData.totalAmount,
            notes: formData.notes,
          });
          toast.success('Sales return updated.');
        }
        setEditingReturnId(null);
      } else if (activeTab === 'sales') {
        const res: any = await apiClient.post('/sales/returns', {
          returnNumber: formData.returnNumber,
          customerId: formData.partnerId,
          returnType: formData.returnType,
          totalRefund: formData.totalAmount,
          notes: formData.notes,
        });
        if (res?.data || res?.id || res) {
          const returnId = res?.data || res?.id || res;
          await apiClient.post(`/sales/returns/${returnId}/approve`).catch(() => {});
        }
      } else {
        const res: any = await apiClient.post('/purchasing/returns', {
          returnNumber: formData.returnNumber,
          supplierId: formData.partnerId,
          returnType: formData.returnType,
          totalAmount: formData.totalAmount,
          notes: formData.notes,
        });
        if (res?.data || res?.id || res) {
          const returnId = res?.data || res?.id || res;
          await apiClient.post(`/purchasing/returns/${returnId}/approve`).catch(() => {});
        }
      }
      setShowModal(false);
      setFormData({
        returnNumber: `RET-${Date.now().toString().slice(-6)}`,
        partnerId: '33333333-3333-3333-3333-333333333333',
        returnType: 'refund',
        totalAmount: 1500,
        notes: 'Direct return & inventory restock executed.',
      });
      toast.success('Return and inventory restock created successfully.');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to process return');
    }
  };

  // Filter dataset by activeTab and search
  const filteredList = useMemo(() => {
    let baseList = activeTab === 'sales' ? salesReturns : purchaseReturns;
    if (activeTab === 'completed') {
      baseList = [...purchaseReturns, ...salesReturns].filter(
        (r) => (r.status || '').toLowerCase().includes('completed') || (r.status || '').toLowerCase().includes('approved')
      );
    } else if (activeTab === 'pending') {
      baseList = [...purchaseReturns, ...salesReturns].filter(
        (r) => (r.status || '').toLowerCase().includes('pending') || (r.status || '').toLowerCase().includes('draft')
      );
    }

    return baseList.filter((item) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        (item.returnNumber || '').toLowerCase().includes(q) ||
        (item.customerName || item.supplierName || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q);

      const matchType =
        returnTypeFilter === 'all' || (item.returnType || '').toLowerCase() === returnTypeFilter.toLowerCase();

      return matchSearch && matchType;
    });
  }, [activeTab, salesReturns, purchaseReturns, search, returnTypeFilter]);

  const totalRows = filteredList.length;
  const totalPages = Math.ceil(totalRows / rowsPerPage) || 1;
  const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endRow = Math.min(currentPage * rowsPerPage, totalRows);
  const paginatedList = filteredList.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handleExcelExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SL,Return #,Partner,Type,Amount (BDT),Status,Date,Notes']
        .concat(
          filteredList.map((ret, idx) =>
            [
              idx + 1,
              ret.returnNumber,
              `"${ret.customerName || ret.supplierName || 'Business Partner'}"`,
              ret.returnType,
              ret.totalRefund || ret.totalAmount || 0,
              'Completed & Restocked',
              (ret.returnDate || ret.createdAt || '').split('T')[0],
              `"${ret.notes || ''}"`,
            ].join(',')
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Returns_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#1a1d21] text-slate-800 dark:text-white p-3 sm:p-4 space-y-2.5 font-sans">
      {/* Top Action Bar Matching Managerium Standard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight flex items-center gap-2">
          <span>Purchase & Sales Returns</span>
        </h1>
        <div className="flex items-center gap-2">
          {/* Search box with internal icon */}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search return # or partner...."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3 pr-8 py-1.5 text-xs bg-white dark:bg-[#262a2f] border border-slate-300 dark:border-[#2a2f34] rounded shadow-xs focus:outline-hidden focus:border-[var(--color-primary)]"
            />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Excel Export Button */}
          <button
            onClick={handleExcelExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] opacity-90 hover:opacity-100 rounded shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          {/* Create Return Button */}
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded shadow-xs transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Return</span>
          </button>
        </div>
      </div>

      {/* Horizontal Underlined Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#2a2f34] text-xs font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => {
            setActiveTab('purchase');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'purchase'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          PURCHASE RETURNS ({purchaseReturns.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('sales');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'sales'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          SALES RETURNS ({salesReturns.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('completed');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'completed'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          COMPLETED & RESTOCKED
        </button>
        <button
          onClick={() => {
            setActiveTab('pending');
            setCurrentPage(1);
          }}
          className={`pb-2 transition cursor-pointer ${
            activeTab === 'pending'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)] uppercase'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-[#ced4da]'
          }`}
        >
          PENDING
        </button>
      </div>

      {/* Filter Card */}
      <div className="bg-white dark:bg-[#262a2f] p-2.5 rounded-lg border border-slate-200 dark:border-[#2a2f34] shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Settlement Type</label>
            <select
              value={returnTypeFilter}
              onChange={(e) => setReturnTypeFilter(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1.5 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
            >
              <option value="all">All Settlement Types</option>
              <option value="refund">Cash / Bank Refund</option>
              <option value="exchange">Item Exchange</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded px-2.5 py-1 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden focus:border-[var(--color-primary)]"
            />
          </div>

          <div>
            <button
              onClick={() => {
                setCurrentPage(1);
                loadData();
              }}
              className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold py-1.5 px-4 rounded transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              View
            </button>
          </div>
        </div>
      </div>

      {/* Main Table with signature light blue header */}
      <div className="bg-white dark:bg-[#262a2f] rounded border border-slate-200 dark:border-[#2a2f34] shadow-2xs overflow-hidden">
        <div className="overflow-auto max-h-[calc(100vh-250px)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#e9f2fb] dark:bg-[#1f2226] text-slate-700 dark:text-[#ced4da] font-bold border-b border-slate-300 dark:border-[#2a2f34] select-none text-xs">
                <th className="py-1.5 px-2 w-12 text-center text-slate-500 dark:text-slate-400">SL</th>
                <th className="py-1.5 px-2 font-semibold text-slate-700 dark:text-[#ced4da]">Return #</th>
                <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">
                  {activeTab === 'sales' ? 'Customer' : 'Supplier / Partner'}
                </th>
                <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Settlement Type</th>
                <th className="py-1.5 px-2 text-right text-slate-700 dark:text-[#ced4da]">Amount (BDT)</th>
                <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Status</th>
                <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Date</th>
                <th className="py-1.5 px-2 text-slate-700 dark:text-[#ced4da]">Notes</th>
                <th className="py-1.5 px-2 text-center text-slate-700 dark:text-[#ced4da]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#2a2f34]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading return records...
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No return records found matching criteria.
                  </td>
                </tr>
              ) : (
                paginatedList.map((ret, idx) => (
                  <tr key={ret.id || idx} className="hover:bg-blue-50/40 dark:hover:bg-[#31363c]/50 transition-colors">
                    <td className="py-1.5 px-2 text-center text-slate-400 font-medium">
                      {startRow + idx}
                    </td>
                    <td className="py-1.5 px-2 font-semibold text-rose-600 font-mono">
                      {ret.returnNumber}
                    </td>
                    <td className="py-1.5 px-2 text-slate-800 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        {activeTab === 'sales' ? (
                          <User className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>{ret.customerName || ret.supplierName || 'Business Partner'}</span>
                      </div>
                    </td>
                    <td className="py-1.5 px-2 capitalize text-slate-600 dark:text-slate-400">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#31363c] text-slate-700 dark:text-[#ced4da] text-[11px] font-medium">
                        {ret.returnType}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold text-slate-800 dark:text-white">
                      {Number(ret.totalRefund || ret.totalAmount || 0).toLocaleString()}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle className="w-3 h-3" />
                        Completed & Restocked
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {new Date(ret.returnDate || ret.createdAt || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="py-1.5 px-2 text-slate-500 dark:text-slate-400 max-w-[180px] truncate" title={ret.notes}>
                      {ret.notes || '-'}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        {activeTab === 'sales' && (
                          <>
                            <button
                              onClick={() => {
                                setEditingReturnId(ret.id);
                                setFormData({
                                  returnNumber: ret.returnNumber || '',
                                  partnerId: ret.customerId || '33333333-3333-3333-3333-333333333333',
                                  returnType: ret.returnType || 'refund',
                                  totalAmount: Number(ret.totalRefund || 0),
                                  notes: ret.notes || '',
                                });
                                setShowModal(true);
                              }}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                              title="Edit Return"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Delete Return',
                                  message: `Delete return ${ret.returnNumber}?`,
                                  confirmText: 'Delete',
                                });
                                if (!ok) return;
                                await apiClient.delete(`/sales/returns/${ret.id}`);
                                toast.success('Sales return deleted.');
                                loadData();
                              }}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                              title="Delete Return"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => toast.info(`Return receipt generated for ${ret.returnNumber}`)}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 dark:bg-[#31363c] hover:bg-slate-200 text-slate-700 dark:text-[#ced4da] rounded text-xs font-medium transition cursor-pointer"
                          title="Print Return Slip"
                        >
                          <Receipt className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>Slip</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-white dark:bg-[#262a2f] border-t border-slate-200 dark:border-[#2a2f34] text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-transparent border border-slate-300 dark:border-[#2a2f34] rounded px-1.5 py-0.5 text-xs text-slate-700 dark:text-[#ced4da] focus:outline-hidden"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-4">
            <span>
              {startRow}-{endRow} of {totalRows}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded hover:bg-slate-100 dark:bg-[#31363c] disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal matching create dialog */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded-md max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-[#2a2f34] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2a2f34] pb-2">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                Process {activeTab === 'sales' ? 'Customer Sales Return' : 'Supplier Purchase Return'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 dark:text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Direct processing: restocks inventory immediately and generates partner debit/credit memo.
            </p>
            <form onSubmit={handleCreateReturn} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Return Tracking #
                </label>
                <input
                  type="text"
                  required
                  value={formData.returnNumber}
                  onChange={(e) => setFormData({ ...formData, returnNumber: e.target.value })}
                  className="w-full px-3 py-1.5 bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded text-xs text-slate-700 dark:text-[#ced4da]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Return Settlement Type
                </label>
                <select
                  value={formData.returnType}
                  onChange={(e) => setFormData({ ...formData, returnType: e.target.value })}
                  className="w-full px-3 py-1.5 bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded text-xs text-slate-700 dark:text-[#ced4da]"
                >
                  <option value="refund">Instant Cash / Bank Refund</option>
                  <option value="exchange">Immediate Item Exchange</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Total Amount (BDT)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.totalAmount}
                  onChange={(e) => setFormData({ ...formData, totalAmount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-1.5 bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded text-xs text-slate-700 dark:text-[#ced4da]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Reason & Condition Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Sizing mismatch, returned in original packaging..."
                  className="w-full px-3 py-1.5 bg-[#fafbfc] border border-slate-200 dark:border-[#2a2f34] rounded text-xs text-slate-700 dark:text-[#ced4da]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-[#2a2f34]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:bg-[#31363c] rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] rounded shadow-2xs cursor-pointer"
                >
                  Execute Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default ReturnsManagementView;
