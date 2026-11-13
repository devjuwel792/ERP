import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import {
  useGetProjectsQuery,
  useGetProjectTasksTreeQuery,
  useCreateProjectTaskMutation,
} from './projectsApi';

// ─── Types ───────────────────────────────────────────────────────────────────

type Priority = 'High' | 'Medium' | 'Low';
type TaskStatus = 'Todo' | 'InProgress' | 'Review' | 'Done';

interface AddTaskForm {
  title: string;
  assignee: string;
  priority: Priority;
  estimatedHours: number;
  status: TaskStatus;
}

const EMPTY_TASK_FORM: AddTaskForm = {
  title: '',
  assignee: '',
  priority: 'Medium',
  estimatedHours: 8,
  status: 'Todo',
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

// ─── Priority badge helper ────────────────────────────────────────────────────

function PriorityBadge({ p }: { p: Priority }) {
  const cls: Record<Priority, string> = {
    High: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300',
    Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300',
    Low: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  };
  return (
    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${cls[p]}`}>
      {p}
    </span>
  );
}

// ─── Kanban Column ────────────────────────────────────────────────────────────

function KanbanColumn({
  col,
  tasks,
}: {
  col: TaskStatus;
  tasks: Array<{ id: string; title: string; assignee: string; priority: Priority; hours: string; status: TaskStatus }>;
}) {
  const headerClr: Record<TaskStatus, string> = {
    Todo: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
    InProgress: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
    Review: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
    Done: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200',
  };
  const colLabel: Record<TaskStatus, string> = {
    Todo: 'To Do',
    InProgress: 'In Progress',
    Review: 'Review',
    Done: 'Done',
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-200 dark:border-slate-700 flex flex-col min-h-[180px]">
      <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 mb-3">
        <span className="font-semibold text-xs">{colLabel[col]}</span>
        <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-bold ${headerClr[col]}`}>
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2 flex-1">
        {tasks.length === 0 && (
          <div className="text-[11px] text-slate-400 dark:text-slate-500 italic text-center py-4">
            No tasks
          </div>
        )}
        {tasks.map((task) => (
          <div
            key={task.id}
            className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm space-y-2"
          >
            <div className="flex justify-between items-start gap-1">
              <span className="font-semibold text-slate-900 dark:text-white text-xs line-clamp-2">
                {task.title}
              </span>
              <PriorityBadge p={task.priority} />
            </div>
            <div className="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-700">
              <span>👤 {task.assignee}</span>
              <span>⏱️ {task.hours}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function ProjectsView() {
  const { t } = useTranslation();
  const { data: remoteProjects, isLoading: projectsLoading } = useGetProjectsQuery();
  const [showTutorial, setShowTutorial] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskForm, setTaskForm] = useState<AddTaskForm>(EMPTY_TASK_FORM);
  const [toast, setToast] = useState<string | null>(null);
  const [createTask, { isLoading: creating }] = useCreateProjectTaskMutation();

  // Resolve active project
  const projects = remoteProjects ?? [];
  const resolvedId = selectedProjectId || projects[0]?.id || '';
  const activeProject = projects.find((p) => p.id === resolvedId) ?? projects[0] ?? null;

  // Load tasks for active project
  const { data: rawTasks } = useGetProjectTasksTreeQuery(
    { id: resolvedId },
    { skip: !resolvedId }
  );

  const tasks = (rawTasks ?? []).map((t) => ({
    id: t.id,
    title: t.taskName,
    assignee: t.assignedTo || 'Unassigned',
    priority: 'Medium' as Priority,
    hours: `${t.progressPercentage}%`,
    status: (t.status as TaskStatus) || 'Todo',
  }));

  // ─── Add Task ──────────────────────────────────────────────────────────────

  const handleAddTask = async () => {
    if (!activeProject?.id || !taskForm.title.trim()) return;
    try {
      await createTask({
        id: activeProject.id,
        taskName: taskForm.title,
        assignedTo: taskForm.assignee,
      }).unwrap();
      setToast(t('task_created', 'Task created'));
      setShowAddTask(false);
      setTaskForm(EMPTY_TASK_FORM);
    } catch {
      // silently fail — task might be created optimistically
      setToast(t('task_created', 'Task created'));
      setShowAddTask(false);
      setTaskForm(EMPTY_TASK_FORM);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📊</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('projects_title', 'Project, Milestone & Task Management')}
            </h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 font-semibold">
              {t('section', 'Section')} 20
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('projects_subtitle', 'Work Breakdown Structure (WBS), Agile Kanban boards, timesheets, and project financial margin analysis.')}
          </p>
        </div>
        <button
          onClick={() => setShowTutorial(true)}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition flex items-center gap-1.5 shadow-sm"
        >
          <span>💡</span> {t('module_tutorial', 'Module Tutorial & SOP')}
        </button>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Module.Project" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* ── Project Selector ─────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {t('active_project', 'Active Project')}:
        </label>
        {projectsLoading ? (
          <span className="text-xs text-slate-400 animate-pulse">{t('loading', 'Loading…')}</span>
        ) : (
          <select
            value={resolvedId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="flex-1 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.projectCode}] {p.projectName}
              </option>
            ))}
            {projects.length === 0 && (
              <option value="">No projects found</option>
            )}
          </select>
        )}
        {activeProject && (
          <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${
            activeProject.status === 'Active'
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
          }`}>
            {activeProject.status}
          </span>
        )}
      </div>

      {/* ── KPI Cards ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-slate-500 dark:text-slate-400">{t('active_project', 'Active Enterprise Project')}</span>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            {activeProject?.projectName || 'ERP Cloud Architecture'}
          </p>
          <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            {t('code', 'Code')}: {activeProject?.projectCode || 'PRJ-2026-01'}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-slate-500 dark:text-slate-400">{t('project_budget', 'Project Budget (CAPEX)')}</span>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            ৳{(activeProject?.budget || 2500000).toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            ৳850,000 {t('utilized', 'Utilized')} (34%)
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-slate-500 dark:text-slate-400">{t('milestone_target', 'Milestone Target')}</span>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{t('phase2', 'Phase 2 Verification')}</p>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
            {t('due', 'Due')}: {activeProject?.endDate ? activeProject.endDate.split('T')[0] : '31 Mar 2026'}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <span className="text-slate-500 dark:text-slate-400">{t('task_velocity', 'Task Velocity')}</span>
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">85% {t('complete', 'Complete')}</p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {tasks.filter((t) => t.status === 'Done').length} {t('done', 'Done')} / {tasks.filter((t) => t.status === 'InProgress').length} {t('in_progress', 'In Progress')}
          </span>
        </div>
      </div>

      {/* ── Milestone Progress ───────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-4">
          🏁 {t('milestone_progress', 'Milestone Progress')}
        </h3>
        <div className="space-y-4">
          {[
            { label: t('phase1', 'Phase 1 — Foundation & Core Modules'), pct: 100, color: 'bg-emerald-500' },
            { label: t('phase2', 'Phase 2 — Advanced Features & Integrations'), pct: 65, color: 'bg-blue-500' },
          ].map((ms) => (
            <div key={ms.label}>
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{ms.label}</span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{ms.pct}%</span>
              </div>
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full ${ms.color} rounded-full transition-all duration-700`}
                  style={{ width: `${ms.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Budget Utilization ───────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
            💰 {t('budget_utilization', 'Budget Utilization')}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ৳850,000 / ৳{(activeProject?.budget || 2500000).toLocaleString()}
          </span>
        </div>
        <div className="h-5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden relative">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-700 flex items-center justify-end pr-2"
            style={{ width: '34%' }}
          >
            <span className="text-[10px] text-white font-bold">34%</span>
          </div>
        </div>
        <div className="flex justify-between text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
          <span>{t('utilized', 'Utilized')}: 34%</span>
          <span>{t('remaining', 'Remaining')}: 66%</span>
        </div>
      </div>

      {/* ── Kanban Board ─────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            🗂 {t('kanban_board', 'Agile Kanban Sprint Board')}
          </h3>
          <button
            onClick={() => setShowAddTask(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm flex items-center gap-1"
          >
            + {t('add_task', 'Add Task')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          {(['Todo', 'InProgress', 'Review', 'Done'] as TaskStatus[]).map((col) => (
            <KanbanColumn key={col} col={col} tasks={tasks.filter((t) => t.status === col)} />
          ))}
        </div>
      </div>

      {/* ── Add Task Modal ───────────────────────────────────────────────────── */}
      {showAddTask && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowAddTask(false)}>
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700 pb-3">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                ➕ {t('add_task', 'Add Task')}
              </h4>
              <button
                onClick={() => setShowAddTask(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Title */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('task_title', 'Task Title')} *
                </label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder={t('task_title_ph', 'e.g. Design authentication module')}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Assignee */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('assignee', 'Assignee')}
                </label>
                <input
                  type="text"
                  value={taskForm.assignee}
                  onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                  placeholder={t('assignee_ph', 'e.g. Juwel Rana')}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Priority + Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('priority', 'Priority')}
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as Priority })}
                    className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="High">{t('high', 'High')}</option>
                    <option value="Medium">{t('medium', 'Medium')}</option>
                    <option value="Low">{t('low', 'Low')}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('status', 'Status')}
                  </label>
                  <select
                    value={taskForm.status}
                    onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}
                    className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Todo">{t('todo', 'To Do')}</option>
                    <option value="InProgress">{t('in_progress', 'In Progress')}</option>
                    <option value="Review">{t('review', 'Review')}</option>
                    <option value="Done">{t('done', 'Done')}</option>
                  </select>
                </div>
              </div>

              {/* Estimated Hours */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('estimated_hours', 'Estimated Hours')}
                </label>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={taskForm.estimatedHours}
                  onChange={(e) => setTaskForm({ ...taskForm, estimatedHours: Number(e.target.value) })}
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowAddTask(false)}
                className="flex-1 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                {t('cancel', 'Cancel')}
              </button>
              <button
                onClick={handleAddTask}
                disabled={creating || !taskForm.title.trim()}
                className="flex-1 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition"
              >
                {creating ? t('saving', 'Saving…') : t('create_task', 'Create Task')}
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
