import { useState, useMemo } from 'react';
import { useGetPosShiftsQuery } from './posApi';

export interface PosShift {
  id: string;
  shiftCode: string;
  terminalCode: string;
  cashierName: string;
  openedAt: string;
  closedAt: string | null;
  openingFloat: number;
  grossSales: number;
  cashVariance: number;
  status: 'Open' | 'Closed';
}

const initialShifts: PosShift[] = [
  { id: '1', shiftCode: 'SFT-2026-901', terminalCode: 'POS-01 (Gulshan)', cashierName: 'Super Admin', openedAt: 'Today, 09:00 AM', closedAt: null, openingFloat: 5000, grossSales: 164500, cashVariance: 0, status: 'Open' },
  { id: '2', shiftCode: 'SFT-2026-900', terminalCode: 'POS-01 (Gulshan)', cashierName: 'Rahim Ullah', openedAt: 'Yesterday, 09:00 AM', closedAt: 'Yesterday, 09:15 PM', openingFloat: 5000, grossSales: 312000, cashVariance: 0, status: 'Closed' },
];

export function PosShiftsView() {
  const { data: remoteShifts } = useGetPosShiftsQuery();
  const [shifts] = useState<PosShift[]>(initialShifts);

  const displayShifts = useMemo(() => {
    if (remoteShifts && remoteShifts.length > 0) {
      return remoteShifts.map(rs => ({
        id: rs.id,
        shiftCode: `SFT-2026-${rs.id.slice(0, 4)}`,
        terminalCode: 'POS-01 (Gulshan)',
        cashierName: rs.cashierName || 'Branch Cashier',
        openedAt: 'Today, 09:00 AM',
        closedAt: rs.status === 'Closed' ? 'Today, 09:00 PM' : null,
        openingFloat: rs.openingCash || 5000,
        grossSales: rs.totalSales || 0,
        cashVariance: 0,
        status: (rs.status as any) || 'Open',
      }));
    }
    return shifts;
  }, [remoteShifts, shifts]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🧾</span> POS Cashier Shifts & Z-Report Reconciliations
          </h3>
          <p className="text-xs text-slate-400">Cash drawer float verification, end-of-day X/Z reports, and cash drop audit logs</p>
        </div>
        <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Start New Shift
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayShifts.map(s => (
          <div key={s.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{s.shiftCode}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{s.terminalCode}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  s.status === 'Open' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-700'
                }`}>
                  {s.status === 'Open' ? '● Live Open Shift' : 'Closed & Audited'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Cashier: {s.cashierName} • Opened: {s.openedAt} {s.closedAt ? `• Closed: ${s.closedAt}` : ''}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-slate-900 dark:text-white block">
                Sales: ৳ {s.grossSales.toLocaleString()}
              </span>
              <button className="text-[11px] text-blue-600 hover:underline">
                Generate Z-Report →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

