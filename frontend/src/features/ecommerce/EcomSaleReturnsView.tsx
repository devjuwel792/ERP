import React, { useState } from 'react';
import { RotateCcw, Plus, Search, CheckCircle2, XCircle, X, Save, Loader2, Edit, Trash2 } from 'lucide-react';
import {
  useGetEcomSalesQuery,
  useGetEcomSaleReturnsQuery,
  useCreateEcomSaleReturnMutation,
  useUpdateEcomSaleReturnMutation,
  useDeleteEcomSaleReturnMutation,
  useApproveEcomSaleReturnMutation,
  useRejectEcomSaleReturnMutation,
} from './ecommerceSalesApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function EcomSaleReturnsView() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: returns = [], isLoading, refetch } = useGetEcomSaleReturnsQuery();
  const { data: salesData } = useGetEcomSalesQuery({ limit: 50 });
  const { data: customers = [] } = useGetCustomersQuery();
  const [createReturn, { isLoading: isCreating }] = useCreateEcomSaleReturnMutation();
  const [updateReturn, { isLoading: isUpdating }] = useUpdateEcomSaleReturnMutation();
  const [deleteReturn] = useDeleteEcomSaleReturnMutation();
  const [approveReturn] = useApproveEcomSaleReturnMutation();
  const [rejectReturn] = useRejectEcomSaleReturnMutation();

  const [returnNumber, setReturnNumber] = useState(
    () => `SR-${new Date().toISOString().slice(0, 7).replace('-', '')}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [customerId, setCustomerId] = useState('');
  const [salesOrderId, setSalesOrderId] = useState('');
  const [returnType, setReturnType] = useState('refund');
  const [totalRefund, setTotalRefund] = useState(0);
  const [notes, setNotes] = useState('');

  const filtered = returns.filter((r: any) => {
    const mSearch =
      !search ||
      (r.returnNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.customerName || '').toLowerCase().includes(search.toLowerCase());
    const mStatus = statusFilter === 'all' || (r.status || '').toLowerCase() === statusFilter.toLowerCase();
    return mSearch && mStatus;
  });

  const handleCreate = async () => {
    if (!customerId || totalRefund <= 0) {
      toast.error('Please select a customer and enter refund amount > 0.');
      return;
    }
    try {
      const payload = {
        customerId,
        salesOrderId: salesOrderId || undefined,
        returnNumber,
        returnType,
        totalRefund,
        notes: notes || undefined,
      };
      if (editingId) {
        await updateReturn({ id: editingId, body: payload }).unwrap();
        toast.success('Sale return updated.');
      } else {
        await createReturn(payload).unwrap();
        toast.success('Sale return created.');
      }
      setShowCreateModal(false);
      setEditingId(null);
      refetch();
    } catch {
      toast.error('Failed to save sale return.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-rose-600" />
            Sale Returns
          </h1>
          <p className="text-xs text-slate-500">Manage customer returns, credit notes, and refunds</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setReturnNumber(`SR-${new Date().toISOString().slice(0, 7).replace('-', '')}-${Math.floor(100 + Math.random() * 900)}`);
            setCustomerId('');
            setSalesOrderId('');
            setReturnType('refund');
            setTotalRefund(0);
            setNotes('');
            setShowCreateModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Sale Return
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search return # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          >
            <option value="all">All Status</option>
            <option value="draft">Pending / Draft</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="px-3 py-2.5">Return #</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5 text-right">Refund</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-3 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 font-semibold text-indigo-600">{r.returnNumber}</td>
                    <td className="px-3 py-2.5">{r.customerName || 'Walk-in'}</td>
                    <td className="px-3 py-2.5">{r.returnDate ? new Date(r.returnDate).toLocaleDateString() : '-'}</td>
                    <td className="px-3 py-2.5 capitalize">{r.returnType}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold">৳{Number(r.totalRefund || 0).toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-center">{r.status}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1">
                        {r.status !== 'Approved' && (
                          <button
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Approve Sale Return',
                                message: `Approve sale return ${r.returnNumber}?`,
                                confirmText: 'Approve',
                              });
                              if (!ok) return;
                              await approveReturn({ id: r.id }).unwrap();
                              toast.success('Return approved.');
                              refetch();
                            }}
                            title="Approve"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {r.status !== 'Rejected' && (
                          <button
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Reject Sale Return',
                                message: `Reject sale return ${r.returnNumber}?`,
                                confirmText: 'Reject',
                              });
                              if (!ok) return;
                              await rejectReturn({ id: r.id, reason: 'Rejected by manager' }).unwrap();
                              toast.success('Return rejected.');
                              refetch();
                            }}
                            title="Reject"
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setEditingId(r.id);
                            setReturnNumber(r.returnNumber || '');
                            setCustomerId(r.customerId || '');
                            setSalesOrderId(r.salesOrderId || '');
                            setReturnType(r.returnType || 'refund');
                            setTotalRefund(Number(r.totalRefund || 0));
                            setNotes(r.notes || '');
                            setShowCreateModal(true);
                          }}
                          title="Edit"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete Sale Return',
                              message: `Delete sale return ${r.returnNumber}?`,
                              confirmText: 'Delete',
                            });
                            if (!ok) return;
                            await deleteReturn(r.id).unwrap();
                            toast.success('Return deleted.');
                            refetch();
                          }}
                          title="Delete"
                          className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded"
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
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600" /> {editingId ? 'Edit Sale Return' : 'Add Sale Return'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Return Number *</label>
                <input
                  type="text"
                  value={returnNumber}
                  onChange={(e) => setReturnNumber(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                />
              </div>
              <SearchableSelect
                label="Customer *"
                size="sm"
                placeholder="Select Customer..."
                value={customerId}
                onChange={(v) => setCustomerId(v || '')}
                options={customers.map((c: any) => ({ value: c.id, label: c.name, sublabel: c.phone }))}
              />
              <SearchableSelect
                label="Original Sale Invoice"
                size="sm"
                isClearable
                placeholder="Optional Invoice..."
                value={salesOrderId}
                onChange={(v) => {
                  setSalesOrderId(v || '');
                  const s = (salesData?.data || []).find((x) => x.id === v);
                  if (s?.customer_id) setCustomerId(s.customer_id);
                  if (s?.grand_total) setTotalRefund(Number(s.grand_total));
                }}
                options={(salesData?.data || []).map((s) => ({
                  value: s.id,
                  label: s.invoice_no,
                  sublabel: s.customer_name,
                }))}
              />
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Return Type</label>
                <select
                  value={returnType}
                  onChange={(e) => setReturnType(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="refund">Cash / Bank Refund</option>
                  <option value="credit_note">Credit Note</option>
                  <option value="exchange">Product Exchange</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Refund Amount (৳) *</label>
                <input
                  type="number"
                  min="0"
                  value={totalRefund}
                  onChange={(e) => setTotalRefund(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-right"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Reason / Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Defective, damaged, wrong item..."
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isCreating || isUpdating}
                onClick={handleCreate}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
              >
                <Save className="w-4 h-4" /> {editingId ? 'Update Sale Return' : 'Submit Sale Return'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
