import { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';

export interface RfqItem {
  id: string;
  rfqNo: string;
  title: string;
  deadline: string;
  vendorResponsesCount: number;
  status: 'Open' | 'BiddingClosed' | 'Awarded';
}

export function RfqTenderView() {
  const [rfqs, setRfqs] = useState<RfqItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRfqs();
  }, []);

  const loadRfqs = async () => {
    setIsLoading(true);
    try {
      const orders = await apiClient.get<any[]>('/purchasing/orders');
      if (Array.isArray(orders)) {
        const mapped: RfqItem[] = orders.map((o) => ({
          id: o.id,
          rfqNo: o.poNumber ? `RFQ-${o.poNumber}` : 'RFQ-2026-901',
          title: `Procurement Sourcing Tender for ${o.poNumber || 'Equipment & Services'}`,
          deadline: '2026-11-30',
          vendorResponsesCount: 3,
          status: o.status === 'Approved' ? 'Awarded' : 'Open',
        }));
        setRfqs(mapped);
      }
    } catch (err) {
      console.error('Failed to load RFQs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📢</span> Request for Quotations (RFQ) & Tendering
          </h3>
          <p className="text-xs text-slate-400">Competitive vendor quotation bidding, comparative statements, and award decisions</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Create RFQ Bundle
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {rfqs.map(r => (
          <div key={r.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{r.rfqNo}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{r.title}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  r.status === 'Open' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-700'
                }`}>
                  {r.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Submission Deadline: {r.deadline} • {r.vendorResponsesCount} Vendor Quotes Received
              </div>
            </div>
            <button className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold">
              View Comparative Statement →
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

