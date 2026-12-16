import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, Trash2, Send, AlertCircle } from 'lucide-react';
import {
  useDirectTransferOutMutation,
  useGetTransferEmployeesQuery,
  useGetTransferOfficesQuery,
  useGetTransferProductsQuery,
  useGetTransferStockBalancesQuery,
  useGetTransferWarehousesQuery,
} from './inventoryTransferApi';
import { useToast } from '../../context/ToastContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface DirectLine {
  id: string;
  productId: string;
  itemCode: string;
  itemCategory: string;
  itemName: string;
  uom: string;
  stock: number;
  quantity: number;
  remarks: string;
}

export function DirectTransferOutModal({ isOpen, onClose, onSuccess }: Props) {
  const toast = useToast();
  const [directOut, { isLoading }] = useDirectTransferOutMutation();
  const { data: offices = [] } = useGetTransferOfficesQuery(undefined, { skip: !isOpen });
  const { data: warehouses = [] } = useGetTransferWarehousesQuery(undefined, { skip: !isOpen });
  const { data: products = [] } = useGetTransferProductsQuery(undefined, { skip: !isOpen });
  const { data: stockBalances = [] } = useGetTransferStockBalancesQuery(undefined, { skip: !isOpen });
  const { data: employees = [] } = useGetTransferEmployeesQuery(undefined, { skip: !isOpen });

  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [fromOfficeId, setFromOfficeId] = useState('');
  const [fromWarehouseId, setFromWarehouseId] = useState('');
  const [toOfficeId, setToOfficeId] = useState('');
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [requestTo, setRequestTo] = useState('');
  const [loadingTime, setLoadingTime] = useState('02:30 PM');
  const [narration, setNarration] = useState('');

  const [items, setItems] = useState<DirectLine[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [newQty, setNewQty] = useState<number>(1);
  const [newRemarks, setNewRemarks] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (warehouses.length > 0 && !fromWarehouseId) {
      const wh1 = warehouses[0];
      const wh2 = warehouses[1] || warehouses[0];
      setFromWarehouseId(wh1.id);
      setToWarehouseId(wh2.id);
      setFromOfficeId(wh1.branchId || offices[0]?.id || '');
      setToOfficeId(wh2.branchId || offices[1]?.id || offices[0]?.id || '');
    }
    if (products.length > 0 && !selectedProductId) {
      setSelectedProductId(products[0].id);
    }
    if (employees.length > 0 && !requestTo) {
      setRequestTo(employees[1]?.name || employees[0]?.name || '');
    }
  }, [isOpen, warehouses, offices, products, employees, fromWarehouseId, selectedProductId, requestTo]);

  const getWarehouseStock = (productId: string, warehouseId: string): number => {
    const sb = stockBalances.find((s: any) => s.productId === productId && s.warehouseId === warehouseId);
    if (sb) return Number(sb.quantityOnHand || 0);
    const prod = products.find((p: any) => p.id === productId);
    return Number(prod?.quantity ?? prod?.stockQuantity ?? 0);
  };

  const syncedItems = useMemo(
    () =>
      items.map((it) => ({
        ...it,
        stock: getWarehouseStock(it.productId, fromWarehouseId),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, fromWarehouseId, stockBalances, products]
  );

  if (!isOpen) return null;

  const sameWarehouse = Boolean(fromWarehouseId && toWarehouseId && fromWarehouseId === toWarehouseId);

  const handleFromOfficeChange = (branchId: string) => {
    setFromOfficeId(branchId);
    const wh = warehouses.find((w: any) => w.branchId === branchId);
    if (wh) setFromWarehouseId(wh.id);
  };

  const handleToOfficeChange = (branchId: string) => {
    setToOfficeId(branchId);
    const wh = warehouses.find((w: any) => w.branchId === branchId);
    if (wh) setToWarehouseId(wh.id);
  };

  const handleAddItem = () => {
    const prod = products.find((p: any) => p.id === selectedProductId);
    if (!prod) return;
    const qty = Math.max(1, Number(newQty) || 1);
    const stock = getWarehouseStock(prod.id, fromWarehouseId);
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id ? { ...i, quantity: i.quantity + qty, remarks: newRemarks || i.remarks } : i
        );
      }
      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          productId: prod.id,
          itemCode: prod.code || prod.sku || 'PRD',
          itemCategory: prod.categoryName || 'Inventory Item',
          itemName: prod.name,
          uom: prod.unitSymbol || prod.unitName || 'PCS',
          stock,
          quantity: qty,
          remarks: newRemarks,
        },
      ];
    });
    setNewQty(1);
    setNewRemarks('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sameWarehouse) {
      toast.error('From Warehouse and To Warehouse cannot be the same.');
      return;
    }
    if (syncedItems.length === 0) {
      toast.error('Please add at least one item to transfer.');
      return;
    }

    const fromBranch = offices.find((b: any) => b.id === fromOfficeId);
    const toBranch = offices.find((b: any) => b.id === toOfficeId);
    const fromWh = warehouses.find((w: any) => w.id === fromWarehouseId);
    const toWh = warehouses.find((w: any) => w.id === toWarehouseId);

    try {
      await directOut({
        transferDate,
        fromOfficeId,
        fromOffice: fromBranch?.name,
        fromWarehouseId,
        fromWarehouse: fromWh?.name,
        toOfficeId,
        toOffice: toBranch?.name,
        toWarehouseId,
        toWarehouse: toWh?.name,
        requestTo,
        loadingTime,
        narration: narration || 'Direct Transfer Out',
        items: syncedItems,
      }).unwrap();
      toast.success('Direct Transfer Out dispatched to In-Transit!');
      setItems([]);
      setNarration('');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to execute Direct Transfer Out.');
    }
  };

  const totalQty = syncedItems.reduce((s, it) => s + Number(it.quantity || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151529] w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Direct Transfer Out</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Immediately issue stock out from source warehouse to destination warehouse (creates ITO record in In-Transit)
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">From Office *</label>
              <select value={fromOfficeId} onChange={(e) => handleFromOfficeChange(e.target.value)} className="form-control-vz">
                {offices.map((o: any) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">From Warehouse *</label>
              <select value={fromWarehouseId} onChange={(e) => setFromWarehouseId(e.target.value)} className="form-control-vz">
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">To Office *</label>
              <select value={toOfficeId} onChange={(e) => handleToOfficeChange(e.target.value)} className="form-control-vz">
                {offices.map((o: any) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">To Warehouse *</label>
              <select value={toWarehouseId} onChange={(e) => setToWarehouseId(e.target.value)} className="form-control-vz">
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Transfer Date *</label>
              <input type="date" required value={transferDate} onChange={(e) => setTransferDate(e.target.value)} className="form-control-vz" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Request To</label>
              <input
                type="text"
                list="direct-out-employees"
                value={requestTo}
                onChange={(e) => setRequestTo(e.target.value)}
                placeholder="Receiver..."
                className="form-control-vz"
              />
              <datalist id="direct-out-employees">
                {employees.map((emp: any) => (
                  <option key={emp.id} value={emp.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Loading Time</label>
              <input type="text" value={loadingTime} onChange={(e) => setLoadingTime(e.target.value)} className="form-control-vz" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Narration</label>
              <input type="text" value={narration} onChange={(e) => setNarration(e.target.value)} placeholder="Urgent transfer..." className="form-control-vz" />
            </div>
          </div>

          {sameWarehouse && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>From Warehouse and To Warehouse cannot be identical.</span>
            </div>
          )}

          <div className="p-4 bg-slate-50 dark:bg-[#1a1d37] rounded-lg border border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Item *</label>
              <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)} className="form-control-vz">
                {products.map((p: any) => {
                  const stock = getWarehouseStock(p.id, fromWarehouseId);
                  return (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name} (Available: {stock} {p.unitSymbol || 'PCS'})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Transfer Qty *</label>
              <input type="number" min="1" value={newQty} onChange={(e) => setNewQty(Number(e.target.value))} className="form-control-vz" />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Remarks</label>
              <input type="text" value={newRemarks} onChange={(e) => setNewRemarks(e.target.value)} placeholder="Optional..." className="form-control-vz" />
            </div>
            <div className="sm:col-span-2">
              <button type="button" onClick={handleAddItem} className="btn-vz-primary w-full">
                <Plus className="w-4 h-4" /> Add
              </button>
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
                  <th className="text-right">Available Stock</th>
                  <th className="text-right">Transfer Qty</th>
                  <th>Remarks</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {syncedItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-6 text-slate-400">
                      Add one or more products to dispatch immediately.
                    </td>
                  </tr>
                ) : (
                  syncedItems.map((it, idx) => (
                    <tr key={it.id}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="font-mono font-semibold">{it.itemCode}</td>
                      <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                      <td>{it.uom}</td>
                      <td className="text-right font-mono">{it.stock.toFixed(2)}</td>
                      <td className="text-right">
                        <input
                          type="number"
                          min="1"
                          max={Math.max(1, it.stock)}
                          value={it.quantity}
                          onChange={(e) => {
                            const n = Math.max(1, Number(e.target.value) || 1);
                            setItems((prev) => prev.map((row) => (row.id === it.id ? { ...row, quantity: n } : row)));
                          }}
                          className="w-20 px-2 py-1 text-right bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded font-semibold"
                        />
                      </td>
                      <td>{it.remarks || '—'}</td>
                      <td className="text-right">
                        <button type="button" onClick={() => setItems((prev) => prev.filter((row) => row.id !== it.id))} className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Total Dispatched Qty: <span className="font-mono text-[#4a37b3] dark:text-[#a89ce6]">{totalQty.toFixed(2)}</span>
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-vz-secondary">Cancel</button>
              <button type="submit" disabled={isLoading || sameWarehouse || syncedItems.length === 0} className="btn-vz-primary disabled:opacity-50">
                <Send className="w-4 h-4" />
                {isLoading ? 'Dispatching...' : 'Dispatch Transfer Out'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
