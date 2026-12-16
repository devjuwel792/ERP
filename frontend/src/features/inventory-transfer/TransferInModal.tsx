import React, { useEffect, useState } from 'react';
import { X, Save, PackageCheck } from 'lucide-react';
import { useReceiveTransferMutation } from './inventoryTransferApi';
import { useToast } from '../../context/ToastContext';

interface Props {
  transfer: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function TransferInModal({ transfer, onClose, onSuccess }: Props) {
  const toast = useToast();
  const [receiveTransfer, { isLoading }] = useReceiveTransferMutation();

  const [receiveAll, setReceiveAll] = useState(true);
  const [receiveDate, setReceiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [receiverName, setReceiverName] = useState('Tariqul Islam');
  const [receiveQuantities, setReceiveQuantities] = useState<Record<string, number>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!transfer) return;
    setReceiveAll(true);
    setReceiveDate(new Date().toISOString().split('T')[0]);
    setReceiverName(transfer.requestTo || 'Tariqul Islam');
    const qtyObj: Record<string, number> = {};
    const remObj: Record<string, string> = {};
    for (const it of transfer.items || []) {
      qtyObj[it.id] = Number(it.inTransitQty || 0);
      remObj[it.id] = it.remarks || '';
    }
    setReceiveQuantities(qtyObj);
    setRemarksMap(remObj);
  }, [transfer]);

  if (!transfer) return null;

  const items: any[] = transfer.items || [];

  const handleToggleReceiveAll = (checked: boolean) => {
    setReceiveAll(checked);
    const next: Record<string, number> = {};
    for (const it of items) {
      next[it.id] = checked ? Number(it.inTransitQty || 0) : 0;
    }
    setReceiveQuantities(next);
  };

  const totalReceive = items.reduce(
    (s, it) => s + (receiveAll ? Number(it.inTransitQty || 0) : Number(receiveQuantities[it.id] || 0)),
    0
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalReceive <= 0) {
      toast.error('Please enter Receive Qty > 0 for at least one item.');
      return;
    }
    try {
      await receiveTransfer({
        id: transfer.id,
        receiveAll,
        receiveDate,
        receiverName,
        itemReceives: items.map((it) => ({
          itemId: it.id,
          productId: it.productId,
          receiveQty: receiveAll ? Number(it.inTransitQty || 0) : Number(receiveQuantities[it.id] || 0),
          remarks: remarksMap[it.id] ?? '',
        })),
      }).unwrap();
      toast.success(`Transfer ${transfer.transferCode} received into ${transfer.toWarehouse}!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to receive transfer.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151529] w-full max-w-5xl rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <PackageCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Transfer In — <span className="font-mono text-[#4a37b3] dark:text-[#a89ce6]">{transfer.transferCode}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verify and receive in-transit items into destination warehouse inventory
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Transfer Details Box */}
          <div className="vz-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                Transfer Details
              </span>
              <span className="font-mono text-slate-500 dark:text-slate-400">
                Request: {transfer.reqCode || 'N/A'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">From Office *</label>
                <input type="text" readOnly value={transfer.fromOffice || ''} className="form-control-vz opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">From Warehouse *</label>
                <input type="text" readOnly value={transfer.fromWarehouse || ''} className="form-control-vz opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">To Office *</label>
                <input type="text" readOnly value={transfer.toOffice || ''} className="form-control-vz opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">To Warehouse *</label>
                <input type="text" readOnly value={transfer.toWarehouse || ''} className="form-control-vz opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">Narration</label>
                <input type="text" readOnly value={transfer.narration || ''} className="form-control-vz opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">Transferred QTY</label>
                <input type="text" readOnly value={Number(transfer.transferredQty || 0).toFixed(2)} className="form-control-vz font-mono opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">Transfer Date</label>
                <input type="text" readOnly value={transfer.transferDate || ''} className="form-control-vz opacity-85" />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">Receiver Name</label>
                <input
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  className="form-control-vz"
                />
              </div>
            </div>
          </div>

          {/* Item List & Receive Controls */}
          <div className="vz-card overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#1a1d37]">
              <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                Item List
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={receiveAll}
                    onChange={(e) => handleToggleReceiveAll(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#4a37b3]"
                  />
                  Receive ALL
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Receive Date *</span>
                  <input
                    type="date"
                    required
                    value={receiveDate}
                    onChange={(e) => setReceiveDate(e.target.value)}
                    className="px-2.5 py-1.5 bg-white dark:bg-[#151529] border border-slate-300 dark:border-white/15 rounded text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="table-vz">
                <thead>
                  <tr>
                    <th>SL</th>
                    <th>Item Code</th>
                    <th>Item Category</th>
                    <th>Item Name</th>
                    <th>Alt. UoM</th>
                    <th className="text-right">Alt. Transferred Qty</th>
                    <th>UoM</th>
                    <th className="text-right">Transferred Qty</th>
                    <th className="text-right">In Transit Qty</th>
                    <th className="text-right">Receive Qty</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it: any, idx: number) => {
                    const maxTransit = Number(it.inTransitQty || 0);
                    const recVal = receiveAll ? maxTransit : (receiveQuantities[it.id] ?? 0);
                    return (
                      <tr key={it.id || idx}>
                        <td className="font-mono">{idx + 1}</td>
                        <td className="font-mono font-semibold">{it.itemCode}</td>
                        <td>{it.itemCategory || 'Inventory Item'}</td>
                        <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                        <td>{it.altUom || 'N/A'}</td>
                        <td className="text-right font-mono">{Number(it.altTransferredQty || 0).toFixed(2)}</td>
                        <td>{it.uom || 'PCS'}</td>
                        <td className="text-right font-mono">{Number(it.transferredQty || 0).toFixed(2)}</td>
                        <td className="text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                          {maxTransit.toFixed(2)}
                        </td>
                        <td className="text-right">
                          <input
                            type="number"
                            min={0}
                            max={maxTransit}
                            step="any"
                            disabled={receiveAll}
                            value={recVal}
                            onChange={(e) => {
                              const n = Math.max(0, Math.min(maxTransit, Number(e.target.value) || 0));
                              setReceiveQuantities((prev) => ({ ...prev, [it.id]: n }));
                            }}
                            className="w-24 px-2 py-1 text-right bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded font-semibold disabled:opacity-60"
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            value={remarksMap[it.id] ?? ''}
                            onChange={(e) => setRemarksMap((prev) => ({ ...prev, [it.id]: e.target.value }))}
                            placeholder="Remarks..."
                            className="w-32 px-2 py-1 bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Receiving Total: <span className="font-mono text-emerald-600 dark:text-emerald-400">{totalReceive.toFixed(2)}</span>
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-vz-secondary">Cancel</button>
              <button type="submit" disabled={isLoading || totalReceive <= 0} className="btn-vz-primary disabled:opacity-50">
                <Save className="w-4 h-4" />
                {isLoading ? 'Saving...' : 'SAVE'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
