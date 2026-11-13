import { useState, useMemo } from 'react';
import { useGetPosShiftsQuery } from './posApi';
import { Receipt, Plus, X, Download, AlertCircle, Circle, CheckCircle2, TrendingUp, DollarSign } from 'lucide-react';

export interface PosShift {
  id: string;
  shiftCode: string;
  terminalCode: string;
  cashierName: string;
  openedAt: string;
  closedAt: string | null;
  openingFloat: number;
  grossSales: number;
  totalTransactions: number;
  cashSales: number;
  cardSales: number;
  mobileSales: number;
  returns: number;
  cashVariance: number;
  status: 'Open' | 'Closed';
}

const SEED_SHIFTS: PosShift[] = [
  {
    id: 'SH001', shiftCode: 'SFT-2026-1101', terminalCode: 'POS-01 (Gulshan Branch)', cashierName: 'Rashed Kamal',
    openedAt: '2026-11-13 09:00 AM', closedAt: '2026-11-13 09:00 PM',
    openingFloat: 10000, grossSales: 285400, totalTransactions: 47, cashSales: 180000, cardSales: 75400, mobileSales: 30000,
    returns: 5000, cashVariance: -200, status: 'Closed',
  },
  {
    id: 'SH002', shiftCode: 'SFT-2026-1102', terminalCode: 'POS-02 (Dhanmondi Branch)', cashierName: 'Sharmin Akter',
    openedAt: '2026-11-13 09:00 AM', closedAt: null,
    openingFloat: 5000, grossSales: 142800, totalTransactions: 23, cashSales: 100000, cardSales: 32800, mobileSales: 10000,
    returns: 0, cashVariance: 50, status: 'Open',
  },
  {
    id: 'SH003', shiftCode: 'SFT-2026-1100', terminalCode: 'POS-01 (Gulshan Branch)', cashierName: 'Rashed Kamal',
    openedAt: '2026-11-12 09:00 AM', closedAt: '2026-11-12 09:00 PM',
    openingFloat: 10000, grossSales: 198500, totalTransactions: 32, cashSales: 120000, cardSales: 58500, mobileSales: 20000,
    returns: 2500, cashVariance: 100, status: 'Closed',
  },
  {
    id: 'SH004', shiftCode: 'SFT-2026-1099', terminalCode: 'POS-03 (Chittagong)', cashierName: 'Milon Kumar',
    openedAt: '2026-11-12 10:00 AM', closedAt: '2026-11-12 08:00 PM',
    openingFloat: 8000, grossSales: 324000, totalTransactions: 55, cashSales: 200000, cardSales: 94000, mobileSales: 30000,
    returns: 8000, cashVariance: -500, status: 'Closed',
  },
];

interface StartShiftForm {
  terminalCode: string;
  cashierName: string;
  openingFloat: string;
}

export function PosShiftsView() {
  const { data: remoteShifts } = useGetPosShiftsQuery();
  const [localShifts, setLocalShifts] = useState<PosShift[]>(SEED_SHIFTS);
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [showZReport, setShowZReport] = useState<PosShift | null>(null);
  const [form, setForm] = useState<StartShiftForm>({ terminalCode: 'POS-01 (Gulshan Branch)', cashierName: '', openingFloat: '5000' });

  const displayShifts = useMemo(() => {
    const remapped: PosShift[] = (remoteShifts || []).map(rs => ({
      id: rs.id,
      shiftCode: `SFT-2026-${rs.id.slice(0, 4)}`,
      terminalCode: 'POS-01 (Gulshan)',
      cashierName: rs.cashierName || 'Branch Cashier',
      openedAt: 'Today, 09:00 AM',
      closedAt: rs.status === 'Closed' ? 'Today, 09:00 PM' : null,
      openingFloat: Number(rs.openingCash) || 5000,
      grossSales: Number(rs.totalSales) || 0,
      totalTransactions: 0,
      cashSales: 0,
      cardSales: 0,
      mobileSales: 0,
      returns: 0,
      cashVariance: 0,
      status: (rs.status as PosShift['status']) || 'Open',
    }));
    const merged = remapped.length > 0 ? remapped : localShifts;
    if (filterStatus === 'All') return merged;
    return merged.filter(s => s.status === filterStatus);
  }, [remoteShifts, localShifts, filterStatus]);

  const handleCloseShift = (id: string) => {
    setLocalShifts(prev => prev.map(s =>
      s.id === id ? { ...s, status: 'Closed' as const, closedAt: new Date().toLocaleString() } : s
    ));
  };

  const handleStartShift = () => {
    if (!form.cashierName) return;
    const newShift: PosShift = {
      id: `SH${Date.now()}`,
      shiftCode: `SFT-2026-${String(localShifts.length + 1103).padStart(4, '0')}`,
      terminalCode: form.terminalCode,
      cashierName: form.cashierName,
      openedAt: new Date().toLocaleString(),
      closedAt: null,
      openingFloat: Number(form.openingFloat) || 5000,
      grossSales: 0,
      totalTransactions: 0,
      cashSales: 0,
      cardSales: 0,
      mobileSales: 0,
      returns: 0,
      cashVariance: 0,
      status: 'Open',
    };
    setLocalShifts(prev => [newShift, ...prev]);
    setForm({ terminalCode: 'POS-01 (Gulshan Branch)', cashierName: '', openingFloat: '5000' });
    setShowModal(false);
  };

  const totalSales = displayShifts.reduce((s, sh) => s + sh.grossSales, 0);
  const totalTxns = displayShifts.reduce((s, sh) => s + sh.totalTransactions, 0);
  const openShifts = displayShifts.filter(s => s.status === 'Open').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-6 h-6 text-emerald-500" />
            POS Shifts & Z-Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Cashier shift management, X/Z end-of-day reconciliation, and cash audit logs
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Start New Shift
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Shifts', value: displayShifts.length, icon: <Receipt className="w-5 h-5 text-blue-500" />, color: 'text-slate-900 dark:text-white' },
          { label: 'Open Shifts', value: openShifts, icon: <Circle className="w-5 h-5 text-emerald-500" />, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Total Transactions', value: totalTxns, icon: <TrendingUp className="w-5 h-5 text-purple-500" />, color: 'text-purple-600 dark:text-purple-400' },
          { label: 'Gross Sales', value: `৳${(totalSales / 1000).toFixed(0)}K`, icon: <DollarSign className="w-5 h-5 text-orange-500" />, color: 'text-orange-600 dark:text-orange-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">{card.icon}</div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{card.label}</div>
              <div className={`text-xl font-extrabold ${card.color}`}>{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['All', 'Open', 'Closed'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filterStatus === s
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Shifts Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">Shift Code</th>
                <th className="px-4 py-3 text-left font-semibold">Terminal</th>
                <th className="px-4 py-3 text-left font-semibold">Cashier</th>
                <th className="px-4 py-3 text-left font-semibold">Opened</th>
                <th className="px-4 py-3 text-left font-semibold">Closed</th>
                <th className="px-4 py-3 text-right font-semibold">Gross Sales (৳)</th>
                <th className="px-4 py-3 text-right font-semibold">Txns</th>
                <th className="px-4 py-3 text-right font-semibold">Variance (৳)</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayShifts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No shifts found
                  </td>
                </tr>
              ) : displayShifts.map(s => (
                <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{s.shiftCode}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{s.terminalCode}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{s.cashierName}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.openedAt}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.closedAt || '—'}</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">{s.grossSales.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">{s.totalTransactions}</td>
                  <td className={`px-4 py-3 text-right font-bold ${s.cashVariance < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {s.cashVariance >= 0 ? '+' : ''}{s.cashVariance.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      s.status === 'Open'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {s.status === 'Open' ? <Circle className="w-2.5 h-2.5" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
                      {s.status === 'Open' ? '● Live' : 'Closed'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setShowZReport(s)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> Z-Report
                      </button>
                      {s.status === 'Open' && (
                        <button
                          onClick={() => handleCloseShift(s.id)}
                          className="flex items-center gap-1 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                        >
                          Close Shift
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Z-Report Modal */}
      {showZReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Z-Report</h2>
              <button onClick={() => setShowZReport(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="font-mono text-xs space-y-1 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 bg-slate-50 dark:bg-slate-800">
              <div className="text-center font-bold text-sm mb-2">VELZON ERP — Z-REPORT</div>
              <div className="text-center text-slate-500">{showZReport.terminalCode}</div>
              <div className="border-t border-dashed border-slate-300 dark:border-slate-600 my-2" />
              <div className="flex justify-between"><span>Shift:</span><span>{showZReport.shiftCode}</span></div>
              <div className="flex justify-between"><span>Cashier:</span><span>{showZReport.cashierName}</span></div>
              <div className="flex justify-between"><span>Opened:</span><span>{showZReport.openedAt}</span></div>
              <div className="flex justify-between"><span>Closed:</span><span>{showZReport.closedAt || 'Still Open'}</span></div>
              <div className="border-t border-dashed border-slate-300 dark:border-slate-600 my-2" />
              <div className="flex justify-between"><span>Opening Float:</span><span>৳{showZReport.openingFloat.toLocaleString()}</span></div>
              <div className="flex justify-between font-bold"><span>Gross Sales:</span><span>৳{showZReport.grossSales.toLocaleString()}</span></div>
              <div className="flex justify-between text-rose-600"><span>Returns:</span><span>-৳{showZReport.returns.toLocaleString()}</span></div>
              <div className="flex justify-between font-bold border-t border-dashed border-slate-300 dark:border-slate-600 mt-2 pt-2">
                <span>Net Sales:</span>
                <span>৳{(showZReport.grossSales - showZReport.returns).toLocaleString()}</span>
              </div>
              <div className="border-t border-dashed border-slate-300 dark:border-slate-600 my-2" />
              <div className="flex justify-between"><span>Cash Sales:</span><span>৳{showZReport.cashSales.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Card Sales:</span><span>৳{showZReport.cardSales.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Mobile MFS:</span><span>৳{showZReport.mobileSales.toLocaleString()}</span></div>
              <div className={`flex justify-between font-bold ${showZReport.cashVariance < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                <span>Cash Variance:</span>
                <span>{showZReport.cashVariance >= 0 ? '+' : ''}৳{showZReport.cashVariance.toLocaleString()}</span>
              </div>
              <div className="border-t border-dashed border-slate-300 dark:border-slate-600 my-2" />
              <div className="flex justify-between"><span>Transactions:</span><span>{showZReport.totalTransactions}</span></div>
              <div className="text-center text-slate-400 mt-2">— End of Z-Report —</div>
            </div>
            <button
              onClick={() => window.print()}
              className="w-full mt-4 px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-sm font-bold transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Print / Export Report
            </button>
          </div>
        </div>
      )}

      {/* Start Shift Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-500" /> Start New Shift
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">POS Terminal</label>
                <select
                  value={form.terminalCode}
                  onChange={e => setForm(p => ({ ...p, terminalCode: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
                >
                  {['POS-01 (Gulshan Branch)', 'POS-02 (Dhanmondi Branch)', 'POS-03 (Chittagong)', 'POS-04 (Sylhet)'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Cashier Name *</label>
                <input
                  value={form.cashierName}
                  onChange={e => setForm(p => ({ ...p, cashierName: e.target.value }))}
                  placeholder="Enter cashier name..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Opening Float Amount (৳)</label>
                <input
                  type="number"
                  value={form.openingFloat}
                  onChange={e => setForm(p => ({ ...p, openingFloat: e.target.value }))}
                  placeholder="5000"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleStartShift}
                className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
              >
                Open Shift
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
