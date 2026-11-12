import { useState, useMemo } from 'react';
import { useGetBomsQuery } from './manufacturingApi';

export interface BomItem {
  id: string;
  bomCode: string;
  finishedProduct: string;
  revision: string;
  componentsCount: number;
  standardUnitCost: number;
  status: 'Approved' | 'Draft';
}

const initialBoms: BomItem[] = [
  { id: '1', bomCode: 'BOM-CTRL-V2', finishedProduct: 'Custom Industrial Controller Box', revision: 'Rev B', componentsCount: 12, standardUnitCost: 1450, status: 'Approved' },
  { id: '2', bomCode: 'BOM-CHR-01', finishedProduct: 'Ergonomic Mesh Chair Sub-Assembly', revision: 'Rev A', componentsCount: 8, standardUnitCost: 6500, status: 'Approved' },
  { id: '3', bomCode: 'BOM-PWR-10', finishedProduct: 'Heavy-Duty Power Strip 10-Gang', revision: 'Rev C', componentsCount: 6, standardUnitCost: 820, status: 'Approved' },
];

export function BillOfMaterialsListView() {
  const { data: remoteBoms } = useGetBomsQuery();
  const [boms] = useState<BomItem[]>(initialBoms);

  const displayBoms = useMemo(() => {
    if (remoteBoms && remoteBoms.length > 0) {
      return remoteBoms.map(rb => ({
        id: rb.id,
        bomCode: rb.bomCode,
        finishedProduct: rb.finishedProduct || 'Standard Assembly Kit',
        revision: `Rev ${rb.version || 'A'}`,
        componentsCount: rb.lines?.length || 4,
        standardUnitCost: rb.standardUnitCost || 2500,
        status: (rb.status as any) || 'Approved',
      }));
    }
    return boms;
  }, [remoteBoms, boms]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📑</span> Multi-Level Bill of Materials (BOM)
          </h3>
          <p className="text-xs text-slate-400">Engineering BOM definitions, raw material ratios, scrap rate allowances, and standard costing</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Create BOM Spec
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayBoms.map(b => (
          <div key={b.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{b.bomCode}</span>
                <span className="font-bold text-slate-900 dark:text-white">{b.finishedProduct}</span>
                <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {b.revision}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {b.componentsCount} Component Raw Materials • Status: {b.status}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-slate-900 dark:text-white block">
                Cost: ৳ {b.standardUnitCost.toLocaleString()}
              </span>
              <button className="text-[11px] text-blue-600 hover:underline">
                Explode Components Tree →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

