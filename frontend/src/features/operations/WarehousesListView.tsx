import { useState, useMemo } from 'react';
import { useGetWarehousesQuery } from '../inventory/inventoryApi';

export interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  branch: string;
  manager: string;
  totalCapacityBins: number;
  occupiedBins: number;
  status: 'Operational' | 'Maintenance';
}

const initialWarehouses: WarehouseItem[] = [
  { id: '1', name: 'Narayanganj Central Logistics Hub', code: 'WH-NYG-01', branch: 'Narayanganj Plant', manager: 'Md. Al-Amin', totalCapacityBins: 1200, occupiedBins: 840, status: 'Operational' },
  { id: '2', name: 'Chittagong Port Bonded Yard', code: 'WH-CTG-02', branch: 'Chittagong Distribution', manager: 'Faruk Hossain', totalCapacityBins: 800, occupiedBins: 620, status: 'Operational' },
  { id: '3', name: 'Gulshan Transit Buffer Store', code: 'WH-DHK-03', branch: 'Gulshan Corporate HQ', manager: 'Rashedul Karim', totalCapacityBins: 350, occupiedBins: 190, status: 'Operational' },
];

export function WarehousesListView() {
  const { data: remoteWarehouses } = useGetWarehousesQuery();
  const [warehouses] = useState<WarehouseItem[]>(initialWarehouses);

  const displayWarehouses = useMemo(() => {
    if (remoteWarehouses && remoteWarehouses.length > 0) {
      return remoteWarehouses.map(rw => ({
        id: rw.id,
        name: rw.name,
        code: rw.code,
        branch: rw.location || 'Head Office',
        manager: 'Logistics Supervisor',
        totalCapacityBins: rw.capacity || 1000,
        occupiedBins: Math.round((rw.capacity || 1000) * 0.65),
        status: (rw.isActive ? 'Operational' : 'Maintenance') as any,
      }));
    }
    return warehouses;
  }, [remoteWarehouses, warehouses]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🏢</span> Warehouses, Yards & Storage Depots
          </h3>
          <p className="text-xs text-slate-400">Multi-warehouse inventory routing, bin storage capacity, and manager accountability</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Provision Warehouse
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {displayWarehouses.map(w => {
          const occupancy = Math.round((w.occupiedBins / w.totalCapacityBins) * 100);
          return (
            <div key={w.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
              <div className="flex justify-between items-start">
                <span className="font-bold text-slate-900 dark:text-white">{w.name}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {w.status}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">{w.code} • {w.branch}</div>
              <div className="text-[11px] text-slate-500">Manager: {w.manager}</div>
              <div className="pt-2">
                <div className="flex justify-between text-[11px] mb-1 font-semibold">
                  <span>Bin Capacity:</span>
                  <span>{w.occupiedBins} / {w.totalCapacityBins} ({occupancy}%)</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${occupancy}%` }}></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

