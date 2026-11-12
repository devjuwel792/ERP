import { useState } from 'react';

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

const initialCustomers: CustomerItem[] = [
  { id: '1', name: 'Apex Technologies Corp', code: 'CUST-001', contactPerson: 'Mahmudul Hasan', phone: '+8801711998811', creditLimit: 2500000, outstandingBalance: 420000, status: 'Active' },
  { id: '2', name: 'Dhaka Bank Ltd Corporate HQ', code: 'CUST-002', contactPerson: 'Sultan Mahmud', phone: '+8801711998822', creditLimit: 5000000, outstandingBalance: 185000, status: 'Active' },
  { id: '3', name: 'Chittagong Port Authority', code: 'CUST-003', contactPerson: 'Engr. Kamal Hossain', phone: '+8801711998833', creditLimit: 10000000, outstandingBalance: 1200000, status: 'Active' },
];

export function CustomerMasterView() {
  const [customers] = useState<CustomerItem[]>(initialCustomers);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>👥</span> Customer Accounts & Enterprise Clients
          </h3>
          <p className="text-xs text-slate-400">Credit limits, payment terms, billing addresses, and accounts receivable records</p>
        </div>
        <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Register Customer
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {customers.map(c => (
          <div key={c.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{c.name}</span>
                <span className="font-mono text-[11px] text-slate-400">({c.code})</span>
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
    </div>
  );
}

