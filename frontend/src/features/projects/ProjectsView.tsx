import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { useGetProjectsQuery } from './projectsApi';

interface TaskItem {
  id: string;
  title: string;
  assignee: string;
  priority: 'High' | 'Medium' | 'Low';
  hours: string;
  status: 'Todo' | 'InProgress' | 'Review' | 'Done';
}

const DEMO_TASKS: TaskItem[] = [
  {
    id: 't-1',
    title: 'PostgreSQL 17 Schema & Seed Implementation',
    assignee: 'Juwel Rana',
    priority: 'High',
    hours: '8/8 hrs',
    status: 'Done'
  },
  {
    id: 't-2',
    title: 'Dapper UnitOfWork & Repository Handlers',
    assignee: 'Juwel Rana',
    priority: 'High',
    hours: '12/12 hrs',
    status: 'Done'
  },
  {
    id: 't-3',
    title: 'Interactive Tutorials Knowledge Hub for Sections 1 to 28',
    assignee: 'Antigravity AI',
    priority: 'High',
    hours: '6/6 hrs',
    status: 'InProgress'
  },
  {
    id: 't-4',
    title: 'Offline PowerSync OPFS Reconnection Testing',
    assignee: 'Tanvir Ahmed',
    priority: 'Medium',
    hours: '4/8 hrs',
    status: 'Todo'
  }
];

export function ProjectsView() {
  const { data: remoteProjects } = useGetProjectsQuery();
  const [tasks] = useState<TaskItem[]>(DEMO_TASKS);
  const [showTutorial, setShowTutorial] = useState(false);

  const activeProject = remoteProjects && remoteProjects.length > 0 ? remoteProjects[0] : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">📊</span>
            <h2 className="text-lg font-bold text-slate-900">Project, Milestone & Task Management</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Section 20
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Work Breakdown Structure (WBS), Agile Kanban boards, timesheets, and project financial margin analysis.
          </p>
        </div>

        <button
          onClick={() => setShowTutorial(true)}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition flex items-center gap-1.5 shadow-2xs"
        >
          <span>💡</span> Module Tutorial & SOP
        </button>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Module.Project" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Project KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-500">Active Enterprise Project</span>
          <p className="text-sm font-bold text-slate-900 mt-1">{activeProject?.projectName || 'ERP Cloud Architecture'}</p>
          <span className="text-[11px] text-blue-600 font-medium">Code: {activeProject?.projectCode || 'PRJ-2026-01'}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-500">Project Budget (CAPEX)</span>
          <p className="text-sm font-bold text-slate-900 mt-1">৳{(activeProject?.budget || 2500000).toLocaleString()}</p>
          <span className="text-[11px] text-emerald-600 font-medium">৳850,000 Utilized (34%)</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-500">Milestone Target</span>
          <p className="text-sm font-bold text-slate-900 mt-1">Phase 2 Verification</p>
          <span className="text-[11px] text-indigo-600 font-medium">Due: 31 March 2026</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-500">Task Velocity</span>
          <p className="text-sm font-bold text-emerald-600 mt-1">85% Complete</p>
          <span className="text-[11px] text-slate-500">3 Done / 1 In Progress</span>
        </div>
      </div>

      {/* Agile Kanban Board */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Agile Kanban Sprint Board</h3>
          <button className="px-3 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700">
            + Add Task
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          {(['Todo', 'InProgress', 'Review', 'Done'] as const).map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="bg-slate-50/80 rounded-xl p-3 border border-slate-200/80 flex flex-col">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200 font-bold text-slate-700">
                  <span>{col === 'InProgress' ? 'In Progress' : col}</span>
                  <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 text-[11px] flex items-center justify-center">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2 mt-3 flex-1">
                  {colTasks.map((task) => (
                    <div key={task.id} className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-2">
                      <div className="flex justify-between items-start gap-1">
                        <span className="font-semibold text-slate-900 line-clamp-2">{task.title}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase shrink-0 ${
                            task.priority === 'High' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                        <span>👤 {task.assignee}</span>
                        <span>⏱️ {task.hours}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

