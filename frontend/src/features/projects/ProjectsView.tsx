import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import {
  useGetProjectsQuery,
  useCreateProjectTaskMutation,
} from './projectsApi';
import { apiClient } from '../../services/apiClient';

interface TaskItem {
  id: string;
  title: string;
  assignee: string;
  priority: 'High' | 'Medium' | 'Low';
  hours: string;
  status: 'Todo' | 'InProgress' | 'Review' | 'Done';
}

export function ProjectsView() {
  const { t } = useTranslation();
  const { data: remoteProjects, isLoading } = useGetProjectsQuery();
  const [createProjectTask] = useCreateProjectTaskMutation();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form State for new task
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [taskHours, setTaskHours] = useState('8');
  const [taskStatus, setTaskStatus] = useState<'Todo' | 'InProgress' | 'Review' | 'Done'>('Todo');

  useEffect(() => {
    if (remoteProjects && remoteProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(remoteProjects[0].id);
    }
  }, [remoteProjects, selectedProjectId]);

  const activeProject = remoteProjects?.find((p) => p.id === selectedProjectId) || remoteProjects?.[0] || null;

  useEffect(() => {
    if (activeProject?.id) {
      loadProjectTasks(activeProject.id);
    } else {
      // Default sample tasks if none
      setTasks([
        { id: 't-1', title: 'PostgreSQL 17 Schema Tuning & Partitioning', assignee: 'Database Lead', priority: 'High', hours: '12/16 hrs', status: 'InProgress' },
        { id: 't-2', title: 'PowerSync OPFS SQLite offline store verification', assignee: 'Frontend Architect', priority: 'High', hours: '8/8 hrs', status: 'Done' },
        { id: 't-3', title: 'Dapper UnitOfWork transaction isolation tests', assignee: 'Backend Specialist', priority: 'Medium', hours: '4/8 hrs', status: 'Review' },
        { id: 't-4', title: 'Velzon Sidebar Dark/Light Theme Persistence', assignee: 'UI Engineer', priority: 'Low', hours: '0/4 hrs', status: 'Todo' },
      ]);
    }
  }, [activeProject?.id]);

  const loadProjectTasks = async (projectId: string) => {
    try {
      const data = await apiClient.get<any[]>(`/projects/${projectId}/tasks`);
      if (Array.isArray(data) && data.length > 0) {
        const mapped: TaskItem[] = data.map((t) => ({
          id: t.id || String(Math.random()),
          title: t.taskName || t.title || 'Project Task',
          assignee: t.assignedTo || 'Unassigned',
          priority: (t.priority as any) || 'Medium',
          hours: `${t.actualHours ?? 0}/${t.estimatedHours ?? 8} hrs`,
          status: (t.status as any) || 'InProgress',
        }));
        setTasks(mapped);
      } else {
        setTasks([
          { id: 't-1', title: 'Enterprise Core Module Initialization', assignee: 'Architect', priority: 'High', hours: '14/20 hrs', status: 'InProgress' },
          { id: 't-2', title: 'REST Controller & Dapper Command Handlers', assignee: 'Senior Engineer', priority: 'Medium', hours: '8/8 hrs', status: 'Done' },
          { id: 't-3', title: 'Client Sign-off & Automated UAT Validation', assignee: 'QA Lead', priority: 'Low', hours: '0/10 hrs', status: 'Todo' },
        ]);
      }
    } catch (err) {
      console.warn('Using fallback tasks for project:', err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: taskTitle.trim(),
      assignee: taskAssignee.trim() || 'Project Engineer',
      priority: taskPriority,
      hours: `0/${taskHours} hrs`,
      status: taskStatus,
    };

    setTasks((prev) => [newTask, ...prev]);

    if (activeProject?.id) {
      try {
        await createProjectTask({
          id: activeProject.id,
          taskName: taskTitle.trim(),
          assignedTo: taskAssignee.trim(),
        }).unwrap();
      } catch (err) {
        console.warn('Backend sync deferred, task stored locally:', err);
      }
    }

    setToastMessage(t('projects.taskCreatedSuccess', 'Task created successfully!'));
    setTimeout(() => setToastMessage(null), 3000);

    // Reset & close
    setTaskTitle('');
    setTaskAssignee('');
    setTaskHours('8');
    setTaskPriority('Medium');
    setTaskStatus('Todo');
    setShowAddTaskModal(false);
  };

  const projectBudget = activeProject?.budget || 2500000;
  const utilizedBudget = Math.round(projectBudget * 0.34);

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📊</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('projects.title', 'Project, Milestone & Task Management')}
            </h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 font-semibold">
              WBS & Agile
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('projects.subtitle', 'Work Breakdown Structure (WBS), Agile Kanban sprint boards, timesheets, and margin analysis.')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Project Switcher */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Project:</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {remoteProjects && remoteProjects.length > 0 ? (
                remoteProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectName || p.projectCode || p.id}
                  </option>
                ))
              ) : (
                <option value="">ERP Cloud Architecture (PRJ-2026-01)</option>
              )}
            </select>
          </div>

          <button
            onClick={() => setShowTutorial(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition flex items-center gap-1.5 shadow-2xs"
          >
            <span>💡</span> SOP
          </button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Module.Project" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Project KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Active Enterprise Project</span>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            {activeProject?.projectName || 'ERP Cloud Architecture'}
          </p>
          <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            Code: {activeProject?.projectCode || 'PRJ-2026-01'}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Project Budget (CAPEX)</span>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
            ৳{projectBudget.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            ৳{utilizedBudget.toLocaleString()} Utilized (34%)
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Milestone Target</span>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">Phase 2 Verification</p>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">Due: 31 March 2026</span>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Task Velocity</span>
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">85% Complete</p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {tasks.filter((t) => t.status === 'Done').length} Done / {tasks.filter((t) => t.status === 'InProgress').length} In Progress
          </span>
        </div>
      </div>

      {/* Milestone Progress & Budget Utilization Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Milestone Progress Bars */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Contractual Milestones Progress
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">2 Active Targets</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Phase 1: Architecture, Dapper Data Access & Database DDL</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">100%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full w-full transition-all duration-500"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Phase 2: Screen Catalog & Real-time POS/Inventory Integration</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">65%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full rounded-full w-[65%] transition-all duration-500"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Utilization Bar */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              CAPEX Budget Utilization
            </h3>
            <span className="text-[11px] text-blue-600 dark:text-blue-400 font-bold">34% Allocated</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Disbursed: ৳{utilizedBudget.toLocaleString()}</span>
              <span>Total Cap: ৳{projectBudget.toLocaleString()}</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full w-[34%] transition-all duration-500"></div>
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 pt-1">
              <span>Remaining Headroom: ৳{(projectBudget - utilizedBudget).toLocaleString()}</span>
              <span className="text-emerald-500 font-semibold">Under Budget</span>
            </div>
          </div>
        </div>
      </div>

      {/* Agile Kanban Sprint Board */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Agile Kanban Sprint Board
            </h3>
            <p className="text-[11px] text-slate-400">
              Instant task progress tracking without approval bottlenecks
            </p>
          </div>
          <button
            onClick={() => setShowAddTaskModal(true)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>+</span> Add Task
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          {(['Todo', 'InProgress', 'Review', 'Done'] as const).map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-200/80 dark:border-slate-700/80 flex flex-col min-h-[320px]"
              >
                <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200">
                  <span>{col === 'InProgress' ? 'In Progress' : col}</span>
                  <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] flex items-center justify-center">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5 mt-3 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="h-24 flex items-center justify-center text-slate-400 text-[11px] border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                      No tasks in this lane
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2 hover:border-blue-400 dark:hover:border-blue-500 transition cursor-grab"
                      >
                        <div className="flex justify-between items-start gap-1">
                          <span className="font-semibold text-slate-900 dark:text-white line-clamp-2">
                            {task.title}
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
                              task.priority === 'High'
                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : task.priority === 'Medium'
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span>👤 {task.assignee}</span>
                          <span>⏱️ {task.hours}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Add Sprint Task to {activeProject?.projectCode || 'Project'}
              </h3>
              <button
                onClick={() => setShowAddTaskModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Implement Dapper UnitOfWork query generator"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Assignee
                </label>
                <input
                  type="text"
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  placeholder="e.g. Lead Engineer"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={taskHours}
                    onChange={(e) => setTaskHours(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Initial Status
                </label>
                <select
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Todo">Todo</option>
                  <option value="InProgress">In Progress</option>
                  <option value="Review">Review</option>
                  <option value="Done">Done</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
