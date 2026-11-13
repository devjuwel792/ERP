import { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';

export interface CustomerItem {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  phone: string;
  creditLimit: number;
  outstandingBalance: number;
  status: 'Active' | 'Blocked';
}

export function CustomerMasterView() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<any[]>('/customers');
      if (Array.isArray(data)) {
        const mapped: CustomerItem[] = data.map((c) => ({
          id: c.id,
          name: c.name,
          code: c.code,
          contactPerson: c.contactPerson || c.email || 'Direct Account',
          phone: c.phone || '',
          creditLimit: Number(c.creditLimit ?? 0),
          outstandingBalance: Number(c.outstandingBalance ?? 0),
          status: c.isActive ? 'Active' : 'Blocked',
        }));
        setCustomers(mapped);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>👥</span> Customer Accounts & Enterprise Clients
          </h3>
          <p className="text-xs text-slate-400">Credit limits, payment terms, billing addresses, and accounts receivable records</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
            {customers.length} Registered
          </span>
          <button 
            onClick={() => loadCustomers()}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">Loading customer accounts from database...</div>
      ) : customers.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">No customers registered yet.</div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {customers.map((c) => (
            <div key={c.id} className="py-3 flex justify-between items-center">
              <div>
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{c.name}</span>
                  <span className="font-mono text-[11px] text-slate-400">({c.code})</span>
                  <span className="text-[10px] px-2 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                    {c.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Contact: {c.contactPerson} • {c.phone}
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-slate-900 dark:text-white block">
                  Due: ৳ {c.outstandingBalance.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400">
                  Limit: ৳ {c.creditLimit.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

