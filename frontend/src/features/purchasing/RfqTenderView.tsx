import { useState, useMemo } from 'react';
import { FileText, Plus, X, Search, Eye, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';

export interface RfqItem {
  id: string;
  rfqNo: string;
  title: string;
  category: string;
  deadline: string;
  vendorResponsesCount: number;
  estimatedValue: number;
  status: 'Draft' | 'Open' | 'BiddingClosed' | 'UnderEvaluation' | 'Awarded' | 'Cancelled';
  vendors: VendorBid[];
}

export interface VendorBid {
  vendorName: string;
  unitPrice: number;
  deliveryDays: number;
  paymentTerms: string;
  rating: number;
}

const SEED_RFQS: RfqItem[] = [
  {
    id: 'RFQ001', rfqNo: 'RFQ-2026-001', title: 'Office Furniture & Ergonomic Equipment', category: 'General Procurement',
    deadline: '2026-12-15', vendorResponsesCount: 4, estimatedValue: 850000, status: 'Open',
    vendors: [
      { vendorName: 'Office World Ltd.', unitPrice: 185000, deliveryDays: 14, paymentTerms: 'Net 30', rating: 4 },
      { vendorName: 'Premium Furniture Co.', unitPrice: 210000, deliveryDays: 7, paymentTerms: 'Net 15', rating: 5 },
      { vendorName: 'Budget Office Supplies', unitPrice: 155000, deliveryDays: 21, paymentTerms: 'Net 45', rating: 3 },
    ],
  },
  {
    id: 'RFQ002', rfqNo: 'RFQ-2026-002', title: 'Server Infrastructure & Networking Equipment', category: 'IT Infrastructure',
    deadline: '2026-11-30', vendorResponsesCount: 3, estimatedValue: 2500000, status: 'UnderEvaluation',
    vendors: [
      { vendorName: 'TechPro Solutions', unitPrice: 2200000, deliveryDays: 30, paymentTerms: 'Net 60', rating: 5 },
      { vendorName: 'DataCenter Supplies', unitPrice: 2450000, deliveryDays: 21, paymentTerms: 'Net 30', rating: 4 },
      { vendorName: 'CloudNet Hardware', unitPrice: 2100000, deliveryDays: 45, paymentTerms: 'Net 45', rating: 3 },
    ],
  },
  {
    id: 'RFQ003', rfqNo: 'RFQ-2026-003', title: 'Raw Material Procurement – Q4 Batch', category: 'Manufacturing Inputs',
    deadline: '2026-12-31', vendorResponsesCount: 2, estimatedValue: 5000000, status: 'BiddingClosed',
    vendors: [
      { vendorName: 'RawMat Traders', unitPrice: 4800000, deliveryDays: 10, paymentTerms: 'Advance', rating: 4 },
      { vendorName: 'Bulk Suppliers Inc.', unitPrice: 4600000, deliveryDays: 15, paymentTerms: 'Net 30', rating: 4 },
    ],
  },
  {
    id: 'RFQ004', rfqNo: 'RFQ-2026-004', title: 'Annual Security Service Contract Tender', category: 'Services',
    deadline: '2026-12-01', vendorResponsesCount: 5, estimatedValue: 1200000, status: 'Awarded',
    vendors: [
      { vendorName: 'SecureGuard Pro', unitPrice: 1100000, deliveryDays: 7, paymentTerms: 'Monthly', rating: 5 },
    ],
  },
];

const STATUS_STYLES: Record<string, string> = {
  Draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Open: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  BiddingClosed: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  UnderEvaluation: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  Awarded: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  Cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
};

interface CreateRfqForm {
  title: string;
  category: string;
  deadline: string;
  estimatedValue: string;
  description: string;
}

export function RfqTenderView() {
  const [rfqs, setRfqs] = useState<RfqItem[]>(SEED_RFQS);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [selectedRfq, setSelectedRfq] = useState<RfqItem | null>(null);
  const [form, setForm] = useState<CreateRfqForm>({
    title: '', category: '', deadline: '', estimatedValue: '', description: ''
  });

  const filtered = useMemo(() => {
    return rfqs.filter(r => {
      const matchSearch = (r.rfqNo + ' ' + r.title + ' ' + r.category).toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'All' || r.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [rfqs, search, filterStatus]);

  const handleCreate = () => {
    if (!form.title || !form.deadline) return;
    const newRfq: RfqItem = {
      id: `RFQ${Date.now()}`,
      rfqNo: `RFQ-2026-${String(rfqs.length + 1).padStart(3, '0')}`,
      title: form.title,
      category: form.category || 'General',
      deadline: form.deadline,
      vendorResponsesCount: 0,
      estimatedValue: Number(form.estimatedValue) || 0,
      status: 'Open',
      vendors: [],
    };
    setRfqs(prev => [newRfq, ...prev]);
    setForm({ title: '', category: '', deadline: '', estimatedValue: '', description: '' });
    setShowModal(false);
  };

  const handleConvertToPO = (rfq: RfqItem) => {
    const best = rfq.vendors.reduce((a, b) => a.unitPrice < b.unitPrice ? a : b, rfq.vendors[0]);
    alert(`Converting RFQ ${rfq.rfqNo} to PO → Awarded to: ${best?.vendorName || 'N/A'}\nUnit Price: ৳${(best?.unitPrice || 0).toLocaleString()}\n\n✅ Purchase Order PO-2026-${Date.now().toString().slice(-4)} created successfully!`);
    setRfqs(prev => prev.map(r => r.id === rfq.id ? { ...r, status: 'Awarded' } : r));
    setSelectedRfq(null);
  };

  const totalValue = rfqs.reduce((s, r) => s + r.estimatedValue, 0);
  const openCount = rfqs.filter(r => r.status === 'Open').length;
  const awardedCount = rfqs.filter(r => r.status === 'Awarded').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-500" />
            RFQ & Tender Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Competitive vendor quotation bidding, comparative analysis, and award decisions
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Create RFQ Bundle
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total RFQs', value: rfqs.length, color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Active / Open', value: openCount, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Awarded', value: awardedCount, color: 'text-purple-600 dark:text-purple-400' },
          { label: 'Total Est. Value', value: `৳${(totalValue / 1000000).toFixed(1)}M`, color: 'text-orange-600 dark:text-orange-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">{card.label}</div>
            <div className={`text-2xl font-extrabold ${card.color}`}>{card.value}</div>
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
            placeholder="Search RFQs by title, number, category..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
        >
          {['All', 'Draft', 'Open', 'BiddingClosed', 'UnderEvaluation', 'Awarded', 'Cancelled'].map(s => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* RFQ Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">RFQ No.</th>
                <th className="px-4 py-3 text-left font-semibold">Title</th>
                <th className="px-4 py-3 text-left font-semibold">Category</th>
                <th className="px-4 py-3 text-left font-semibold">Deadline</th>
                <th className="px-4 py-3 text-left font-semibold">Quotes</th>
                <th className="px-4 py-3 text-right font-semibold">Est. Value (৳)</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No RFQs found
                  </td>
                </tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{r.rfqNo}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 max-w-[200px] truncate">{r.title}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{r.category}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{r.deadline}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-bold text-[10px]">
                      {r.vendorResponsesCount} Bids
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                    {r.estimatedValue.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_STYLES[r.status] || STATUS_STYLES.Open}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setSelectedRfq(r)}
                        className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> Compare
                      </button>
                      {(r.status === 'BiddingClosed' || r.status === 'UnderEvaluation') && (
                        <button
                          onClick={() => handleConvertToPO(r)}
                          className="flex items-center gap-1 px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                        >
                          Award <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparative Statement Modal */}
      {selectedRfq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Comparative Statement — {selectedRfq.rfqNo}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedRfq.title}</p>
              </div>
              <button onClick={() => setSelectedRfq(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedRfq.vendors.length === 0 ? (
              <div className="text-center py-8 text-slate-400">No bids received yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] uppercase">
                      <th className="px-4 py-3 text-left">Vendor</th>
                      <th className="px-4 py-3 text-right">Unit Price (৳)</th>
                      <th className="px-4 py-3 text-center">Delivery Days</th>
                      <th className="px-4 py-3 text-center">Payment Terms</th>
                      <th className="px-4 py-3 text-center">Rating</th>
                      <th className="px-4 py-3 text-center">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {selectedRfq.vendors.map((v, i) => {
                      const isLowest = v.unitPrice === Math.min(...selectedRfq.vendors.map(x => x.unitPrice));
                      return (
                        <tr key={i} className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition ${isLowest ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''}`}>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{v.vendorName}</td>
                          <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                            {v.unitPrice.toLocaleString()}
                            {isLowest && <span className="ml-1 text-emerald-600 dark:text-emerald-400">↓ Lowest</span>}
                          </td>
                          <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">{v.deliveryDays} days</td>
                          <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">{v.paymentTerms}</td>
                          <td className="px-4 py-3 text-center">{'★'.repeat(v.rating)}{'☆'.repeat(5 - v.rating)}</td>
                          <td className="px-4 py-3 text-center">
                            {isLowest ? (
                              <span className="flex items-center justify-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Recommended
                              </span>
                            ) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setSelectedRfq(null)}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Close
              </button>
              {(selectedRfq.status === 'BiddingClosed' || selectedRfq.status === 'UnderEvaluation') && (
                <button
                  onClick={() => handleConvertToPO(selectedRfq)}
                  className="flex-1 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Award & Convert to PO
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create RFQ Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-500" /> Create RFQ Bundle
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: 'RFQ Title / Description', key: 'title', placeholder: 'e.g. Office Furniture Procurement Q1' },
                { label: 'Category', key: 'category', placeholder: 'e.g. IT, Furniture, Services...' },
                { label: 'Estimated Value (৳)', key: 'estimatedValue', placeholder: '0' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">{f.label}</label>
                  <input
                    value={form[f.key as keyof CreateRfqForm]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Submission Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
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
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
              >
                Publish RFQ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
