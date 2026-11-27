import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';

export function AnalyticsAndBiView() {
  const { confirm } = useConfirm();
  const toast = useToast();
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState<{ answer: string; action: string; anomaly?: string } | null>({
    answer: 'Top 3 highest gross margin products this quarter: 1) Custom Controller Box (+42%), 2) Enterprise Microcontroller (+38%), 3) Industrial Sensors (+31%).',
    action: 'Consider expanding production capacity on Assembly Line 1.',
    anomaly: undefined
  });
  const [isAsking, setIsAsking] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  const handleAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;

    setIsAsking(true);
    setTimeout(() => {
      setIsAsking(false);
      const lower = aiPrompt.toLowerCase();
      if (lower.includes('stock') || lower.includes('inventory')) {
        setAiResponse({
          answer: 'Inventory Forecast Alert: 2 components will drop below safety threshold within 5 days.',
          action: 'Approve draft purchase requisition to Global Dell Distribution BD.',
          anomaly: 'Low stock velocity breach on IC-328P microcontrollers.'
        });
      } else if (lower.includes('anomaly') || lower.includes('duplicate')) {
        setAiResponse({
          answer: 'Audit Anomaly Engine: 1 supplier invoice from Global Dell has an identical PO reference.',
          action: 'Perform 3-way matching inspection before fund disbursement.',
          anomaly: 'Duplicate bill timestamp within 48 hours.'
        });
      } else {
        setAiResponse({
          answer: `Natural language query parsed: "${aiPrompt}". Aggregating cross-module general ledger, sales, and inventory data cubes.`,
          action: 'Review drill-down metrics in financial executive dashboards.',
          anomaly: undefined
        });
      }
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧠</span>
            <h2 className="text-lg font-bold text-slate-900">Business Intelligence (BI) & Assistive AI</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Sections 29 & 38
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Cross-module OLAP cubes, dynamic pivot queries, natural language AI inquiries, anomaly detection, and human-in-the-loop governance.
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
          <TutorialsHub initialModuleKey="Module.BI" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Assistive AI Data Assistant (Human-in-the-Loop) */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">✨</span>
            <div>
              <h3 className="font-bold text-sm">Natural Language ERP Intelligence Assistant</h3>
              <p className="text-xs text-blue-200/80">Governed AI Engine: Zero unconfirmed mutations. Strictly assistive with human approval.</p>
            </div>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-semibold">
            Human Confirmation Enforced
          </span>
        </div>

        <form onSubmit={handleAskAi} className="flex gap-2">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask anything, e.g. 'Show me top products by margin', 'Check for duplicate bills'..."
            className="flex-1 text-xs px-3.5 py-2.5 rounded-lg bg-white/10 text-white placeholder-blue-200/60 border border-white/20 focus:outline-hidden focus:ring-2 focus:ring-blue-400"
          />
          <button
            type="submit"
            disabled={isAsking}
            className="px-4 py-2.5 bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs rounded-lg transition disabled:opacity-50"
          >
            {isAsking ? 'Thinking...' : 'Ask AI'}
          </button>
        </form>

        {aiResponse && (
          <div className="bg-white/10 border border-white/20 rounded-lg p-4 space-y-2 text-xs">
            <p className="text-blue-100 leading-relaxed font-medium">{aiResponse.answer}</p>
            {aiResponse.anomaly && (
              <div className="bg-amber-500/20 border border-amber-400/40 text-amber-200 p-2.5 rounded text-[11px] flex items-center gap-2">
                <span>⚠️</span>
                <span><strong>Anomaly Detected:</strong> {aiResponse.anomaly}</span>
              </div>
            )}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="text-blue-200">Recommended Action: {aiResponse.action}</span>
              <button
                type="button"
                onClick={async () => {
                  const confirmed = await confirm({
                    title: 'Approve & Execute Recommendation?',
                    message: 'Action will be logged for manager review with human confirmation.',
                    type: 'success',
                    confirmText: 'Approve & Log',
                    cancelText: 'Cancel',
                  });
                  if (confirmed) {
                    toast.success('Action logged for manager review.');
                  }
                }}
                className="px-2.5 py-1 bg-white text-blue-900 font-bold rounded hover:bg-blue-50 transition cursor-pointer"
              >
                Approve & Execute
              </button>
            </div>
          </div>
        )}
      </div>

      {/* BI Analytics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
          <span className="font-bold text-slate-800">Quarterly Revenue vs Operating Expenses</span>
          <div className="h-28 bg-slate-50 rounded-lg border border-slate-200/80 flex items-end justify-around p-3 gap-2">
            <div className="w-10 bg-blue-500 rounded-t h-[75%] relative group">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-700">৳7.5M</span>
            </div>
            <div className="w-10 bg-rose-400 rounded-t h-[45%] relative group">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-700">৳4.5M</span>
            </div>
            <div className="w-10 bg-emerald-500 rounded-t h-[60%] relative group">
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-700">৳6.0M</span>
            </div>
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Q1 Revenue</span>
            <span>Q1 OPEX</span>
            <span>Net Margin</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
          <span className="font-bold text-slate-800">Working Capital & Cash Liquidity</span>
          <div className="space-y-2 pt-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Cash at Bank (BRAC & City):</span>
              <span className="font-bold text-slate-800">৳ 8,450,000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Accounts Receivable (0-30d):</span>
              <span className="font-bold text-emerald-600">+ ৳ 4,200,000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Accounts Payable Due:</span>
              <span className="font-bold text-rose-600">- ৳ 2,150,000</span>
            </div>
            <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-slate-900">
              <span>Net Available Capital:</span>
              <span className="text-blue-700">৳ 10,500,000</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
          <span className="font-bold text-slate-800">Inventory Stock Valuation (FIFO/WAC)</span>
          <div className="space-y-2 pt-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Central Warehouse Stock:</span>
              <span className="font-bold text-slate-800">৳ 12,800,000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Narayanganj Plant WIP:</span>
              <span className="font-bold text-slate-800">৳ 3,450,000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">In-Transit Consignments:</span>
              <span className="font-bold text-indigo-600">৳ 850,000</span>
            </div>
            <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-slate-900">
              <span>Total Inventory Value:</span>
              <span className="text-emerald-700">৳ 17,100,000</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

