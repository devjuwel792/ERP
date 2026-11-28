import React, { useState } from 'react';
import {
  ShieldCheck,
  GitBranch,
  UserCheck,
  Plus,
  Clock,
  CheckCircle2,
  DollarSign,
  AlertCircle,
  XCircle,
  ArrowRight
} from 'lucide-react';
import {
  useGetApprovalWorkflowsQuery,
  useCreateApprovalWorkflowMutation,
  useGetApprovalDelegationsQuery,
  useCreateApprovalDelegationMutation,
  type ApprovalWorkflowItem
} from './purchasingApi';
import { useToast } from '../../context/ToastContext';

export function ApprovalWorkflowBuilderView() {
  const toast = useToast();
  const { data: workflows = [], isLoading, refetch } = useGetApprovalWorkflowsQuery();
  const { data: delegations = [], refetch: refetchDelegations } = useGetApprovalDelegationsQuery();
  const [createWf, { isLoading: isCreatingWf }] = useCreateApprovalWorkflowMutation();
  const [createDelegation, { isLoading: isCreatingDelegation }] = useCreateApprovalDelegationMutation();

  const [activeTab, setActiveTab] = useState<'WORKFLOWS' | 'DELEGATIONS'>('WORKFLOWS');
  const [isWfModalOpen, setIsWfModalOpen] = useState(false);
  const [isDelegationModalOpen, setIsDelegationModalOpen] = useState(false);

  // New Workflow State
  const [wfName, setWfName] = useState('');
  const [wfCode, setWfCode] = useState('');
  const [transactionType, setTransactionType] = useState('PurchaseOrder');
  const [approvalMode, setApprovalMode] = useState('Sequential');
  const [minAmount, setMinAmount] = useState(50000);
  const [maxAmount, setMaxAmount] = useState(2000000);
  const [steps, setSteps] = useState([
    { approverRole: 'DepartmentManager', timeoutHours: 24, isMandatory: true },
    { approverRole: 'PurchaseManager', timeoutHours: 48, isMandatory: true }
  ]);

  const handleCreateWf = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createWf({
        workflowName: wfName,
        workflowCode: wfCode || `WF-${Date.now().toString().slice(-4)}`,
        transactionType,
        approvalMode,
        minAmount,
        maxAmount,
        steps
      }).unwrap();
      setIsWfModalOpen(false);
      refetch();
      toast.success('Approval workflow policy created successfully.');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to create workflow.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Governance & Compliance</span>
            <span>•</span>
            <span>Configurable Approval Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Approval Workflow Configuration & Rules
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Build multi-tier sequential, parallel, and amount-threshold approval hierarchies without hardcoding rules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'WORKFLOWS' ? (
            <button
              onClick={() => {
                setWfCode(`WF-${Math.floor(100 + Math.random() * 900)}`);
                setIsWfModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              New Approval Policy Rule
            </button>
          ) : (
            <button
              onClick={() => setIsDelegationModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
            >
              <UserCheck className="w-4 h-4" />
              Assign Delegation
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('WORKFLOWS')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'WORKFLOWS'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          Active Workflows ({workflows.length})
        </button>
        <button
          onClick={() => setActiveTab('DELEGATIONS')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'DELEGATIONS'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Approval Delegations ({delegations.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'WORKFLOWS' ? (
        <div className="grid grid-cols-1 gap-6">
          {isLoading ? (
            <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
              Loading Approval Workflows...
            </div>
          ) : workflows.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
              No approval workflows configured yet.
            </div>
          ) : (
            workflows.map((wf) => (
              <div
                key={wf.id}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white text-base">
                        {wf.workflowName}
                      </span>
                      <span className="text-xs font-mono text-slate-400">({wf.workflowCode})</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>Transaction: <strong className="text-indigo-600 dark:text-indigo-400">{wf.transactionType}</strong></span>
                      <span>Mode: <strong className="text-slate-700 dark:text-slate-300">{wf.approvalMode}</strong></span>
                      <span>Threshold: <strong>৳{wf.minAmount.toLocaleString()} – ৳{wf.maxAmount.toLocaleString()} BDT</strong></span>
                    </div>
                  </div>

                  <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Policy Active
                  </span>
                </div>

                {/* Steps Progression visualizer */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Sequential Approval Steps Hierarchy
                  </span>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {wf.steps.map((step, idx) => (
                      <React.Fragment key={step.id}>
                        <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
                          <div className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs">
                            {step.stepNumber}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">
                              {step.approverRole}
                            </p>
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> SLA: {step.timeoutHours}h
                            </span>
                          </div>
                        </div>
                        {idx < wf.steps.length - 1 && (
                          <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Delegations Table */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Original Approver</th>
                <th className="py-3 px-4">Delegated User</th>
                <th className="py-3 px-4">Start Date</th>
                <th className="py-3 px-4">End Date</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {delegations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No active delegations.
                  </td>
                </tr>
              ) : (
                delegations.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {d.originalApproverName}
                    </td>
                    <td className="py-3 px-4 text-indigo-600 font-medium">
                      {d.delegateUserName}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(d.startDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(d.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{d.reason || '-'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600">
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* New Workflow Modal */}
      {isWfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Governance Policy
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Configure Approval Workflow Rule
                </h3>
              </div>
              <button
                onClick={() => setIsWfModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWf} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Workflow Policy Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Capex Procurement Policy"
                    value={wfName}
                    onChange={(e) => setWfName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Workflow Code
                  </label>
                  <input
                    type="text"
                    value={wfCode}
                    onChange={(e) => setWfCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Transaction Type
                  </label>
                  <select
                    value={transactionType}
                    onChange={(e) => setTransactionType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="PurchaseRequisition">Purchase Requisition (PR)</option>
                    <option value="RequestForQuotation">Request For Quotation (RFQ)</option>
                    <option value="ComparativeStatement">Comparative Statement (CS / ACS)</option>
                    <option value="PurchaseOrder">Purchase Order (PO)</option>
                    <option value="PurchaseBill">Purchase Bill</option>
                    <option value="PurchaseReturn">Purchase Return</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Approval Mode
                  </label>
                  <select
                    value={approvalMode}
                    onChange={(e) => setApprovalMode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="Sequential">Sequential (Level by Level)</option>
                    <option value="Parallel">Parallel (Simultaneous)</option>
                    <option value="Conditional">Conditional (Amount Based)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Min Amount (৳)
                  </label>
                  <input
                    type="number"
                    value={minAmount}
                    onChange={(e) => setMinAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Max Amount (৳)
                  </label>
                  <input
                    type="number"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsWfModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingWf}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isCreatingWf ? 'Saving...' : 'Deploy Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

