import React, { useEffect, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { useReturnTransferMutation } from './inventoryTransferApi';
import { useToast } from '../../context/ToastContext';

interface Props {
  transfer: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function TransferReturnModal({ transfer, onClose, onSuccess }: Props) {
  const toast = useToast();
  const [returnTransfer, { isLoading }] = useReturnTransferMutation();

  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!transfer) return;
    setReturnDate(new Date().toISOString().split('T')[0]);
    setReason('');
    const qtyObj: Record<string, number> = {};
    const remObj: Record<string, string> = {};
    for (const it of transfer.items || []) {
      qtyObj[it.id] = Number(it.inTransitQty || 0);
      remObj[it.id] = '';
    }
    setReturnQtys(qtyObj);
    setRemarksMap(remObj);
  }, [transfer]);

  if (!transfer) return null;

  const items: any[] = transfer.items || [];
  const totalReturn = items.reduce((s, it) => s + Number(returnQtys[it.id] || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please enter a return reason.');
      return;
    }
    if (totalReturn <= 0) {
      toast.error('Please enter Return Qty > 0 for at least one item.');
      return;
    }
    try {
      await returnTransfer({
        id: transfer.id,
        returnDate,
        reason: reason.trim(),
        itemReturns: items.map((it) => ({
          itemId: it.id,
          productId: it.productId,
          returnQty: Number(returnQtys[it.id] || 0),
          remarks: remarksMap[it.id] || reason.trim(),
        })),
      }).unwrap();
      toast.success(`Transfer return created for ${transfer.transferCode}.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to create transfer return.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151529] w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <RotateCcw className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Return In-Transit Stock — <span className="font-mono text-[#4a37b3] dark:text-[#a89ce6]">{transfer.transferCode}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create return request back to {transfer.fromWarehouse} (stock restores on Return Approval)
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Return Date *</label>
              <input type="date" required value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="form-control-vz" />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Return Reason *</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Damaged packaging, excess stock, wrong specification..."
                className="form-control-vz"
              />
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
                  <th className="text-right">In Transit Qty</th>
                  <th className="text-right">Return Qty *</th>
                  <th>Item Remarks</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it: any, idx: number) => {
                  const maxTransit = Number(it.inTransitQty || 0);
                  return (
                    <tr key={it.id || idx}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="font-mono font-semibold">{it.itemCode}</td>
                      <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                      <td>{it.uom || 'PCS'}</td>
                      <td className="text-right font-mono font-semibold text-amber-600 dark:text-amber-400">{maxTransit.toFixed(2)}</td>
                      <td className="text-right">
                        <input
                          type="number"
                          min={0}
                          max={maxTransit}
                          step="any"
                          value={returnQtys[it.id] ?? 0}
                          onChange={(e) => {
                            const n = Math.max(0, Math.min(maxTransit, Number(e.target.value) || 0));
                            setReturnQtys((prev) => ({ ...prev, [it.id]: n }));
                          }}
                          className="w-24 px-2 py-1 text-right bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded font-semibold"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={remarksMap[it.id] || ''}
                          onChange={(e) => setRemarksMap((prev) => ({ ...prev, [it.id]: e.target.value }))}
                          placeholder="Inspection note..."
                          className="w-full px-2 py-1 bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Total Returning Qty: <span className="font-mono text-rose-600 dark:text-rose-400">{totalReturn.toFixed(2)}</span>
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-vz-secondary">Cancel</button>
              <button type="submit" disabled={isLoading || totalReturn <= 0} className="btn-vz-danger disabled:opacity-50">
                <RotateCcw className="w-4 h-4" />
                {isLoading ? 'Submitting...' : 'Submit Return'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
