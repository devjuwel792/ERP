import { useState, useMemo } from 'react';
import { useGetSupportTicketsQuery } from './crmApi';

export interface SupportTicket {
  id: string;
  ticketNo: string;
  subject: string;
  customerName: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  slaDue: string;
  status: 'Open' | 'InProgress' | 'Resolved';
}

const initialTickets: SupportTicket[] = [
  { id: '1', ticketNo: 'TCK-2026-1081', subject: 'Inverter Spindle Speed Sensor Alarm', customerName: 'Apex Technologies Corp', priority: 'High', slaDue: '2 hours remaining', status: 'InProgress' },
  { id: '2', ticketNo: 'TCK-2026-1082', subject: 'Invoice Mushak 6.3 PDF Reprint Request', customerName: 'Dhaka Bank Ltd Corporate HQ', priority: 'Medium', slaDue: '1 day remaining', status: 'Open' },
  { id: '3', ticketNo: 'TCK-2026-1083', subject: 'Scheduled Maintenance Visit Confirmation', customerName: 'Beximco Industrial Park', priority: 'Low', slaDue: 'Met SLA', status: 'Resolved' },
];

export function SupportTicketsListView() {
  const { data: remoteTickets } = useGetSupportTicketsQuery();
  const [tickets] = useState<SupportTicket[]>(initialTickets);

  const displayTickets = useMemo(() => {
    if (remoteTickets && remoteTickets.length > 0) {
      return remoteTickets.map(rt => ({
        id: rt.id,
        ticketNo: rt.ticketNumber || `TCK-${rt.id.slice(0, 8)}`,
        subject: rt.subject,
        customerName: rt.customerName,
        priority: (rt.priority as any) || 'Medium',
        slaDue: '4 hours remaining',
        status: (rt.status as any) || 'Open',
      }));
    }
    return tickets;
  }, [remoteTickets, tickets]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🎧</span> Customer Support & SLA Helpdesk
          </h3>
          <p className="text-xs text-slate-400">Customer issue ticketing, contractual SLA resolution timers, and CSAT customer satisfaction ratings</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Open Ticket
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayTickets.map(t => (
          <div key={t.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{t.ticketNo}</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{t.subject}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  t.priority === 'High' ? 'bg-rose-100 text-rose-800' :
                  t.priority === 'Medium' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                }`}>
                  {t.priority}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Client: {t.customerName} • SLA: {t.slaDue}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                t.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                t.status === 'InProgress' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {t.status}
              </span>
              <button className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold">
                Reply →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

