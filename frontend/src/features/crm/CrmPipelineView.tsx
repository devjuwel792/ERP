import { useState, useEffect } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { apiClient } from '../../services/apiClient';

interface LeadCard {
  id: string;
  name: string;
  company: string;
  value: number;
  stage: 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won';
}

const stages = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won'] as const;

export function CrmPipelineView() {
  const [leads, setLeads] = useState<LeadCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);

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
          else stage = 'New';

          return {
            id: item.id,
            name: item.name,
            company: item.companyName || item.company || 'Enterprise Client',
            value: Number(item.estimatedValue ?? 0),
            stage,
          };
        });
        setLeads(mapped);
      }
    } catch (err) {
      console.error('Failed to load CRM leads:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const moveLead = async (id: string, nextStage: typeof stages[number]) => {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, stage: nextStage } : l));
    try {
      await apiClient.put(`/crm/leads/${id}`, { status: nextStage });
    } catch (err) {
      console.error('Failed to update lead status:', err);
    }
  };

  const totalPipelineValue = leads.reduce((sum, l) => sum + l.value, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">CRM Opportunity & Lead Pipeline (Section 11)</h2>
          <p className="text-xs text-slate-500">Visual Kanban stages with win probability weighting and value velocity</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowTutorial(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1 shadow-2xs"
          >
            <span>💡</span> Tutorial
          </button>
          <div className="text-right">
            <span className="text-xs text-slate-500 block">Total Pipeline Value</span>
            <span className="text-base font-bold text-emerald-600">৳ {totalPipelineValue.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Module.CRM" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {stages.map(stg => {
          const stageLeads = leads.filter(l => l.stage === stg);
          const stageVal = stageLeads.reduce((s, l) => s + l.value, 0);

          return (
            <div key={stg} className="bg-slate-100 rounded-lg p-3 border border-slate-200 space-y-2">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="font-bold text-xs text-slate-800">{stg}</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-white font-bold text-slate-600 border">
                  {stageLeads.length}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-medium pb-1">
                ৳ {stageVal.toLocaleString()}
              </div>

              <div className="space-y-2">
                {stageLeads.map(l => (
                  <div key={l.id} className="bg-white p-3 rounded border border-slate-200 shadow-2xs space-y-1">
                    <div className="font-semibold text-xs text-slate-900">{l.name}</div>
                    <div className="text-[11px] text-slate-500">{l.company}</div>
                    <div className="text-xs font-bold text-blue-600 mt-1">৳ {l.value.toLocaleString()}</div>
                    
                    <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                      <span className="text-[9px] text-slate-400">Move:</span>
                      <div className="flex gap-1">
                        {stages.filter(s => s !== stg).map(next => (
                          <button
                            key={next}
                            onClick={() => moveLead(l.id, next)}
                            className="px-1.5 py-0.5 text-[9px] font-semibold bg-slate-100 hover:bg-slate-200 rounded text-slate-600"
                            title={`Move to ${next}`}
                          >
                            {next[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

