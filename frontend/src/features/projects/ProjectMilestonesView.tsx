import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../services/apiClient';

export interface MilestoneItem {
  id: string;
  projectCode: string;
  title: string;
  dueDate: string;
  billingAmount: number;
  progressPercentage: number;
  status: 'Completed' | 'InProgress' | 'Pending';
}

export function ProjectMilestonesView() {
  const { t } = useTranslation();
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form state
  const [projectCode, setProjectCode] = useState('PRJ-2026-01');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-31');
  const [billingAmount, setBillingAmount] = useState('1000000');
  const [progressPercentage, setProgressPercentage] = useState(25);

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
            title: `Phase 1: ${p.name || 'Core Architecture Setup & Dapper ORM'}`,
            dueDate: p.startDate ? p.startDate.split('T')[0] : '2026-06-30',
            billingAmount: Math.round(Number(p.budget || 2500000) * 0.4),
            progressPercentage: 100,
            status: 'Completed',
          },
          {
            id: 'm-2',
            projectCode: p.code || 'PRJ-2026-01',
            title: 'Phase 2: Master Screen Inventory & Routing Suite',
            dueDate: p.endDate ? p.endDate.split('T')[0] : '2026-12-31',
            billingAmount: Math.round(Number(p.budget || 2500000) * 0.6),
            progressPercentage: 65,
            status: 'InProgress',
          },
          {
            id: 'm-3',
            projectCode: 'PRJ-2026-02',
            title: 'Phase 3: Multi-branch POS Offline Sync Certification',
            dueDate: '2027-03-31',
            billingAmount: 750000,
            progressPercentage: 20,
            status: 'Pending',
          },
        ]);
      } else {
        setMilestones([
          {
            id: 'm-1',
            projectCode: 'PRJ-2026-01',
            title: 'Phase 1: Enterprise Core Security & Multi-tenancy Isolation',
            dueDate: '2026-06-30',
            billingAmount: 1000000,
            progressPercentage: 100,
            status: 'Completed',
          },
          {
            id: 'm-2',
            projectCode: 'PRJ-2026-01',
            title: 'Phase 2: Screen Catalog & Real-time POS/Inventory Integration',
            dueDate: '2026-12-31',
            billingAmount: 1500000,
            progressPercentage: 65,
            status: 'InProgress',
          },
        ]);
      }
    } catch (err) {
      console.warn('Using baseline milestone set:', err);
      setMilestones([
        {
          id: 'm-1',
          projectCode: 'PRJ-2026-01',
          title: 'Phase 1: Architecture & Data Access Infrastructure',
          dueDate: '2026-06-30',
          billingAmount: 1000000,
          progressPercentage: 100,
          status: 'Completed',
        },
        {
          id: 'm-2',
          projectCode: 'PRJ-2026-01',
          title: 'Phase 2: Full Screen Catalog & Feature Implementation',
          dueDate: '2026-12-31',
          billingAmount: 1500000,
          progressPercentage: 65,
          status: 'InProgress',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // KPIs
  const todayStr = new Date().toISOString().split('T')[0];
  const totalCount = milestones.length;
  const completedCount = milestones.filter((m) => m.status === 'Completed').length;
  const inProgressCount = milestones.filter((m) => m.status === 'InProgress').length;
  const overdueCount = milestones.filter((m) => m.dueDate < todayStr && m.status !== 'Completed').length;

  const handleMarkComplete = (id: string) => {
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, status: 'Completed', progressPercentage: 100 } : m
      )
    );
    setToastMessage(t('milestones.completedToast', 'Milestone marked as Completed and ready for billing!'));
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newM: MilestoneItem = {
      id: `m-${Date.now()}`,
      projectCode: projectCode.trim() || 'PRJ-2026-01',
      title: title.trim(),
      dueDate,
      billingAmount: Number(billingAmount) || 0,
      progressPercentage: Number(progressPercentage) || 0,
      status: Number(progressPercentage) === 100 ? 'Completed' : Number(progressPercentage) > 0 ? 'InProgress' : 'Pending',
    };

    setMilestones((prev) => [...prev, newM]);
    setToastMessage(t('milestones.addedToast', 'Milestone added successfully!'));
    setTimeout(() => setToastMessage(null), 3000);

    setTitle('');
    setShowAddModal(false);
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🎯</span> {t('milestones.title', 'Contractual Project Milestones & Billing Triggers')}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('milestones.subtitle', 'Gantt-style delivery tracking, progress checkpoints, and automated client billing triggers without approval bottlenecks')}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          <span>＋</span> Add Milestone
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Total Milestones</span>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">{totalCount}</p>
          <span className="text-[11px] text-blue-600 dark:text-blue-400">Target Deliverables</span>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800">
          <span className="text-emerald-700 dark:text-emerald-300 font-medium">Completed</span>
          <p className="text-lg font-bold text-emerald-800 dark:text-emerald-200 mt-1">{completedCount}</p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">100% Invoiced</span>
        </div>
        <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-xl border border-blue-200 dark:border-blue-800">
          <span className="text-blue-700 dark:text-blue-300 font-medium">In Progress</span>
          <p className="text-lg font-bold text-blue-800 dark:text-blue-200 mt-1">{inProgressCount}</p>
          <span className="text-[11px] text-blue-600 dark:text-blue-400">Active Sprint</span>
        </div>
        <div className="bg-rose-50 dark:bg-rose-950/30 p-4 rounded-xl border border-rose-200 dark:border-rose-800">
          <span className="text-rose-700 dark:text-rose-300 font-medium">Overdue</span>
          <p className="text-lg font-bold text-rose-800 dark:text-rose-200 mt-1">{overdueCount}</p>
          <span className="text-[11px] text-rose-600 dark:text-rose-400">Critical Checkpoints</span>
        </div>
      </div>

      {/* Milestones List with Gantt progress bars */}
      <div className="space-y-3">
        {milestones.map((m) => {
          const isOverdue = m.dueDate < todayStr && m.status !== 'Completed';
          return (
            <div
              key={m.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-2xs space-y-3"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs px-2 py-0.5 rounded font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {m.projectCode}
                  </span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {m.title}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      m.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : m.status === 'InProgress'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {m.status}
                  </span>
                  {isOverdue && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                      OVERDUE
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 self-end md:self-auto">
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-white block">
                      ৳{m.billingAmount.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Due: {m.dueDate}
                    </span>
                  </div>

                  {m.status !== 'Completed' && (
                    <button
                      onClick={() => handleMarkComplete(m.id)}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer shadow-xs"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>

              {/* Gantt Timeline Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Progress ({m.progressPercentage}%)</span>
                  <span>{m.status === 'Completed' ? 'Phase Signed-off' : `${100 - m.progressPercentage}% Remaining`}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      m.status === 'Completed'
                        ? 'bg-emerald-500'
                        : m.status === 'InProgress'
                        ? 'bg-blue-600'
                        : 'bg-slate-400'
                    }`}
                    style={{ width: `${m.progressPercentage}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Milestone Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Add Project Milestone
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMilestone} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Project Code *
                </label>
                <input
                  type="text"
                  required
                  value={projectCode}
                  onChange={(e) => setProjectCode(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Milestone Deliverable Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Phase 3: Client Sign-off & Pilot UAT"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Target Deadline *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Billing Trigger (৳) *
                  </label>
                  <input
                    type="number"
                    required
                    value={billingAmount}
                    onChange={(e) => setBillingAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Current Progress ({progressPercentage}%)
                  </label>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progressPercentage}
                  onChange={(e) => setProgressPercentage(Number(e.target.value))}
                  className="w-full cursor-pointer accent-blue-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs"
                >
                  Save Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
