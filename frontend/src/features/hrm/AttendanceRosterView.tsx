import { useState, useMemo } from 'react';
import { useGetShiftsQuery } from './hrmApi';

export interface ShiftRosterItem {
  id: string;
  department: string;
  shiftName: string;
  timings: string;
  assignedStaffCount: number;
  gracePeriod: string;
}

const initialShifts: ShiftRosterItem[] = [
  { id: '1', department: 'Engineering & IT', shiftName: 'General Corporate Shift', timings: '09:00 AM - 06:00 PM', assignedStaffCount: 18, gracePeriod: '15 mins' },
  { id: '2', department: 'Manufacturing Plant', shiftName: 'Factory Day Shift (Line 1 & 2)', timings: '08:00 AM - 04:30 PM', assignedStaffCount: 30, gracePeriod: '10 mins' },
  { id: '3', department: 'Manufacturing Plant', shiftName: 'Factory Night Shift (Line 1)', timings: '08:00 PM - 04:30 AM', assignedStaffCount: 15, gracePeriod: '10 mins' },
];

export function AttendanceRosterView() {
  const { data: remoteShifts } = useGetShiftsQuery();
  const [shifts] = useState<ShiftRosterItem[]>(initialShifts);

  const displayShifts = useMemo(() => {
    if (remoteShifts && remoteShifts.length > 0) {
      return remoteShifts.map(rs => ({
        id: rs.id,
        department: 'Operations & Engineering',
        shiftName: rs.name,
        timings: `${rs.startTime} - ${rs.endTime}`,
        assignedStaffCount: 20,
        gracePeriod: `${rs.graceMinutes || 15} mins`,
      }));
    }
    return shifts;
  }, [remoteShifts, shifts]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>⏰</span> Work Shifts & Weekly Roster Planning
          </h3>
          <p className="text-xs text-slate-400">Rotational shift allocation, grace times, overtime rules, and mobile GPS geofence zones</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Create Shift Roster
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {displayShifts.map(s => (
          <div key={s.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
            <div className="font-bold text-slate-900 dark:text-white">{s.shiftName}</div>
            <div className="text-[11px] text-slate-500">{s.department}</div>
            <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              🕐 {s.timings}
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px]">
              <span className="text-slate-400">Grace: {s.gracePeriod}</span>
              <span className="font-bold text-slate-700 dark:text-slate-300">{s.assignedStaffCount} Staff</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

