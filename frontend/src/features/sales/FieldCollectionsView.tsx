import React, { useState } from 'react';
import { Banknote, Search, Plus, CheckSquare, X, Save, Loader2, Edit, Trash2 } from 'lucide-react';
import {
  useGetFieldCollectionsQuery,
  useCreateFieldCollectionMutation,
  useUpdateFieldCollectionMutation,
  useDeleteFieldCollectionMutation,
  useDepositFieldCollectionsMutation,
} from './salesApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

export function FieldCollectionsView() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState<'FIELD COLLECTION' | 'FIELD COLLECTION REPORT'>('FIELD COLLECTION');
  const [search, setSearch] = useState('');
  const [collectionType, setCollectionType] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState(0);
  const [formType, setFormType] = useState('Cash');
  const [collectedBy, setCollectedBy] = useState('');
  const [depositBankAccNo, setDepositBankAccNo] = useState('');
  const [instrumentNo, setInstrumentNo] = useState('');

  const { data: rows = [], isLoading, refetch } = useGetFieldCollectionsQuery({
    search: search || undefined,
    collectionType: collectionType !== 'all' ? collectionType : undefined,
  });
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const [createCollection, { isLoading: isCreating }] = useCreateFieldCollectionMutation();
  const [updateCollection, { isLoading: isUpdating }] = useUpdateFieldCollectionMutation();
  const [deleteCollection] = useDeleteFieldCollectionMutation();
  const [depositCollections] = useDepositFieldCollectionsMutation();

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeposit = async () => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least one collection row.');
      return;
    }
    const ok = await confirm({
      title: 'Deposit Field Collections',
      message: `Mark ${selectedIds.length} selected field collection(s) as Deposited?`,
      confirmText: 'Confirm Deposit',
    });
    if (!ok) return;
    try {
      await depositCollections({ ids: selectedIds }).unwrap();
      toast.success(`${selectedIds.length} collection(s) marked as Deposited.`);
      setSelectedIds([]);
      refetch();
    } catch {
      toast.error('Failed to deposit selected collections.');
    }
  };

  const handleCreate = async () => {
    const cust = customers.find((c: any) => c.id === customerId) as any;
    if ((!editingId && !cust) || amount <= 0) {
      toast.error('Select a customer and enter amount > 0.');
      return;
    }
    try {
      const payload = {
        customerId: cust?.id || null,
        customerCode: cust?.code,
        customerName: cust?.name,
        officeName: branches[0]?.name || 'Head Office',
        amount,
        collectionType: formType,
        depositBankAccNo: depositBankAccNo || 'N/A',
        instrumentNo: instrumentNo || 'N/A',
        collectedBy: collectedBy || 'Field Officer',
      };
      if (editingId) {
        await updateCollection({ id: editingId, body: payload }).unwrap();
        toast.success('Field collection updated.');
      } else {
        await createCollection(payload).unwrap();
        toast.success('Field collection created.');
      }
      setModalOpen(false);
      setEditingId(null);
      refetch();
    } catch {
      toast.error('Failed to save field collection.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Banknote className="w-5 h-5 text-blue-600" />
          Field Collection
        </h1>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search MR # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-48"
            />
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Create
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 px-1 text-xs font-bold">
        {(['FIELD COLLECTION', 'FIELD COLLECTION REPORT'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`pb-2 border-b-2 ${activeTab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Filter & Deposit Bar */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <select
            value={collectionType}
            onChange={(e) => setCollectionType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="all">All Collection Types</option>
            <option value="Cash">Cash</option>
            <option value="Bank">Bank</option>
            <option value="MFS">Mobile Banking</option>
          </select>
          <button onClick={() => refetch()} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
            View
          </button>
        </div>
        <button
          onClick={handleDeposit}
          className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <CheckSquare className="w-3.5 h-3.5 text-emerald-600" /> Deposit ({selectedIds.length})
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[1000px]">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                  <th className="px-2.5 py-2 w-8"></th>
                  <th className="px-2.5 py-2">SL</th>
                  <th className="px-2.5 py-2">Date</th>
                  <th className="px-2.5 py-2">Customer Code</th>
                  <th className="px-2.5 py-2">Customer Name</th>
                  <th className="px-2.5 py-2">Money Receipt No</th>
                  <th className="px-2.5 py-2 text-right">Amount</th>
                  <th className="px-2.5 py-2">Collection Type</th>
                  <th className="px-2.5 py-2">Deposit Bank Acc</th>
                  <th className="px-2.5 py-2">Instrument No</th>
                  <th className="px-2.5 py-2">Collected By</th>
                  <th className="px-2.5 py-2 text-center">Status</th>
                  <th className="px-2.5 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((r: any, i: number) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-2.5 py-2">
                      <input type="checkbox" checked={selectedIds.includes(r.id)} onChange={() => toggleId(r.id)} />
                    </td>
                    <td className="px-2.5 py-2">{i + 1}</td>
                    <td className="px-2.5 py-2">{r.collectionDate ? new Date(r.collectionDate).toLocaleDateString() : '-'}</td>
                    <td className="px-2.5 py-2 font-mono">{r.customerCode || '-'}</td>
                    <td className="px-2.5 py-2 font-medium">{r.customerName}</td>
                    <td className="px-2.5 py-2 font-mono text-blue-600">{r.moneyReceiptNo}</td>
                    <td className="px-2.5 py-2 text-right font-mono font-semibold">৳{Number(r.amount || 0).toLocaleString()}</td>
                    <td className="px-2.5 py-2">{r.collectionType}</td>
                    <td className="px-2.5 py-2">{r.depositBankAccNo || 'N/A'}</td>
                    <td className="px-2.5 py-2">{r.instrumentNo || 'N/A'}</td>
                    <td className="px-2.5 py-2">{r.collectedBy || '-'}</td>
                    <td className="px-2.5 py-2 text-center font-semibold text-emerald-600">{r.depositStatus}</td>
                    <td className="px-2.5 py-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setEditingId(r.id);
                            setAmount(Number(r.amount || 0));
                            setFormType(r.collectionType || 'Cash');
                            setCollectedBy(r.collectedBy || '');
                            setDepositBankAccNo(r.depositBankAccNo || '');
                            setModalOpen(true);
                          }}
                          title="Edit"
                          className="text-blue-600"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete Field Collection',
                              message: `Delete receipt ${r.moneyReceiptNo}?`,
                              confirmText: 'Delete',
                            });
                            if (!ok) return;
                            await deleteCollection(r.id).unwrap();
                            toast.success('Field collection deleted.');
                            refetch();
                          }}
                          title="Delete"
                          className="text-rose-600"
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
              <h3 className="font-bold text-sm">{editingId ? 'Edit Field Collection' : 'Create Field Collection'}</h3>
              <button onClick={() => setModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <SearchableSelect
              label="Customer *"
              size="sm"
              placeholder="Select Customer..."
              value={customerId}
              onChange={(v) => setCustomerId(v || '')}
              options={customers.map((c: any) => ({ value: c.id, label: c.name, sublabel: c.code }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Collection Type</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option value="Cash">Cash</option>
                  <option value="Bank">Bank</option>
                  <option value="MFS">MFS</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Amount (৳) *</label>
                <input type="number" min="0" value={amount} onChange={(e) => setAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Collected By</label>
                <input value={collectedBy} onChange={(e) => setCollectedBy(e.target.value)} placeholder="Officer name" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Bank Acc / Instrument</label>
                <input value={depositBankAccNo} onChange={(e) => setDepositBankAccNo(e.target.value)} placeholder="Acc / Ref #" className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg">Cancel</button>
              <button disabled={isCreating || isUpdating} onClick={handleCreate} className="inline-flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
                <Save className="w-3.5 h-3.5" /> {editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
