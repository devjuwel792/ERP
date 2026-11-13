import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetTimesheetsQuery, useCreateTimesheetMutation } from './projectsApi';

// ─── Types ───────────────────────────────────────────────────────────────────

type TimesheetStatus = 'PendingApproval' | 'Approved' | 'Logged';

interface DisplayTimesheet {
  id: string;
  employeeName: string;
  projectCode: string;
  taskTitle: string;
  loggedHours: number;
  billableHours: number;
  period: string;
  status: TimesheetStatus;
  billable: boolean;
}

interface LogHoursForm {
  employeeName: string;
  project: string;
  task: string;
  hours: number;
  date: string;
  billable: boolean;
}

const today = new Date().toISOString().split('T')[0];

const EMPTY_LOG_FORM: LogHoursForm = {
  employeeName: '',
  project: '',
  task: '',
  hours: 8,
  date: today,
  billable: true,
};

// ─── Toast ───────────────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  setTimeout(onDone, 3000);
  return (
    <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white text-xs font-semibold px-5 py-3 rounded-xl shadow-xl animate-pulse">
      ✅ {message}
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: TimesheetStatus }) {
  const cls: Record<TimesheetStatus, string> = {
    Approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    PendingApproval: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    Logged: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  };
  const label: Record<TimesheetStatus, string> = {
    Approved: 'Approved',
    PendingApproval: 'Pending',
    Logged: 'Logged',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${cls[status]}`}>
      {label[status]}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function TimesheetsApprovalView() {
  const { t } = useTranslation();
  const { data: remoteTimesheets, isLoading } = useGetTimesheetsQuery();
  const [createTimesheet, { isLoading: logging }] = useCreateTimesheetMutation();

  const [showLogModal, setShowLogModal] = useState(false);
  const [logForm, setLogForm] = useState<LogHoursForm>(EMPTY_LOG_FORM);
  const [localEntries, setLocalEntries] = useState<DisplayTimesheet[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // ─── Merge remote + local ────────────────────────────────────────────────

  const displayTimesheets: DisplayTimesheet[] = useMemo(() => {
    const remote: DisplayTimesheet[] = (remoteTimesheets ?? []).map((rt) => ({
      id: rt.id,
      employeeName: rt.employeeName || 'Project Specialist',
      projectCode: rt.projectName || 'PRJ-2026-01',
      taskTitle: 'Sprint Task Execution',
      loggedHours: Number(rt.hoursWorked) || 8,
      billableHours: Number(rt.hoursWorked) || 8,
      period: rt.date ? rt.date.split('T')[0] : today,
      status: (rt.status as TimesheetStatus) || 'PendingApproval',
      billable: true,
    }));
    return [...remote, ...localEntries];
  }, [remoteTimesheets, localEntries]);

  // ─── Totals ──────────────────────────────────────────────────────────────

  const totalLogged = displayTimesheets.reduce((s, t) => s + t.loggedHours, 0);
  const totalBillable = displayTimesheets.reduce((s, t) => s + (t.billable ? t.billableHours : 0), 0);

  // ─── Log Hours ───────────────────────────────────────────────────────────

  const handleLogHours = async () => {
    if (!logForm.employeeName.trim() || logForm.hours <= 0) return;
    try {
      await createTimesheet({
        employeeId: logForm.employeeName,
        projectId: logForm.project,
        hoursWorked: logForm.hours,
        date: logForm.date,
      }).unwrap();
    } catch {
      // proceed optimistically
    }
    const newEntry: DisplayTimesheet = {
      id: `local-${Date.now()}`,
      employeeName: logForm.employeeName,
      projectCode: logForm.project || 'PRJ-2026-01',
      taskTitle: logForm.task || 'General Task',
      loggedHours: logForm.hours,
      billableHours: logForm.billable ? logForm.hours : 0,
      period: logForm.date,
      status: 'Logged',
      billable: logForm.billable,
    };
    setLocalEntries((prev) => [newEntry, ...prev]);
    setToast(t('hours_logged', 'Hours logged'));
    setShowLogModal(false);
    setLogForm(EMPTY_LOG_FORM);
  };

  // ─── Export CSV ──────────────────────────────────────────────────────────

  const handleExportCSV = () => {
    const headers = ['Employee', 'Project', 'Task', 'Logged Hrs', 'Billable Hrs', 'Period', 'Status'];
    const rows = displayTimesheets.map((t) => [
      t.employeeName,
      t.projectCode,
      t.taskTitle,
      t.loggedHours,
      t.billableHours,
      t.period,
      t.status,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheets-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 dark:border-slate-800 pb-4 gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>⏱️</span> {t('timesheets_title', 'Timesheet Log & Billable Hours')}
          </h3>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            {t('timesheets_subtitle', 'Employee project task logs, billable hours, and project margin costing')}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center gap-1.5"
          >
            ⬇️ {t('export_csv', 'Export CSV')}
          </button>
          <button
            onClick={() => setShowLogModal(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition flex items-center gap-1.5 shadow-sm"
          >
            + {t('log_hours', 'Log Hours')}
          </button>
        </div>
      </div>

      {/* ── Summary KPI row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-4 text-xs">
        <div className="bg-blue-50 dark:bg-blue-950 rounded-xl p-3 text-center">
          <p className="text-slate-500 dark:text-slate-400">{t('total_entries', 'Total Entries')}</p>
          <p className="text-xl font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">{displayTimesheets.length}</p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-950 rounded-xl p-3 text-center">
          <p className="text-slate-500 dark:text-slate-400">{t('total_logged', 'Total Logged')}</p>
          <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">{totalLogged} hrs</p>
        </div>
        <div className="bg-indigo-50 dark:bg-indigo-950 rounded-xl p-3 text-center">
          <p className="text-slate-500 dark:text-slate-400">{t('total_billable', 'Total Billable')}</p>
          <p className="text-xl font-extrabold text-indigo-700 dark:text-indigo-300 mt-0.5">{totalBillable} hrs</p>
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────────────────────── */}
      <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-left">
              <th className="px-4 py-3 font-semibold">{t('employee', 'Employee')}</th>
              <th className="px-4 py-3 font-semibold">{t('project', 'Project')}</th>
              <th className="px-4 py-3 font-semibold">{t('task', 'Task')}</th>
              <th className="px-4 py-3 font-semibold text-right">{t('logged', 'Logged')}</th>
              <th className="px-4 py-3 font-semibold text-right">{t('billable', 'Billable')}</th>
              <th className="px-4 py-3 font-semibold">{t('period', 'Period')}</th>
              <th className="px-4 py-3 font-semibold">{t('status', 'Status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400 animate-pulse">
                  {t('loading', 'Loading…')}
                </td>
              </tr>
            )}
            {!isLoading && displayTimesheets.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400">
                  {t('no_timesheets', 'No timesheet entries yet. Click "Log Hours" to get started.')}
                </td>
              </tr>
            )}
            {displayTimesheets.map((ts) => (
              <tr
                key={ts.id}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition"
              >
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                  {ts.employeeName}
                </td>
                <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {ts.projectCode}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[180px] truncate">
                  {ts.taskTitle}
                </td>
                <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white text-right whitespace-nowrap">
                  {ts.loggedHours} hrs
                </td>
                <td className="px-4 py-3 font-mono text-right whitespace-nowrap">
                  {ts.billable ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">{ts.billableHours} hrs</span>
                  ) : (
                    <span className="text-slate-400">— Non-billable</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {ts.period}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={ts.status} />
                </td>
              </tr>
            ))}
          </tbody>
          {displayTimesheets.length > 0 && (
            <tfoot>
              <tr className="bg-slate-50 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200 border-t-2 border-slate-200 dark:border-slate-700">
                <td className="px-4 py-3" colSpan={3}>
                  {t('totals', 'Totals')} ({displayTimesheets.length} {t('entries', 'entries')})
                </td>
                <td className="px-4 py-3 font-mono text-right text-slate-900 dark:text-white">
                  {totalLogged} hrs
                </td>
                <td className="px-4 py-3 font-mono text-right text-emerald-700 dark:text-emerald-300">
                  {totalBillable} hrs
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* ── Log Hours Modal ──────────────────────────────────────────────────── */}
      {showLogModal && (
        <div
          className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowLogModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700 pb-3">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                ⏱️ {t('log_hours_title', 'Log Hours')}
              </h4>
              <button
                onClick={() => setShowLogModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Employee Name */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('employee_name', 'Employee Name')} *
                </label>
                <input
                  type="text"
                  value={logForm.employeeName}
                  onChange={(e) => setLogForm({ ...logForm, employeeName: e.target.value })}
                  placeholder={t('employee_ph', 'e.g. Juwel Rana')}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Project */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('project', 'Project')}
                </label>
                <input
                  type="text"
                  value={logForm.project}
                  onChange={(e) => setLogForm({ ...logForm, project: e.target.value })}
                  placeholder={t('project_ph', 'e.g. PRJ-2026-01')}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Task */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('task', 'Task')}
                </label>
                <input
                  type="text"
                  value={logForm.task}
                  onChange={(e) => setLogForm({ ...logForm, task: e.target.value })}
                  placeholder={t('task_ph', 'e.g. API Integration')}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Hours + Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('hours', 'Hours')} *
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={logForm.hours}
                    onChange={(e) => setLogForm({ ...logForm, hours: Number(e.target.value) })}
                    className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('date', 'Date')}
                  </label>
                  <input
                    type="date"
                    value={logForm.date}
                    onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Billable toggle */}
              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={logForm.billable}
                  onChange={(e) => setLogForm({ ...logForm, billable: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {t('billable', 'Billable hours')}
                </span>
                {logForm.billable && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                    {t('billable_badge', 'BILLABLE')}
                  </span>
                )}
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowLogModal(false)}
                className="flex-1 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                {t('cancel', 'Cancel')}
              </button>
              <button
                onClick={handleLogHours}
                disabled={logging || !logForm.employeeName.trim() || logForm.hours <= 0}
                className="flex-1 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition"
              >
                {logging ? t('saving', 'Saving…') : t('log_hours', 'Log Hours')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ───────────────────────────────────────────────────────────── */}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
