import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

interface EmployeeRecord {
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
    attendanceToday: 'Present'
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
    attendanceToday: 'Present'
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
    attendanceToday: 'Late'
  }
];

export function HrmView() {
  const [employees] = useState<EmployeeRecord[]>(DEMO_EMPLOYEES);
  const [activeTab, setActiveTab] = useState<'employees' | 'attendance' | 'payroll' | 'pms'>('employees');
  const [showTutorial, setShowTutorial] = useState(false);
  const [selectedTutorialKey, setSelectedTutorialKey] = useState<string>('Module.HRM');

  return (
    <div className="space-y-6">
      {/* Module Header with Quick Tutorial Action */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">👥</span>
            <h2 className="text-lg font-bold text-slate-900">Human Capital & Workforce Management</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Sections 15-19
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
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
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition flex items-center gap-1.5 shadow-2xs"
          >
            <span>💡</span> Module Tutorial & SOP
          </button>
        </div>
      </div>

      {/* Tutorial Drawer/Modal when triggered */}
      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey={selectedTutorialKey} onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Sub-Tabs Navigation */}
      <div className="flex space-x-1 border-b border-slate-200 bg-white p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('employees')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'employees' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          👤 Employee Directory (Sec 15)
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'attendance' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          ⏰ Attendance & Geofencing (Sec 16)
        </button>
        <button
          onClick={() => setActiveTab('payroll')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'payroll' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          💵 Payroll & Tax TDS (Sec 17)
        </button>
        <button
          onClick={() => setActiveTab('pms')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'pms' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🎯 PMS & LMS (Sec 18-19)
        </button>
      </div>

      {/* Tab 1: Employee Directory */}
      {activeTab === 'employees' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <span className="text-xs font-bold text-slate-800">Active Staff Registry ({employees.length})</span>
            <button className="px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700">
              + New Employee
            </button>
          </div>

          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Full Name</th>
                <th className="p-3">Department</th>
                <th className="p-3">Designation</th>
                <th className="p-3">Gross Salary</th>
                <th className="p-3">Today Punch</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3 font-mono font-medium text-slate-800">{emp.code}</td>
                  <td className="p-3 font-semibold text-slate-900">{emp.name}</td>
                  <td className="p-3">{emp.department}</td>
                  <td className="p-3">{emp.designation}</td>
                  <td className="p-3 font-medium text-slate-800">৳{emp.grossSalary.toLocaleString()}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        emp.attendanceToday === 'Present'
                          ? 'bg-emerald-100 text-emerald-800'
                          : emp.attendanceToday === 'Late'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {emp.attendanceToday}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {emp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Attendance */}
      {activeTab === 'attendance' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-900">Biometric & Mobile GPS Attendance Synchronization</h3>
            <span className="text-xs text-emerald-600 font-medium">● 3 Network Terminals Connected</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <span className="text-slate-500">Present Today</span>
              <p className="text-lg font-bold text-emerald-600 mt-1">96.4%</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Gulshan HQ + Narayanganj Plant</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <span className="text-slate-500">Late Punches (&gt; 15 mins)</span>
              <p className="text-lg font-bold text-amber-600 mt-1">3 Employees</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Grace period applied</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <span className="text-slate-500">Pending Leave Approvals</span>
              <p className="text-lg font-bold text-blue-600 mt-1">2 Requests</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Annual / Casual leaves</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Payroll */}
      {activeTab === 'payroll' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xs font-bold text-slate-900">Monthly Payroll Processing Cycle</h3>
              <p className="text-xs text-slate-500">Period: October 2026 (Locked & Audited)</p>
            </div>
            <button className="px-3 py-1.5 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700">
              Generate Bank Advice File
            </button>
          </div>
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-2 text-xs">
            <div className="flex justify-between text-slate-700">
              <span>Total Gross Salaries (3 Staff):</span>
              <span className="font-bold">৳240,000.00</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>Total Deductions (Income Tax TDS + Provident Fund 10%):</span>
              <span className="font-bold">- ৳24,000.00</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between text-slate-900 font-bold">
              <span>Net Disbursement Payable:</span>
              <span className="text-blue-700">৳216,000.00</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: PMS & LMS */}
      {activeTab === 'pms' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Quarterly OKRs & Learning Certifications</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-3.5">
              <h4 className="font-bold text-slate-800">🎯 Corporate OKR: Q1 2026</h4>
              <p className="text-slate-600 mt-1">99.9% Clean Machine ERP Uptime with Dapper & PowerSync.</p>
              <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
                <div className="bg-blue-600 h-2 rounded-full w-[92%]"></div>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">Progress: 92% Complete</span>
            </div>
            <div className="border border-slate-200 rounded-lg p-3.5">
              <h4 className="font-bold text-slate-800">🎓 Enterprise LMS Course</h4>
              <p className="text-slate-600 mt-1">ISO 9001:2015 Quality Standards & Clean Architecture.</p>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold inline-block mt-2">
                12 Staff Enrolled
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

