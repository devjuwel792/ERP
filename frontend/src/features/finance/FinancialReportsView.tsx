import { useState } from 'react';

export function FinancialReportsView() {
  const [reportType, setReportType] = useState<'trial_balance' | 'balance_sheet' | 'pnl'>('trial_balance');

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📈</span> Financial Statements & Reporting Engine
          </h3>
          <p className="text-xs text-slate-400">Audited Trial Balance, Balance Sheet, and Income Statements</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold">
            📥 Export Excel
          </button>
          <button className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">
            🖨️ Print Statement
          </button>
        </div>
      </div>

      {/* Report Selector Pills */}
      <div className="flex gap-2 text-xs">
        {[
          { key: 'trial_balance', label: 'Trial Balance' },
          { key: 'balance_sheet', label: 'Balance Sheet' },
          { key: 'pnl', label: 'Profit & Loss (P&L)' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setReportType(tab.key as any)}
            className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
              reportType === tab.key ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Trial Balance Table Preview */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800 font-bold border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
            <tr>
              <th className="p-3">Account Code</th>
              <th className="p-3">Account Title</th>
              <th className="p-3 text-right">Debit (BDT)</th>
              <th className="p-3 text-right">Credit (BDT)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
            <tr>
              <td className="p-3 font-mono">1010</td>
              <td className="p-3 font-semibold">Cash in Hand & Corporate Vault</td>
              <td className="p-3 text-right font-mono font-bold">450,000.00</td>
              <td className="p-3 text-right font-mono text-slate-400">0.00</td>
            </tr>
            <tr>
              <td className="p-3 font-mono">1020</td>
              <td className="p-3 font-semibold">Standard Chartered Bank Operating A/C</td>
              <td className="p-3 text-right font-mono font-bold">8,200,000.00</td>
              <td className="p-3 text-right font-mono text-slate-400">0.00</td>
            </tr>
            <tr>
              <td className="p-3 font-mono">2010</td>
              <td className="p-3 font-semibold">Trade Accounts Payable (Vendors)</td>
              <td className="p-3 text-right font-mono text-slate-400">0.00</td>
              <td className="p-3 text-right font-mono font-bold">3,950,000.00</td>
            </tr>
            <tr>
              <td className="p-3 font-mono">4010</td>
              <td className="p-3 font-semibold">Commercial Domestic Sales</td>
              <td className="p-3 text-right font-mono text-slate-400">0.00</td>
              <td className="p-3 text-right font-mono font-bold">4,700,000.00</td>
            </tr>
          </tbody>
          <tfoot className="bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
            <tr>
              <td colSpan={2} className="p-3 uppercase">Total Balanced Turnover</td>
              <td className="p-3 text-right font-mono text-emerald-600">৳ 8,650,000.00</td>
              <td className="p-3 text-right font-mono text-emerald-600">৳ 8,650,000.00</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

