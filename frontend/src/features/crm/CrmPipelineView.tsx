import { useState, useEffect, useMemo } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { apiClient } from '../../services/apiClient';
import { useCreateLeadMutation, useUpdateLeadMutation } from './crmApi';

interface LeadCard {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  value: number;
  source: string;
  stage: 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won';
}

const stages = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won'] as const;
const STAGE_COLORS: Record<string, string> = {
  New: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
  Contacted: 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900',
  Qualified: 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900',
  Proposal: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900',
  Won: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900',
};
const STAGE_HEADER: Record<string, string> = {
  New: 'text-slate-700 dark:text-slate-300',
  Contacted: 'text-blue-700 dark:text-blue-300',
  Qualified: 'text-indigo-700 dark:text-indigo-300',
  Proposal: 'text-amber-700 dark:text-amber-300',
  Won: 'text-emerald-700 dark:text-emerald-300',
};
const WIN_PROB: Record<string, number> = { New: 10, Contacted: 25, Qualified: 50, Proposal: 75, Won: 100 };
const SOURCES = ['Cold Call', 'Website Inquiry', 'Referral', 'Trade Show', 'Email Campaign', 'LinkedIn', 'Walk-in'];

export function CrmPipelineView() {
  const [leads, setLeads] = useState<LeadCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [stageFilter, setStageFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [createLead] = useCreateLeadMutation();
  const [updateLead] = useUpdateLeadMutation();

  // Form state
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newValue, setNewValue] = useState('500000');
  const [newSource, setNewSource] = useState('Website Inquiry');
  const [newStage, setNewStage] = useState<LeadCard['stage']>('New');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<any[]>('/crm/leads');
      if (Array.isArray(data)) {
        const mapped: LeadCard[] = data.map((item) => {
          let stage: LeadCard['stage'] = 'New';
          const st = (item.status || '').toLowerCase();
          if (st.includes('contact')) stage = 'Contacted';
          else if (st.includes('qualif')) stage = 'Qualified';
          else if (st.includes('propos')) stage = 'Proposal';
          else if (st.includes('won')) stage = 'Won';
          return {
            id: item.id,
            name: item.name,
            company: item.companyName || item.company || 'Enterprise Client',
            email: item.email || '',
            phone: item.phone || '',
            value: Number(item.estimatedValue ?? 0),
            source: item.source || 'Website Inquiry',
            stage,
          };
        });
        setLeads(mapped);
      }
    } catch {
      // offline fallback
    } finally {
      setIsLoading(false);
    }
  };

  const moveLead = async (id: string, nextStage: typeof stages[number]) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage: nextStage } : l)));
    try {
      await updateLead({ id, status: nextStage }).unwrap();
    } catch {
      // offline
    }
    showToast(`✅ Lead moved to "${nextStage}"`);
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await createLead({
        name: newName,
        companyName: newCompany,
        email: newEmail,
        phone: newPhone,
        source: newSource,
        estimatedValue: parseFloat(newValue) || 0,
      }).unwrap();
      loadLeads();
    } catch {
      // local add fallback
      setLeads((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}`,
          name: newName,
          company: newCompany,
          email: newEmail,
          phone: newPhone,
          value: parseFloat(newValue) || 0,
          source: newSource,
          stage: newStage,
        },
      ]);
    }
    setIsModalOpen(false);
    setNewName(''); setNewCompany(''); setNewEmail(''); setNewPhone(''); setNewValue('500000');
    showToast(`✅ Lead "${newName}" added to pipeline`);
  };

  const totalPipelineValue = leads.reduce((sum, l) => sum + l.value, 0);
  const wonValue = leads.filter((l) => l.stage === 'Won').reduce((s, l) => s + l.value, 0);
  const conversionRate = leads.length ? Math.round((leads.filter((l) => l.stage === 'Won').length / leads.length) * 100) : 0;

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const q = search.toLowerCase();
      const matchSearch = !q || l.name.toLowerCase().includes(q) || l.company.toLowerCase().includes(q);
      const matchStage = stageFilter === 'All' || l.stage === stageFilter;
      return matchSearch && matchStage;
    });
  }, [leads, search, stageFilter]);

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
            <span className="text-2xl">🎯</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">CRM Opportunity & Lead Pipeline</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold">Section 11</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Visual Kanban stages with win probability weighting, deal velocity tracking, and revenue forecasting</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowTutorial(true)} className="px-3 py-2 text-xs font-semibold rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900 hover:bg-indigo-100 transition cursor-pointer">💡 Tutorial</button>
          <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">＋ Add Lead</button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-4">
          <TutorialsHub initialModuleKey="Module.CRM" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
        {[
          { label: 'Total Pipeline', value: `৳${(totalPipelineValue / 1000).toFixed(0)}K`, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-950/30', icon: '📊' },
          { label: 'Won Revenue', value: `৳${(wonValue / 1000).toFixed(0)}K`, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30', icon: '🏆' },
          { label: 'Active Leads', value: leads.filter((l) => l.stage !== 'Won').length, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/30', icon: '🔥' },
          { label: 'Win Rate', value: `${conversionRate}%`, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30', icon: '🎯' },
        ].map((s) => (
          <div key={s.label} className={`p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs ${s.bg}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">{s.icon}</span>
              <div>
                <div className={`text-lg font-extrabold ${s.color}`}>{s.value}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-center">
        <input type="text" placeholder="Search leads..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none" />
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
          {['All', ...stages].map((s) => <option key={s}>{s}</option>)}
        </select>
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {(['kanban', 'list'] as const).map((v) => (
            <button key={v} onClick={() => setViewMode(v)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${viewMode === v ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}>
              {v === 'kanban' ? '🗂️ Kanban' : '📋 List'}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {stages.map((stg) => {
            const stageLeads = filteredLeads.filter((l) => l.stage === stg);
            const stageVal = stageLeads.reduce((s, l) => s + l.value, 0);
            return (
              <div key={stg} className={`rounded-xl p-3 border ${STAGE_COLORS[stg]} space-y-2`}>
                <div className={`flex justify-between items-center pb-2 border-b border-current/10`}>
                  <span className={`font-bold text-xs ${STAGE_HEADER[stg]}`}>{stg}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-white dark:bg-slate-700 font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                    {stageLeads.length}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold pb-1">
                  ৳{(stageVal / 1000).toFixed(0)}K • {WIN_PROB[stg]}% win prob
                </div>
                <div className="space-y-2">
                  {stageLeads.map((l) => (
                    <div key={l.id} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1.5">
                      <div className="font-semibold text-xs text-slate-900 dark:text-white">{l.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{l.company}</div>
                      <div className="text-[10px] text-slate-400">{l.source}</div>
                      <div className="text-xs font-bold text-blue-600 dark:text-blue-400">৳{l.value.toLocaleString()}</div>
                      <div className="pt-2 flex flex-wrap gap-1 border-t border-slate-100 dark:border-slate-800">
                        {stages.filter((s) => s !== stg).map((next) => (
                          <button
                            key={next}
                            onClick={() => moveLead(l.id, next)}
                            className="px-2 py-0.5 text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 rounded-lg text-slate-600 dark:text-slate-300 transition cursor-pointer"
                            title={`Move to ${next}`}
                          >
                            → {next}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {stageLeads.length === 0 && (
                    <div className="py-4 text-center text-[11px] text-slate-400 dark:text-slate-600">Drop leads here</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading CRM leads...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                    {['Lead Name', 'Company', 'Email', 'Phone', 'Source', 'Value', 'Stage', 'Win %', 'Actions'].map((h) => (
                      <th key={h} className="px-3 py-3 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLeads.length === 0 ? (
                    <tr><td colSpan={9} className="py-10 text-center text-slate-400">No leads found</td></tr>
                  ) : (
                    filteredLeads.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{l.name}</td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{l.company}</td>
                        <td className="px-3 py-3 text-slate-500">{l.email || '—'}</td>
                        <td className="px-3 py-3 text-slate-500">{l.phone || '—'}</td>
                        <td className="px-3 py-3 text-slate-500">{l.source}</td>
                        <td className="px-3 py-3 font-bold text-blue-600 dark:text-blue-400">৳{l.value.toLocaleString()}</td>
                        <td className="px-3 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STAGE_COLORS[l.stage]}`}>{l.stage}</span>
                        </td>
                        <td className="px-3 py-3 font-semibold text-emerald-600">{WIN_PROB[l.stage]}%</td>
                        <td className="px-3 py-3">
                          <select onChange={(e) => moveLead(l.id, e.target.value as LeadCard['stage'])} value={l.stage} className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-semibold cursor-pointer text-slate-700 dark:text-slate-200 focus:outline-none">
                            {stages.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Lead Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2"><span>🎯</span> Add New Lead / Opportunity</h3>
            </div>
            <form onSubmit={handleCreateLead} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lead / Contact Name *</label>
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} required placeholder="Full name..." className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company</label>
                  <input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="Company name" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Deal Value (৳)</label>
                  <input type="number" value={newValue} onChange={(e) => setNewValue(e.target.value)} min="0" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="contact@company.com" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                  <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+880..." className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lead Source</label>
                  <select value={newSource} onChange={(e) => setNewSource(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
                    {SOURCES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Initial Stage</label>
                  <select value={newStage} onChange={(e) => setNewStage(e.target.value as LeadCard['stage'])} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none cursor-pointer text-slate-700 dark:text-slate-200">
                    {stages.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer">Add to Pipeline</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
