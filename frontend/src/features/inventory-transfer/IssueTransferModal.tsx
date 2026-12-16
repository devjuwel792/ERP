import React, { useEffect, useState } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';
import { useIssueTransferRequestMutation } from './inventoryTransferApi';
import { useToast } from '../../context/ToastContext';

interface Props {
  request: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function IssueTransferModal({ request, onClose, onSuccess }: Props) {
  const toast = useToast();
  const [issueReq, { isLoading }] = useIssueTransferRequestMutation();

  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [loadingTime, setLoadingTime] = useState('11:00 AM');
  const [narration, setNarration] = useState('');
  const [issueQuantities, setIssueQuantities] = useState<Record<string, number>>({});
  const [itemRemarks, setItemRemarks] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!request) return;
    setNarration(request.narration || request.remarks || `Outbound issue for ${request.reqCode}`);
    const qtyMap: Record<string, number> = {};
    const remMap: Record<string, string> = {};
    for (const it of request.items || []) {
      const rem = Math.max(0, Number(it.remainingQty ?? Number(it.requestQty || 0) - Number(it.outQty || 0)));
      qtyMap[it.id] = rem;
      remMap[it.id] = it.remarks || '';
    }
    setIssueQuantities(qtyMap);
    setItemRemarks(remMap);
  }, [request]);

  if (!request) return null;

  const items: any[] = request.items || [];
  const totalIssuing = items.reduce((s, it) => s + Number(issueQuantities[it.id] || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalIssuing <= 0) {
      toast.error('Please specify at least one item quantity > 0 to issue.');
      return;
    }
    try {
      await issueReq({
        id: request.id,
        transferDate,
        loadingTime,
        narration,
        itemIssues: items.map((it) => ({
          itemId: it.id,
          productId: it.productId,
          issueQty: Number(issueQuantities[it.id] || 0),
          remarks: itemRemarks[it.id] || '',
        })),
      }).unwrap();
      toast.success(`Transfer issued (OUT/ISSUE) against ${request.reqCode}.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to issue transfer.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151529] w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Transfer Out / Issue — <span className="font-mono text-[#4a37b3] dark:text-[#a89ce6]">{request.reqCode}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Deduct stock from sending warehouse and move items into In-Transit
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 dark:bg-[#1a1d37] border border-slate-200 dark:border-white/10">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">From Office</span>
              <strong className="text-slate-900 dark:text-white">{request.reqOffice}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">From Warehouse</span>
              <strong className="text-slate-900 dark:text-white">{request.reqWarehouse}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">To Office</span>
              <strong className="text-slate-900 dark:text-white">{request.toOffice || request.reqOffice}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">To Warehouse</span>
              <strong className="text-slate-900 dark:text-white">{request.toWarehouse}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Transfer Date *</label>
              <input type="date" required value={transferDate} onChange={(e) => setTransferDate(e.target.value)} className="form-control-vz" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Loading Time</label>
              <input type="text" value={loadingTime} onChange={(e) => setLoadingTime(e.target.value)} placeholder="e.g. 11:00 AM" className="form-control-vz" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Narration</label>
              <input type="text" value={narration} onChange={(e) => setNarration(e.target.value)} className="form-control-vz" />
            </div>
          </div>

          <div className="border border-slate-200 dark:border-white/10 rounded-lg overflow-hidden">
            <table className="table-vz">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Item Code</th>
                  <th>Item Name</th>
                  <th>UoM</th>
                  <th className="text-right">Req. Qty</th>
                  <th className="text-right">Already Out</th>
                  <th className="text-right">Remaining</th>
                  <th className="text-right">Issue Qty *</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it: any, idx: number) => {
                  const rem = Math.max(0, Number(it.remainingQty ?? Number(it.requestQty || 0) - Number(it.outQty || 0)));
                  const val = issueQuantities[it.id] ?? rem;
                  return (
                    <tr key={it.id || idx}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="font-mono font-semibold">{it.itemCode}</td>
                      <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                      <td>{it.uom || 'PCS'}</td>
                      <td className="text-right font-mono">{Number(it.requestQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono">{Number(it.outQty || 0).toFixed(2)}</td>
                      <td className="text-right font-mono font-semibold text-amber-600 dark:text-amber-400">{rem.toFixed(2)}</td>
                      <td className="text-right">
                        <input
                          type="number"
                          min={0}
                          max={rem}
                          step="any"
                          value={val}
                          onChange={(e) => {
                            const n = Math.max(0, Math.min(rem, Number(e.target.value) || 0));
                            setIssueQuantities((prev) => ({ ...prev, [it.id]: n }));
                          }}
                          className="w-24 px-2 py-1 text-right bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded font-semibold"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={itemRemarks[it.id] || ''}
                          onChange={(e) => setItemRemarks((prev) => ({ ...prev, [it.id]: e.target.value }))}
                          placeholder="Note..."
                          className="w-full px-2 py-1 bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalIssuing <= 0 && (
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-4 h-4" />
              <span>Total issue quantity must be greater than zero.</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Total Issue Qty: <span className="text-[#4a37b3] dark:text-[#a89ce6] font-mono">{totalIssuing.toFixed(2)}</span>
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-vz-secondary">Cancel</button>
              <button type="submit" disabled={isLoading || totalIssuing <= 0} className="btn-vz-primary disabled:opacity-50">
                <Send className="w-4 h-4" />
                {isLoading ? 'Issuing...' : 'Confirm OUT / ISSUE'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
