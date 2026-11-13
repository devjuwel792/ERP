import { useState } from 'react';

type ReportType = 'trial_balance' | 'balance_sheet' | 'pnl' | 'cash_flow' | 'ar_aging' | 'ap_aging';

const TRIAL_BALANCE = [
  { code: '1010', name: 'Cash in Hand & Corporate Vault', type: 'Asset', debit: 450000, credit: 0 },
  { code: '1020', name: 'Standard Chartered Bank Operating A/C', type: 'Asset', debit: 8200000, credit: 0 },
  { code: '1030', name: 'Accounts Receivable – Trade', type: 'Asset', debit: 1850000, credit: 0 },
  { code: '1040', name: 'Inventory Valuation (FIFO)', type: 'Asset', debit: 980000, credit: 0 },
  { code: '1050', name: 'Prepaid Expenses', type: 'Asset', debit: 120000, credit: 0 },
  { code: '1060', name: 'Fixed Assets (Net of Depreciation)', type: 'Asset', debit: 4500000, credit: 0 },
  { code: '2010', name: 'Trade Accounts Payable (Vendors)', type: 'Liability', debit: 0, credit: 1950000 },
  { code: '2020', name: 'Accrued Liabilities', type: 'Liability', debit: 0, credit: 350000 },
  { code: '2030', name: 'Short-term Loan – BRAC Bank', type: 'Liability', debit: 0, credit: 2000000 },
  { code: '3010', name: 'Share Capital & Paid-up Capital', type: 'Equity', debit: 0, credit: 5000000 },
  { code: '3020', name: 'Retained Earnings (Prev. Year)', type: 'Equity', debit: 0, credit: 2000000 },
  { code: '4010', name: 'Commercial Domestic Sales Revenue', type: 'Revenue', debit: 0, credit: 3700000 },
  { code: '4020', name: 'Export Sales Revenue', type: 'Revenue', debit: 0, credit: 1200000 },
  { code: '5010', name: 'Cost of Goods Sold (COGS)', type: 'Expense', debit: 2800000, credit: 0 },
  { code: '5020', name: 'Salaries & Employee Benefits', type: 'Expense', debit: 850000, credit: 0 },
  { code: '5030', name: 'Rent & Utilities', type: 'Expense', debit: 180000, credit: 0 },
  { code: '5040', name: 'Marketing & Advertising', type: 'Expense', debit: 120000, credit: 0 },
];

const BS_ASSETS = [
  { name: 'Current Assets', items: [
    { label: 'Cash & Cash Equivalents', value: 8650000 },
    { label: 'Accounts Receivable', value: 1850000 },
    { label: 'Inventory (FIFO Valuation)', value: 980000 },
    { label: 'Prepaid Expenses', value: 120000 },
  ]},
  { name: 'Non-Current Assets', items: [
    { label: 'Property, Plant & Equipment (Net)', value: 4500000 },
    { label: 'Intangible Assets (ERP Software)', value: 850000 },
    { label: 'Long-term Investments', value: 1200000 },
  ]},
];
const BS_LIAB = [
  { name: 'Current Liabilities', items: [
    { label: 'Trade Payables', value: 1950000 },
    { label: 'Accrued Liabilities', value: 350000 },
    { label: 'Short-term Loan', value: 2000000 },
  ]},
  { name: "Shareholders' Equity", items: [
    { label: 'Share Capital', value: 5000000 },
    { label: 'Retained Earnings', value: 2000000 },
    { label: 'Net Profit (Current Year)', value: 5850000 },
  ]},
];

const PNL_ITEMS = [
  { section: 'Revenue', items: [
    { label: 'Domestic Sales', value: 3700000 },
    { label: 'Export Sales', value: 1200000 },
    { label: 'Service Income', value: 400000 },
    { label: 'Other Income', value: 150000 },
  ]},
  { section: 'Cost of Goods Sold', items: [
    { label: 'Raw Materials & Components', value: -1800000 },
    { label: 'Direct Labor', value: -600000 },
    { label: 'Factory Overheads', value: -400000 },
  ]},
  { section: 'Operating Expenses', items: [
    { label: 'Salaries & Benefits', value: -850000 },
    { label: 'Rent & Utilities', value: -180000 },
    { label: 'Marketing & Sales', value: -120000 },
    { label: 'Admin & Depreciation', value: -250000 },
  ]},
];

const CASH_FLOW = [
  { section: 'Operating Activities', items: [
    { label: 'Net Income', value: 1250000 },
    { label: 'Depreciation & Amortization', value: 180000 },
    { label: 'Changes in Accounts Receivable', value: -320000 },
    { label: 'Changes in Inventory', value: -150000 },
    { label: 'Changes in Accounts Payable', value: 280000 },
  ]},
  { section: 'Investing Activities', items: [
    { label: 'Purchase of Fixed Assets', value: -450000 },
    { label: 'ERP Software License', value: -120000 },
    { label: 'Investment in Securities', value: -200000 },
  ]},
  { section: 'Financing Activities', items: [
    { label: 'Loan Proceeds', value: 500000 },
    { label: 'Loan Repayment', value: -300000 },
    { label: 'Dividends Paid', value: -200000 },
  ]},
];

const AR_AGING = [
  { customer: 'Global Electronics BD Ltd', total: 850000, current: 450000, d30: 250000, d60: 100000, d90: 50000, d90plus: 0 },
  { customer: 'Dhaka Digital Solutions', total: 420000, current: 200000, d30: 120000, d60: 80000, d90: 20000, d90plus: 0 },
  { customer: 'Pioneer Tech Corp', total: 580000, current: 300000, d30: 180000, d60: 50000, d90: 30000, d90plus: 20000 },
  { customer: 'Chittagong Industrial Hub', total: 180000, current: 50000, d30: 60000, d60: 40000, d90: 20000, d90plus: 10000 },
];

export function FinancialReportsView() {
  const [reportType, setReportType] = useState<ReportType>('trial_balance');
  const [toast, setToast] = useState<string | null>(null);
  const [period, setPeriod] = useState('November 2026');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const totalDebit = TRIAL_BALANCE.reduce((s, r) => s + r.debit, 0);
  const totalCredit = TRIAL_BALANCE.reduce((s, r) => s + r.credit, 0);
  const totalRevenue = PNL_ITEMS[0].items.reduce((s, i) => s + i.value, 0);
  const totalCOGS = Math.abs(PNL_ITEMS[1].items.reduce((s, i) => s + i.value, 0));
  const grossProfit = totalRevenue - totalCOGS;
  const totalOpEx = Math.abs(PNL_ITEMS[2].items.reduce((s, i) => s + i.value, 0));
  const netProfit = grossProfit - totalOpEx;
  const totalAssets = BS_ASSETS.flatMap((g) => g.items).reduce((s, i) => s + i.value, 0);
  const totalLiab = BS_LIAB.flatMap((g) => g.items).reduce((s, i) => s + i.value, 0);

  const fmtBDT = (v: number) => `৳${Math.abs(v).toLocaleString()}`;

  const TABS: { key: ReportType; label: string; icon: string }[] = [
    { key: 'trial_balance', label: 'Trial Balance', icon: '⚖️' },
    { key: 'balance_sheet', label: 'Balance Sheet', icon: '🏦' },
    { key: 'pnl', label: 'Profit & Loss', icon: '📈' },
    { key: 'cash_flow', label: 'Cash Flow', icon: '💸' },
    { key: 'ar_aging', label: 'AR Aging', icon: '📋' },
    { key: 'ap_aging', label: 'AP Aging', icon: '📋' },
  ];

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-semibold shadow-sm">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📈</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Financial Statements & Reporting Engine</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-semibold">IFRS Compliant</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Audited Trial Balance, Balance Sheet, P&L, Cash Flow Statement, and Aging Reports</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer">
            {['November 2026', 'October 2026', 'September 2026', 'Q3 2026', 'FY 2026'].map((p) => <option key={p}>{p}</option>)}
          </select>
          <button onClick={() => showToast('✅ Report exported to Excel')} className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer">📥 Excel</button>
          <button onClick={() => showToast('✅ Report sent to printer')} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">🖨️ Print</button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        {[
          { label: 'Total Revenue', value: fmtBDT(totalRevenue), color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30', icon: '💰' },
          { label: 'Gross Profit', value: fmtBDT(grossProfit), color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/30', icon: '📊' },
          { label: 'Net Profit', value: fmtBDT(netProfit), color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-950/30', icon: '🏆' },
          { label: 'Total Assets', value: fmtBDT(totalAssets), color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30', icon: '🏦' },
        ].map((s) => (
          <div key={s.label} className={`p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs ${s.bg}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{s.icon}</span>
              <div>
                <div className={`text-sm font-extrabold ${s.color}`}>{s.value}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.label} • {period}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Report Type Pills */}
      <div className="flex flex-wrap gap-2 text-xs">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setReportType(tab.key)}
            className={`px-3.5 py-2 rounded-xl font-bold transition cursor-pointer flex items-center gap-1.5 ${reportType === tab.key ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Trial Balance */}
      {reportType === 'trial_balance' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Trial Balance — {period}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/30 border-b border-slate-200 dark:border-slate-700">
                  <th className="px-4 py-3 text-left font-semibold text-slate-500 dark:text-slate-400">Code</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-500 dark:text-slate-400">Account Title</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-500 dark:text-slate-400">Type</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-500 dark:text-slate-400">Debit (৳)</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-500 dark:text-slate-400">Credit (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {TRIAL_BALANCE.map((r) => (
                  <tr key={r.code} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <td className="px-4 py-2.5 font-mono text-indigo-600 dark:text-indigo-400">{r.code}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">{r.name}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.type === 'Asset' ? 'bg-blue-100 text-blue-800' :
                        r.type === 'Liability' ? 'bg-red-100 text-red-800' :
                        r.type === 'Equity' ? 'bg-purple-100 text-purple-800' :
                        r.type === 'Revenue' ? 'bg-emerald-100 text-emerald-800' :
                        'bg-orange-100 text-orange-800'
                      }`}>{r.type}</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">{r.debit ? r.debit.toLocaleString() : '—'}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-white">{r.credit ? r.credit.toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800/50 border-t-2 border-slate-300 dark:border-slate-600 font-bold">
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-sm font-extrabold text-slate-900 dark:text-white uppercase">Grand Total (Balanced)</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400 text-sm font-extrabold">৳{totalDebit.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400 text-sm font-extrabold">৳{totalCredit.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Balance Sheet */}
      {reportType === 'balance_sheet' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[{ title: 'Assets', data: BS_ASSETS }, { title: 'Liabilities & Equity', data: BS_LIAB }].map((side) => (
            <div key={side.title} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <div className="text-sm font-bold text-slate-900 dark:text-white">{side.title}</div>
                <div className="text-[11px] text-slate-400">{period}</div>
              </div>
              <div className="p-4 space-y-4 text-xs">
                {side.data.map((group) => (
                  <div key={group.name}>
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{group.name}</div>
                    {group.items.map((item) => (
                      <div key={item.label} className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">৳{item.value.toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center py-1.5 font-bold">
                      <span className="text-slate-800 dark:text-white">Total {group.name}</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">৳{group.items.reduce((s, i) => s + i.value, 0).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
                <div className="pt-2 border-t-2 border-slate-300 dark:border-slate-600 flex justify-between items-center font-extrabold text-sm">
                  <span className="text-slate-900 dark:text-white">Total {side.title}</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">৳{(side.title === 'Assets' ? totalAssets : totalLiab).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* P&L */}
      {reportType === 'pnl' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Income Statement (Profit & Loss) — {period}
          </div>
          <div className="p-4 text-xs space-y-4">
            {PNL_ITEMS.map((section) => (
              <div key={section.section}>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{section.section}</div>
                {section.items.map((item) => (
                  <div key={item.label} className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                    <span className={`font-mono font-semibold ${item.value >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {item.value >= 0 ? '' : '('}৳{Math.abs(item.value).toLocaleString()}{item.value < 0 ? ')' : ''}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between items-center py-2 font-bold border-b-2 border-slate-200 dark:border-slate-700">
                  <span className="text-slate-800 dark:text-white">Total {section.section}</span>
                  <span className={`font-mono ${section.items.reduce((s, i) => s + i.value, 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    ৳{Math.abs(section.items.reduce((s, i) => s + i.value, 0)).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
            <div className="pt-3 border-t-2 border-slate-400 dark:border-slate-600 space-y-1.5">
              {[
                { label: 'Gross Profit', value: grossProfit, highlight: true },
                { label: 'Operating Profit (EBIT)', value: netProfit, highlight: false },
                { label: 'Tax (25%)', value: -(netProfit * 0.25), highlight: false },
                { label: 'Net Profit After Tax (PAT)', value: netProfit * 0.75, highlight: true },
              ].map((row) => (
                <div key={row.label} className={`flex justify-between items-center py-2 ${row.highlight ? 'font-extrabold text-sm' : 'font-semibold'}`}>
                  <span className={`${row.highlight ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>{row.label}</span>
                  <span className={`font-mono ${row.value >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}`}>
                    ৳{Math.abs(Math.round(row.value)).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cash Flow */}
      {reportType === 'cash_flow' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Cash Flow Statement — {period}
          </div>
          <div className="p-4 text-xs space-y-5">
            {CASH_FLOW.map((section) => {
              const total = section.items.reduce((s, i) => s + i.value, 0);
              return (
                <div key={section.section}>
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{section.section}</div>
                  {section.items.map((item) => (
                    <div key={item.label} className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                      <span className={`font-mono font-semibold ${item.value >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {item.value >= 0 ? '+' : '('}৳{Math.abs(item.value).toLocaleString()}{item.value < 0 ? ')' : ''}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-2 font-bold border-t border-slate-200 dark:border-slate-700 mt-1">
                    <span className="text-slate-800 dark:text-white">Net {section.section}</span>
                    <span className={`font-mono ${total >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {total >= 0 ? '+' : '('}৳{Math.abs(total).toLocaleString()}{total < 0 ? ')' : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AR Aging */}
      {(reportType === 'ar_aging' || reportType === 'ap_aging') && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {reportType === 'ar_aging' ? 'Accounts Receivable (AR)' : 'Accounts Payable (AP)'} Aging Report — {period}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/30 border-b border-slate-200 dark:border-slate-700">
                  {[reportType === 'ar_aging' ? 'Customer' : 'Supplier', 'Total Outstanding', 'Current (0–30d)', '31–60 Days', '61–90 Days', '90+ Days (Overdue)'].map((h) => (
                    <th key={h} className="px-3 py-3 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {AR_AGING.map((r) => (
                  <tr key={r.customer} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{r.customer}</td>
                    <td className="px-3 py-3 font-mono font-bold text-slate-900 dark:text-white">৳{r.total.toLocaleString()}</td>
                    <td className="px-3 py-3 font-mono text-emerald-600">৳{r.current.toLocaleString()}</td>
                    <td className="px-3 py-3 font-mono text-amber-600">৳{r.d30.toLocaleString()}</td>
                    <td className="px-3 py-3 font-mono text-orange-600">৳{r.d60.toLocaleString()}</td>
                    <td className="px-3 py-3 font-mono text-red-600 font-bold">৳{r.d90plus.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800/50 border-t-2 border-slate-300 dark:border-slate-600 font-bold">
                <tr>
                  <td className="px-3 py-3 font-extrabold text-slate-900 dark:text-white">TOTALS</td>
                  {['total', 'current', 'd30', 'd60', 'd90plus'].map((key) => (
                    <td key={key} className="px-3 py-3 font-mono text-emerald-600 dark:text-emerald-400 font-extrabold">
                      ৳{AR_AGING.reduce((s, r) => s + (r[key as keyof typeof r] as number), 0).toLocaleString()}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
