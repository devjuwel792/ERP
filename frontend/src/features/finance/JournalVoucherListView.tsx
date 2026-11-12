import { useState } from 'react';

export interface JournalVoucher {
  id: string;
  voucherNo: string;
  date: string;
  narration: string;
  totalDebit: number;
  totalCredit: number;
  status: 'Posted' | 'Draft';
}

const initialJournals: JournalVoucher[] = [
  { id: '1', voucherNo: 'JV-2026-0081', date: '2026-11-12', narration: 'Advance rent payment for Gulshan HQ Office', totalDebit: 600000, totalCredit: 600000, status: 'Posted' },
  { id: '2', voucherNo: 'JV-2026-0082', date: '2026-11-11', narration: 'Monthly factory plant depreciation accrual', totalDebit: 215000, totalCredit: 215000, status: 'Posted' },
  { id: '3', voucherNo: 'JV-2026-0083', date: '2026-11-10', narration: 'Inter-branch fund transfer Narayanganj to Gulshan', totalDebit: 1500000, totalCredit: 1500000, status: 'Draft' },
];

export function JournalVoucherListView() {
  const [journals] = useState<JournalVoucher[]>(initialJournals);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📑</span> General Journal Vouchers (Double-Entry Posting)
          </h3>
          <p className="text-xs text-slate-400">Strictly balanced debits and credits posted to General Ledger</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Draft Journal Entry
        </button>
      </div>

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
    </div>
  );
}

