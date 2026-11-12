import { useState } from 'react';

export interface MilestoneItem {
  id: string;
  projectCode: string;
  title: string;
  dueDate: string;
  billingAmount: number;
  status: 'Completed' | 'InProgress' | 'Pending';
}

const initialMilestones: MilestoneItem[] = [
  { id: '1', projectCode: 'PRJ-2026-01', title: 'Phase 1: Architecture Blueprint & Dapper Persistence', dueDate: '2026-11-15', billingAmount: 750000, status: 'Completed' },
  { id: '2', projectCode: 'PRJ-2026-01', title: 'Phase 2: Master Screen Inventory & Routing Suite', dueDate: '2026-11-30', billingAmount: 850000, status: 'InProgress' },
  { id: '3', projectCode: 'PRJ-2026-01', title: 'Phase 3: Automated BEFTN & Banking Reconciliation', dueDate: '2026-12-15', billingAmount: 900000, status: 'Pending' },
];

export function ProjectMilestonesView() {
  const [milestones] = useState<MilestoneItem[]>(initialMilestones);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🎯</span> Contractual Project Milestones & Billing Triggers
          </h3>
          <p className="text-xs text-slate-400">Milestone deliverables, sign-off criteria, and automated customer invoice generation</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Add Milestone
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {milestones.map(m => (
          <div key={m.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-400">{m.projectCode}</span>
                <span className="font-bold text-slate-900 dark:text-white">{m.title}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  m.status === 'Completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  m.status === 'InProgress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-slate-200 text-slate-700'
                }`}>
                  {m.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Target Deadline: {m.dueDate}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-slate-900 dark:text-white block">
                Billing: ৳ {m.billingAmount.toLocaleString()}
              </span>
              {m.status === 'Completed' && (
                <span className="text-[10px] text-emerald-600 font-bold">Invoiced to Client</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

