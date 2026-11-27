import { useState } from 'react';
import { useGetCompaniesQuery, useDeleteCompanyMutation } from './organizationApi';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export interface CompanyItem {
  id: string;
  name: string;
  code: string;
  taxId: string;
  currency: string;
  branchCount: number;
  status: 'Active' | 'Inactive';
}

export function CompanyListView({ onNewCompany }: { onNewCompany?: () => void }) {
  const { confirm } = useConfirm();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const { data: apiCompanies, isLoading, refetch } = useGetCompaniesQuery();
  const [deleteCompanyApi] = useDeleteCompanyMutation();

  const displayCompanies: CompanyItem[] = (apiCompanies || []).map((c: any) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    taxId: c.taxNumber || 'TIN-PENDING',
    currency: c.currencyCode || 'BDT',
    branchCount: c.branchCount || 1,
    status: (c.isActive ? 'Active' : 'Inactive') as CompanyItem['status'],
  }));

  const filtered = displayCompanies.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    const target = displayCompanies.find((c) => c.id === id);
    const confirmed = await confirm({
      title: 'Delete Company Entity?',
      message: `Are you sure you want to delete company "${target?.name || id}" from the enterprise registry? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      identifier: target?.code || id,
    });
    if (!confirmed) return;

    try {
      await deleteCompanyApi({
        id,
        tenantId: '00000000-0000-0000-0000-000000000001',
      }).unwrap();
      refetch();
      toast.success('Company entity deleted successfully');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || 'Failed to delete company');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>🏢</span> Legal Group Companies & Subsidiaries
            </h3>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isLoading ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isLoading ? 'Connecting API...' : 'Live Synced'}
            </span>
          </div>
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
        {filtered.map((c) => (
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
              <button
                onClick={() => handleDelete(c.id)}
                className="p-1 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
