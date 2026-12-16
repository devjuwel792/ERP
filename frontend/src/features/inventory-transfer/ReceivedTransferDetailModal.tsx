import React from 'react';
import { X, Printer, ArrowLeft, FileText } from 'lucide-react';

interface Props {
  transfer: any | null;
  title?: string;
  onClose: () => void;
}

export function ReceivedTransferDetailModal({ transfer, title = 'Received Transfer View', onClose }: Props) {
  if (!transfer) return null;

  const items: any[] = transfer.items || [];
  const totalTransferred = items.reduce((s, it) => s + Number(it.transferredQty ?? it.returnQty ?? 0), 0);
  const totalReceived = items.reduce((s, it) => s + Number(it.receivedQty ?? 0), 0);
  const totalReturn = items.reduce((s, it) => s + Number(it.returnQty ?? 0), 0);
  const isReturnRecord = Boolean(transfer.returnCode);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151529] w-full max-w-5xl rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header bar matching Received Transfer View */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className="btn-vz-secondary">
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Transfer Details Box */}
          <div className="vz-card p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-2.5">
              <FileText className="w-4 h-4 text-[#4a37b3] dark:text-[#a89ce6]" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">Transfer Details</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2.5">
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Request No</span>
                  <span className="col-span-2 font-mono font-semibold text-slate-900 dark:text-white">
                    : {transfer.reqCode || 'N/A'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    {isReturnRecord ? 'Return Code' : 'Inv Out Code'}
                  </span>
                  <span className="col-span-2 font-mono font-semibold text-[#4a37b3] dark:text-[#a89ce6]">
                    : {isReturnRecord ? transfer.returnCode : transfer.transferCode}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Sending/Issue Office</span>
                  <span className="col-span-2 text-slate-800 dark:text-slate-200">
                    : {transfer.fromOffice || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Sending/Issue Warehouse</span>
                  <span className="col-span-2 text-slate-800 dark:text-slate-200 font-medium">
                    : {transfer.fromWarehouse || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Narration</span>
                  <span className="col-span-2 text-slate-700 dark:text-slate-300">
                    : {transfer.narration || transfer.reason || 'N/A'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    {isReturnRecord ? 'Return Date' : transfer.receiveDate ? 'Receive Date' : 'Transfer Date'}
                  </span>
                  <span className="col-span-2 text-slate-900 dark:text-white font-medium">
                    : {transfer.returnDate || transfer.receiveDate || transfer.transferDate || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Created By</span>
                  <span className="col-span-2 text-slate-800 dark:text-slate-200">
                    : {transfer.requestBy || transfer.actionBy || 'Tariqul Islam'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Requesting/Receive Office</span>
                  <span className="col-span-2 text-slate-800 dark:text-slate-200">
                    : {transfer.toOffice || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Requesting/Receive Warehouse</span>
                  <span className="col-span-2 text-slate-800 dark:text-slate-200 font-medium">
                    : {transfer.toWarehouse || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Receiver Name</span>
                  <span className="col-span-2 text-slate-800 dark:text-slate-200">
                    : {transfer.receiverName || transfer.requestTo || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items Breakdown Table matching screenshot */}
          <div className="vz-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table-vz">
                <thead>
                  <tr>
                    <th>SL</th>
                    <th>Item Code</th>
                    <th>Item Category</th>
                    <th>Item Name</th>
                    <th>Alt. UoM</th>
                    <th className="text-right">Alt. Request Qty</th>
                    <th>UoM</th>
                    {isReturnRecord ? (
                      <th className="text-right">Return Qty</th>
                    ) : (
                      <>
                        <th className="text-right">Transferred Qty</th>
                        <th className="text-right">Receive Qty</th>
                      </>
                    )}
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it: any, idx: number) => (
                    <tr key={it.id || idx}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="font-mono font-semibold">{it.itemCode}</td>
                      <td>{it.itemCategory || 'Inventory Item'}</td>
                      <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                      <td>{it.altUom || 'N/A'}</td>
                      <td className="text-right font-mono">{Number(it.altRequestQty || 0).toFixed(2)}</td>
                      <td>{it.uom || 'PCS'}</td>
                      {isReturnRecord ? (
                        <td className="text-right font-mono font-semibold">{Number(it.returnQty || 0).toFixed(2)}</td>
                      ) : (
                        <>
                          <td className="text-right font-mono">{Number(it.transferredQty || 0).toFixed(2)}</td>
                          <td className="text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            {Number(it.receivedQty || 0).toFixed(2)}
                          </td>
                        </>
                      )}
                      <td>{it.remarks || 'N/A'}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 dark:bg-[#1a1d37] font-bold">
                    <td colSpan={isReturnRecord ? 7 : 7} className="text-right">
                      Total
                    </td>
                    {isReturnRecord ? (
                      <td className="text-right font-mono">{totalReturn.toFixed(2)}</td>
                    ) : (
                      <>
                        <td className="text-right font-mono">{totalTransferred.toFixed(2)}</td>
                        <td className="text-right font-mono text-emerald-600 dark:text-emerald-400">
                          {totalReceived.toFixed(2)}
                        </td>
                      </>
                    )}
                    <td />
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
