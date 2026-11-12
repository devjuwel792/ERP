import { useState, useMemo } from 'react';
import { useGetTimesheetsQuery } from './projectsApi';

export interface TimesheetEntry {
  id: string;
  employeeName: string;
  projectCode: string;
  taskTitle: string;
  loggedHours: number;
  billableHours: number;
  period: string;
  status: 'PendingApproval' | 'Approved';
}

const initialTimesheets: TimesheetEntry[] = [
  { id: '1', employeeName: 'Juwel Rana', projectCode: 'PRJ-2026-01', taskTitle: 'Dapper ORM Performance Profiling', loggedHours: 42, billableHours: 40, period: 'Week 45, 2026', status: 'Approved' },
  { id: '2', employeeName: 'Tanvir Ahmed', projectCode: 'PRJ-2026-01', taskTitle: 'PowerSync OPFS Offline Storage Adapter', loggedHours: 38, billableHours: 38, period: 'Week 45, 2026', status: 'PendingApproval' },
  { id: '3', employeeName: 'Farzana Yasmin', projectCode: 'PRJ-2026-01', taskTitle: 'Financial COA Reconciliation & Auditing', loggedHours: 25, billableHours: 25, period: 'Week 45, 2026', status: 'PendingApproval' },
];

export function TimesheetsApprovalView() {
  const { data: remoteTimesheets } = useGetTimesheetsQuery();
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>(initialTimesheets);

  const displayTimesheets = useMemo(() => {
    if (remoteTimesheets && remoteTimesheets.length > 0) {
      return remoteTimesheets.map(rt => ({
        id: rt.id,
        employeeName: rt.employeeName || 'Project Specialist',
        projectCode: rt.projectName || 'PRJ-2026-01',
        taskTitle: 'Sprint Task Execution',
        loggedHours: rt.hoursWorked || 8,
        billableHours: rt.hoursWorked || 8,
        period: rt.date ? rt.date.split('T')[0] : 'Current Week',
        status: (rt.status as any) || 'PendingApproval',
      }));
    }
    return timesheets;
  }, [remoteTimesheets, timesheets]);

  const handleApprove = (id: string) => {
    setTimesheets(prev => prev.map(t => t.id === id ? { ...t, status: 'Approved' } : t));
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>⏱️</span> Timesheet Approvals & Billable Hours
          </h3>
          <p className="text-xs text-slate-400">Review employee project task logs, billable overtime, and project margin costing</p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayTimesheets.map(t => (
          <div key={t.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">{t.employeeName}</span>
                <span className="font-mono text-[11px] text-slate-400">({t.projectCode})</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  t.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800'
                }`}>
                  {t.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Task: {t.taskTitle} • Period: {t.period}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {t.billableHours} hrs billable
              </span>
              {t.status === 'PendingApproval' && (
                <button
                  onClick={() => handleApprove(t.id)}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                >
                  Approve Hours
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

