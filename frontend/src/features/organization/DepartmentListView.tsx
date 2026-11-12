import { useState, useMemo } from 'react';
import { useGetDepartmentsQuery } from './organizationApi';

export interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  headOfDepartment: string;
  staffCount: number;
  costCenterCode: string;
}

const initialDepartments: DepartmentItem[] = [
  { id: 'd-1', name: 'Engineering & Software Architecture', code: 'DEP-ENG', headOfDepartment: 'Juwel Rana', staffCount: 18, costCenterCode: 'CC-ENG-01' },
  { id: 'd-2', name: 'Finance & Accounts', code: 'DEP-FIN', headOfDepartment: 'Farzana Yasmin', staffCount: 8, costCenterCode: 'CC-FIN-02' },
  { id: 'd-3', name: 'Manufacturing & Assembly', code: 'DEP-MFG', headOfDepartment: 'Tanvir Ahmed', staffCount: 45, costCenterCode: 'CC-MFG-03' },
  { id: 'd-4', name: 'Supply Chain & Procurement', code: 'DEP-SCM', headOfDepartment: 'Md. Al-Amin', staffCount: 12, costCenterCode: 'CC-SCM-04' },
];

export function DepartmentListView() {
  const { data: remoteDepts } = useGetDepartmentsQuery();
  const [departments] = useState<DepartmentItem[]>(initialDepartments);

  const displayDepts = useMemo(() => {
    if (remoteDepts && remoteDepts.length > 0) {
      return remoteDepts.map(rd => ({
        id: rd.id,
        name: rd.name,
        code: rd.code,
        headOfDepartment: 'Department Head',
        staffCount: 15,
        costCenterCode: `CC-${rd.code}`,
      }));
    }
    return departments;
  }, [remoteDepts, departments]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>👥</span> Departments & Cost Centers
          </h3>
          <p className="text-xs text-slate-400">Departmental hierarchies, cost center allocation, and staffing limits</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Add Department
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayDepts.map(d => (
          <div key={d.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="font-bold text-slate-900 dark:text-white">{d.name}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Head: {d.headOfDepartment} • Code: {d.code} • Cost Center: {d.costCenterCode}
              </div>
            </div>
            <span className="font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl">
              {d.staffCount} Staff
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

