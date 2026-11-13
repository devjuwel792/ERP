import { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';

export interface AccountNode {
  id?: string;
  code: string;
  name: string;
  type: string;
  balance: number;
  level: number;
  isActive?: boolean;
}

const typeMap: Record<number, string> = {
  1: 'Asset',
  2: 'Liability',
  3: 'Equity',
  4: 'Revenue',
  5: 'Expense',
};

export function ChartOfAccountsView() {
  const [coaData, setCoaData] = useState<AccountNode[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadCOA();
  }, []);

  const loadCOA = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<any[]>('/finance/coa');
      if (Array.isArray(data)) {
        const mapped = data.map((item) => ({
          id: item.id,
          code: item.code,
          name: item.name,
          type: typeof item.type === 'number' ? (typeMap[item.type] || 'Asset') : (item.type || 'Asset'),
          balance: Number(item.currentBalance ?? item.balance ?? 0),
          level: item.parentId ? 2 : 1,
          isActive: item.isActive,
        }));
        setCoaData(mapped);
      }
    } catch (err) {
      console.error('Failed to load chart of accounts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📒</span> Chart of Accounts (COA) Architecture
          </h3>
          <p className="text-xs text-slate-400">Double-entry General Ledger account classifications and hierarchies from PostgreSQL</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
            {coaData.length} Accounts
          </span>
          <button
            onClick={() => loadCOA()}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">Loading Chart of Accounts...</div>
      ) : coaData.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">No ledger accounts found.</div>
      ) : (
        <div className="space-y-3 text-xs">
          {coaData.map((node) => (
            <div key={node.code} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 font-bold flex justify-between items-center text-slate-900 dark:text-white">
                <span className="flex items-center gap-2">
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{node.code}</span>
                  <span>{node.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                    {node.type}
                  </span>
                </span>
                <span className="font-mono text-slate-800 dark:text-slate-200 font-bold">
                  ৳ {node.balance.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
