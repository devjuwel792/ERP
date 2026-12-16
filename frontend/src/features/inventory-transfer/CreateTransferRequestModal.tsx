import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, Trash2, Save, AlertCircle } from 'lucide-react';
import {
  useCreateTransferRequestMutation,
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

interface DraftLine {
  id: string;
  productId: string;
  itemCode: string;
  itemCategory: string;
  itemName: string;
  uom: string;
  stock: number;
  requestQty: number;
  remarks: string;
}

export function CreateTransferRequestModal({ isOpen, onClose, onSuccess }: Props) {
  const toast = useToast();
  const [createReq, { isLoading }] = useCreateTransferRequestMutation();
  const { data: offices = [] } = useGetTransferOfficesQuery(undefined, { skip: !isOpen });
  const { data: warehouses = [] } = useGetTransferWarehousesQuery(undefined, { skip: !isOpen });
  const { data: products = [] } = useGetTransferProductsQuery(undefined, { skip: !isOpen });
  const { data: stockBalances = [] } = useGetTransferStockBalancesQuery(undefined, { skip: !isOpen });
  const { data: employees = [] } = useGetTransferEmployeesQuery(undefined, { skip: !isOpen });

  const [reqDate, setReqDate] = useState(new Date().toISOString().split('T')[0]);
  const [exptDate, setExptDate] = useState(new Date().toISOString().split('T')[0]);
  const [reqOfficeId, setReqOfficeId] = useState('');
  const [reqWarehouseId, setReqWarehouseId] = useState('');
  const [toOfficeId, setToOfficeId] = useState('');
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [salesOrderNo, setSalesOrderNo] = useState('');
  const [requestTo, setRequestTo] = useState('');
  const [remarks, setRemarks] = useState('');

  const [items, setItems] = useState<DraftLine[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [newItemQty, setNewItemQty] = useState<number>(1);
  const [newItemRemarks, setNewItemRemarks] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (warehouses.length > 0 && !reqWarehouseId) {
      const wh1 = warehouses[0];
      const wh2 = warehouses[1] || warehouses[0];
      setReqWarehouseId(wh1.id);
      setToWarehouseId(wh2.id);
      setReqOfficeId(wh1.branchId || offices[0]?.id || '');
      setToOfficeId(wh2.branchId || offices[1]?.id || offices[0]?.id || '');
    }
    if (products.length > 0 && !selectedProductId) {
      setSelectedProductId(products[0].id);
    }
    if (employees.length > 0 && !requestTo) {
      setRequestTo(employees[1]?.name || employees[0]?.name || '');
    }
  }, [isOpen, warehouses, offices, products, employees, reqWarehouseId, selectedProductId, requestTo]);

  const getWarehouseStock = (productId: string, warehouseId: string): number => {
    const sb = stockBalances.find((s: any) => s.productId === productId && s.warehouseId === warehouseId);
    if (sb) return Number(sb.quantityOnHand || 0);
    const prod = products.find((p: any) => p.id === productId);
    return Number(prod?.quantity ?? prod?.stockQuantity ?? 0);
  };

  // Refresh displayed stock when From Warehouse changes
  const syncedItems = useMemo(
    () =>
      items.map((it) => ({
        ...it,
        stock: getWarehouseStock(it.productId, reqWarehouseId),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, reqWarehouseId, stockBalances, products]
  );

  if (!isOpen) return null;

  const sameWarehouse = Boolean(reqWarehouseId && toWarehouseId && reqWarehouseId === toWarehouseId);

  const handleFromOfficeChange = (branchId: string) => {
    setReqOfficeId(branchId);
    const matchingWh = warehouses.find((w: any) => w.branchId === branchId);
    if (matchingWh) setReqWarehouseId(matchingWh.id);
  };

  const handleToOfficeChange = (branchId: string) => {
    setToOfficeId(branchId);
    const matchingWh = warehouses.find((w: any) => w.branchId === branchId);
    if (matchingWh) setToWarehouseId(matchingWh.id);
  };

  const handleAddItem = () => {
    const prod = products.find((p: any) => p.id === selectedProductId);
    if (!prod) return;
    const qty = Math.max(1, Number(newItemQty) || 1);
    const stock = getWarehouseStock(prod.id, reqWarehouseId);

    setItems((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id
            ? { ...i, requestQty: i.requestQty + qty, remarks: newItemRemarks || i.remarks }
            : i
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
          requestQty: qty,
          remarks: newItemRemarks,
        },
      ];
    });
    setNewItemQty(1);
    setNewItemRemarks('');
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleQtyChange = (id: string, qty: number) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, requestQty: Math.max(1, Number(qty) || 1) } : i))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sameWarehouse) {
      toast.error('From Warehouse and To Warehouse cannot be the same.');
      return;
    }
    if (syncedItems.length === 0) {
      toast.error('Please add at least one product item.');
      return;
    }

    const fromBranch = offices.find((b: any) => b.id === reqOfficeId);
    const toBranch = offices.find((b: any) => b.id === toOfficeId);
    const fromWh = warehouses.find((w: any) => w.id === reqWarehouseId);
    const toWh = warehouses.find((w: any) => w.id === toWarehouseId);

    try {
      await createReq({
        reqDate,
        exptDate,
        reqOfficeId,
        reqOffice: fromBranch?.name || 'Dhaka Corporate HQ & Showroom',
        reqWarehouseId,
        reqWarehouse: fromWh?.name || 'Central Dhaka Main Warehouse',
        toOfficeId,
        toOffice: toBranch?.name || 'Chattogram Port Distribution Hub',
        toWarehouseId,
        toWarehouse: toWh?.name || 'Chattogram Port Bonded Warehouse',
        salesOrderNo,
        requestTo,
        remarks,
        items: syncedItems,
      }).unwrap();
      toast.success('Inventory Transfer Request created successfully!');
      setItems([]);
      setRemarks('');
      setSalesOrderNo('');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to create transfer request.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151529] w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Create Inventory Transfer Request
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Request stock movement between ERP offices and warehouses
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Request Date *</label>
              <input
                type="date"
                required
                value={reqDate}
                onChange={(e) => setReqDate(e.target.value)}
                className="form-control-vz"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Expected Date *</label>
              <input
                type="date"
                required
                value={exptDate}
                onChange={(e) => setExptDate(e.target.value)}
                className="form-control-vz"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Sales Order No</label>
              <input
                type="text"
                value={salesOrderNo}
                onChange={(e) => setSalesOrderNo(e.target.value)}
                placeholder="e.g. SO-2026-001"
                className="form-control-vz"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">From Office *</label>
              <select
                value={reqOfficeId}
                onChange={(e) => handleFromOfficeChange(e.target.value)}
                className="form-control-vz"
              >
                {offices.map((o: any) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">From Warehouse *</label>
              <select
                value={reqWarehouseId}
                onChange={(e) => setReqWarehouseId(e.target.value)}
                className="form-control-vz"
              >
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">To Office *</label>
              <select
                value={toOfficeId}
                onChange={(e) => handleToOfficeChange(e.target.value)}
                className="form-control-vz"
              >
                {offices.map((o: any) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">To Warehouse *</label>
              <select
                value={toWarehouseId}
                onChange={(e) => setToWarehouseId(e.target.value)}
                className="form-control-vz"
              >
                {warehouses.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Request To</label>
              <input
                type="text"
                list="transfer-employees"
                value={requestTo}
                onChange={(e) => setRequestTo(e.target.value)}
                placeholder="Receiver name..."
                className="form-control-vz"
              />
              <datalist id="transfer-employees">
                {employees.map((emp: any) => (
                  <option key={emp.id} value={emp.name} />
                ))}
              </datalist>
            </div>
          </div>

          {sameWarehouse && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Source and destination warehouses must be different.</span>
            </div>
          )}

          {/* Add item bar */}
          <div className="p-4 bg-slate-50 dark:bg-[#1a1d37] rounded-lg border border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Item *</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="form-control-vz"
              >
                {products.map((p: any) => {
                  const whStock = getWarehouseStock(p.id, reqWarehouseId);
                  return (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name} (Stock: {whStock} {p.unitSymbol || 'PCS'})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Quantity *</label>
              <input
                type="number"
                min="1"
                value={newItemQty}
                onChange={(e) => setNewItemQty(Number(e.target.value))}
                className="form-control-vz"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Line Remarks</label>
              <input
                type="text"
                value={newItemRemarks}
                onChange={(e) => setNewItemRemarks(e.target.value)}
                placeholder="Optional note..."
                className="form-control-vz"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={handleAddItem}
                className="btn-vz-primary w-full"
              >
                <Plus className="w-4 h-4" /> Add Item
              </button>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 dark:border-white/10 rounded-lg overflow-hidden">
            <table className="table-vz">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Item Code</th>
                  <th>Category</th>
                  <th>Item Name</th>
                  <th>UoM</th>
                  <th className="text-right">Warehouse Stock</th>
                  <th className="text-right">Request Qty</th>
                  <th>Remarks</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {syncedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-6 text-slate-400">
                      Select a product above and click Add Item to build the transfer request.
                    </td>
                  </tr>
                ) : (
                  syncedItems.map((it, idx) => (
                    <tr key={it.id}>
                      <td className="font-mono">{idx + 1}</td>
                      <td className="font-mono font-semibold">{it.itemCode}</td>
                      <td>{it.itemCategory}</td>
                      <td className="font-medium text-slate-900 dark:text-white">{it.itemName}</td>
                      <td>{it.uom}</td>
                      <td className="text-right font-mono">{it.stock.toFixed(2)}</td>
                      <td className="text-right">
                        <input
                          type="number"
                          min="1"
                          value={it.requestQty}
                          onChange={(e) => handleQtyChange(it.id, Number(e.target.value))}
                          className="w-20 px-2 py-1 text-right bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded font-semibold"
                        />
                      </td>
                      <td>{it.remarks || '—'}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(it.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Narration / Remarks</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Additional transfer notes..."
              className="w-full px-3 py-2 bg-white dark:bg-[#1a1d37] border border-slate-300 dark:border-white/15 rounded text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
            <button type="button" onClick={onClose} className="btn-vz-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || sameWarehouse || syncedItems.length === 0}
              className="btn-vz-primary disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isLoading ? 'Saving...' : 'Save & Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
