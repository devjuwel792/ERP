import { useState, useMemo } from 'react';
import { useGetRequisitionsQuery } from './purchasingApi';

export interface PurchaseRequisition {
  id: string;
  prNo: string;
  department: string;
  requestedBy: string;
  requiredDate: string;
  totalEstAmount: number;
  status: 'PendingApproval' | 'Approved' | 'POIssued';
}

const initialPRs: PurchaseRequisition[] = [
  { id: '1', prNo: 'PR-2026-011', department: 'Engineering & IT', requestedBy: 'Juwel Rana', requiredDate: '2026-11-20', totalEstAmount: 450000, status: 'Approved' },
  { id: '2', prNo: 'PR-2026-012', department: 'Manufacturing Plant', requestedBy: 'Tanvir Ahmed', requiredDate: '2026-11-25', totalEstAmount: 1800000, status: 'PendingApproval' },
  { id: '3', prNo: 'PR-2026-013', department: 'Administration', requestedBy: 'Sharmin Sultana', requiredDate: '2026-11-18', totalEstAmount: 120000, status: 'POIssued' },
];

export function PurchaseRequisitionListView() {
  const { data: remotePRs } = useGetRequisitionsQuery();
  const [requisitions] = useState<PurchaseRequisition[]>(initialPRs);

  const displayPRs = useMemo(() => {
    if (remotePRs && remotePRs.length > 0) {
      return remotePRs.map(pr => ({
        id: pr.id,
        prNo: pr.requisitionNumber,
        department: pr.departmentName || 'Procurement & Logistics',
        requestedBy: pr.requestedBy || 'Procurement Officer',
        requiredDate: '2026-11-30',
        totalEstAmount: pr.estimatedTotal || 0,
        status: (pr.status as any) || 'Approved',
      }));
    }
    return requisitions;
  }, [remotePRs, requisitions]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📋</span> Purchase Requisitions (PR)
          </h3>
          <p className="text-xs text-slate-400">Departmental procurement requests, budget verification, and manager approvals</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Create Requisition
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayPRs.map(pr => (
          <div key={pr.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{pr.prNo}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{pr.department}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  pr.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  pr.status === 'POIssued' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-amber-100 text-amber-800'
                }`}>
                  {pr.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Requested by: {pr.requestedBy} • Needed by: {pr.requiredDate}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                ৳ {pr.totalEstAmount.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 block">Est. Budget</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

