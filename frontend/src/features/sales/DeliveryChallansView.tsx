import { useState, useMemo } from 'react';
import { useGetDeliveryChallansQuery } from './salesApi';
import { Truck, Plus, X, Search, Printer, CheckCircle2, AlertCircle, Clock, Package } from 'lucide-react';

export interface DeliveryChallan {
  id: string;
  challanNo: string;
  soReference: string;
  customerName: string;
  dispatchDate: string;
  vehicleNo: string;
  driverName: string;
  driverPhone: string;
  itemsCount: number;
  totalWeight: string;
  podStatus: 'Signed' | 'InTransit' | 'Pending' | 'Returned';
  destination: string;
}

const SEED_CHALLANS: DeliveryChallan[] = [
  { id: 'CH001', challanNo: 'DC-2026-0101', soReference: 'SO-2026-0501', customerName: 'Apex Technologies Corp.', dispatchDate: '2026-11-13', vehicleNo: 'DHA-TA-11-4091', driverName: 'Kamrul Islam', driverPhone: '01711-234567', itemsCount: 8, totalWeight: '125 kg', podStatus: 'Signed', destination: 'Gulshan, Dhaka' },
  { id: 'CH002', challanNo: 'DC-2026-0102', soReference: 'SO-2026-0502', customerName: 'Bengal Pharma Ltd.', dispatchDate: '2026-11-13', vehicleNo: 'CTG-BA-22-7812', driverName: 'Rafiqul Haque', driverPhone: '01812-345678', itemsCount: 4, totalWeight: '48 kg', podStatus: 'InTransit', destination: 'Chittagong Port Area' },
  { id: 'CH003', challanNo: 'DC-2026-0103', soReference: 'SO-2026-0503', customerName: 'Dhaka Steel Mills', dispatchDate: '2026-11-14', vehicleNo: 'DHA-MN-33-5501', driverName: 'Shahidul Alam', driverPhone: '01911-456789', itemsCount: 20, totalWeight: '2400 kg', podStatus: 'Pending', destination: 'Narayanganj Industrial Zone' },
  { id: 'CH004', challanNo: 'DC-2026-0104', soReference: 'SO-2026-0498', customerName: 'Nordic Electronics BD', dispatchDate: '2026-11-11', vehicleNo: 'DHA-TA-11-9930', driverName: 'Mizanur Rahman', driverPhone: '01711-567890', itemsCount: 3, totalWeight: '18 kg', podStatus: 'Signed', destination: 'Dhanmondi, Dhaka' },
  { id: 'CH005', challanNo: 'DC-2026-0105', soReference: 'SO-2026-0499', customerName: 'Chittagong Port Authority', dispatchDate: '2026-11-12', vehicleNo: 'CTG-BA-44-2210', driverName: 'Jalal Uddin', driverPhone: '01812-678901', itemsCount: 15, totalWeight: '800 kg', podStatus: 'Returned', destination: 'CPA Headquarters, Chittagong' },
];

const POD_STYLES: Record<string, { cls: string; label: string; icon: React.ReactNode }> = {
  Signed: { cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300', label: '✓ POD Signed', icon: <CheckCircle2 className="w-3 h-3" /> },
  InTransit: { cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300', label: '🚚 In Transit', icon: <Truck className="w-3 h-3" /> },
  Pending: { cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300', label: '⏳ Pending', icon: <Clock className="w-3 h-3" /> },
  Returned: { cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300', label: '↩ Returned', icon: <Package className="w-3 h-3" /> },
};

interface CreateChallanForm {
  soReference: string;
  customerName: string;
  vehicleNo: string;
  driverName: string;
  driverPhone: string;
  destination: string;
  dispatchDate: string;
}

export function DeliveryChallansView() {
  const { data: remoteChallans } = useGetDeliveryChallansQuery();
  const [localChallans, setLocalChallans] = useState<DeliveryChallan[]>(SEED_CHALLANS);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateChallanForm>({
    soReference: '', customerName: '', vehicleNo: '', driverName: '', driverPhone: '', destination: '', dispatchDate: ''
  });

  const displayChallans = useMemo(() => {
    const remapped: DeliveryChallan[] = (remoteChallans || []).map(rc => ({
      id: rc.id,
      challanNo: rc.challanNumber,
      soReference: `SO-${(rc.salesOrderId || '').slice(0, 8)}`,
      customerName: rc.customerName || 'Customer',
      dispatchDate: rc.dispatchDate ? rc.dispatchDate.split('T')[0] : 'Today',
      vehicleNo: 'DHA-TA-11-4091',
      driverName: 'Fleet Driver',
      driverPhone: '01711-000000',
      itemsCount: 1,
      totalWeight: 'N/A',
      podStatus: (rc.status as DeliveryChallan['podStatus']) || 'Signed',
      destination: 'N/A',
    }));
    return remapped.length > 0 ? remapped : localChallans;
  }, [remoteChallans, localChallans]);

  const filtered = useMemo(() => {
    return displayChallans.filter(c => {
      const matchSearch = (c.challanNo + ' ' + c.customerName + ' ' + c.soReference + ' ' + c.vehicleNo).toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'All' || c.podStatus === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [displayChallans, search, filterStatus]);

  const handleMarkDelivered = (id: string) => {
    setLocalChallans(prev => prev.map(c => c.id === id ? { ...c, podStatus: 'Signed' as const } : c));
  };

  const handleCreate = () => {
    if (!form.customerName || !form.vehicleNo) return;
    const newC: DeliveryChallan = {
      id: `CH${Date.now()}`,
      challanNo: `DC-2026-${String(localChallans.length + 106).padStart(4, '0')}`,
      soReference: form.soReference || 'SO-N/A',
      customerName: form.customerName,
      dispatchDate: form.dispatchDate || new Date().toISOString().split('T')[0],
      vehicleNo: form.vehicleNo,
      driverName: form.driverName,
      driverPhone: form.driverPhone,
      itemsCount: 0,
      totalWeight: 'TBD',
      podStatus: 'Pending',
      destination: form.destination,
    };
    setLocalChallans(prev => [newC, ...prev]);
    setForm({ soReference: '', customerName: '', vehicleNo: '', driverName: '', driverPhone: '', destination: '', dispatchDate: '' });
    setShowModal(false);
  };

  const inTransitCount = displayChallans.filter(c => c.podStatus === 'InTransit').length;
  const signedCount = displayChallans.filter(c => c.podStatus === 'Signed').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-blue-500" />
            Delivery Challans
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Outward gate passes, dispatch notes, vehicle tracking, and proof of delivery
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Create Delivery Challan
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Challans', value: displayChallans.length, color: 'text-slate-900 dark:text-white' },
          { label: 'In Transit', value: inTransitCount, color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Delivered (POD)', value: signedCount, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Pending Dispatch', value: displayChallans.filter(c => c.podStatus === 'Pending').length, color: 'text-amber-600 dark:text-amber-400' },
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
            placeholder="Search by challan no., customer, vehicle..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
        >
          {['All', 'Pending', 'InTransit', 'Signed', 'Returned'].map(s => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">Challan #</th>
                <th className="px-4 py-3 text-left font-semibold">SO Ref</th>
                <th className="px-4 py-3 text-left font-semibold">Customer</th>
                <th className="px-4 py-3 text-left font-semibold">Destination</th>
                <th className="px-4 py-3 text-left font-semibold">Dispatch Date</th>
                <th className="px-4 py-3 text-left font-semibold">Vehicle / Driver</th>
                <th className="px-4 py-3 text-left font-semibold">Items</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No challans found
                  </td>
                </tr>
              ) : filtered.map(ch => {
                const pod = POD_STYLES[ch.podStatus] || POD_STYLES.Pending;
                return (
                  <tr key={ch.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{ch.challanNo}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono">{ch.soReference}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{ch.customerName}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-[120px] truncate">{ch.destination}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{ch.dispatchDate}</td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700 dark:text-slate-300 font-semibold">{ch.vehicleNo}</div>
                      <div className="text-[11px] text-slate-400">{ch.driverName} · {ch.driverPhone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {ch.itemsCount} items · {ch.totalWeight}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-bold ${pod.cls}`}>
                        {pod.icon} {pod.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => window.print()}
                          className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                        >
                          <Printer className="w-3 h-3" /> Print
                        </button>
                        {ch.podStatus === 'InTransit' && (
                          <button
                            onClick={() => handleMarkDelivered(ch.id)}
                            className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> POD
                          </button>
                        )}
                        {ch.podStatus === 'Pending' && (
                          <button
                            onClick={() => setLocalChallans(prev => prev.map(c => c.id === ch.id ? { ...c, podStatus: 'InTransit' as const } : c))}
                            className="flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                          >
                            <Truck className="w-3 h-3" /> Dispatch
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

      {/* Create Challan Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-500" /> New Delivery Challan
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: 'Sales Order Reference', key: 'soReference', placeholder: 'SO-2026-0501' },
                { label: 'Customer Name *', key: 'customerName', placeholder: 'Customer name...' },
                { label: 'Vehicle Number *', key: 'vehicleNo', placeholder: 'e.g. DHA-TA-11-4091' },
                { label: 'Driver Name', key: 'driverName', placeholder: 'Driver full name...' },
                { label: 'Driver Phone', key: 'driverPhone', placeholder: '01711-xxxxxx' },
                { label: 'Destination', key: 'destination', placeholder: 'Delivery address...' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">{f.label}</label>
                  <input
                    value={form[f.key as keyof CreateChallanForm]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Dispatch Date</label>
                <input
                  type="date"
                  value={form.dispatchDate}
                  onChange={e => setForm(p => ({ ...p, dispatchDate: e.target.value }))}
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
                Create & Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
