import { useState, useEffect } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { apiClient } from '../../services/apiClient';

interface WorkflowItem {
  id: string;
  name: string;
  trigger: string;
  steps: string[];
  status: 'Active' | 'Draft';
  lastRun: string;
}

export function WorkflowAndBpmView() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<any[]>('/workflows');
      if (Array.isArray(data)) {
        const mapped: WorkflowItem[] = data.map((w) => {
          let stepList: string[] = [];
          try {
            if (w.stepsJson) {
              const parsed = JSON.parse(w.stepsJson);
              if (Array.isArray(parsed)) {
                stepList = parsed.map((s: any, idx: number) => `${idx + 1}. ${s.role || s.name || 'Approval Step'}`);
              }
            }
          } catch {
            stepList = ['1. Supervisor Review', '2. Executive Approval'];
          }
          if (stepList.length === 0) stepList = ['1. Manager Sign-off'];

          return {
            id: w.id,
            name: w.name,
            trigger: w.triggerEvent || 'OnEntityEvent',
            steps: stepList,
            status: w.isActive ? 'Active' : 'Draft',
            lastRun: 'Active Workflow',
          };
        });
        setWorkflows(mapped);
      }
    } catch (err) {
      console.error('Failed to load workflows:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            <h2 className="text-lg font-bold text-slate-900">Workflows, Approvals & Business Process Automation (BPM)</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Section 30
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Visual workflow triggers, multi-tier approval topologies, delegation rules, and automated event escalation timers.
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
          <TutorialsHub initialModuleKey="Core.BPM" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Workflows List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <span className="text-xs font-bold text-slate-800">Automated Workflow Topologies ({workflows.length})</span>
          <button className="px-3 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700">
            + Design New Workflow
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {workflows.map((wf) => (
            <div key={wf.id} className="p-4 hover:bg-slate-50/60 transition space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{wf.name}</h4>
                  <span className="text-[11px] font-mono text-blue-700">Trigger: {wf.trigger}</span>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {wf.status}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Last fired: {wf.lastRun}</span>
                </div>
              </div>

              {/* Steps badges */}
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {wf.steps.map((st, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                    {st}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

