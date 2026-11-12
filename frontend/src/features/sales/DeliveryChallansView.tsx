import { useState, useMemo } from 'react';
import { useGetDeliveryChallansQuery } from './salesApi';

export interface DeliveryChallan {
  id: string;
  challanNo: string;
  soReference: string;
  customerName: string;
  dispatchDate: string;
  vehicleNo: string;
  driverName: string;
  podStatus: 'Signed' | 'InTransit' | 'Pending';
}

const initialChallans: DeliveryChallan[] = [
  { id: '1', challanNo: 'CH-2026-8801', soReference: 'SO-2026-0003', customerName: 'Chittagong Port Authority', dispatchDate: '2026-11-10', vehicleNo: 'Dhaka Metro TA-11-4091', driverName: 'Abdul Karim', podStatus: 'Signed' },
  { id: '2', challanNo: 'CH-2026-8802', soReference: 'SO-2026-0005', customerName: 'Beximco Industrial Park', dispatchDate: '2026-11-08', vehicleNo: 'Dhaka Metro TA-11-4092', driverName: 'Rafiqul Islam', podStatus: 'Signed' },
  { id: '3', challanNo: 'CH-2026-8803', soReference: 'SO-2026-0002', customerName: 'Dhaka Bank Ltd Corporate HQ', dispatchDate: '2026-11-12', vehicleNo: 'Dhaka Metro CHA-53-1201', driverName: 'Shahidul Alam', podStatus: 'InTransit' },
];

export function DeliveryChallansView() {
  const { data: remoteChallans } = useGetDeliveryChallansQuery();
  const [challans] = useState<DeliveryChallan[]>(initialChallans);

  const displayChallans = useMemo(() => {
    if (remoteChallans && remoteChallans.length > 0) {
      return remoteChallans.map(rc => ({
        id: rc.id,
        challanNo: rc.challanNumber,
        soReference: `SO-${rc.salesOrderId?.slice(0, 8)}`,
        customerName: 'Enterprise Client Dispatch',
        dispatchDate: rc.dispatchDate ? rc.dispatchDate.split('T')[0] : 'Today',
        vehicleNo: rc.vehicleNumber || 'Dhaka Metro TA-11-4091',
        driverName: 'Fleet Driver',
        podStatus: (rc.status as any) || 'Signed',
      }));
    }
    return challans;
  }, [remoteChallans, challans]);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🚛</span> Delivery Challans & Dispatch Notes
          </h3>
          <p className="text-xs text-slate-400">Warehouse goods outward notes, gate passes, transport vehicle tracking, and proof of delivery</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer">
          ＋ Create Delivery Challan
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {displayChallans.map(ch => (
          <div key={ch.id} className="py-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">{ch.challanNo}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{ch.customerName}</span>
                <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                  ch.podStatus === 'Signed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-blue-100 text-blue-800'
                }`}>
                  {ch.podStatus === 'Signed' ? '✓ POD Signed' : '🚚 In Transit'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                SO: {ch.soReference} • Dispatched: {ch.dispatchDate} • Vehicle: {ch.vehicleNo} ({ch.driverName})
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold">
                Print Gate Pass
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

