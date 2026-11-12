import { useState } from 'react';

export interface SupplierItem {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  phone: string;
  taxBin: string;
  paymentTerms: string;
  rating: string;
}

const initialSuppliers: SupplierItem[] = [
  { id: '1', name: 'Global Dell Distribution BD', code: 'VND-001', contactPerson: 'Ahsan Habib', phone: '+8801911223344', taxBin: '001928374-0101', paymentTerms: 'Net 30 Days', rating: '★★★★★' },
  { id: '2', name: 'Schneider Electric Local Supply', code: 'VND-002', contactPerson: 'Zakir Hossain', phone: '+8801911223355', taxBin: '001928374-0102', paymentTerms: 'Net 15 Days', rating: '★★★★☆' },
  { id: '3', name: 'Otobi Office Furnishings Ltd', code: 'VND-003', contactPerson: 'Faruk Ahmed', phone: '+8801911223366', taxBin: '001928374-0103', paymentTerms: 'Immediate Payment', rating: '★★★★★' },
];

export function SupplierMasterView() {
  const [suppliers] = useState<SupplierItem[]>(initialSuppliers);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🏭</span> Approved Vendors & Suppliers (SRM)
          </h3>
          <p className="text-xs text-slate-400">Vendor bank details, trade licenses, tax BIN registrations, and rating scorecards</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Onboard Supplier
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {suppliers.map(s => (
          <div key={s.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{s.name}</span>
                <span className="font-mono text-[11px] text-slate-400">({s.code})</span>
                <span className="text-amber-500 text-[11px]">{s.rating}</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Contact: {s.contactPerson} • {s.phone} • BIN: {s.taxBin}
              </div>
            </div>
            <div className="text-right">
              <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                {s.paymentTerms}
              </span>
              <span className="text-[10px] text-emerald-600 font-bold">Approved Vendor</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

