import { useState, useMemo } from 'react';
import { useGetWarehousesQuery } from '../inventory/inventoryApi';
import { Warehouse, Plus, X, Search, MapPin, Package, AlertCircle } from 'lucide-react';

export interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  branch: string;
  manager: string;
  totalCapacityBins: number;
  occupiedBins: number;
  temperatureControlled: boolean;
  status: 'Operational' | 'Maintenance';
}

const SEED_WAREHOUSES: WarehouseItem[] = [
  { id: 'WH001', name: 'Central Distribution Center (CDC)', code: 'WH-CDC-01', branch: 'Tejgaon Industrial Area, Dhaka', manager: 'Kabir Hossain', totalCapacityBins: 5000, occupiedBins: 3820, temperatureControlled: true, status: 'Operational' },
  { id: 'WH002', name: 'Chittagong Port Transit Yard', code: 'WH-CTG-02', branch: 'Agrabad Commercial Area, Chittagong', manager: 'Nizamul Haque', totalCapacityBins: 3500, occupiedBins: 2150, temperatureControlled: false, status: 'Operational' },
  { id: 'WH003', name: 'Northern Hub & Depot', code: 'WH-BOG-03', branch: 'Sherpur Road, Bogura', manager: 'Rashidul Islam', totalCapacityBins: 1800, occupiedBins: 940, temperatureControlled: false, status: 'Operational' },
  { id: 'WH004', name: 'Sylhet Regional Depository', code: 'WH-SYL-04', branch: 'Subidbazar, Sylhet', manager: 'Fazle Rabbi', totalCapacityBins: 1200, occupiedBins: 780, temperatureControlled: true, status: 'Operational' },
  { id: 'WH005', name: 'Gazipur Raw Materials Staging Depot', code: 'WH-GAZ-05', branch: 'Tongi Industrial Zone, Gazipur', manager: 'Ahsan Habib', totalCapacityBins: 4000, occupiedBins: 3450, temperatureControlled: false, status: 'Operational' },
  { id: 'WH006', name: 'Khulna Cold Storage & Parts Depot', code: 'WH-KHL-06', branch: 'Khalishpur, Khulna', manager: 'Monjurul Karim', totalCapacityBins: 1500, occupiedBins: 400, temperatureControlled: true, status: 'Maintenance' },
];

export function WarehousesListView() {
  const { data: remoteWarehouses } = useGetWarehousesQuery();
  const [localWarehouses, setLocalWarehouses] = useState<WarehouseItem[]>(SEED_WAREHOUSES);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', branch: '', manager: '', capacity: '2000', tempControlled: false });

  const displayWarehouses = useMemo(() => {
    const remapped: WarehouseItem[] = (remoteWarehouses || []).map(rw => ({
      id: rw.id,
      name: rw.name,
      code: rw.code,
      branch: (rw as any).address || (rw as any).location || 'Central Depot',
      manager: 'Logistics Supervisor',
      totalCapacityBins: (rw as any).capacity || 1000,
      occupiedBins: Math.round(((rw as any).capacity || 1000) * 0.65),
      temperatureControlled: false,
      status: (rw.isActive ? 'Operational' : 'Maintenance') as WarehouseItem['status'],
    }));
    return remapped.length > 0 ? remapped : localWarehouses;
  }, [remoteWarehouses, localWarehouses]);

  const filtered = useMemo(() => {
    return displayWarehouses.filter(w => {
      const matchSearch = (w.name + ' ' + w.code + ' ' + w.branch + ' ' + w.manager).toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'All' || w.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [displayWarehouses, search, filterStatus]);

  const handleCreate = () => {
    if (!form.name || !form.code) return;
    const newW: WarehouseItem = {
      id: `WH${Date.now()}`,
      name: form.name,
      code: form.code.toUpperCase(),
      branch: form.branch || 'Central Logistics Base',
      manager: form.manager || 'Site Manager',
      totalCapacityBins: Number(form.capacity) || 2000,
      occupiedBins: 0,
      temperatureControlled: form.tempControlled,
      status: 'Operational',
    };
    setLocalWarehouses(prev => [newW, ...prev]);
    setForm({ name: '', code: '', branch: '', manager: '', capacity: '2000', tempControlled: false });
    setShowModal(false);
  };

  const totalCapacity = displayWarehouses.reduce((s, w) => s + w.totalCapacityBins, 0);
  const totalOccupied = displayWarehouses.reduce((s, w) => s + w.occupiedBins, 0);
  const overallOccupancy = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Warehouse className="w-6 h-6 text-blue-500" />
            Warehouses, Depots & Storage Yards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Multi-facility inventory routing, storage rack bin capacities, and site supervisor assignments
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Provision Warehouse
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Facilities', value: displayWarehouses.length, color: 'text-slate-900 dark:text-white' },
          { label: 'Storage Capacity', value: `${(totalCapacity / 1000).toFixed(1)}K Bins`, color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Occupied Bins', value: `${(totalOccupied / 1000).toFixed(1)}K Bins`, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Average Occupancy', value: `${overallOccupancy}%`, color: 'text-purple-600 dark:text-purple-400' },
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
            placeholder="Search warehouses by name, code, city, supervisor..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
        >
          {['All', 'Operational', 'Maintenance'].map(s => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* Warehouses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No warehouses match your filter
          </div>
        ) : filtered.map(w => {
          const occupancy = Math.round((w.occupiedBins / w.totalCapacityBins) * 100);
          return (
            <div key={w.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 hover:border-blue-400 dark:hover:border-blue-600 transition flex flex-col justify-between space-y-4">
              <div>
                <div className="flex justify-between items-start">
                  <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                    {w.code}
                  </span>
                  <div className="flex gap-1.5">
                    {w.temperatureControlled && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                        ❄ Cold Stg
                      </span>
                    )}
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      w.status === 'Operational'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}>
                      {w.status}
                    </span>
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white mt-2 text-base">{w.name}</h3>

                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{w.branch}</span>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manager: <span className="font-semibold text-slate-700 dark:text-slate-300">{w.manager}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-500">Storage Utilization:</span>
                  <span className="text-slate-900 dark:text-white">
                    {w.occupiedBins.toLocaleString()} / {w.totalCapacityBins.toLocaleString()} Bins ({occupancy}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      occupancy > 85 ? 'bg-rose-500' : occupancy > 65 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${occupancy}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Provision Warehouse Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Warehouse className="w-5 h-5 text-blue-500" /> Provision Warehouse Depot
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Facility Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Uttara Regional Depository"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Facility Code *</label>
                  <input
                    value={form.code}
                    onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
                    placeholder="WH-UTT-07"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Bin Capacity</label>
                  <input
                    type="number"
                    value={form.capacity}
                    onChange={e => setForm(p => ({ ...p, capacity: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Location / Address</label>
                <input
                  value={form.branch}
                  onChange={e => setForm(p => ({ ...p, branch: e.target.value }))}
                  placeholder="Sector 3, Uttara, Dhaka"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Assigned Site Supervisor</label>
                <input
                  value={form.manager}
                  onChange={e => setForm(p => ({ ...p, manager: e.target.value }))}
                  placeholder="Supervisor name..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="tempCheck"
                  checked={form.tempControlled}
                  onChange={e => setForm(p => ({ ...p, tempControlled: e.target.checked }))}
                  className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                />
                <label htmlFor="tempCheck" className="text-xs text-slate-700 dark:text-slate-300 font-semibold cursor-pointer">
                  Equipped with Temperature / Humidity Climate Control
                </label>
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
                Provision Depot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
