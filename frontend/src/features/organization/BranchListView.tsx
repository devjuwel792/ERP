import { useState, useMemo } from 'react';
import { useGetBranchesQuery } from './organizationApi';

export interface BranchItem {
  id: string;
  name: string;
  code: string;
  type: 'HeadOffice' | 'DistributionHub' | 'RetailShowroom' | 'FactoryPlant';
  city: string;
  phone: string;
  isActive: boolean;
}

const initialBranches: BranchItem[] = [
  { id: 'b-1', name: 'Gulshan Corporate Head Office', code: 'BR-DHK-01', type: 'HeadOffice', city: 'Dhaka', phone: '+88028810001', isActive: true },
  { id: 'b-2', name: 'Narayanganj Assembly & Warehousing', code: 'BR-NYG-02', type: 'FactoryPlant', city: 'Narayanganj', phone: '+88028810002', isActive: true },
  { id: 'b-3', name: 'Chittagong Port Distribution Hub', code: 'BR-CTG-03', type: 'DistributionHub', city: 'Chittagong', phone: '+88031810003', isActive: true },
  { id: 'b-4', name: 'Dhanmondi Retail Showroom', code: 'BR-DHK-04', type: 'RetailShowroom', city: 'Dhaka', phone: '+88028810004', isActive: true },
];

export function BranchListView() {
  const { data: remoteBranches } = useGetBranchesQuery();
  const [branches] = useState<BranchItem[]>(initialBranches);
  const [search, setSearch] = useState('');

  const displayBranches = useMemo(() => {
    if (remoteBranches && remoteBranches.length > 0) {
      return remoteBranches.map(rb => ({
        id: rb.id,
        name: rb.name,
        code: rb.code,
        type: 'HeadOffice' as any,
        city: 'Dhaka',
        phone: '+88028810001',
        isActive: rb.isActive,
      }));
    }
    return branches;
  }, [remoteBranches, branches]);

  const filtered = displayBranches.filter(b => b.name.toLowerCase().includes(search.toLowerCase()) || b.code.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📍</span> Operating Branches & Showrooms
          </h3>
          <p className="text-xs text-slate-400">Physical branches, geofenced boundaries, and warehouse linkages</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Add Branch
        </button>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search by branch name or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {filtered.map(b => (
          <div key={b.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-1.5">
            <div className="flex justify-between items-start">
              <span className="font-bold text-slate-900 dark:text-white">{b.name}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                {b.type}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-400">{b.code} • {b.city}</div>
            <div className="text-[11px] text-slate-500">Contact: {b.phone}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
