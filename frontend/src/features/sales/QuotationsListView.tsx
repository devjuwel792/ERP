import { useState, useMemo } from 'react';
import { useGetQuotationsQuery } from './salesApi';
import { FileText, Plus, X, Search, ArrowRight, AlertCircle, Send, CheckCircle2, Clock } from 'lucide-react';

export interface QuotationItem {
  id: string;
  quotationNo: string;
  customerName: string;
  date: string;
  validUntil: string;
  amount: number;
  discount: number;
  taxAmount: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'ConvertedToSO' | 'Expired';
  items: number;
  salesPerson: string;
}

const SEED_QUOTES: QuotationItem[] = [
  { id: 'Q001', quotationNo: 'QT-2026-0051', customerName: 'Apex Technologies Corp.', date: '2026-11-01', validUntil: '2026-12-01', amount: 285000, discount: 15000, taxAmount: 38100, status: 'Sent', items: 8, salesPerson: 'Rahul Hasan' },
  { id: 'Q002', quotationNo: 'QT-2026-0052', customerName: 'Bengal Pharma Ltd.', date: '2026-11-05', validUntil: '2026-12-05', amount: 125000, discount: 5000, taxAmount: 18000, status: 'Accepted', items: 4, salesPerson: 'Sakib Ahmed' },
  { id: 'Q003', quotationNo: 'QT-2026-0053', customerName: 'Dhaka Steel Mills', date: '2026-11-08', validUntil: '2026-11-30', amount: 540000, discount: 25000, taxAmount: 77250, status: 'ConvertedToSO', items: 12, salesPerson: 'Mita Roy' },
  { id: 'Q004', quotationNo: 'QT-2026-0054', customerName: 'Nordic Electronics BD', date: '2026-11-10', validUntil: '2026-12-10', amount: 95000, discount: 0, taxAmount: 14250, status: 'Draft', items: 3, salesPerson: 'Rahul Hasan' },
  { id: 'Q005', quotationNo: 'QT-2026-0055', customerName: 'Chittagong Port Authority', date: '2026-10-15', validUntil: '2026-11-15', amount: 320000, discount: 20000, taxAmount: 45000, status: 'Expired', items: 7, salesPerson: 'Sakib Ahmed' },
];

const STATUS_CONFIG: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  Draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', icon: <Clock className="w-3 h-3" /> },
  Sent: { label: 'Sent', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300', icon: <Send className="w-3 h-3" /> },
  Accepted: { label: 'Accepted', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300', icon: <CheckCircle2 className="w-3 h-3" /> },
  ConvertedToSO: { label: 'Converted to SO', cls: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300', icon: <ArrowRight className="w-3 h-3" /> },
  Expired: { label: 'Expired', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300', icon: <AlertCircle className="w-3 h-3" /> },
};

interface CreateQuoteForm {
  customerName: string;
  validUntil: string;
  discount: string;
  salesPerson: string;
  notes: string;
}

export function QuotationsListView() {
  const { data: remoteQuotes } = useGetQuotationsQuery();
  const [localQuotes, setLocalQuotes] = useState<QuotationItem[]>(SEED_QUOTES);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateQuoteForm>({ customerName: '', validUntil: '', discount: '', salesPerson: '', notes: '' });

  const displayQuotes = useMemo(() => {
    const remapped: QuotationItem[] = (remoteQuotes || []).map(rq => ({
      id: rq.id,
      quotationNo: rq.quotationNumber || `QT-${rq.id.slice(0, 6)}`,
      customerName: rq.customerName || 'Valued Enterprise Client',
      date: '2026-11-10',
      validUntil: rq.validUntil ? rq.validUntil.split('T')[0] : '2026-12-31',
      amount: Number(rq.totalAmount) || 0,
      discount: 0,
      taxAmount: 0,
      status: (rq.status as QuotationItem['status']) || 'Sent',
      items: 1,
      salesPerson: 'Sales Representative',
    }));
    return remapped.length > 0 ? remapped : localQuotes;
  }, [remoteQuotes, localQuotes]);

  const filtered = useMemo(() => {
    return displayQuotes.filter(q => {
      const matchSearch = (q.quotationNo + ' ' + q.customerName + ' ' + q.salesPerson).toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'All' || q.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [displayQuotes, search, filterStatus]);

  const handleConvert = (id: string) => {
    setLocalQuotes(prev => prev.map(q =>
      q.id === id && q.status === 'Accepted'
        ? { ...q, status: 'ConvertedToSO' as const }
        : q
    ));
  };

  const handleCreate = () => {
    if (!form.customerName || !form.validUntil) return;
    const newQ: QuotationItem = {
      id: `Q${Date.now()}`,
      quotationNo: `QT-2026-${String(localQuotes.length + 56).padStart(4, '0')}`,
      customerName: form.customerName,
      date: new Date().toISOString().split('T')[0],
      validUntil: form.validUntil,
      amount: 0,
      discount: Number(form.discount) || 0,
      taxAmount: 0,
      status: 'Draft',
      items: 0,
      salesPerson: form.salesPerson || 'Sales Rep',
    };
    setLocalQuotes(prev => [newQ, ...prev]);
    setForm({ customerName: '', validUntil: '', discount: '', salesPerson: '', notes: '' });
    setShowModal(false);
  };

  const totalAmount = filtered.reduce((s, q) => s + q.amount, 0);
  const acceptedCount = filtered.filter(q => q.status === 'Accepted').length;
  const convertedCount = filtered.filter(q => q.status === 'ConvertedToSO').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-emerald-500" />
            Sales Quotations
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Formal sales proposals, item pricing, validity tracking, and SO conversion
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Create Quotation
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Quotations', value: displayQuotes.length, color: 'text-slate-900 dark:text-white' },
          { label: 'Accepted', value: acceptedCount, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Converted to SO', value: convertedCount, color: 'text-purple-600 dark:text-purple-400' },
          { label: 'Total Value (Filtered)', value: `৳${(totalAmount / 1000).toFixed(0)}K`, color: 'text-blue-600 dark:text-blue-400' },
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
            placeholder="Search quotations by number, customer..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
        >
          {['All', 'Draft', 'Sent', 'Accepted', 'ConvertedToSO', 'Expired'].map(s => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* Quotations Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">Quotation #</th>
                <th className="px-4 py-3 text-left font-semibold">Customer</th>
                <th className="px-4 py-3 text-left font-semibold">Sales Person</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Valid Until</th>
                <th className="px-4 py-3 text-right font-semibold">Amount (৳)</th>
                <th className="px-4 py-3 text-right font-semibold">Discount (৳)</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No quotations found
                  </td>
                </tr>
              ) : filtered.map(q => {
                const cfg = STATUS_CONFIG[q.status] || STATUS_CONFIG.Draft;
                return (
                  <tr key={q.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{q.quotationNo}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{q.customerName}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{q.salesPerson}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{q.date}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{q.validUntil}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">{q.amount.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-rose-600 dark:text-rose-400">{q.discount > 0 ? `-${q.discount.toLocaleString()}` : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-bold ${cfg.cls}`}>
                        {cfg.icon} {cfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        {q.status === 'Accepted' && (
                          <button
                            onClick={() => handleConvert(q.id)}
                            className="flex items-center gap-1 px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                          >
                            Convert to SO <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {q.status === 'Draft' && (
                          <button
                            onClick={() => setLocalQuotes(prev => prev.map(x => x.id === q.id ? { ...x, status: 'Sent' as const } : x))}
                            className="flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                          >
                            <Send className="w-3 h-3" /> Send
                          </button>
                        )}
                        {q.status === 'Sent' && (
                          <button
                            onClick={() => setLocalQuotes(prev => prev.map(x => x.id === q.id ? { ...x, status: 'Accepted' as const } : x))}
                            className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Accept
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Quotation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-500" /> New Quotation
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: 'Customer Name *', key: 'customerName', placeholder: 'Select or type customer...' },
                { label: 'Sales Person', key: 'salesPerson', placeholder: 'Assigned sales rep...' },
                { label: 'Discount Amount (৳)', key: 'discount', placeholder: '0' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">{f.label}</label>
                  <input
                    value={form[f.key as keyof CreateQuoteForm]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Valid Until *</label>
                <input
                  type="date"
                  value={form.validUntil}
                  onChange={e => setForm(p => ({ ...p, validUntil: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Internal Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Add internal notes or special terms..."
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
                Create Quotation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
