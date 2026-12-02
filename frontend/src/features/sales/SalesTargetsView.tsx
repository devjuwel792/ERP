import React, { useState } from 'react';
import { Target, Plus, Eye, Edit, Trash2, X, Save, Loader2 } from 'lucide-react';
import {
  useGetSalesTargetsQuery,
  useCreateSalesTargetMutation,
  useUpdateSalesTargetMutation,
  useDeleteSalesTargetMutation,
} from './salesApi';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

const TARGET_TABS = [
  'TARGET',
  'TARGET REPORT',
  'SALES TARGET',
  'SALES TARGET REPORT',
  'COMMISSION SETUP',
  'COMMISSION REPORT',
] as const;

export function SalesTargetsView() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState<(typeof TARGET_TABS)[number]>('TARGET');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [targetType, setTargetType] = useState('Employee');
  const [targetBasedOn, setTargetBasedOn] = useState('Amount Based Budget');
  const [targetName, setTargetName] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [totalAmount, setTotalAmount] = useState(0);
  const [achievedAmount, setAchievedAmount] = useState(0);
  const [commissionRate, setCommissionRate] = useState(0);

  const { data: targets = [], isLoading, refetch } = useGetSalesTargetsQuery();
  const [createTarget, { isLoading: isCreating }] = useCreateSalesTargetMutation();
  const [updateTarget, { isLoading: isUpdating }] = useUpdateSalesTargetMutation();
  const [deleteTarget] = useDeleteSalesTargetMutation();

  const openAdd = () => {
    setEditingId(null);
    setTargetType('Employee');
    setTargetBasedOn('Amount Based Budget');
    setTargetName('');
    setYear(new Date().getFullYear());
    setTotalAmount(0);
    setAchievedAmount(0);
    setCommissionRate(0);
    setModalOpen(true);
  };

  const openEdit = (t: any) => {
    setEditingId(t.id);
    setTargetType(t.targetType || 'Employee');
    setTargetBasedOn(t.targetBasedOn || 'Amount Based Budget');
    setTargetName(t.targetName || '');
    setYear(Number(t.year) || new Date().getFullYear());
    setTotalAmount(Number(t.totalAmount || 0));
    setAchievedAmount(Number(t.achievedAmount || 0));
    setCommissionRate(Number(t.commissionRate || 0));
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!targetName.trim()) {
      toast.error('Target name / assignee is required.');
      return;
    }
    try {
      const payload = { targetType, targetBasedOn, targetName, year, totalAmount, achievedAmount, commissionRate };
      if (editingId) {
        await updateTarget({ id: editingId, body: payload }).unwrap();
        toast.success('Target updated.');
      } else {
        await createTarget(payload).unwrap();
        toast.success('Target created.');
      }
      setModalOpen(false);
      refetch();
    } catch {
      toast.error('Failed to save sales target.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-blue-600" />
          Target & Commission
        </h1>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Target
        </button>
      </div>

      {/* 6 Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 overflow-x-auto px-1 text-[11px] font-bold">
        {TARGET_TABS.map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`pb-2 whitespace-nowrap border-b-2 transition ${
              activeTab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                  <th className="px-3 py-2">SL</th>
                  <th className="px-3 py-2">Target Type</th>
                  <th className="px-3 py-2">Target Based On</th>
                  <th className="px-3 py-2">Assignee / Territory</th>
                  <th className="px-3 py-2 text-center">Year</th>
                  <th className="px-3 py-2 text-right">Total Amount</th>
                  <th className="px-3 py-2 text-right">Achieved</th>
                  <th className="px-3 py-2 text-right">Commission %</th>
                  <th className="px-3 py-2">Created By</th>
                  <th className="px-3 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {targets.map((t: any, i: number) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2">{i + 1}</td>
                    <td className="px-3 py-2 font-semibold">{t.targetType}</td>
                    <td className="px-3 py-2">{t.targetBasedOn}</td>
                    <td className="px-3 py-2 font-medium">{t.targetName}</td>
                    <td className="px-3 py-2 text-center">{t.year}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">৳{Number(t.totalAmount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-600">৳{Number(t.achievedAmount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(t.commissionRate || 0)}%</td>
                    <td className="px-3 py-2">{t.createdBy || 'Admin'}</td>
                    <td className="px-3 py-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => openEdit(t)} className="text-slate-600 hover:text-blue-600"><Eye className="w-3.5 h-3.5" /></button>
                        <button onClick={() => openEdit(t)} className="text-blue-600" title="Edit"><Edit className="w-3.5 h-3.5" /></button>
                        <button
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete Sales Target',
                              message: `Delete target for ${t.targetName}?`,
                              confirmText: 'Delete',
                            });
                            if (!ok) return;
                            await deleteTarget(t.id).unwrap();
                            toast.success('Target deleted.');
                            refetch();
                          }}
                          className="text-rose-600"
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
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">{editingId ? 'Edit Sales Target' : 'Create Sales Target'}</h3>
              <button onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Target Type</label>
                <select value={targetType} onChange={(e) => setTargetType(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option value="Employee">Employee</option>
                  <option value="Territory">Territory</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Based On</label>
                <select value={targetBasedOn} onChange={(e) => setTargetBasedOn(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option value="Amount Based Budget">Amount Based Budget</option>
                  <option value="SKU Based Budget">SKU Based Budget</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Assignee / Territory Name *</label>
              <input value={targetName} onChange={(e) => setTargetName(e.target.value)} placeholder="e.g. Dhaka Zone / Sales Rep" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Year</label>
                <input type="number" value={year} onChange={(e) => setYear(parseInt(e.target.value) || 2026)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Commission %</label>
                <input type="number" step="0.1" value={commissionRate} onChange={(e) => setCommissionRate(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Target Amount (৳)</label>
                <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Achieved (৳)</label>
                <input type="number" value={achievedAmount} onChange={(e) => setAchievedAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg">Cancel</button>
              <button disabled={isCreating || isUpdating} onClick={handleSave} className="inline-flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
