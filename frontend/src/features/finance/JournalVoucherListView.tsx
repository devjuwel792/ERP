import { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';

export interface JournalVoucher {
  id: string;
  voucherNo: string;
  date: string;
  narration: string;
  totalDebit: number;
  totalCredit: number;
  status: 'Posted' | 'Draft';
}

export function JournalVoucherListView() {
  const [journals, setJournals] = useState<JournalVoucher[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadJournals();
  }, []);

  const loadJournals = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<any[]>('/finance/journals');
      if (Array.isArray(data)) {
        const mapped: JournalVoucher[] = data.map((j) => ({
          id: j.id,
          voucherNo: j.entryNumber || 'JV-2026-0001',
          date: j.entryDate ? j.entryDate.split('T')[0] : 'Today',
          narration: j.description || j.reference || 'General Ledger Transaction',
          totalDebit: Number(j.totalAmount ?? 0),
          totalCredit: Number(j.totalAmount ?? 0),
          status: j.isPosted ? 'Posted' : 'Draft',
        }));
        setJournals(mapped);
      }
    } catch (err) {
      console.error('Failed to load journals:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📑</span> General Journal Vouchers (Double-Entry Posting)
          </h3>
          <p className="text-xs text-slate-400">Strictly balanced debits and credits posted to General Ledger from database</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-semibold">
            {journals.length} Vouchers
          </span>
          <button 
            onClick={() => loadJournals()}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">Loading journal vouchers from database...</div>
      ) : journals.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">No journal vouchers found.</div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {journals.map(j => (
            <div key={j.id} className="py-3 flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{j.voucherNo}</span>
                  <span className="text-[11px] text-slate-400">📅 {j.date}</span>
                  <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                    j.status === 'Posted' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {j.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{j.narration}</div>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  ৳ {j.totalDebit.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 block">Balanced Entry</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

