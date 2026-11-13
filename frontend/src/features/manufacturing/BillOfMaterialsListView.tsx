import { useState, useMemo } from 'react';
import { useGetBomsQuery } from './manufacturingApi';
import { Factory, Plus, X, Search, Eye, AlertCircle, Layers, DollarSign, Package } from 'lucide-react';

export interface BomComponent {
  materialCode: string;
  materialName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  scrapPercentage: number;
}

export interface BomItem {
  id: string;
  bomCode: string;
  finishedProduct: string;
  revision: string;
  componentsCount: number;
  standardUnitCost: number;
  status: 'Approved' | 'Draft' | 'Archived';
  lines: BomComponent[];
}

const SEED_BOMS: BomItem[] = [
  {
    id: 'BOM001', bomCode: 'BOM-SRV-2001', finishedProduct: 'Enterprise Rack Server R740', revision: 'Rev B.2',
    componentsCount: 5, standardUnitCost: 185000, status: 'Approved',
    lines: [
      { materialCode: 'CPU-INT-8380', materialName: 'Intel Xeon Platinum 8380 CPU', quantity: 2, unit: 'pcs', unitCost: 45000, scrapPercentage: 0 },
      { materialCode: 'RAM-DDR4-64G', materialName: 'ECC Registered DDR4 64GB Module', quantity: 8, unit: 'pcs', unitCost: 6500, scrapPercentage: 1 },
      { materialCode: 'SSD-NVME-1.9T', materialName: 'Enterprise NVMe SSD 1.92TB', quantity: 4, unit: 'pcs', unitCost: 12000, scrapPercentage: 0 },
      { materialCode: 'MB-SRV-DUAL', materialName: 'Dual-Socket Server Motherboard', quantity: 1, unit: 'pcs', unitCost: 35000, scrapPercentage: 0.5 },
      { materialCode: 'PSU-RED-1100', materialName: 'Redundant Power Supply 1100W', quantity: 2, unit: 'pcs', unitCost: 7500, scrapPercentage: 0 },
    ],
  },
  {
    id: 'BOM002', bomCode: 'BOM-SWT-1024', finishedProduct: '24-Port Managed Gigabit PoE+ Switch', revision: 'Rev A.1',
    componentsCount: 4, standardUnitCost: 42000, status: 'Approved',
    lines: [
      { materialCode: 'PCB-SWT-24', materialName: 'Multi-layer Switch PCB Board', quantity: 1, unit: 'pcs', unitCost: 18000, scrapPercentage: 2 },
      { materialCode: 'CHAS-MET-1U', materialName: '1U Steel Rackmount Chassis', quantity: 1, unit: 'pcs', unitCost: 6500, scrapPercentage: 1 },
      { materialCode: 'PSU-POE-370', materialName: 'PoE Internal Power Supply 370W', quantity: 1, unit: 'pcs', unitCost: 11000, scrapPercentage: 0 },
      { materialCode: 'PORT-RJ45-8', materialName: '8-Gang Shielded RJ45 Connector Block', quantity: 3, unit: 'pcs', unitCost: 2166, scrapPercentage: 2 },
    ],
  },
  {
    id: 'BOM003', bomCode: 'BOM-UPS-3000', finishedProduct: 'Online Double-Conversion UPS 3KVA', revision: 'Rev C.0',
    componentsCount: 4, standardUnitCost: 68000, status: 'Draft',
    lines: [
      { materialCode: 'BAT-VRLA-12V', materialName: '12V 9Ah Sealed Lead Acid Battery', quantity: 6, unit: 'pcs', unitCost: 4200, scrapPercentage: 0 },
      { materialCode: 'INV-IGBT-3K', materialName: 'Pure Sine Wave IGBT Inverter Module', quantity: 1, unit: 'pcs', unitCost: 26000, scrapPercentage: 1 },
      { materialCode: 'TRF-ISO-3K', materialName: 'Isolation Copper Transformer 3KVA', quantity: 1, unit: 'pcs', unitCost: 12000, scrapPercentage: 0 },
      { materialCode: 'LCD-DSP-400', materialName: 'Smart Diagnostic LCD Status Display', quantity: 1, unit: 'pcs', unitCost: 4800, scrapPercentage: 1 },
    ],
  },
  {
    id: 'BOM004', bomCode: 'BOM-CAB-CAT6', finishedProduct: 'Industrial Shielded Cat6A Cable Reel 305M', revision: 'Rev A.0',
    componentsCount: 3, standardUnitCost: 16500, status: 'Approved',
    lines: [
      { materialCode: 'COP-WIR-23AWG', materialName: 'Bare Solid Copper 23 AWG Wire', quantity: 2440, unit: 'meters', unitCost: 5, scrapPercentage: 3 },
      { materialCode: 'PVC-JKT-LSZH', materialName: 'LSZH Flame Retardant Outer Jacket Compound', quantity: 18, unit: 'kg', unitCost: 180, scrapPercentage: 2 },
      { materialCode: 'DRM-WOD-305', materialName: 'Plywood Heavy-Duty Cable Drum Reel', quantity: 1, unit: 'pcs', unitCost: 1060, scrapPercentage: 0 },
    ],
  },
];

interface CreateBomForm {
  bomCode: string;
  finishedProduct: string;
  revision: string;
  standardUnitCost: string;
}

export function BillOfMaterialsListView() {
  const { data: remoteBoms } = useGetBomsQuery();
  const [localBoms, setLocalBoms] = useState<BomItem[]>(SEED_BOMS);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [selectedBom, setSelectedBom] = useState<BomItem | null>(null);
  const [form, setForm] = useState<CreateBomForm>({ bomCode: '', finishedProduct: '', revision: 'Rev A.0', standardUnitCost: '' });

  const displayBoms = useMemo(() => {
    const remapped: BomItem[] = (remoteBoms || []).map(rb => ({
      id: rb.id,
      bomCode: rb.bomCode,
      finishedProduct: rb.finishedProduct || 'Standard Assembly Kit',
      revision: `Rev ${rb.version || 'A'}`,
      componentsCount: rb.lines?.length || 4,
      standardUnitCost: Number(rb.standardUnitCost) || 2500,
      status: (rb.status as BomItem['status']) || 'Approved',
      lines: (rb.lines || []).map((l: any) => ({
        materialCode: l.itemCode || 'MAT-001',
        materialName: l.itemName || 'Raw Component',
        quantity: l.quantity || 1,
        unit: l.unit || 'pcs',
        unitCost: l.unitCost || 500,
        scrapPercentage: l.scrapPercentage || 0,
      })),
    }));
    return remapped.length > 0 ? remapped : localBoms;
  }, [remoteBoms, localBoms]);

  const filtered = useMemo(() => {
    return displayBoms.filter(b => {
      const matchSearch = (b.bomCode + ' ' + b.finishedProduct + ' ' + b.revision).toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'All' || b.status === filterStatus;
      return matchSearch && matchStatus;
    });
  }, [displayBoms, search, filterStatus]);

  const handleCreate = () => {
    if (!form.bomCode || !form.finishedProduct) return;
    const newB: BomItem = {
      id: `BOM${Date.now()}`,
      bomCode: form.bomCode,
      finishedProduct: form.finishedProduct,
      revision: form.revision || 'Rev A.0',
      componentsCount: 0,
      standardUnitCost: Number(form.standardUnitCost) || 0,
      status: 'Draft',
      lines: [],
    };
    setLocalBoms(prev => [newB, ...prev]);
    setForm({ bomCode: '', finishedProduct: '', revision: 'Rev A.0', standardUnitCost: '' });
    setShowModal(false);
  };

  const totalCost = filtered.reduce((s, b) => s + b.standardUnitCost, 0);
  const approvedCount = filtered.filter(b => b.status === 'Approved').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Factory className="w-6 h-6 text-blue-500" />
            Bill of Materials (BOM)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Engineering assembly specifications, component ratios, scrap factors, and standard costing
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition cursor-pointer shadow"
        >
          <Plus className="w-4 h-4" /> Create BOM Spec
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total BOMs', value: displayBoms.length, icon: <Factory className="w-5 h-5 text-blue-500" />, color: 'text-slate-900 dark:text-white' },
          { label: 'Production Ready', value: approvedCount, icon: <Layers className="w-5 h-5 text-emerald-500" />, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Draft Revisions', value: displayBoms.filter(b => b.status === 'Draft').length, icon: <Package className="w-5 h-5 text-amber-500" />, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Combined Unit Value', value: `৳${(totalCost / 1000).toFixed(0)}K`, icon: <DollarSign className="w-5 h-5 text-purple-500" />, color: 'text-purple-600 dark:text-purple-400' },
        ].map(card => (
          <div key={card.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">{card.icon}</div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{card.label}</div>
              <div className={`text-xl font-extrabold ${card.color}`}>{card.value}</div>
            </div>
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
            placeholder="Search BOM by code, assembly name, revision..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
        >
          {['All', 'Approved', 'Draft', 'Archived'].map(s => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {/* BOM Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                <th className="px-4 py-3 text-left font-semibold">BOM Code</th>
                <th className="px-4 py-3 text-left font-semibold">Finished Product</th>
                <th className="px-4 py-3 text-left font-semibold">Revision</th>
                <th className="px-4 py-3 text-center font-semibold">Components</th>
                <th className="px-4 py-3 text-right font-semibold">Standard Unit Cost (৳)</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No BOM specifications found
                  </td>
                </tr>
              ) : filtered.map(b => (
                <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600 dark:text-blue-400">{b.bomCode}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{b.finishedProduct}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px] font-semibold">
                      {b.revision}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-300 font-bold">
                    {b.componentsCount} items
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                    {b.standardUnitCost.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      b.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}>
                      {b.status === 'Approved' ? '● Production Ready' : '○ Draft'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedBom(b)}
                      className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold transition cursor-pointer"
                    >
                      <Eye className="w-3 h-3" /> Explode Components
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explode Components Modal */}
      {selectedBom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-500" />
                  BOM Components Tree — {selectedBom.bomCode}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedBom.finishedProduct} ({selectedBom.revision})</p>
              </div>
              <button onClick={() => setSelectedBom(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                    <th className="px-3 py-2 text-left">Component SKU</th>
                    <th className="px-3 py-2 text-left">Material Description</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-center">Unit</th>
                    <th className="px-3 py-2 text-right">Unit Cost (৳)</th>
                    <th className="px-3 py-2 text-right">Scrap %</th>
                    <th className="px-3 py-2 text-right">Ext Cost (৳)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedBom.lines.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-slate-400">No components registered yet</td>
                    </tr>
                  ) : selectedBom.lines.map((l, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-2 font-mono font-bold text-slate-700 dark:text-slate-300">{l.materialCode}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">{l.materialName}</td>
                      <td className="px-3 py-2 text-right font-bold text-slate-900 dark:text-white">{l.quantity}</td>
                      <td className="px-3 py-2 text-center text-slate-500">{l.unit}</td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">{l.unitCost.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right text-amber-600 font-semibold">{l.scrapPercentage}%</td>
                      <td className="px-3 py-2 text-right font-bold text-slate-900 dark:text-white">
                        {(l.quantity * l.unitCost * (1 + l.scrapPercentage / 100)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-500">Standard Calculated Cost:</span>
              <span className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                ৳ {selectedBom.standardUnitCost.toLocaleString()}
              </span>
            </div>

            <button
              onClick={() => setSelectedBom(null)}
              className="w-full mt-4 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Factory className="w-5 h-5 text-blue-500" /> Create BOM Specification
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">BOM Code *</label>
                <input
                  value={form.bomCode}
                  onChange={e => setForm(p => ({ ...p, bomCode: e.target.value }))}
                  placeholder="e.g. BOM-PROD-1001"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Finished Product Name *</label>
                <input
                  value={form.finishedProduct}
                  onChange={e => setForm(p => ({ ...p, finishedProduct: e.target.value }))}
                  placeholder="e.g. Industrial Inverter 5KVA"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Revision</label>
                  <input
                    value={form.revision}
                    onChange={e => setForm(p => ({ ...p, revision: e.target.value }))}
                    placeholder="Rev A.0"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Std Unit Cost (৳)</label>
                  <input
                    type="number"
                    value={form.standardUnitCost}
                    onChange={e => setForm(p => ({ ...p, standardUnitCost: e.target.value }))}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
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
                Save BOM Spec
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
