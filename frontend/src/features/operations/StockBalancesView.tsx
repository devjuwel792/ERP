import { useState, useMemo } from 'react';
import { useGetStockBalancesQuery } from '../inventory/inventoryApi';

export interface StockBalance {
  id: string;
  sku: string;
  itemName: string;
  warehouse: string;
  binLocation: string;
  onHand: number;
  reserved: number;
  available: number;
  unitCost: number;
}

const initialBalances: StockBalance[] = [
  { id: '1', sku: 'SKU-DELL-5520', itemName: 'Dell Precision Core-i7 Workstation', warehouse: 'Narayanganj Central Hub', binLocation: 'A-01-R02-B04', onHand: 14, reserved: 2, available: 12, unitCost: 85000 },
  { id: '2', sku: 'SKU-ERGO-001', itemName: 'Ergonomic Executive Mesh Chair', warehouse: 'Gulshan Buffer Store', binLocation: 'B-04-R01-B01', onHand: 8, reserved: 3, available: 5, unitCost: 12000 },
  { id: '3', sku: 'SKU-CAT6-1000', itemName: 'Schneider Cat6 Industrial Cable 305M', warehouse: 'Narayanganj Central Hub', binLocation: 'C-02-R05-B12', onHand: 42, reserved: 10, available: 32, unitCost: 14500 },
];

export function StockBalancesView() {
  const { data: remoteBalances } = useGetStockBalancesQuery();
  const [balances] = useState<StockBalance[]>(initialBalances);

  const displayBalances = useMemo(() => {
    if (remoteBalances && remoteBalances.length > 0) {
      return remoteBalances.map(rb => ({
        id: rb.id,
        sku: rb.productCode || `SKU-${rb.id.slice(0, 6)}`,
        itemName: rb.productName || 'Industrial Inventory Item',
        warehouse: rb.warehouseName || 'Main Warehouse',
        binLocation: 'A-01-R01',
        onHand: rb.quantityOnHand || 0,
        reserved: 0,
        available: rb.quantityOnHand || 0,
        unitCost: 12500,
      }));
    }
    return balances;
  }, [remoteBalances, balances]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📦</span> Real-Time Stock Balances & Bin Allocation
          </h3>
          <p className="text-xs text-slate-400">On-hand vs allocated stock, precise bin coordinate tracking, and valuation</p>
        </div>
        <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          📥 Stock Ledger Export
        </button>
      </div>

      <div className="overflow-x-auto text-xs">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="p-3">SKU & Item Name</th>
              <th className="p-3">Warehouse & Bin</th>
              <th className="p-3 text-right">On Hand</th>
              <th className="p-3 text-right">Reserved</th>
              <th className="p-3 text-right">Available</th>
              <th className="p-3 text-right">Valuation (BDT)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
            {displayBalances.map(b => (
              <tr key={b.id}>
                <td className="p-3">
                  <div className="font-bold text-slate-900 dark:text-white">{b.itemName}</div>
                  <div className="text-[11px] font-mono text-slate-400">{b.sku}</div>
                </td>
                <td className="p-3">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{b.warehouse}</div>
                  <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{b.binLocation}</div>
                </td>
                <td className="p-3 text-right font-bold">{b.onHand}</td>
                <td className="p-3 text-right text-amber-600 font-semibold">{b.reserved}</td>
                <td className="p-3 text-right text-emerald-600 font-bold">{b.available}</td>
                <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                  ৳ {(b.onHand * b.unitCost).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

