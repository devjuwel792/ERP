import { useState } from 'react';

export interface AccountNode {
  code: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  balance: number;
  level: number;
  children?: AccountNode[];
}

const initialCOA: AccountNode[] = [
  {
    code: '1000',
    name: 'CURRENT ASSETS',
    type: 'Asset',
    balance: 14250000,
    level: 1,
    children: [
      { code: '1010', name: 'Cash in Hand (Corporate Vault)', type: 'Asset', balance: 450000, level: 2 },
      { code: '1020', name: 'Standard Chartered Bank - Operational A/C', type: 'Asset', balance: 8200000, level: 2 },
      { code: '1030', name: 'Eastern Bank Ltd - Export Collection A/C', type: 'Asset', balance: 5600000, level: 2 },
    ]
  },
  {
    code: '2000',
    name: 'CURRENT LIABILITIES',
    type: 'Liability',
    balance: 4850000,
    level: 1,
    children: [
      { code: '2010', name: 'Trade Accounts Payable (Vendors)', type: 'Liability', balance: 3950000, level: 2 },
      { code: '2020', name: 'Withholding Tax & VAT Payable (TDS)', type: 'Liability', balance: 900000, level: 2 },
    ]
  },
  {
    code: '4000',
    name: 'OPERATING REVENUES',
    type: 'Revenue',
    balance: 28400000,
    level: 1,
    children: [
      { code: '4010', name: 'Commercial Sales - Domestic', type: 'Revenue', balance: 21200000, level: 2 },
      { code: '4020', name: 'Direct Institutional Export Revenue', type: 'Revenue', balance: 7200000, level: 2 },
    ]
  },
];

export function ChartOfAccountsView() {
  const [coaData] = useState<AccountNode[]>(initialCOA);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📒</span> Chart of Accounts (COA) Architecture
          </h3>
          <p className="text-xs text-slate-400">Double-entry General Ledger account classifications and hierarchies</p>
        </div>
        <button
          onClick={() => alert('New ledger account creation dialog')}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition cursor-pointer"
        >
          ＋ New Ledger Account
        </button>
      </div>

      <div className="space-y-4 text-xs">
        {coaData.map((node) => (
          <div key={node.code} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 font-bold flex justify-between items-center text-slate-900 dark:text-white">
              <span className="flex items-center gap-2">
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{node.code}</span>
                <span>{node.name}</span>
                <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {node.type}
                </span>
              </span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                ৳ {node.balance.toLocaleString()}
              </span>
            </div>

            {node.children && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                {node.children.map((child) => (
                  <div key={child.code} className="py-2.5 px-6 flex justify-between items-center hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span className="font-mono text-slate-400">{child.code}</span>
                      <span>{child.name}</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      ৳ {child.balance.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
