import { useState, useMemo } from 'react';
import { useGetLeavesQuery } from './hrmApi';
import { Calendar, Plus, X, Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

export interface LeaveRequest {
  id: string;
  employeeName: string;
  leaveType: 'Casual' | 'Sick' | 'Annual' | 'Maternity' | 'Paternity' | 'Unpaid';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

const BALANCE_CARDS = [
  { type: 'Annual', total: 20, used: 7, color: 'blue' },
  { type: 'Casual', total: 10, used: 3, color: 'emerald' },
  { type: 'Sick', total: 14, used: 2, color: 'rose' },
  { type: 'Maternity', total: 90, used: 0, color: 'purple' },
];

const SEED_LEAVES: LeaveRequest[] = [
  { id: 'L001', employeeName: 'Alice Johnson', leaveType: 'Annual', startDate: '2026-12-01', endDate: '2026-12-05', days: 5, reason: 'Family vacation trip', status: 'Approved' },
  { id: 'L002', employeeName: 'Bob Smith', leaveType: 'Sick', startDate: '2026-11-20', endDate: '2026-11-21', days: 2, reason: 'Flu / medical appointment', status: 'Approved' },
  { id: 'L003', employeeName: 'Carol White', leaveType: 'Casual', startDate: '2026-11-25', endDate: '2026-11-25', days: 1, reason: 'Personal errands', status: 'Pending' },
  { id: 'L004', employeeName: 'David Brown', leaveType: 'Annual', startDate: '2026-12-15', endDate: '2026-12-20', days: 6, reason: 'Year-end holiday break', status: 'Pending' },
  { id: 'L005', employeeName: 'Eve Davis', leaveType: 'Maternity', startDate: '2027-01-10', endDate: '2027-04-10', days: 90, reason: 'Maternity leave', status: 'Approved' },
  { id: 'L006', employeeName: 'Frank Lee', leaveType: 'Unpaid', startDate: '2026-11-28', endDate: '2026-11-29', days: 2, reason: 'Personal commitment', status: 'Rejected' },
];

const LEAVE_TYPES: LeaveRequest['leaveType'][] = ['Casual', 'Sick', 'Annual', 'Maternity', 'Paternity', 'Unpaid'];

interface ApplyLeaveForm {
  employeeName: string;
  leaveType: LeaveRequest['leaveType'];
  startDate: string;
  endDate: string;
  reason: string;
}

export function LeaveApplicationsView() {
  const { data: remoteLeaves } = useGetLeavesQuery();
  const [localLeaves, setLocalLeaves] = useState<LeaveRequest[]>(SEED_LEAVES);
  const [filterStatus, setFilterStatus] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ApplyLeaveForm>({
    employeeName: '',
    leaveType: 'Annual',
    startDate: '',
    endDate: '',
    reason: '',
  });

  const displayLeaves = useMemo(() => {
    const remapped: LeaveRequest[] = (remoteLeaves || []).map(rl => ({
      id: rl.id,
      employeeName: rl.employeeName || 'Staff Member',
      leaveType: (rl.leaveType as LeaveRequest['leaveType']) || 'Casual',
      startDate: rl.startDate ? rl.startDate.split('T')[0] : '2026-11-18',
      endDate: rl.endDate ? rl.endDate.split('T')[0] : '2026-11-19',
      days: 2,
      reason: rl.reason || 'Personal leave request',
      status: (rl.status as LeaveRequest['status']) || 'Approved',
    }));
    const merged = remapped.length > 0 ? remapped : localLeaves;
    if (filterStatus === 'All') return merged;
    return merged.filter(l => l.status === filterStatus);
  }, [remoteLeaves, localLeaves, filterStatus]);

  const handleApply = () => {
    if (!form.employeeName || !form.startDate || !form.endDate || !form.reason) return;
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1);
    const newLeave: LeaveRequest = {
      id: `L${Date.now()}`,
      employeeName: form.employeeName,
      leaveType: form.leaveType,
      startDate: form.startDate,
      endDate: form.endDate,
      days,
      reason: form.reason,
      status: 'Pending',
    };
    setLocalLeaves(prev => [newLeave, ...prev]);
    setForm({ employeeName: '', leaveType: 'Annual', startDate: '', endDate: '', reason: '' });
    setShowModal(false);
  };

  const handleAction = (id: string, status: 'Approved' | 'Rejected') => {
    setLocalLeaves(prev => prev.map(l => l.id === id ? { ...l, status } : l));
  };

  const statusIcon = (s: string) => {
    if (s === 'Approved') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
    if (s === 'Rejected') return <XCircle className="w-3.5 h-3.5 text-rose-500" />;
    return <Clock className="w-3.5 h-3.5 text-amber-500" />;
  };

  const statusBadge = (s: string) => {
    if (s === 'Approved') return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
    if (s === 'Rejected') return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300';
    return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
  };

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-500',
    emerald: 'bg-emerald-500',
    rose: 'bg-rose-500',
    purple: 'bg-purple-500',
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-500" />
            Leave Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Apply for leaves, track balances, and manage holiday approvals
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Apply for Leave
        </button>
      </div>

      {/* Leave Balance Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {BALANCE_CARDS.map(card => {
          const remaining = card.total - card.used;
          const pct = Math.round((card.used / card.total) * 100);
          return (
            <div key={card.type} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                {card.type} Leave
              </div>
              <div className="flex items-end justify-between mb-2">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{remaining}</span>
                <span className="text-xs text-slate-400">/ {card.total} days</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${colorMap[card.color]}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{card.used} used · {remaining} remaining</div>
            </div>
          );
        })}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['All', 'Pending', 'Approved', 'Rejected'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filterStatus === s
                ? 'bg-blue-600 text-white shadow'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Leave Register Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">Employee</th>
                <th className="px-4 py-3 text-left font-semibold">Leave Type</th>
                <th className="px-4 py-3 text-left font-semibold">From</th>
                <th className="px-4 py-3 text-left font-semibold">To</th>
                <th className="px-4 py-3 text-left font-semibold">Days</th>
                <th className="px-4 py-3 text-left font-semibold">Reason</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayLeaves.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No leave applications found
                  </td>
                </tr>
              ) : displayLeaves.map(l => (
                <tr key={l.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{l.employeeName}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold text-[10px]">
                      {l.leaveType}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{l.startDate}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{l.endDate}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{l.days}d</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-[160px] truncate">{l.reason}</td>
                  <td className="px-4 py-3">
                    <span className={`flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge(l.status)}`}>
                      {statusIcon(l.status)} {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {l.status === 'Pending' && (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleAction(l.id, 'Approved')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleAction(l.id, 'Rejected')}
                          className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apply Leave Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-500" /> Apply for Leave
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Employee Name</label>
                <input
                  value={form.employeeName}
                  onChange={e => setForm(p => ({ ...p, employeeName: e.target.value }))}
                  placeholder="Enter employee name"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Leave Type</label>
                <select
                  value={form.leaveType}
                  onChange={e => setForm(p => ({ ...p, leaveType: e.target.value as LeaveRequest['leaveType'] }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
                >
                  {LEAVE_TYPES.map(t => <option key={t} value={t}>{t} Leave</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">From Date</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">To Date</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Reason</label>
                <textarea
                  value={form.reason}
                  onChange={e => setForm(p => ({ ...p, reason: e.target.value }))}
                  placeholder="Explain reason for leave..."
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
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
                onClick={handleApply}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
              >
                Submit Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
