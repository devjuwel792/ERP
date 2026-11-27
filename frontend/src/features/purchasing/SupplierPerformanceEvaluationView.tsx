import React, { useState } from 'react';
import {
  Star,
  Award,
  Plus,
  Building2,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle
} from 'lucide-react';
import {
  useGetSupplierEvaluationsQuery,
  useCreateSupplierEvaluationMutation,
  useGetSuppliersQuery
} from './purchasingApi';
import { useToast } from '../../context/ToastContext';

export function SupplierPerformanceEvaluationView() {
  const toast = useToast();
  const { data: evaluations = [], isLoading, refetch } = useGetSupplierEvaluationsQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const [createEval, { isLoading: isSubmitting }] = useCreateSupplierEvaluationMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [evaluationPeriod, setEvaluationPeriod] = useState('2026-Q4');
  const [qualityScore, setQualityScore] = useState(90);
  const [deliveryScore, setDeliveryScore] = useState(90);
  const [pricingScore, setPricingScore] = useState(90);
  const [complianceScore, setComplianceScore] = useState(95);
  const [remarks, setRemarks] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId && suppliers.length > 0) {
      setSupplierId(suppliers[0].id);
    }
    try {
      await createEval({
        supplierId: supplierId || suppliers[0]?.id,
        evaluationPeriod,
        qualityScore,
        deliveryScore,
        pricingScore,
        complianceScore,
        remarks
      }).unwrap();
      setIsModalOpen(false);
      refetch();
      toast.success('Supplier performance evaluation recorded successfully.');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to submit evaluation.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
            <span>Supplier Relationship Management (SRM)</span>
            <span>•</span>
            <span>Vendor Scorecards</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Supplier Performance & Evaluation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Periodic vendor performance ratings across Quality, On-Time Delivery, Pricing Competitiveness, and Regulatory Compliance.
          </p>
        </div>
        <button
          onClick={() => {
            if (suppliers.length > 0) setSupplierId(suppliers[0].id);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Conduct Evaluation
        </button>
      </div>

      {/* Evaluation Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            Loading Supplier Performance Evaluations...
          </div>
        ) : evaluations.length === 0 ? (
          <div className="col-span-full p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border">
            No supplier evaluations found.
          </div>
        ) : (
          evaluations.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 hover:border-indigo-500/50 transition-all"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {item.supplierName}
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    {item.supplierCode} • Period: {item.evaluationPeriod}
                  </span>
                </div>
                <div className="flex items-center gap-1 px-3 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl font-bold text-sm">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span>{item.overallRating}</span>
                </div>
              </div>

              {/* 4 Score Metrics */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-400">Quality Compliance</span>
                  <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                    {item.qualityScore}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-400">On-Time Delivery</span>
                  <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                    {item.deliveryScore}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-400">Price Competitiveness</span>
                  <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                    {item.pricingScore}%
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-400">SLA & Contract Terms</span>
                  <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                    {item.complianceScore}%
                  </p>
                </div>
              </div>

              {/* Remarks */}
              {item.remarks && (
                <p className="text-xs text-slate-600 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  "{item.remarks}"
                </p>
              )}

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2">
                <span>Evaluator: {item.evaluatorName}</span>
                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded font-semibold">
                  {item.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Evaluation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Vendor Governance
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Record Supplier Evaluation
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Supplier *
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  {suppliers.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code || 'SUPP'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Evaluation Fiscal Period *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2026-Q4"
                  value={evaluationPeriod}
                  onChange={(e) => setEvaluationPeriod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Quality Score (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={qualityScore}
                    onChange={(e) => setQualityScore(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Delivery Score (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={deliveryScore}
                    onChange={(e) => setDeliveryScore(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pricing Score (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={pricingScore}
                    onChange={(e) => setPricingScore(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Compliance Score (0-100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={complianceScore}
                    onChange={(e) => setComplianceScore(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Evaluation Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Summary of SLA delivery, warranty support, response time..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

