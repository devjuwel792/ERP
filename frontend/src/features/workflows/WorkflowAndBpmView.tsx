import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

interface WorkflowItem {
  id: string;
  name: string;
  trigger: string;
  steps: string[];
  status: 'Active' | 'Draft';
  lastRun: string;
}

const DEMO_WORKFLOWS: WorkflowItem[] = [
  {
    id: 'wf-1',
    name: 'High-Value Purchase Order Approval Matrix',
    trigger: 'OnPurchaseOrderCreated (> ৳500,000)',
    steps: ['1. Department Head Review', '2. Chief Financial Officer Sign-off', '3. Release to Supplier'],
    status: 'Active',
    lastRun: '10 mins ago'
  },
  {
    id: 'wf-2',
    name: 'Employee Leave & Overtime Auto-Escalation',
    trigger: 'OnLeaveApplicationSubmitted',
    steps: ['1. Shift Supervisor Approval', '2. Auto-escalate after 24 hours to HR Manager'],
    status: 'Active',
    lastRun: '1 hour ago'
  },
  {
    id: 'wf-3',
    name: 'Customer Credit Limit Breach Sales Hold',
    trigger: 'OnSalesOrderTotalBreachesCreditLimit',
    steps: ['1. Immediate Order Lock (CreditHold)', '2. Notification to Finance Director for Bank Guarantee Check'],
    status: 'Active',
    lastRun: 'Yesterday'
  }
];

export function WorkflowAndBpmView() {
  const [workflows] = useState<WorkflowItem[]>(DEMO_WORKFLOWS);
  const [showTutorial, setShowTutorial] = useState(false);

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

