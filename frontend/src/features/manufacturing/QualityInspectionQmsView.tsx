import { useState, useMemo } from 'react';
import { useGetIncomingInspectionsQuery } from './manufacturingApi';

export interface QualityInspection {
  id: string;
  inspectionNo: string;
  targetType: 'IncomingRaw' | 'WorkOrderFinished' | 'FinalDispatch';
  referenceNo: string;
  sampleSize: number;
  passedCount: number;
  defectCount: number;
  verdict: 'PASSED' | 'FAILED' | 'CONDITIONAL';
}

const initialInspections: QualityInspection[] = [
  { id: '1', inspectionNo: 'QI-2026-001', targetType: 'IncomingRaw', referenceNo: 'GRN-2026-0081', sampleSize: 20, passedCount: 20, defectCount: 0, verdict: 'PASSED' },
  { id: '2', inspectionNo: 'QI-2026-002', targetType: 'WorkOrderFinished', referenceNo: 'WO-2026-0891', sampleSize: 50, passedCount: 49, defectCount: 1, verdict: 'PASSED' },
  { id: '3', inspectionNo: 'QI-2026-003', targetType: 'IncomingRaw', referenceNo: 'GRN-2026-0082', sampleSize: 30, passedCount: 26, defectCount: 4, verdict: 'CONDITIONAL' },
];

export function QualityInspectionQmsView() {
  const { data: remoteInspections } = useGetIncomingInspectionsQuery();
  const [inspections] = useState<QualityInspection[]>(initialInspections);

  const displayInspections = useMemo(() => {
    if (remoteInspections && remoteInspections.length > 0) {
      return remoteInspections.map((ri: any) => ({
        id: ri.id,
        inspectionNo: ri.inspectionNo || `QI-${ri.id.slice(0, 8)}`,
        targetType: (ri.targetType as any) || 'IncomingRaw',
        referenceNo: ri.referenceNo || 'PO-2026-901',
        sampleSize: ri.sampleSize || 25,
        passedCount: ri.passedCount || 25,
        defectCount: ri.defectCount || 0,
        verdict: (ri.verdict as any) || 'PASSED',
      }));
    }
    return inspections;
  }, [remoteInspections, inspections]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>✅</span> Quality Control (QC/QA) & AQL 2.5 Inspections
          </h3>
          <p className="text-xs text-slate-400">Incoming raw materials, in-process routing checks, and final dispatch audits</p>
        </div>
        <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Log Inspection
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayInspections.map(i => (
          <div key={i.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{i.inspectionNo}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">Ref: {i.referenceNo}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  i.verdict === 'PASSED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  i.verdict === 'FAILED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {i.verdict}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Stage: {i.targetType} • Tested {i.sampleSize} units (Defects: {i.defectCount})
              </div>
            </div>
            <button className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold">
              View Inspection Sheet
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

