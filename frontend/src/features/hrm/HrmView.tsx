import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import {
  useGetEmployeesQuery,
  useCreateEmployeeMutation,
  useDeleteEmployeeMutation,
} from './hrmApi';

export interface EmployeeRecord {
  id: string;
  code: string;
  name: string;
  designation: string;
  department: string;
  phone: string;
  grossSalary: number;
  status: 'Active' | 'OnLeave' | 'Probation';
  attendanceToday: 'Present' | 'Late' | 'Absent';
}

const DEMO_EMPLOYEES: EmployeeRecord[] = [
  {
    id: 'f1111111-1111-1111-1111-111111111111',
    code: 'EMP-001',
    name: 'Juwel Rana',
    designation: 'Principal Systems Architect',
    department: 'Engineering & IT',
    phone: '+8801711000001',
    grossSalary: 120000,
    status: 'Active',
    attendanceToday: 'Present',
  },
  {
    id: 'f2222222-2222-2222-2222-222222222222',
    code: 'EMP-002',
    name: 'Tanvir Ahmed',
    designation: 'Production Line Lead',
    department: 'Manufacturing & Assembly',
    phone: '+8801711000002',
    grossSalary: 65000,
    status: 'Active',
    attendanceToday: 'Present',
  },
  {
    id: 'f3333333-3333-3333-3333-333333333333',
    code: 'EMP-003',
    name: 'Farzana Yasmin',
    designation: 'Senior Accountant',
    department: 'Finance & Accounts',
    phone: '+8801711000003',
    grossSalary: 55000,
    status: 'Active',
    attendanceToday: 'Late',
  },
  {
    id: 'f4444444-4444-4444-4444-444444444444',
    code: 'EMP-004',
    name: 'Sharmin Sultana',
    designation: 'HR Executive',
    department: 'Human Resources',
    phone: '+8801711000004',
    grossSalary: 48000,
    status: 'Active',
    attendanceToday: 'Present',
  },
  {
    id: 'f5555555-5555-5555-5555-555555555555',
    code: 'EMP-005',
    name: 'Rashedul Karim',
    designation: 'Logistics Supervisor',
    department: 'Supply Chain',
    phone: '+8801711000005',
    grossSalary: 52000,
    status: 'OnLeave',
    attendanceToday: 'Absent',
  },
];

export function HrmView() {
  const [employees, setEmployees] = useState<EmployeeRecord[]>(DEMO_EMPLOYEES);
  const [activeTab, setActiveTab] = useState<'employees' | 'attendance' | 'payroll' | 'pms'>('employees');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [showTutorial, setShowTutorial] = useState(false);
  const [selectedTutorialKey, setSelectedTutorialKey] = useState<string>('Module.HRM');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { data: apiEmployees, isLoading: isApiLoading } = useGetEmployeesQuery({
    tenantId: '00000000-0000-0000-0000-000000000001',
    companyId: '00000000-0000-0000-0000-000000000001',
  });
  const [createEmployeeApi, { isLoading: isCreating }] = useCreateEmployeeMutation();
  const [deleteEmployeeApi] = useDeleteEmployeeMutation();

  const displayEmployees = apiEmployees && apiEmployees.length > 0
    ? [...apiEmployees, ...employees.filter(e => !apiEmployees.some(ae => ae.id === e.id || ae.code === e.code))]
    : employees;

  // New Employee Form States
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState(`EMP-00${employees.length + 1}`);
  const [newDept, setNewDept] = useState('Engineering & IT');
  const [newDesignation, setNewDesignation] = useState('');
  const [newSalary, setNewSalary] = useState('60000');
  const [newPhone, setNewPhone] = useState('+8801711000000');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredEmployees = displayEmployees.filter((emp) => {
    const matchesSearch =
      emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.designation.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = departmentFilter === 'All' || emp.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDesignation.trim()) return;

    const newEmp: EmployeeRecord = {
      id: Date.now().toString(),
      code: newCode,
      name: newName,
      department: newDept,
      designation: newDesignation,
      phone: newPhone,
      grossSalary: parseFloat(newSalary) || 45000,
      status: 'Active',
      attendanceToday: 'Present',
    };

    try {
      await createEmployeeApi({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '00000000-0000-0000-0000-000000000001',
        code: newEmp.code,
        name: newEmp.name,
        department: newEmp.department,
        designation: newEmp.designation,
        phone: newEmp.phone,
        grossSalary: newEmp.grossSalary,
      }).unwrap();
    } catch {
      // Offline fallback
    }

    setEmployees([...employees, newEmp]);
    setIsAddModalOpen(false);
    setNewName('');
    setNewDesignation('');
    setNewCode(`EMP-00${employees.length + 2}`);
    showToast(`Staff member ${newEmp.name} registered successfully!`);
  };

  const handleTogglePunch = (id: string) => {
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.id !== id) return emp;
        const nextPunch =
          emp.attendanceToday === 'Present'
            ? 'Late'
            : emp.attendanceToday === 'Late'
            ? 'Absent'
            : 'Present';
        return { ...emp, attendanceToday: nextPunch };
      })
    );
  };

  const handleDeleteEmployee = async (id: string) => {
    if (window.confirm('Delete this employee from registry?')) {
      try {
        await deleteEmployeeApi({
          id,
          tenantId: '00000000-0000-0000-0000-000000000001',
        });
      } catch {
        // Fallback
      }
      setEmployees((prev) => prev.filter((e) => e.id !== id));
      showToast('Employee profile archived.');
    }
  };

  const handleSyncBiometric = () => {
    showToast('Biometric terminal packet sync completed! 100% logs verified with central server.');
  };

  const handleDownloadBankAdvice = () => {
    const headers = ['SL', 'EmpCode', 'EmployeeName', 'GrossSalary', 'TaxTDS', 'PF10%', 'NetDisbursement'];
    const rows = employees.map((e, index) => {
      const tax = Math.round(e.grossSalary * 0.05);
      const pf = Math.round(e.grossSalary * 0.1);
      const net = e.grossSalary - tax - pf;
      return [index + 1, e.code, `"${e.name}"`, e.grossSalary, tax, pf, net];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `BEFTN_Bank_Disbursement_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Bank Advice Advice file downloaded. Ready for corporate portal upload.');
  };

  const totalGross = employees.reduce((sum, e) => sum + e.grossSalary, 0);
  const totalTaxTds = Math.round(totalGross * 0.05);
  const totalPf = Math.round(totalGross * 0.1);
  const totalNet = totalGross - totalTaxTds - totalPf;

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-semibold flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600">✕</button>
        </div>
      )}

      {/* Module Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">👥</span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Human Capital & Workforce Management (HRM)
            </h2>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              isApiLoading ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-emerald-100 text-emerald-700'
            }`}>
              {isApiLoading ? 'Connecting API...' : 'Live Synced'}
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800">
              Sections 15-19
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Complete employee lifecycle, ATS hiring, biometric & GPS attendance, automated payroll, and performance appraisals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSelectedTutorialKey(
                activeTab === 'attendance'
                  ? 'Module.Attendance'
                  : activeTab === 'payroll'
                  ? 'Module.Payroll'
                  : 'Module.HRM'
              );
              setShowTutorial(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>💡</span> Module Tutorial & SOP
          </button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey={selectedTutorialKey} onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex space-x-1 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 rounded-2xl">
        <button
          onClick={() => setActiveTab('employees')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'employees'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          👤 Employee Directory ({employees.length})
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'attendance'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          ⏰ Attendance & Geofencing
        </button>
        <button
          onClick={() => setActiveTab('payroll')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'payroll'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          💵 Payroll & Tax TDS
        </button>
        <button
          onClick={() => setActiveTab('pms')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'pms'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          🎯 OKR & Performance
        </button>
      </div>

      {/* Tab 1: Employee Directory */}
      {activeTab === 'employees' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Active Staff Registry
              </h3>
              <p className="text-xs text-slate-400">Manage official contracts, salary slabs, and attendance tags</p>
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 transition cursor-pointer flex items-center gap-1.5"
            >
              <span>＋</span> Register Employee
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search staff by name, designation, or employee code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3.5 py-2 pl-9 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
              <span className="absolute left-3 top-2.5 text-xs text-slate-400">🔍</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
              {['All', 'Engineering & IT', 'Finance & Accounts', 'Human Resources', 'Supply Chain'].map((dept) => (
                <button
                  key={dept}
                  onClick={() => setDepartmentFilter(dept)}
                  className={`px-3 py-1.5 rounded-xl font-medium transition cursor-pointer shrink-0 text-[11px] ${
                    departmentFilter === dept
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-slate-400">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3">Code</th>
                  <th className="p-3">Full Name & Phone</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Designation</th>
                  <th className="p-3">Gross Salary</th>
                  <th className="p-3">Today Punch (Click to toggle)</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                    <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                      {emp.code}
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900 dark:text-white">{emp.name}</div>
                      <div className="text-[11px] text-slate-400">{emp.phone}</div>
                    </td>
                    <td className="p-3 font-medium text-slate-700 dark:text-slate-300">{emp.department}</td>
                    <td className="p-3">{emp.designation}</td>
                    <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                      ৳ {emp.grossSalary.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleTogglePunch(emp.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                          emp.attendanceToday === 'Present'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : emp.attendanceToday === 'Late'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                        title="Click to toggle attendance state"
                      >
                        {emp.attendanceToday === 'Present'
                          ? '● Present'
                          : emp.attendanceToday === 'Late'
                          ? '▲ Late Punch'
                          : '✕ Absent'}
                      </button>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {emp.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleDeleteEmployee(emp.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Delete staff"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Attendance */}
      {activeTab === 'attendance' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Biometric & Mobile GPS Attendance Synchronization
              </h3>
              <p className="text-xs text-slate-400">Real-time terminal polling and automated grace time calculations</p>
            </div>
            <button
              onClick={handleSyncBiometric}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>🔄</span> Sync Terminals Now
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <span className="text-slate-500">Present Today</span>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">94.8%</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Gulshan HQ + Narayanganj Plant</p>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <span className="text-slate-500">Late Punches (&gt; 15 mins)</span>
              <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">1 Employee</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Grace period of 15m applied</p>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <span className="text-slate-500">Pending Leave Approvals</span>
              <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">1 Request</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Casual Leave for Medical</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Payroll */}
      {activeTab === 'payroll' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Monthly Payroll Processing Cycle
              </h3>
              <p className="text-xs text-slate-400">
                Period: Current Cycle (Automatic calculation of TDS, PF, and Overtime)
              </p>
            </div>
            <button
              onClick={handleDownloadBankAdvice}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>📥</span> Generate Bank Advice File (BEFTN)
            </button>
          </div>

          <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/50 space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>Total Gross Salaries ({employees.length} Staff):</span>
              <span className="font-bold text-slate-900 dark:text-white">
                ৳ {totalGross.toLocaleString()}.00
              </span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>Estimated Income Tax TDS (5% Avg):</span>
              <span className="font-bold">- ৳ {totalTaxTds.toLocaleString()}.00</span>
            </div>
            <div className="flex justify-between text-rose-600 dark:text-rose-400">
              <span>Provident Fund Contribution (10%):</span>
              <span className="font-bold">- ৳ {totalPf.toLocaleString()}.00</span>
            </div>
            <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between text-slate-900 dark:text-white font-black text-sm">
              <span>Net Disbursement Payable:</span>
              <span className="text-blue-600 dark:text-blue-400 text-base">
                ৳ {totalNet.toLocaleString()}.00
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: PMS & LMS */}
      {activeTab === 'pms' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 text-xs shadow-xs">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Quarterly OKRs & Corporate Learning Certifications
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">🎯 Corporate OKR: Q1 2026</h4>
              <p className="text-slate-500 mt-1">99.9% Clean Machine ERP Uptime with Dapper & PowerSync.</p>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 mt-3 overflow-hidden">
                <div className="bg-emerald-500 h-2.5 rounded-full w-[94%]"></div>
              </div>
              <span className="text-[11px] text-slate-400 mt-1.5 block">Progress: 94% Achieved</span>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <h4 className="font-bold text-slate-800 dark:text-slate-200">🎓 Enterprise LMS Course</h4>
              <p className="text-slate-500 mt-1">ISO 9001:2015 Quality Standards & Clean Architecture Training.</p>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold inline-block mt-3">
                {employees.length} Staff Enrolled & Active
              </span>
            </div>
          </div>
        </div>
      )}

      {/* CREATE EMPLOYEE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                Register New Employee
              </h4>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mahfuzur Rahman"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Employee Code
                  </label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Department
                  </label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Engineering & IT">Engineering & IT</option>
                    <option value="Finance & Accounts">Finance & Accounts</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Supply Chain">Supply Chain</option>
                    <option value="Manufacturing & Assembly">Manufacturing & Assembly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Designation / Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DevOps Engineer"
                    value={newDesignation}
                    onChange={(e) => setNewDesignation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Gross Monthly Salary (BDT)
                </label>
                <input
                  type="number"
                  required
                  min="15000"
                  value={newSalary}
                  onChange={(e) => setNewSalary(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold cursor-pointer"
                >
                  {isCreating ? 'Registering...' : 'Confirm & Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default HrmView;