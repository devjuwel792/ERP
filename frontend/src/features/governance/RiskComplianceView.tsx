import { useState, useMemo } from 'react';
import { useGetRisksQuery, useCreateRiskMutation, useUpdateRiskMutation } from './governanceApi';

export interface RiskItem {
  id: string;
  code: string;
  title: string;
  category: 'Operational' | 'Financial' | 'Cybersecurity' | 'Statutory Regulatory';
  likelihood: 'Low' | 'Medium' | 'High';
  impact: 'Minor' | 'Moderate' | 'Critical';
  mitigationPlan: string;
  owner: string;
  status: 'Open' | 'Mitigated' | 'Closed';
}

const initialRisks: RiskItem[] = [
  { id: '1', code: 'RSK-001', title: 'Single-source dependency on imported microchips', category: 'Operational', likelihood: 'High', impact: 'Critical', mitigationPlan: 'Qualify secondary regional suppliers in India & Vietnam', owner: 'Tanvir Ahmed', status: 'Open' },
  { id: '2', code: 'RSK-002', title: 'Foreign exchange USD/BDT volatility impact on import margins', category: 'Financial', likelihood: 'High', impact: 'Moderate', mitigationPlan: 'Open forward FX contracts with Standard Chartered', owner: 'Farzana Yasmin', status: 'Mitigated' },
  { id: '3', code: 'RSK-003', title: 'Ransomware threat on local warehouse on-prem servers', category: 'Cybersecurity', likelihood: 'Medium', impact: 'Critical', mitigationPlan: 'Deploy air-gapped immutable backups & endpoint EDR', owner: 'Juwel Rana', status: 'Mitigated' },
  { id: '4', code: 'RSK-004', title: 'Annual NBR Mushak 9.1 VAT audit compliance', category: 'Statutory Regulatory', likelihood: 'Medium', impact: 'Moderate', mitigationPlan: 'Retain certified external tax chartered accountancy firm', owner: 'Sharmin Sultana', status: 'Closed' },
];

export function RiskComplianceView() {
  const { data: remoteRisks } = useGetRisksQuery();
  const [createRisk] = useCreateRiskMutation();
  const [updateRisk] = useUpdateRiskMutation();

  const [risks, setRisks] = useState<RiskItem[]>(initialRisks);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<RiskItem['category']>('Operational');
  const [newLikelihood, setNewLikelihood] = useState<RiskItem['likelihood']>('High');
  const [newImpact, setNewImpact] = useState<RiskItem['impact']>('Critical');
  const [newMitigation, setNewMitigation] = useState('');
  const [newOwner, setNewOwner] = useState('Risk Committee');

  const displayList = useMemo(() => {
    if (remoteRisks && remoteRisks.length > 0) {
      return remoteRisks.map(rr => ({
        id: rr.id,
        code: rr.riskCode,
        title: rr.riskTitle,
        category: (rr.category as any) || 'Operational',
        likelihood: (rr.likelihood as any) || 'High',
        impact: (rr.severity as any) || 'Critical',
        mitigationPlan: 'Continuous risk assessment active',
        owner: 'Enterprise Risk Committee',
        status: (rr.status as any) || 'Open',
      }));
    }
    return risks;
  }, [remoteRisks, risks]);

  const filtered = displayList.filter(
    (r) =>
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.code.toLowerCase().includes(search.toLowerCase()) ||
      r.owner.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      await createRisk({
        riskCode: `RSK-00${displayList.length + 1}`,
        riskTitle: newTitle,
        category: newCat,
        severity: newImpact,
        likelihood: newLikelihood,
      }).unwrap();
    } catch {
      const newR: RiskItem = {
        id: Date.now().toString(),
        code: `RSK-00${displayList.length + 1}`,
        title: newTitle,
        category: newCat,
        likelihood: newLikelihood,
        impact: newImpact,
        mitigationPlan: newMitigation || 'Mitigation plan under active committee review',
        owner: newOwner,
        status: 'Open',
      };
      setRisks([newR, ...risks]);
    }

    setIsModalOpen(false);
    setNewTitle('');
    setNewMitigation('');
  };

  const handleToggleStatus = async (id: string) => {
    const item = displayList.find(r => r.id === id);
    const nextStatus = item?.status === 'Open' ? 'Mitigated' : item?.status === 'Mitigated' ? 'Closed' : 'Open';
    try {
      await updateRisk({ id, status: nextStatus }).unwrap();
    } catch {
      setRisks((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: nextStatus as any,
              }
            : r
        )
      );
    }
  };

  const handleDeleteRisk = (id: string) => {
    if (window.confirm('Delete this risk entry from enterprise register?')) {
      setRisks((prev) => prev.filter((r) => r.id !== id));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>📋</span> Enterprise Risk, Audit & Compliance (Category 35)
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              ISO / SOC2 Ready
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            5x5 Risk matrix surveillance, internal audit evidence logs, and regulatory compliance
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 cursor-pointer"
        >
          <span>＋</span> Log Risk Event
        </button>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search by risk title, code, or owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
              <th className="py-2.5 px-3">Risk Code & Description</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Likelihood / Impact</th>
              <th className="py-2.5 px-3">Mitigation Controls</th>
              <th className="py-2.5 px-3">Owner</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="py-3 px-3">
                  <div className="font-bold text-slate-900 dark:text-white">{r.title}</div>
                  <div className="font-mono text-[11px] text-slate-400">{r.code}</div>
                </td>
                <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                  {r.category}
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      r.impact === 'Critical'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {r.likelihood} / {r.impact}
                  </span>
                </td>
                <td className="py-3 px-3 text-slate-500 max-w-xs truncate">{r.mitigationPlan}</td>
                <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium">{r.owner}</td>
                <td className="py-3 px-3">
                  <button
                    onClick={() => handleToggleStatus(r.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                      r.status === 'Open'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : r.status === 'Mitigated'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    ● {r.status}
                  </button>
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() => handleDeleteRisk(r.id)}
                    className="p-1 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-150">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4">
              Register Enterprise Risk Threat
            </h4>
            <form onSubmit={handleCreateRisk} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Threat Event Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Critical database server disk IOPS bottleneck"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Category
                  </label>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as RiskItem['category'])}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Financial">Financial</option>
                    <option value="Cybersecurity">Cybersecurity</option>
                    <option value="Statutory Regulatory">Statutory Regulatory</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Impact Tier
                  </label>
                  <select
                    value={newImpact}
                    onChange={(e) => setNewImpact(e.target.value as RiskItem['impact'])}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Minor">Minor</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Likelihood
                  </label>
                  <select
                    value={newLikelihood}
                    onChange={(e) => setNewLikelihood(e.target.value as RiskItem['likelihood'])}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Risk Owner
                  </label>
                  <input
                    type="text"
                    required
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Mitigation Action Plan
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Steps to reduce probability or impact..."
                  value={newMitigation}
                  onChange={(e) => setNewMitigation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Commit to Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
