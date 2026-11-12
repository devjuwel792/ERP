import { useState } from 'react';

export interface VendorBill {
  id: string;
  billNo: string;
  vendorName: string;
  billDate: string;
  dueDate: string;
  amount: number;
  status: 'Authorized' | 'PendingApproval' | 'Paid';
}

const initialBills: VendorBill[] = [
  { id: '1', billNo: 'BILL-2026-4401', vendorName: 'Global Dell Distribution BD', billDate: '2026-11-08', dueDate: '2026-11-28', amount: 4250000, status: 'Authorized' },
  { id: '2', billNo: 'BILL-2026-4402', vendorName: 'Schneider Electric Local Supply', billDate: '2026-11-09', dueDate: '2026-11-24', amount: 850000, status: 'PendingApproval' },
  { id: '3', billNo: 'BILL-2026-4403', vendorName: 'Otobi Office Furnishings', billDate: '2026-11-02', dueDate: '2026-11-16', amount: 1200000, status: 'Paid' },
];

export function AccountsPayableBillView() {
  const [bills] = useState<VendorBill[]>(initialBills);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>💳</span> Accounts Payable (AP) & Vendor Invoices
          </h3>
          <p className="text-xs text-slate-400">Aging schedules, 3-way match verification, and disbursement approval</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Register Vendor Bill
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {bills.map(b => (
          <div key={b.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{b.billNo}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{b.vendorName}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  b.status === 'Authorized' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                  b.status === 'Paid' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : 'bg-amber-100 text-amber-800'
                }`}>
                  {b.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Billed: {b.billDate} • Due: {b.dueDate}
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                ৳ {b.amount.toLocaleString()}
              </span>
              <button className="block text-[11px] text-blue-600 hover:underline mt-0.5">
                Disburse Payment →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

