import { useState, useMemo } from 'react';
import { useGetIncomingInspectionsQuery } from './manufacturingApi';
import { CheckCircle2, Plus, X, Search, Eye, AlertCircle, XCircle, Clock, ShieldCheck } from 'lucide-react';

export interface QualityInspection {
  id: string;
  inspectionNo: string;
  targetType: 'IncomingRaw' | 'WorkOrderFinished' | 'FinalDispatch';
  referenceNo: string;
  itemName: string;
  inspectorName: string;
  inspectionDate: string;
  sampleSize: number;
  passedCount: number;
  defectCount: number;
  defectTypes: string;
  verdict: 'PASSED' | 'FAILED' | 'CONDITIONAL';
}

const SEED_INSPECTIONS: QualityInspection[] = [
  {
    id: 'QI001', inspectionNo: 'QI-2026-0401', targetType: 'IncomingRaw', referenceNo: 'PO-2026-0210',
    itemName: 'Intel Xeon Platinum 8380 CPUs (Lot 4)', inspectorName: 'Engr. Maksudul Hoque',
    inspectionDate: '2026-11-12', sampleSize: 20, passedCount: 20, defectCount: 0,
    defectTypes: 'None', verdict: 'PASSED',
  },
  {
    id: 'QI002', inspectionNo: 'QI-2026-0402', targetType: 'WorkOrderFinished', referenceNo: 'WO-2026-0155',
    itemName: '24-Port Switch PCB Assemblies', inspectorName: 'Farhana Sultana',
    inspectionDate: '2026-11-12', sampleSize: 50, passedCount: 46, defectCount: 4,
    defectTypes: 'Cold solder joints on port 18 (2 units), misaligned LED (2 units)', verdict: 'CONDITIONAL',
  },
  {
    id: 'QI003', inspectionNo: 'QI-2026-0403', targetType: 'IncomingRaw', referenceNo: 'PO-2026-0218',
    itemName: 'Bare Solid Copper 23 AWG Wire (3 Drums)', inspectorName: 'Engr. Maksudul Hoque',
    inspectionDate: '2026-11-13', sampleSize: 10, passedCount: 7, defectCount: 3,
    defectTypes: 'Tensile elongation below ASTM B3 spec; sheath micro-pinholes', verdict: 'FAILED',
  },
  {
    id: 'QI004', inspectionNo: 'QI-2026-0404', targetType: 'FinalDispatch', referenceNo: 'SO-2026-0501',
    itemName: 'Enterprise Server R740 Pre-Shipment Audit', inspectorName: 'Sharif Ahmed',
    inspectionDate: '2026-11-13', sampleSize: 8, passedCount: 8, defectCount: 0,
    defectTypes: 'Zero defects. Burn-in diagnostic: 100% PASS', verdict: 'PASSED',
  },
];

const VERDICT_STYLES: Record<string, { cls: string; icon: React.ReactNode }> = {
  PASSED: { cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300', icon: <CheckCircle2 className="w-3 h-3" /> },
  FAILED: { cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300', icon: <XCircle className="w-3 h-3" /> },
  CONDITIONAL: { cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', icon: <AlertCircle className="w-3 h-3" /> },
};

interface CreateInspectionForm {
  referenceNo: string;
  itemName: string;
  targetType: QualityInspection['targetType'];
  sampleSize: string;
  passedCount: string;
  defectCount: string;
  defectTypes: string;
  inspectorName: string;
}

export function QualityInspectionQmsView() {
  const { data: remoteInspections } = useGetIncomingInspectionsQuery();
  const [localInspections, setLocalInspections] = useState<QualityInspection[]>(SEED_INSPECTIONS);
  const [search, setSearch] = useState('');
  const [filterVerdict, setFilterVerdict] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [selectedInspection, setSelectedInspection] = useState<QualityInspection | null>(null);
  const [form, setForm] = useState<CreateInspectionForm>({
    referenceNo: '', itemName: '', targetType: 'IncomingRaw', sampleSize: '25', passedCount: '25', defectCount: '0', defectTypes: '', inspectorName: ''
  });

  const displayInspections = useMemo(() => {
    const remapped: QualityInspection[] = (remoteInspections || []).map((ri: any) => ({
      id: ri.id,
      inspectionNo: ri.inspectionNo || `QI-${ri.id.slice(0, 8)}`,
      targetType: (ri.targetType as QualityInspection['targetType']) || 'IncomingRaw',
      referenceNo: ri.referenceNo || 'PO-2026-001',
      itemName: ri.itemName || 'Material Batch',
      inspectorName: ri.inspector || 'QC Inspector',
      inspectionDate: ri.inspectionDate ? ri.inspectionDate.split('T')[0] : '2026-11-13',
      sampleSize: ri.sampleSize || 25,
      passedCount: ri.passedCount || 25,
      defectCount: ri.defectCount || 0,
      defectTypes: ri.defectNotes || 'None',
      verdict: (ri.verdict as QualityInspection['verdict']) || 'PASSED',
    }));
    return remapped.length > 0 ? remapped : localInspections;
  }, [remoteInspections, localInspections]);

  const filtered = useMemo(() => {
    return displayInspections.filter(i => {
      const matchSearch = (i.inspectionNo + ' ' + i.referenceNo + ' ' + i.itemName + ' ' + i.inspectorName).toLowerCase().includes(search.toLowerCase());
      const matchVerdict = filterVerdict === 'All' || i.verdict === filterVerdict;
      const matchType = filterType === 'All' || i.targetType === filterType;
      return matchSearch && matchVerdict && matchType;
    });
  }, [displayInspections, search, filterVerdict, filterType]);

  const handleCreate = () => {
    if (!form.referenceNo || !form.itemName) return;
    const sample = Number(form.sampleSize) || 1;
    const defects = Number(form.defectCount) || 0;
    const passed = Math.max(0, sample - defects);
    const verdict: QualityInspection['verdict'] = defects === 0 ? 'PASSED' : defects / sample > 0.1 ? 'FAILED' : 'CONDITIONAL';

    const newI: QualityInspection = {
      id: `QI${Date.now()}`,
      inspectionNo: `QI-2026-${String(localInspections.length + 405).padStart(4, '0')}`,
      targetType: form.targetType,
      referenceNo: form.referenceNo,
      itemName: form.itemName,
      inspectorName: form.inspectorName || 'QC Staff',
      inspectionDate: new Date().toISOString().split('T')[0],
      sampleSize: sample,
      passedCount: passed,
      defectCount: defects,
      defectTypes: form.defectTypes || (defects === 0 ? 'None' : 'Minor defects logged'),
      verdict,
    };
    setLocalInspections(prev => [newI, ...prev]);
    setForm({ referenceNo: '', itemName: '', targetType: 'IncomingRaw', sampleSize: '25', passedCount: '25', defectCount: '0', defectTypes: '', inspectorName: '' });
    setShowModal(false);
  };

  const passedCount = displayInspections.filter(i => i.verdict === 'PASSED').length;
  const failedCount = displayInspections.filter(i => i.verdict === 'FAILED').length;
  const passRate = displayInspections.length > 0 ? Math.round((passedCount / displayInspections.length) * 100) : 100;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-500" />
            Quality Assurance & QMS Inspections
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Incoming raw material QC, in-line assembly sampling, and pre-dispatch AQL 2.5 audit logs
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Log QC Inspection
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Audits', value: displayInspections.length, icon: <ShieldCheck className="w-5 h-5 text-blue-500" />, color: 'text-slate-900 dark:text-white' },
          { label: 'AQL Pass Rate', value: `${passRate}%`, icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Batches Passed', value: passedCount, icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Rejections / Holds', value: failedCount + displayInspections.filter(i => i.verdict === 'CONDITIONAL').length, icon: <XCircle className="w-5 h-5 text-rose-500" />, color: 'text-rose-600 dark:text-rose-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">{card.icon}</div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{card.label}</div>
              <div className={`text-xl font-extrabold ${card.color}`}>{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by report no, PO/WO ref, material or inspector..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
        >
          {['All', 'IncomingRaw', 'WorkOrderFinished', 'FinalDispatch'].map(t => (
            <option key={t} value={t}>{t === 'All' ? 'All Stages' : t}</option>
          ))}
        </select>
        <select
          value={filterVerdict}
          onChange={e => setFilterVerdict(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
        >
          {['All', 'PASSED', 'CONDITIONAL', 'FAILED'].map(v => (
            <option key={v} value={v}>{v === 'All' ? 'All Verdicts' : v}</option>
          ))}
        </select>
      </div>

      {/* Inspection Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">Inspection #</th>
                <th className="px-4 py-3 text-left font-semibold">Stage</th>
                <th className="px-4 py-3 text-left font-semibold">Item & Lot Reference</th>
                <th className="px-4 py-3 text-left font-semibold">Inspector</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-center font-semibold">Sample (Units)</th>
                <th className="px-4 py-3 text-center font-semibold">Defects</th>
                <th className="px-4 py-3 text-left font-semibold">Verdict</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No QC inspection logs found
                  </td>
                </tr>
              ) : filtered.map(i => {
                const v = VERDICT_STYLES[i.verdict] || VERDICT_STYLES.PASSED;
                return (
                  <tr key={i.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{i.inspectionNo}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-semibold text-[10px]">
                        {i.targetType}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{i.itemName}</div>
                      <div className="text-[11px] font-mono text-slate-400">Ref: {i.referenceNo}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{i.inspectorName}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{i.inspectionDate}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900 dark:text-white">{i.sampleSize}</td>
                    <td className={`px-4 py-3 text-center font-bold ${i.defectCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}`}>
                      {i.defectCount}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-bold ${v.cls}`}>
                        {v.icon} {i.verdict}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setSelectedInspection(i)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> Audit Sheet
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Sheet Modal */}
      {selectedInspection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  QC Audit Certificate
                </h2>
                <p className="text-xs font-mono text-slate-400">{selectedInspection.inspectionNo}</p>
              </div>
              <button onClick={() => setSelectedInspection(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Material / Assembly:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedInspection.itemName}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Reference Document:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedInspection.referenceNo}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Quality Stage:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedInspection.targetType}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Auditor:</span>
                <span className="text-slate-900 dark:text-white">{selectedInspection.inspectorName} ({selectedInspection.inspectionDate})</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Sample</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">{selectedInspection.sampleSize}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Passed</div>
                  <div className="text-base font-bold text-emerald-600">{selectedInspection.passedCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Defects</div>
                  <div className={`text-base font-bold ${selectedInspection.defectCount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                    {selectedInspection.defectCount}
                  </div>
                </div>
              </div>
              <div className="py-1.5">
                <div className="text-slate-400 mb-1">Defect Analysis Notes:</div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                  {selectedInspection.defectTypes}
                </div>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setSelectedInspection(null)}
                className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow"
              >
                Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Inspection Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" /> Log Quality Inspection
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Quality Inspection Stage</label>
                <select
                  value={form.targetType}
                  onChange={e => setForm(p => ({ ...p, targetType: e.target.value as QualityInspection['targetType'] }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
                >
                  <option value="IncomingRaw">Incoming Raw Material QC</option>
                  <option value="WorkOrderFinished">In-Process Routing Inspection</option>
                  <option value="FinalDispatch">Final Pre-Dispatch Audit</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">PO / WO / SO Reference *</label>
                <input
                  value={form.referenceNo}
                  onChange={e => setForm(p => ({ ...p, referenceNo: e.target.value }))}
                  placeholder="e.g. PO-2026-0210 or WO-2026-0155"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Material / Item Description *</label>
                <input
                  value={form.itemName}
                  onChange={e => setForm(p => ({ ...p, itemName: e.target.value }))}
                  placeholder="e.g. Copper 23 AWG Wire Spool"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Sample Size (Units)</label>
                  <input
                    type="number"
                    value={form.sampleSize}
                    onChange={e => setForm(p => ({ ...p, sampleSize: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Defects Found</label>
                  <input
                    type="number"
                    value={form.defectCount}
                    onChange={e => setForm(p => ({ ...p, defectCount: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">QC Inspector Name</label>
                <input
                  value={form.inspectorName}
                  onChange={e => setForm(p => ({ ...p, inspectorName: e.target.value }))}
                  placeholder="Inspector name..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Defect Notes & Observations</label>
                <textarea
                  value={form.defectTypes}
                  onChange={e => setForm(p => ({ ...p, defectTypes: e.target.value }))}
                  placeholder="Details of any non-conformities..."
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
              >
                Submit Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
