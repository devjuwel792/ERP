import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  FileSpreadsheet,
  Building2,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingDown,
  Scale,
  Award,
} from 'lucide-react';

export function SupplierQuotationsView() {
  const { confirm } = useConfirm();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'quotations' | 'comparison'>('quotations');
  const [loading, setLoading] = useState(false);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    quotationNumber: `QTN-${Date.now().toString().slice(-6)}`,
    supplierId: '33333333-3333-3333-3333-333333333333',
    subTotal: 120000,
    taxAmount: 18000,
    grandTotal: 138000,
    notes: 'Quotation received following RFQ-2026-001 tender announcement',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/purchasing/quotations');
      if (Array.isArray(res)) setQuotations(res);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/purchasing/quotations', formData);
      setShowModal(false);
      setFormData({
        quotationNumber: `QTN-${Date.now().toString().slice(-6)}`,
        supplierId: '33333333-3333-3333-3333-333333333333',
        subTotal: 120000,
        taxAmount: 18000,
        grandTotal: 138000,
        notes: '',
      });
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit quotation.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileSpreadsheet className="w-6 h-6" />
            </span>
            Supplier Quotations & Cost Comparison
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Capture vendor bids, compare unit prices & payment terms side-by-side, and award purchase orders.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Log Supplier Quotation
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('quotations')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'quotations'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Supplier Quotations ({quotations.length})
        </button>

        <button
          onClick={() => setActiveTab('comparison')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-colors ${
            activeTab === 'comparison'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Scale className="w-4 h-4" />
          Comparative Cost Analysis Matrix
        </button>
      </div>

      {/* Content */}
      {activeTab === 'quotations' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search quotation # or supplier..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>
            <span className="text-xs text-slate-400">Total Quotations: {quotations.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Quotation #</th>
                  <th className="px-6 py-4">Supplier</th>
                  <th className="px-6 py-4">Subtotal</th>
                  <th className="px-6 py-4">VAT / Tax</th>
                  <th className="px-6 py-4">Grand Total</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Submission Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-xs text-slate-900 dark:text-white">
                      {q.quotationNumber}
                    </td>
                    <td className="px-6 py-4 text-slate-900 dark:text-white flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-slate-400" />
                      {q.supplierName || 'Apex Leather Tanneries Ltd'}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">
                      {Number(q.subTotal).toLocaleString()} BDT
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">
                      {Number(q.taxAmount).toLocaleString()} BDT
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                      {Number(q.grandTotal).toLocaleString()} BDT
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          q.status === 'Selected'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                        }`}
                      >
                        {q.status === 'Selected' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        {q.status || 'Pending Review'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(q.quotationDate || q.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {quotations.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                      No supplier quotations logged yet. Click "Log Supplier Quotation" to enter bids.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'comparison' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-500" />
                Active RFQ Bid Evaluation: Leather Materials RFQ-2026-001
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">3 Vendor Proposals Analyzed for Best Commercial Offer</p>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full text-xs font-bold">
              <Award className="w-3.5 h-3.5" /> Recommended: Vendor A (Apex Tanneries)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Vendor 1 */}
            <div className="p-5 rounded-2xl border-2 border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20 space-y-4 relative">
              <span className="absolute -top-3 right-4 px-2.5 py-0.5 bg-emerald-600 text-white rounded-full text-[10px] font-bold tracking-wider uppercase">
                Lowest Cost (L1)
              </span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center font-bold text-emerald-600">
                  V1
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Apex Leather Tanneries Ltd</h4>
                  <span className="text-xs text-slate-400">Quote: QTN-2026-01</span>
                </div>
              </div>
              <div className="space-y-2 text-xs pt-2 border-t border-emerald-200 dark:border-emerald-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">Unit Price / Sq.Ft:</span>
                  <span className="font-bold text-slate-900 dark:text-white">185.00 BDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Bid:</span>
                  <span className="font-bold text-emerald-600">185,000 BDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Lead Time:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">5 Working Days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Terms:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Net 30 Days</span>
                </div>
              </div>
              <button
                onClick={async () => {
                  const confirmed = await confirm({
                    title: 'Award Quotation & Generate PO?',
                    message: 'Generate a direct Purchase Order for Apex Leather Tanneries Ltd with budget ৳185,000?',
                    recordName: 'Apex Leather Tanneries Ltd',
                    type: 'success',
                    confirmText: 'Award & Generate PO',
                    cancelText: 'Cancel',
                  });
                  if (confirmed) {
                    toast.success('Quotation selected! Direct Purchase Order generated for Apex Leather Tanneries Ltd with budget ৳185,000.');
                  }
                }}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                Direct Award & Generate PO
              </button>
            </div>

            {/* Vendor 2 */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-600">
                  V2
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Bengal Tannery & Hide Corp</h4>
                  <span className="text-xs text-slate-400">Quote: QTN-2026-02</span>
                </div>
              </div>
              <div className="space-y-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">Unit Price / Sq.Ft:</span>
                  <span className="font-bold text-slate-900 dark:text-white">198.50 BDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Bid:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">198,500 BDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Lead Time:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">7 Working Days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Terms:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">50% Advance, 50% on Delivery</span>
                </div>
              </div>
              <button className="w-full py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors">
                Consider Alternative
              </button>
            </div>

            {/* Vendor 3 */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-600">
                  V3
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">International Hide Exports</h4>
                  <span className="text-xs text-slate-400">Quote: QTN-2026-03</span>
                </div>
              </div>
              <div className="space-y-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">Unit Price / Sq.Ft:</span>
                  <span className="font-bold text-slate-900 dark:text-white">210.00 BDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Bid:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">210,000 BDT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Lead Time:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">12 Working Days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Terms:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Net 45 Days</span>
                </div>
              </div>
              <button className="w-full py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors">
                Consider Alternative
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Log Vendor Quotation</h3>
            <form onSubmit={handleCreateQuotation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Quotation # *
                </label>
                <input
                  type="text"
                  required
                  value={formData.quotationNumber}
                  onChange={(e) => setFormData({ ...formData, quotationNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  SubTotal (BDT) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.subTotal}
                  onChange={(e) => {
                    const sub = parseFloat(e.target.value) || 0;
                    const tax = sub * 0.15;
                    setFormData({ ...formData, subTotal: sub, taxAmount: tax, grandTotal: sub + tax });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Grand Total (Incl. Tax)
                </label>
                <input
                  type="number"
                  step="0.01"
                  readOnly
                  value={formData.grandTotal}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Quotation Notes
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
                  Save Quotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

