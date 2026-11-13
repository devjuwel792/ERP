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

type AttendanceStatus = 'Present' | 'Late' | 'Absent' | 'Half Day' | 'OnLeave';

const statusColors: Record<AttendanceStatus, string> = {
  Present: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  Late: 'bg-amber-100 text-amber-800',
  Absent: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  'Half Day': 'bg-blue-100 text-blue-800',
  OnLeave: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
};

const DEPARTMENTS = ['All', 'Engineering & IT', 'Finance & Accounts', 'Sales & Marketing', 'Operations', 'HRM & Admin'];

const MOCK_ATTENDANCE = [
  { id: 'a1', name: 'Tanvir Hossain', code: 'EMP-001', dept: 'Engineering & IT', designation: 'Sr. Software Engineer', checkIn: '09:02 AM', checkOut: '06:15 PM', status: 'Present' as AttendanceStatus, shift: 'Morning (9AM-6PM)' },
  { id: 'a2', name: 'Nasrin Begum', code: 'EMP-002', dept: 'Finance & Accounts', designation: 'Senior Accountant', checkIn: '09:28 AM', checkOut: '—', status: 'Late' as AttendanceStatus, shift: 'Morning (9AM-6PM)' },
  { id: 'a3', name: 'Rahim Chowdhury', code: 'EMP-003', dept: 'Sales & Marketing', designation: 'Sales Executive', checkIn: '—', checkOut: '—', status: 'Absent' as AttendanceStatus, shift: 'Morning (9AM-6PM)' },
  { id: 'a4', name: 'Sumaiya Khan', code: 'EMP-004', dept: 'Operations', designation: 'Operations Manager', checkIn: '09:00 AM', checkOut: '01:30 PM', status: 'Half Day' as AttendanceStatus, shift: 'Morning (9AM-6PM)' },
  { id: 'a5', name: 'Shahin Ahmed', code: 'EMP-005', dept: 'HRM & Admin', designation: 'HR Manager', checkIn: '—', checkOut: '—', status: 'OnLeave' as AttendanceStatus, shift: 'Morning (9AM-6PM)' },
  { id: 'a6', name: 'Farhan Islam', code: 'EMP-006', dept: 'Engineering & IT', designation: 'DevOps Engineer', checkIn: '10:00 PM', checkOut: '06:00 AM', status: 'Present' as AttendanceStatus, shift: 'Night (10PM-6AM)' },
  { id: 'a7', name: 'Mitu Sarker', code: 'EMP-007', dept: 'Sales & Marketing', designation: 'Marketing Analyst', checkIn: '09:05 AM', checkOut: '06:10 PM', status: 'Present' as AttendanceStatus, shift: 'Morning (9AM-6PM)' },
];

export function AttendanceRosterView() {
  const { data: remoteShifts, isLoading, refetch } = useGetShiftsQuery();
  const [activeTab, setActiveTab] = useState<'attendance' | 'shifts' | 'leaves'>('attendance');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [newShiftName, setNewShiftName] = useState('Evening Shift');
  const [newStartTime, setNewStartTime] = useState('14:00');
  const [newEndTime, setNewEndTime] = useState('22:00');
  const [newGrace, setNewGrace] = useState('15');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const displayShifts = useMemo(() => {
    if (!remoteShifts) return [];
    return remoteShifts.map((rs) => ({
      id: rs.id,
      department: 'All Departments',
      shiftName: rs.name,
      timings: `${rs.startTime} - ${rs.endTime}`,
      assignedStaffCount: 20,
      gracePeriod: `${rs.graceMinutes || 15} mins`,
    }));
  }, [remoteShifts]);

  const filteredAttendance = useMemo(() => {
    return MOCK_ATTENDANCE.filter((a) => {
      const q = search.toLowerCase();
      const matchSearch = !q || a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q);
      const matchDept = deptFilter === 'All' || a.dept === deptFilter;
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      return matchSearch && matchDept && matchStatus;
    });
  }, [search, deptFilter, statusFilter]);

  const stats = {
    present: MOCK_ATTENDANCE.filter((a) => a.status === 'Present').length,
    late: MOCK_ATTENDANCE.filter((a) => a.status === 'Late').length,
    absent: MOCK_ATTENDANCE.filter((a) => a.status === 'Absent').length,
    onLeave: MOCK_ATTENDANCE.filter((a) => a.status === 'OnLeave').length,
  };

  const handleManualMark = (id: string, status: AttendanceStatus) => {
    showToast(`✅ ${id} manually marked as ${status}`);
  };

  const handleAddShift = (e: React.FormEvent) => {
    e.preventDefault();
    setShowShiftModal(false);
    refetch();
    showToast(`✅ Shift "${newShiftName}" created successfully`);
  };

  const MOCK_LEAVES = [
    { id: 'l1', name: 'Rahim Chowdhury', code: 'EMP-003', type: 'Sick Leave', from: '2026-11-13', to: '2026-11-14', days: 2, reason: 'Fever & cold', status: 'Approved' },
    { id: 'l2', name: 'Sumaiya Khan', code: 'EMP-004', type: 'Casual Leave', from: '2026-11-13', to: '2026-11-13', days: 0.5, reason: 'Personal errand', status: 'Approved' },
    { id: 'l3', name: 'Nasrin Begum', code: 'EMP-002', type: 'Annual Leave', from: '2026-11-25', to: '2026-11-30', days: 5, reason: 'Family vacation', status: 'Pending' },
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
            <span className="text-2xl">⏰</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Attendance, Roster & Leave Management</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold">HRM Module</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Rotational shift allocation, biometric attendance records, grace time, overtime rules, and mobile GPS geofencing</p>
        </div>
        <div className="flex gap-2">
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none" />
          <button onClick={() => showToast('✅ Attendance report exported to Excel')} className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer">
            📊 Export
          </button>
          {activeTab === 'shifts' && (
            <button onClick={() => setShowShiftModal(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">＋ Add Shift</button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        {[
          { label: 'Present Today', value: stats.present, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30', icon: '✅' },
          { label: 'Late Arrivals', value: stats.late, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30', icon: '⚠️' },
          { label: 'Absent', value: stats.absent, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-950/30', icon: '❌' },
          { label: 'On Leave', value: stats.onLeave, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-950/30', icon: '🏖️' },
        ].map((s) => (
          <div key={s.label} className={`p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs ${s.bg}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{s.icon}</span>
              <div>
                <div className={`text-xl font-extrabold ${s.color}`}>{s.value}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit text-xs">
        {(['attendance', 'shifts', 'leaves'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg font-semibold capitalize transition cursor-pointer ${activeTab === tab ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            {tab === 'attendance' ? '📋 Daily Attendance' : tab === 'shifts' ? '🕐 Shift Roster' : '🏖️ Leave Register'}
          </button>
        ))}
      </div>

      {/* Attendance Tab */}
      {activeTab === 'attendance' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Sub-filters */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
            <input type="text" placeholder="Search employee..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none" />
            <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
              {['All', 'Present', 'Late', 'Absent', 'Half Day', 'OnLeave'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                  {['Employee', 'Code', 'Department', 'Designation', 'Shift', 'Check-In', 'Check-Out', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="px-3 py-3 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAttendance.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{a.name}</td>
                    <td className="px-3 py-3 font-mono text-indigo-600 dark:text-indigo-400">{a.code}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{a.dept}</td>
                    <td className="px-3 py-3 text-slate-500 dark:text-slate-400">{a.designation}</td>
                    <td className="px-3 py-3 text-slate-500 dark:text-slate-400">{a.shift}</td>
                    <td className={`px-3 py-3 font-mono font-semibold ${a.checkIn === '—' ? 'text-slate-300' : 'text-emerald-600'}`}>{a.checkIn}</td>
                    <td className={`px-3 py-3 font-mono font-semibold ${a.checkOut === '—' ? 'text-slate-300' : 'text-blue-600'}`}>{a.checkOut}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColors[a.status]}`}>{a.status}</span>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        onChange={(e) => handleManualMark(a.code, e.target.value as AttendanceStatus)}
                        defaultValue=""
                        className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-semibold cursor-pointer text-slate-700 dark:text-slate-200 focus:outline-none"
                      >
                        <option value="" disabled>Mark →</option>
                        {(['Present', 'Late', 'Absent', 'Half Day', 'OnLeave'] as AttendanceStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex justify-between">
            <span>Showing {filteredAttendance.length} employees for {selectedDate}</span>
            <span>Attendance Rate: {Math.round((stats.present / MOCK_ATTENDANCE.length) * 100)}%</span>
          </div>
        </div>
      )}

      {/* Shifts Tab */}
      {activeTab === 'shifts' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading shifts...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
              {displayShifts.map((s) => (
                <div key={s.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-900 dark:text-white text-sm">{s.shiftName}</div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-semibold">Active</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.department}</div>
                  <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">🕐 {s.timings}</div>
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                    <span className="text-slate-400">Grace: {s.gracePeriod}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{s.assignedStaffCount} Staff</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => showToast('✅ Roster assignment updated')} className="flex-1 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded-lg text-[10px] font-semibold hover:bg-indigo-100 transition cursor-pointer">Assign Staff</button>
                    <button onClick={() => showToast('✅ Shift updated')} className="flex-1 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-semibold hover:bg-slate-200 transition cursor-pointer">Edit</button>
                  </div>
                </div>
              ))}
              {displayShifts.length === 0 && (
                <div className="col-span-3 py-10 text-center text-xs text-slate-400">No shifts configured yet. Add a shift to get started.</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Leaves Tab */}
      {activeTab === 'leaves' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <div className="text-sm font-bold text-slate-900 dark:text-white">Leave Applications Register</div>
            <button onClick={() => showToast('✅ Leave application submitted')} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">＋ Apply Leave</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                  {['Employee', 'Code', 'Leave Type', 'From', 'To', 'Days', 'Reason', 'Status', 'Action'].map((h) => (
                    <th key={h} className="px-3 py-3 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {MOCK_LEAVES.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{l.name}</td>
                    <td className="px-3 py-3 font-mono text-indigo-600 dark:text-indigo-400">{l.code}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{l.type}</td>
                    <td className="px-3 py-3 text-slate-500">{l.from}</td>
                    <td className="px-3 py-3 text-slate-500">{l.to}</td>
                    <td className="px-3 py-3 font-bold text-slate-900 dark:text-white">{l.days}d</td>
                    <td className="px-3 py-3 text-slate-500 max-w-[120px] truncate">{l.reason}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{l.status}</span>
                    </td>
                    <td className="px-3 py-3">
                      {l.status === 'Pending' && (
                        <div className="flex gap-1.5">
                          <button onClick={() => showToast('✅ Leave approved')} className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] font-semibold hover:bg-emerald-100 transition cursor-pointer">Approve</button>
                          <button onClick={() => showToast('❌ Leave rejected')} className="px-2 py-1 bg-red-50 text-red-700 rounded-lg text-[10px] font-semibold hover:bg-red-100 transition cursor-pointer">Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Shift Modal */}
      {showShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2"><span>🕐</span> Create New Shift</h3>
            </div>
            <form onSubmit={handleAddShift} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Shift Name</label>
                <input value={newShiftName} onChange={(e) => setNewShiftName(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Time</label>
                  <input type="time" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Time</label>
                  <input type="time" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Grace Period (mins)</label>
                  <input type="number" value={newGrace} onChange={(e) => setNewGrace(e.target.value)} min="0" max="60" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowShiftModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer">Create Shift</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
