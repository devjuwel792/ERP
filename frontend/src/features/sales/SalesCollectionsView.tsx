import React, { useMemo, useState } from 'react';
import { Wallet, Search, Download, Printer, Plus, X, Save, Loader2, Edit, Trash2 } from 'lucide-react';
import {
  useGetSalesCollectionsDueSummaryQuery,
  useGetSalesCollectionsQuery,
  useCreateSalesCollectionMutation,
  useUpdateSalesCollectionMutation,
  useDeleteSalesCollectionMutation,
} from './salesApi';
import { useGetBranchesQuery } from '../organization/organizationApi';
import { useGetCustomersQuery } from '../masters/mastersApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

const TABS = [
  'DUE LIST',
  'DUE BILL',
  'COLLECTED INVOICE',
  'DUE INVOICE REPORT',
  'CUSTOMER SALES VS LEDGER BALANCE',
  'ADVANCE COLLECTION',
] as const;

export function SalesCollectionsView() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const [collectionMode, setCollectionMode] = useState<'Sales' | 'Rental'>('Sales');
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('DUE LIST');
  const [search, setSearch] = useState('');
  const [office, setOffice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdvanceModal, setIsAdvanceModal] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [amount, setAmount] = useState(0);
  const [vatAmount, setVatAmount] = useState(0);
  const [aitAmount, setAitAmount] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [adjustAmount, setAdjustAmount] = useState(0);
  const [notes, setNotes] = useState('');

  const { data: dueSummary = [], isLoading: loadingDue, refetch: refetchDue } = useGetSalesCollectionsDueSummaryQuery({
    search: search || undefined,
  });
  const { data: collections = [], isLoading: loadingCol, refetch: refetchCol } = useGetSalesCollectionsQuery({
    search: search || undefined,
    isAdvance: activeTab === 'ADVANCE COLLECTION' ? true : undefined,
  });
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const [createCollection, { isLoading: isSaving }] = useCreateSalesCollectionMutation();
  const [updateCollection, { isLoading: isUpdating }] = useUpdateSalesCollectionMutation();
  const [deleteCollection] = useDeleteSalesCollectionMutation();

  const dueRows = useMemo(
    () =>
      dueSummary.map((r: any) => {
        const due = Math.max(
          0,
          Number(r.totalAmount || 0) -
            Number(r.returnAmount || 0) -
            Number(r.collectionAmount || 0) -
            Number(r.discountAmount || 0) -
            Number(r.adjustAmount || 0)
        );
        return { ...r, due };
      }),
    [dueSummary]
  );

  const totals = useMemo(
    () =>
      dueRows.reduce(
        (acc, r) => ({
          totalAmount: acc.totalAmount + Number(r.totalAmount || 0),
          returnAmount: acc.returnAmount + Number(r.returnAmount || 0),
          collectionAmount: acc.collectionAmount + Number(r.collectionAmount || 0),
          vatAmount: acc.vatAmount + Number(r.vatAmount || 0),
          aitAmount: acc.aitAmount + Number(r.aitAmount || 0),
          discountAmount: acc.discountAmount + Number(r.discountAmount || 0),
          adjustAmount: acc.adjustAmount + Number(r.adjustAmount || 0),
          due: acc.due + Number(r.due || 0),
        }),
        { totalAmount: 0, returnAmount: 0, collectionAmount: 0, vatAmount: 0, aitAmount: 0, discountAmount: 0, adjustAmount: 0, due: 0 }
      ),
    [dueRows]
  );

  const handleSave = async () => {
    if ((!editingId && !customerId) || amount <= 0) {
      toast.error('Please select a customer and enter amount > 0.');
      return;
    }
    try {
      const payload = {
        customerId: customerId || null,
        officeName: office || branches[0]?.name || 'Head Office',
        collectionMode,
        paymentMethod,
        amount,
        vatAmount,
        aitAmount,
        discountAmount,
        adjustAmount,
        isAdvance: isAdvanceModal,
        notes,
      };
      if (editingId) {
        await updateCollection({ id: editingId, body: payload }).unwrap();
        toast.success('Collection updated.');
      } else {
        await createCollection(payload).unwrap();
        toast.success(isAdvanceModal ? 'Advance collection recorded.' : 'Collection recorded.');
      }
      setModalOpen(false);
      setEditingId(null);
      refetchDue();
      refetchCol();
    } catch {
      toast.error('Failed to save collection.');
    }
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-blue-600" />
            Sales Collection
          </h1>
          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-1 cursor-pointer font-semibold">
              <input type="radio" checked={collectionMode === 'Sales'} onChange={() => setCollectionMode('Sales')} />
              Sales
            </label>
            <label className="flex items-center gap-1 cursor-pointer font-semibold">
              <input type="radio" checked={collectionMode === 'Rental'} onChange={() => setCollectionMode('Rental')} />
              Rental
            </label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-44"
            />
          </div>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold">
            <Printer className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            onClick={() => { setIsAdvanceModal(true); setModalOpen(true); }}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold"
          >
            Advance
          </button>
          <button
            onClick={() => { setIsAdvanceModal(false); setModalOpen(true); }}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Create Collection
          </button>
        </div>
      </div>

      {/* 6 Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 overflow-x-auto px-1 text-[11px] font-bold">
        {TABS.map((t) => (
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

      {/* Office Filter */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-3 text-xs">
        <div className="w-64">
          <SearchableSelect
            label="Office"
            size="sm"
            isClearable
            placeholder="All Offices"
            value={office}
            onChange={(v) => setOffice(v || '')}
            options={branches.map((b: any) => ({ value: b.name, label: b.name }))}
          />
        </div>
        <button onClick={() => { refetchDue(); refetchCol(); }} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
          View
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {loadingDue || loadingCol ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : activeTab === 'COLLECTED INVOICE' || activeTab === 'ADVANCE COLLECTION' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                  <th className="px-3 py-2">SL</th>
                  <th className="px-3 py-2">Receipt #</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2 text-right">VAT</th>
                  <th className="px-3 py-2 text-right">AIT</th>
                  <th className="px-3 py-2 text-right">Discount</th>
                  <th className="px-3 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {collections.map((c: any, i: number) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2">{i + 1}</td>
                    <td className="px-3 py-2 font-semibold text-blue-600">{c.receiptNo}</td>
                    <td className="px-3 py-2">{c.collectionDate ? new Date(c.collectionDate).toLocaleDateString() : '-'}</td>
                    <td className="px-3 py-2 font-medium">{c.customerName}</td>
                    <td className="px-3 py-2">{c.paymentMethod}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">৳{Number(c.amount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-mono">৳{Number(c.vatAmount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-mono">৳{Number(c.aitAmount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right font-mono">৳{Number(c.discountAmount || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setEditingId(c.id);
                            setCustomerId(c.customerId || '');
                            setPaymentMethod(c.paymentMethod || 'Cash');
                            setAmount(Number(c.amount || 0));
                            setVatAmount(Number(c.vatAmount || 0));
                            setAitAmount(Number(c.aitAmount || 0));
                            setDiscountAmount(Number(c.discountAmount || 0));
                            setAdjustAmount(Number(c.adjustAmount || 0));
                            setNotes(c.notes || '');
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
                              title: 'Delete Collection',
                              message: `Delete collection receipt ${c.receiptNo}?`,
                              confirmText: 'Delete',
                            });
                            if (!ok) return;
                            await deleteCollection(c.id).unwrap();
                            toast.success('Collection deleted.');
                            refetchDue();
                            refetchCol();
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
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[950px]">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                  <th className="px-3 py-2">SL</th>
                  <th className="px-3 py-2">Customer Code</th>
                  <th className="px-3 py-2">Customer Name</th>
                  <th className="px-3 py-2 text-right">Total Amount</th>
                  <th className="px-3 py-2 text-right">Return Amount</th>
                  <th className="px-3 py-2 text-right">Collection Amount</th>
                  <th className="px-3 py-2 text-right">VAT</th>
                  <th className="px-3 py-2 text-right">AIT</th>
                  <th className="px-3 py-2 text-right">Discount</th>
                  <th className="px-3 py-2 text-right">Adjust/Exp.</th>
                  <th className="px-3 py-2 text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dueRows.map((r: any, i: number) => (
                  <tr key={r.customerId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2">{i + 1}</td>
                    <td className="px-3 py-2 font-mono">{r.customerCode || '-'}</td>
                    <td className="px-3 py-2 font-medium">{r.customerName}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(r.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(r.returnAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-600">{Number(r.collectionAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(r.vatAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(r.aitAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(r.discountAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono">{Number(r.adjustAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-rose-600">{Number(r.due || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 dark:bg-slate-800/80 font-bold border-t border-slate-300 dark:border-slate-700">
                  <td colSpan={3} className="px-3 py-2 text-right">Total:</td>
                  <td className="px-3 py-2 text-right font-mono">{totals.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono">{totals.returnAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono text-emerald-600">{totals.collectionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono">{totals.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono">{totals.aitAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono">{totals.discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono">{totals.adjustAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-2 text-right font-mono text-rose-600">{totals.due.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-sm">{isAdvanceModal ? 'Record Advance Collection' : 'Record Sales Collection'}</h3>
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
                <label className="block font-semibold mb-1">Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <option value="Cash">Cash</option>
                  <option value="Bank">Bank</option>
                  <option value="MFS">Mobile Banking</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Amount (৳) *</label>
                <input type="number" min="0" value={amount} onChange={(e) => setAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">VAT</label>
                <input type="number" min="0" value={vatAmount} onChange={(e) => setVatAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">AIT</label>
                <input type="number" min="0" value={aitAmount} onChange={(e) => setAitAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Discount</label>
                <input type="number" min="0" value={discountAmount} onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Adjust/Exp.</label>
                <input type="number" min="0" value={adjustAmount} onChange={(e) => setAdjustAmount(parseFloat(e.target.value) || 0)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 font-mono text-right" />
              </div>
            </div>
            <input placeholder="Notes..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800" />
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg">Cancel</button>
              <button disabled={isSaving || isUpdating} onClick={handleSave} className="inline-flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
                <Save className="w-3.5 h-3.5" /> {editingId ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
