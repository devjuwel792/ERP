import { useState } from 'react';

export interface CompanyItem {
  id: string;
  name: string;
  code: string;
  taxId: string;
  currency: string;
  branchCount: number;
  status: 'Active' | 'Inactive';
}

const initialCompanies: CompanyItem[] = [
  { id: '1', name: 'Apex Group Holdings Ltd', code: 'GRP-01', taxId: 'TIN-092817263', currency: 'BDT', branchCount: 6, status: 'Active' },
  { id: '2', name: 'Apex Technologies Industrial PLC', code: 'TECH-02', taxId: 'TIN-092817264', currency: 'BDT', branchCount: 3, status: 'Active' },
  { id: '3', name: 'Apex Global Logistics FZE', code: 'LOG-03', taxId: 'TIN-092817265', currency: 'USD', branchCount: 2, status: 'Active' },
];

export function CompanyListView({ onNewCompany }: { onNewCompany?: () => void }) {
  const [companies] = useState<CompanyItem[]>(initialCompanies);
  const [search, setSearch] = useState('');

  const filtered = companies.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.code.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🏢</span> Legal Group Companies & Subsidiaries
          </h3>
          <p className="text-xs text-slate-400">Multi-company fiscal consolidation and tax jurisdiction records</p>
        </div>
        <button
          onClick={onNewCompany}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition cursor-pointer"
        >
          ＋ Register Company
        </button>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search by company name or legal code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
        />
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {filtered.map(c => (
          <div key={c.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">{c.name}</span>
                <span className="font-mono text-[11px] text-slate-400">({c.code})</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Tax ID: {c.taxId} • Base Currency: {c.currency} • {c.branchCount} Operating Branches
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                ● {c.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
