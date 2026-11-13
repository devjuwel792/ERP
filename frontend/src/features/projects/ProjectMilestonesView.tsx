import { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';

export interface MilestoneItem {
  id: string;
  projectCode: string;
  title: string;
  dueDate: string;
  billingAmount: number;
  status: 'Completed' | 'InProgress' | 'Pending';
}

export function ProjectMilestonesView() {
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMilestones();
  }, []);

  const loadMilestones = async () => {
    setIsLoading(true);
    try {
      const projects = await apiClient.get<any[]>('/projects');
      if (Array.isArray(projects) && projects.length > 0) {
        const p = projects[0];
        setMilestones([
          {
            id: 'm-1',
            projectCode: p.code || 'PRJ-2026-01',
            title: `Phase 1: ${p.name || 'System Architecture Setup'}`,
            dueDate: p.startDate ? p.startDate.split('T')[0] : '2026-06-30',
            billingAmount: Math.round(Number(p.budget || 2500000) * 0.4),
            status: 'Completed',
          },
          {
            id: 'm-2',
            projectCode: p.code || 'PRJ-2026-01',
            title: 'Phase 2: Master Screen Inventory & Routing Suite',
            dueDate: p.endDate ? p.endDate.split('T')[0] : '2026-12-31',
            billingAmount: Math.round(Number(p.budget || 2500000) * 0.6),
            status: 'InProgress',
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load project milestones:', err);
    } finally {
      setIsLoading(false);
    }
  };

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

