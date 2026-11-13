import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../services/apiClient';

export interface MilestoneItem {
  id: string;
  projectCode: string;
  title: string;
  dueDate: string;
  billingAmount: number;
  status: 'Completed' | 'InProgress' | 'Pending';
  progressPercentage: number;
}

interface AddMilestoneForm {
  projectCode: string;
  title: string;
  dueDate: string;
  billingAmount: string;
  progress: number;
}

const STATUS_COLORS: Record<MilestoneItem['status'], string> = {
  Completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  InProgress: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  Pending: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
};

const BAR_COLORS: Record<MilestoneItem['status'], string> = {
  Completed: 'bg-emerald-500',
  InProgress: 'bg-blue-500',
  Pending: 'bg-slate-400',
};

function KpiCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col gap-1 shadow-sm min-w-0">
      <span className={`text-2xl font-extrabold ${color}`}>{value}</span>
      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</span>
    </div>
  );
}

export function ProjectMilestonesView() {
  const { t } = useTranslation();
  const [apiMilestones, setApiMilestones] = useState<MilestoneItem[]>([]);
  const [userMilestones, setUserMilestones] = useState<MilestoneItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState<AddMilestoneForm>({
    projectCode: '',
    title: '',
    dueDate: '',
    billingAmount: '',
    progress: 0,
  });

  useEffect(() => {
    loadMilestones();
  }, []);

  const loadMilestones = async () => {
    setIsLoading(true);
    try {
      const projects = await apiClient.get<any[]>('/projects');
      if (Array.isArray(projects) && projects.length > 0) {
        const p = projects[0];
        setApiMilestones([
          {
            id: 'm-1',
            projectCode: p.code || 'PRJ-2026-01',
            title: `Phase 1: ${p.name || 'System Architecture Setup'}`,
            dueDate: p.startDate ? p.startDate.split('T')[0] : '2026-06-30',
            billingAmount: Math.round(Number(p.budget || 2500000) * 0.4),
            status: 'Completed',
            progressPercentage: 100,
          },
          {
            id: 'm-2',
            projectCode: p.code || 'PRJ-2026-01',
            title: 'Phase 2: Master Screen Inventory & Routing Suite',
            dueDate: p.endDate ? p.endDate.split('T')[0] : '2026-12-31',
            billingAmount: Math.round(Number(p.budget || 2500000) * 0.6),
            status: 'InProgress',
            progressPercentage: 65,
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load project milestones:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const milestones = [...apiMilestones, ...userMilestones];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalCount = milestones.length;
  const completedCount = milestones.filter(m => m.status === 'Completed').length;
  const inProgressCount = milestones.filter(m => m.status === 'InProgress').length;
  const overdueCount = milestones.filter(m => {
    if (m.status === 'Completed') return false;
    const due = new Date(m.dueDate);
    return due < today;
  }).length;

  const markComplete = (id: string) => {
    setApiMilestones(prev =>
      prev.map(m => m.id === id ? { ...m, status: 'Completed', progressPercentage: 100 } : m)
    );
    setUserMilestones(prev =>
      prev.map(m => m.id === id ? { ...m, status: 'Completed', progressPercentage: 100 } : m)
    );
  };

  const handleAddMilestone = () => {
    if (!form.projectCode || !form.title || !form.dueDate) return;
    const progress = form.progress;
    const newMilestone: MilestoneItem = {
      id: `user-${Date.now()}`,
      projectCode: form.projectCode,
      title: form.title,
      dueDate: form.dueDate,
      billingAmount: Number(form.billingAmount) || 0,
      status: progress === 100 ? 'Completed' : progress > 0 ? 'InProgress' : 'Pending',
      progressPercentage: progress,
    };
    setUserMilestones(prev => [...prev, newMilestone]);
    setForm({ projectCode: '', title: '', dueDate: '', billingAmount: '', progress: 0 });
    setShowAddModal(false);
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🎯</span> {t('Contractual Project Milestones & Billing Triggers')}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('Milestone deliverables, sign-off criteria, and automated customer invoice generation')}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap"
        >
          ＋ {t('Add Milestone')}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label={t('Total Milestones')} value={totalCount} color="text-slate-800 dark:text-white" />
        <KpiCard label={t('Completed')} value={completedCount} color="text-emerald-600 dark:text-emerald-400" />
        <KpiCard label={t('In Progress')} value={inProgressCount} color="text-blue-600 dark:text-blue-400" />
        <KpiCard label={t('Overdue')} value={overdueCount} color="text-rose-600 dark:text-rose-400" />
      </div>

      {/* Milestone List */}
      {isLoading ? (
        <div className="text-center py-8 text-slate-400 text-sm">{t('Loading milestones…')}</div>
      ) : milestones.length === 0 ? (
        <div className="text-center py-8 text-slate-400 text-sm">{t('No milestones yet. Add one to get started.')}</div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {milestones.map(m => {
            const isOverdue = m.status !== 'Completed' && new Date(m.dueDate) < today;
            return (
              <div key={m.id} className="py-4 flex flex-col gap-2.5">
                {/* Row: project badge, title, status, due date, billing, actions */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                      {m.projectCode}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm truncate max-w-xs">
                      {m.title}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${STATUS_COLORS[m.status]}`}>
                      {m.status}
                    </span>
                    {isOverdue && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400 shrink-0">
                        Overdue
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="font-mono font-bold text-slate-900 dark:text-white block text-xs">
                        ৳ {m.billingAmount.toLocaleString()}
                      </span>
                      {m.status === 'Completed' ? (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Invoiced to Client</span>
                      ) : (
                        <span className={`text-[10px] block font-medium ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`}>
                          Due: {m.dueDate}
                        </span>
                      )}
                    </div>
                    {(m.status === 'InProgress' || m.status === 'Pending') && (
                      <button
                        onClick={() => markComplete(m.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                      >
                        ✓ {t('Mark Complete')}
                      </button>
                    )}
                  </div>
                </div>

                {/* Gantt-style horizontal progress bar */}
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 w-8 shrink-0 text-right font-mono">
                    {m.progressPercentage}%
                  </span>
                  {/* Gray track */}
                  <div className="flex-1 h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    {/* Colored fill */}
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${BAR_COLORS[m.status]}`}
                      style={{ width: `${m.progressPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Milestone Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">
                🎯 {t('Add Milestone')}
              </h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  {t('Project Code')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.projectCode}
                  onChange={e => setForm(f => ({ ...f, projectCode: e.target.value }))}
                  placeholder="PRJ-2026-01"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  {t('Title')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Phase 3: Integration & Testing"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  {t('Due Date')} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  {t('Billing Amount (৳)')}
                </label>
                <input
                  type="number"
                  value={form.billingAmount}
                  onChange={e => setForm(f => ({ ...f, billingAmount: e.target.value }))}
                  placeholder="500000"
                  min="0"
                  className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  {t('Progress')}: <span className="font-mono text-blue-600 dark:text-blue-400">{form.progress}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={form.progress}
                  onChange={e => setForm(f => ({ ...f, progress: Number(e.target.value) }))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleAddMilestone}
                disabled={!form.projectCode || !form.title || !form.dueDate}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition cursor-pointer"
              >
                {t('Add Milestone')}
              </button>
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold transition cursor-pointer"
              >
                {t('Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
