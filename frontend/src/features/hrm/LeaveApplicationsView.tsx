import { useState, useMemo } from 'react';
import { useGetLeavesQuery } from './hrmApi';

export interface LeaveRequest {
  id: string;
  employeeName: string;
  leaveType: 'Casual' | 'Sick' | 'Annual' | 'Maternity';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

const initialLeaves: LeaveRequest[] = [
  { id: '1', employeeName: 'Farzana Yasmin', leaveType: 'Casual', startDate: '2026-11-18', endDate: '2026-11-19', days: 2, reason: 'Family medical commitment', status: 'Pending' },
  { id: '2', employeeName: 'Rashedul Karim', leaveType: 'Annual', startDate: '2026-11-05', endDate: '2026-11-12', days: 7, reason: 'Annual scheduled leave', status: 'Approved' },
];

export function LeaveApplicationsView() {
  const { data: remoteLeaves } = useGetLeavesQuery();
  const [leaves, setLeaves] = useState<LeaveRequest[]>(initialLeaves);

  const displayLeaves = useMemo(() => {
    if (remoteLeaves && remoteLeaves.length > 0) {
      return remoteLeaves.map(rl => ({
        id: rl.id,
        employeeName: rl.employeeName || 'Staff Member',
        leaveType: (rl.leaveType as any) || 'Casual',
        startDate: rl.startDate ? rl.startDate.split('T')[0] : '2026-11-18',
        endDate: rl.endDate ? rl.endDate.split('T')[0] : '2026-11-19',
        days: 2,
        reason: rl.reason || 'Personal leave request',
        status: (rl.status as any) || 'Approved',
      }));
    }
    return leaves;
  }, [remoteLeaves, leaves]);

  const handleAction = (id: string, status: 'Approved' | 'Rejected') => {
    setLeaves(prev => prev.map(l => l.id === id ? { ...l, status } : l));
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🏖️</span> Employee Leave Applications & Holiday Rosters
          </h3>
          <p className="text-xs text-slate-400">Review casual/sick leaves, leave balances, and supervisor authorizations</p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayLeaves.map(l => (
          <div key={l.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">{l.employeeName}</span>
                <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  {l.leaveType} Leave ({l.days} Days)
                </span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  l.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  l.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {l.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Period: {l.startDate} to {l.endDate} • Reason: {l.reason}
              </div>
            </div>
            {l.status === 'Pending' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAction(l.id, 'Approved')}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleAction(l.id, 'Rejected')}
                  className="px-3 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg font-semibold"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

