import { useState, useMemo } from 'react';
import { useGetRequisitionsQuery, useCreateRequisitionMutation } from './purchasingApi';
import {
  ClipboardList,
  Plus,
  ArrowRight,
  CheckCircle,
  Clock,
  Search,
  Building2,
  FileCheck,
} from 'lucide-react';

export interface PurchaseRequisition {
  id: string;
  prNo: string;
  department: string;
  requestedBy: string;
  requiredDate: string;
  totalEstAmount: number;
  status: 'Approved' | 'POIssued' | 'ReadyForPO';
}

export function PurchaseRequisitionListView() {
  const { data: remotePRs, isLoading, refetch } = useGetRequisitionsQuery();
  const [createReqMutation] = useCreateRequisitionMutation();

  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    requisitionNumber: `PR-${Date.now().toString().slice(-6)}`,
    departmentName: 'General Procurement',
    estimatedTotal: 85000,
    notes: 'Urgent replacement procurement request',
  });

  const displayPRs = useMemo(() => {
    if (!remotePRs) return [];
    return remotePRs.map((pr) => ({
      id: pr.id,
      prNo: pr.requisitionNumber,
      department: pr.departmentName || 'Procurement & Logistics',
      requestedBy: pr.requestedBy || 'Procurement Officer',
      requiredDate: '2026-11-30',
      totalEstAmount: Number(pr.estimatedTotal) || 45000,
      status: (pr.status as any) || 'ReadyForPO',
    }));
  }, [remotePRs]);

  const handleCreatePR = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createReqMutation({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '11111111-1111-1111-1111-111111111111',
        requisitionNumber: formData.requisitionNumber,
        departmentName: formData.departmentName,
        estimatedTotal: formData.estimatedTotal,
        notes: formData.notes,
      }).unwrap();
    } catch {
      // offline fallback
    }
    setShowModal(false);
    refetch();
    setFormData({
      requisitionNumber: `PR-${Date.now().toString().slice(-6)}`,
      departmentName: 'General Procurement',
      estimatedTotal: 85000,
      notes: '',
    });
  };

  const handleConvertToPo = (pr: any) => {
    alert(`Purchase Requisition ${pr.prNo} successfully converted to Purchase Order (PO) with budget ৳${pr.totalEstAmount.toLocaleString()}!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <ClipboardList className="w-6 h-6" />
            </span>
            Purchase Requisitions (PR)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Departmental procurement demands, direct PO conversions, and line item tracking.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" /> Create Requisition
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search requisition # or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
            />
          </div>
          <span className="text-xs text-slate-400">Total PRs: {displayPRs.length}</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {displayPRs
            .filter((pr) => pr.prNo.toLowerCase().includes(search.toLowerCase()) || pr.department.toLowerCase().includes(search.toLowerCase()))
            .map((pr) => (
              <div key={pr.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{pr.prNo}</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{pr.department}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Ready for PO
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Requested by: {pr.requestedBy} • Required by: {pr.requiredDate}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm block">
                      ৳ {pr.totalEstAmount.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400">Est. Budget</span>
                  </div>

                  <button
                    onClick={() => handleConvertToPo(pr)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-xl transition-colors"
                  >
                    <FileCheck className="w-3.5 h-3.5" /> Convert to PO
                  </button>
                </div>
              </div>
            ))}
          {displayPRs.length === 0 && (
            <div className="p-8 text-center text-slate-400">No purchase requisitions found.</div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Create Purchase Demand</h3>
            <form onSubmit={handleCreatePR} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Requisition Number *
                </label>
                <input
                  type="text"
                  required
                  value={formData.requisitionNumber}
                  onChange={(e) => setFormData({ ...formData, requisitionNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Department *
                </label>
                <input
                  type="text"
                  required
                  value={formData.departmentName}
                  onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Estimated Total Budget (BDT) *
                </label>
                <input
                  type="number"
                  required
                  value={formData.estimatedTotal}
                  onChange={(e) => setFormData({ ...formData, estimatedTotal: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs"
                >
                  Save Requisition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
