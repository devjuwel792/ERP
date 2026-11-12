import { useState, useMemo } from 'react';
import { useGetQuotationsQuery } from './salesApi';

export interface QuotationItem {
  id: string;
  quotationNo: string;
  customerName: string;
  date: string;
  validUntil: string;
  amount: number;
  status: 'Sent' | 'Accepted' | 'ConvertedToSO' | 'Expired';
}

const initialQuotations: QuotationItem[] = [
  { id: '1', quotationNo: 'QT-2026-101', customerName: 'Apex Technologies Corp', date: '2026-11-10', validUntil: '2026-11-25', amount: 485000, status: 'Accepted' },
  { id: '2', quotationNo: 'QT-2026-102', customerName: 'Dhaka Bank Ltd Corporate HQ', date: '2026-11-11', validUntil: '2026-11-26', amount: 1250000, status: 'Sent' },
  { id: '3', quotationNo: 'QT-2026-103', customerName: 'Beximco Industrial Park', date: '2026-11-05', validUntil: '2026-11-15', amount: 890000, status: 'ConvertedToSO' },
];

export function QuotationsListView() {
  const { data: remoteQuotes } = useGetQuotationsQuery();
  const [quotations] = useState<QuotationItem[]>(initialQuotations);

  const displayQuotes = useMemo(() => {
    if (remoteQuotes && remoteQuotes.length > 0) {
      return remoteQuotes.map(rq => ({
        id: rq.id,
        quotationNo: rq.quotationNumber || `QT-${rq.id.slice(0, 6)}`,
        customerName: rq.customerName || 'Valued Enterprise Client',
        date: '2026-11-10',
        validUntil: rq.validUntil ? rq.validUntil.split('T')[0] : '2026-12-31',
        amount: rq.totalAmount || 0,
        status: (rq.status as any) || 'Sent',
      }));
    }
    return quotations;
  }, [remoteQuotes, quotations]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📑</span> Sales Quotations & Commercial Proposals
          </h3>
          <p className="text-xs text-slate-400">Formal sales offers, item discounts, validity periods, and one-click conversion to Sales Orders</p>
        </div>
        <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Create Quotation
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayQuotes.map(q => (
          <div key={q.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{q.quotationNo}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{q.customerName}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  q.status === 'Accepted' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  q.status === 'ConvertedToSO' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-amber-100 text-amber-800'
                }`}>
                  {q.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Date: {q.date} • Valid Until: {q.validUntil}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-slate-900 dark:text-white block">
                ৳ {q.amount.toLocaleString()}
              </span>
              {q.status === 'Accepted' && (
                <button className="text-[11px] text-emerald-600 hover:underline font-bold mt-0.5">
                  Convert to Sales Order →
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

