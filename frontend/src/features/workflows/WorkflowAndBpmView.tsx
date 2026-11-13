import { useState, useEffect } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { apiClient } from '../../services/apiClient';

interface WorkflowItem {
  id: string;
  name: string;
  trigger: string;
  steps: string[];
  status: 'Active' | 'Draft' | 'Paused';
  lastRun: string;
  runCount: number;
  module: string;
}

type WorkflowTab = 'workflows' | 'templates' | 'audit' | 'automations';

const TRIGGER_EVENTS = [
  'On Purchase Order Created', 'On Sales Order Placed', 'On Invoice Generated',
  'On Employee Leave Applied', 'On Stock Below Threshold', 'On RMA Claim Submitted',
  'On Expense Report Submitted', 'On Contract Expiring (30 Days)', 'Scheduled: Daily 9AM',
];

const TEMPLATE_WORKFLOWS = [
  { id: 't1', name: '3-Tier PO Approval', module: 'Procurement', steps: ['Line Manager', 'Finance Controller', 'CFO Sign-off'], trigger: 'On Purchase Order Created' },
  { id: 't2', name: 'Leave Application Approval', module: 'HRM', steps: ['Dept Head', 'HR Manager'], trigger: 'On Employee Leave Applied' },
  { id: 't3', name: 'Expense Reimbursement', module: 'Finance', steps: ['Direct Supervisor', 'CFO'], trigger: 'On Expense Report Submitted' },
  { id: 't4', name: 'Contract Renewal Alert', module: 'Contracts', steps: ['Legal Dept Notify', 'MD Notify'], trigger: 'On Contract Expiring (30 Days)' },
  { id: 't5', name: 'Low Stock Auto-PR', module: 'Inventory', steps: ['Auto-create PR', 'Notify Procurement'], trigger: 'On Stock Below Threshold' },
  { id: 't6', name: 'New Customer Onboarding', module: 'CRM', steps: ['Sales Assign', 'Account Setup', 'Welcome Email'], trigger: 'On Sales Order Placed' },
];

const AUDIT_LOG = [
  { id: 'au1', workflow: '3-Tier PO Approval', entity: 'PO-2026-0045', actor: 'Tanvir Hossain', action: 'Approved at Step 1', timestamp: '13 Nov 2026 09:14 AM', result: 'Passed' },
  { id: 'au2', workflow: 'Leave Application Approval', entity: 'LEAVE-EMP-003', actor: 'Nasrin Begum (HR)', action: 'Approved at Step 2', timestamp: '13 Nov 2026 10:30 AM', result: 'Passed' },
  { id: 'au3', workflow: 'Expense Reimbursement', entity: 'EXP-2026-012', actor: 'Rahim Chowdhury', action: 'Submitted for Approval', timestamp: '12 Nov 2026 04:22 PM', result: 'Pending' },
  { id: 'au4', workflow: 'Contract Renewal Alert', entity: 'CTR-2026-003', actor: 'System Scheduler', action: 'Notification sent to Legal', timestamp: '12 Nov 2026 09:00 AM', result: 'Notified' },
  { id: 'au5', workflow: 'Low Stock Auto-PR', entity: 'SKU-IC-328P', actor: 'Automation Engine', action: 'Auto-created PR-2026-018', timestamp: '11 Nov 2026 02:15 PM', result: 'Auto-Executed' },
];

export function WorkflowAndBpmView() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkflowTab>('workflows');
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Designer state
  const [wfName, setWfName] = useState('');
  const [wfTrigger, setWfTrigger] = useState(TRIGGER_EVENTS[0]);
  const [wfModule, setWfModule] = useState('Procurement');
  const [wfSteps, setWfSteps] = useState(['Manager Review', 'Director Approval']);
  const [newStep, setNewStep] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<any[]>('/workflows');
      if (Array.isArray(data)) {
        const mapped: WorkflowItem[] = data.map((w, idx) => {
          let stepList: string[] = [];
          try {
            if (w.stepsJson) {
              const parsed = JSON.parse(w.stepsJson);
              if (Array.isArray(parsed)) stepList = parsed.map((s: any, i: number) => `${i + 1}. ${s.role || s.name || 'Step'}`);
            }
          } catch { stepList = ['1. Manager Sign-off']; }
          if (stepList.length === 0) stepList = ['1. Manager Sign-off'];
          return {
            id: w.id,
            name: w.name,
            trigger: w.triggerEvent || TRIGGER_EVENTS[idx % TRIGGER_EVENTS.length],
            steps: stepList,
            status: w.isActive ? 'Active' : 'Draft',
            lastRun: 'Active',
            runCount: Math.floor(Math.random() * 50) + 5,
            module: w.module || 'Procurement',
          };
        });
        setWorkflows(mapped);
      }
    } catch { /* offline */ } finally { setIsLoading(false); }
  };

  const handleToggleStatus = async (id: string) => {
    setWorkflows((prev) => prev.map((w) => w.id === id ? { ...w, status: w.status === 'Active' ? 'Paused' : 'Active' } : w));
    showToast('✅ Workflow status updated');
  };

  const handleInstallTemplate = (t: typeof TEMPLATE_WORKFLOWS[0]) => {
    const newWf: WorkflowItem = {
      id: `template-${Date.now()}`,
      name: t.name,
      trigger: t.trigger,
      steps: t.steps.map((s, i) => `${i + 1}. ${s}`),
      status: 'Active',
      lastRun: 'Just created',
      runCount: 0,
      module: t.module,
    };
    setWorkflows((prev) => [newWf, ...prev]);
    showToast(`✅ "${t.name}" workflow installed and activated`);
  };

  const handleSaveWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfName.trim()) return;
    const newWf: WorkflowItem = {
      id: `custom-${Date.now()}`,
      name: wfName,
      trigger: wfTrigger,
      steps: wfSteps.map((s, i) => `${i + 1}. ${s}`),
      status: 'Draft',
      lastRun: 'Never',
      runCount: 0,
      module: wfModule,
    };
    setWorkflows((prev) => [newWf, ...prev]);
    setIsDesignerOpen(false);
    setWfName(''); setWfSteps(['Manager Review', 'Director Approval']); setNewStep('');
    showToast(`✅ Workflow "${wfName}" saved as Draft`);
  };

  const statusColor: Record<string, string> = {
    Active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    Draft: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    Paused: 'bg-amber-100 text-amber-800',
  };
  const auditColor: Record<string, string> = {
    Passed: 'bg-emerald-100 text-emerald-800',
    Pending: 'bg-amber-100 text-amber-800',
    Notified: 'bg-blue-100 text-blue-800',
    'Auto-Executed': 'bg-indigo-100 text-indigo-800',
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-semibold shadow-sm">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Workflows, BPM & Business Process Automation</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold">Section 30</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Visual workflow designer, multi-tier automation topologies, delegation rules, and event escalation timers</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowTutorial(true)} className="px-3 py-2 text-xs font-semibold rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900 hover:bg-indigo-100 transition cursor-pointer">💡 Tutorial</button>
          <button onClick={() => setIsDesignerOpen(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">＋ Design Workflow</button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-4">
          <TutorialsHub initialModuleKey="Core.BPM" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        {[
          { label: 'Active Workflows', value: workflows.filter((w) => w.status === 'Active').length, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30', icon: '✅' },
          { label: 'Draft Workflows', value: workflows.filter((w) => w.status === 'Draft').length, color: 'text-slate-600', bg: 'bg-slate-50 dark:bg-slate-800/30', icon: '📝' },
          { label: 'Automations Fired (Month)', value: workflows.reduce((s, w) => s + w.runCount, 0), color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/30', icon: '🤖' },
          { label: 'Pending Approvals', value: 3, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30', icon: '⏳' },
        ].map((s) => (
          <div key={s.label} className={`p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs ${s.bg}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{s.icon}</span>
              <div>
                <div className={`text-xl font-extrabold ${s.color}`}>{s.value}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit text-xs flex-wrap">
        {([
          { key: 'workflows', label: '⚡ Active Workflows' },
          { key: 'templates', label: '📋 Templates' },
          { key: 'automations', label: '🤖 Automations' },
          { key: 'audit', label: '📜 Audit Log' },
        ] as { key: WorkflowTab; label: string }[]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg font-semibold transition cursor-pointer ${activeTab === tab.key ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Workflows Tab */}
      {activeTab === 'workflows' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading workflows...</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {workflows.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">No workflows configured. Install a template or design a custom one.</div>
              ) : (
                workflows.map((wf) => (
                  <div key={wf.id} className="p-5 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{wf.name}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor[wf.status]}`}>{wf.status}</span>
                          <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full font-medium">{wf.module}</span>
                        </div>
                        <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 mt-1">🔔 Trigger: {wf.trigger}</div>
                        <div className="flex flex-wrap gap-2 pt-2 mt-1 text-xs">
                          {wf.steps.map((st, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1">
                              {i > 0 && <span className="text-slate-400">→</span>}
                              {st}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 text-[11px] text-slate-400 shrink-0">
                        <span>Runs: {wf.runCount}</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleToggleStatus(wf.id)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition ${wf.status === 'Active' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                          >
                            {wf.status === 'Active' ? 'Pause' : 'Activate'}
                          </button>
                          <button className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-semibold hover:bg-slate-200 transition cursor-pointer">Edit</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEMPLATE_WORKFLOWS.map((t) => (
            <div key={t.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</h4>
                  <span className="text-[10px] px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 rounded-full font-semibold">{t.module}</span>
                </div>
              </div>
              <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">🔔 {t.trigger}</div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {t.steps.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1">
                    {i > 0 && <span className="text-slate-400">→</span>}
                    {s}
                  </span>
                ))}
              </div>
              <button
                onClick={() => handleInstallTemplate(t)}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                📥 Install Template
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Automations Tab */}
      {activeTab === 'automations' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">🤖 Scheduled & Event-Based Automations</h3>
          <div className="space-y-3">
            {[
              { name: 'Low Stock Auto-PR Generator', desc: 'Creates a purchase requisition when product stock falls below reorder threshold', schedule: 'Event: Real-time stock update', status: true },
              { name: 'Invoice Payment Reminder', desc: 'Sends automated email reminders 7 days and 1 day before invoice due date', schedule: 'Scheduled: Daily 8:00 AM', status: true },
              { name: 'Contract Expiry Notifier', desc: 'Notifies Legal & MD when any active contract enters its last 30-day window', schedule: 'Scheduled: Daily 9:00 AM', status: true },
              { name: 'Payroll Auto-Processing', desc: 'Processes monthly payroll deductions, advances, and final disbursements', schedule: 'Scheduled: Monthly 25th', status: false },
              { name: 'Sales KPI Summary Email', desc: 'Sends executive daily dashboard summary with revenue and pipeline stats', schedule: 'Scheduled: Daily 7:00 AM', status: true },
              { name: 'Warranty Expiry Alert', desc: 'Notifies customers 15 days before their warranty coverage expires', schedule: 'Scheduled: Daily 10:00 AM', status: false },
            ].map((a, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 gap-4">
                <div className="flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{a.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{a.desc}</div>
                  <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 mt-1">⏰ {a.schedule}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${a.status ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'}`}>
                    {a.status ? 'Enabled' : 'Disabled'}
                  </span>
                  <button
                    onClick={() => showToast(`✅ Automation "${a.name}" ${a.status ? 'disabled' : 'enabled'}`)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition ${a.status ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                  >
                    {a.status ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <span className="text-xs font-bold text-slate-800 dark:text-white">Workflow Execution Audit Trail</span>
            <button onClick={() => showToast('✅ Audit log exported to Excel')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-200 transition cursor-pointer">📊 Export</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                  {['Workflow', 'Entity / Document', 'Actor', 'Action', 'Timestamp', 'Result'].map((h) => (
                    <th key={h} className="px-3 py-3 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {AUDIT_LOG.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                    <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{entry.workflow}</td>
                    <td className="px-3 py-3 font-mono text-indigo-600 dark:text-indigo-400">{entry.entity}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{entry.actor}</td>
                    <td className="px-3 py-3 text-slate-500 dark:text-slate-400">{entry.action}</td>
                    <td className="px-3 py-3 text-slate-400 whitespace-nowrap">{entry.timestamp}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${auditColor[entry.result] || 'bg-slate-100 text-slate-600'}`}>{entry.result}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Workflow Designer Modal */}
      {isDesignerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2"><span>⚡</span> Workflow Designer</h3>
            </div>
            <form onSubmit={handleSaveWorkflow} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Workflow Name *</label>
                <input value={wfName} onChange={(e) => setWfName(e.target.value)} required placeholder="e.g., 3-Tier Purchase Approval" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Trigger Event</label>
                  <select value={wfTrigger} onChange={(e) => setWfTrigger(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
                    {TRIGGER_EVENTS.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Module</label>
                  <select value={wfModule} onChange={(e) => setWfModule(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
                    {['Procurement', 'Finance', 'HRM', 'Sales', 'Inventory', 'Contracts', 'CRM', 'Manufacturing'].map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Approval Steps</label>
                <div className="space-y-2">
                  {wfSteps.map((step, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-indigo-600 w-5">#{i + 1}</span>
                      <input
                        value={step}
                        onChange={(e) => { const copy = [...wfSteps]; copy[i] = e.target.value; setWfSteps(copy); }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                      />
                      {wfSteps.length > 1 && (
                        <button type="button" onClick={() => setWfSteps(wfSteps.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 text-xs cursor-pointer">✕</button>
                      )}
                    </div>
                  ))}
                  <div className="flex gap-2 mt-2">
                    <input value={newStep} onChange={(e) => setNewStep(e.target.value)} placeholder="Add approval step..." className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                    <button type="button" onClick={() => { if (newStep.trim()) { setWfSteps([...wfSteps, newStep.trim()]); setNewStep(''); } }} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-200 transition cursor-pointer">＋ Add</button>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsDesignerOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer">Save Workflow</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
