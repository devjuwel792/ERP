import { useState, useMemo } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import { useGetWorkOrdersQuery, useCreateWorkOrderMutation } from './manufacturingApi';

interface WorkOrder {
  id: string;
  code: string;
  productName: string;
  bomCode: string;
  targetUnits: number;
  completedUnits: number;
  assemblyLine: string;
  status: 'In Production' | 'Completed' | 'Pending QMS';
}

const initialWorkOrders: WorkOrder[] = [
  {
    id: '1',
    code: 'WO-2026-0891',
    productName: 'Custom Industrial Controller Box',
    bomCode: 'BOM-CTRL-V2',
    targetUnits: 250,
    completedUnits: 162,
    assemblyLine: 'Narayanganj Assembly Line 1',
    status: 'In Production',
  },
  {
    id: '2',
    code: 'WO-2026-0892',
    productName: 'Ergonomic Mesh Chair Sub-Assembly',
    bomCode: 'BOM-CHR-01',
    targetUnits: 100,
    completedUnits: 100,
    assemblyLine: 'Gazipur Unit 2',
    status: 'Completed',
  },
  {
    id: '3',
    code: 'WO-2026-0893',
    productName: 'Heavy-Duty Power Strip 10-Gang',
    bomCode: 'BOM-PWR-10',
    targetUnits: 500,
    completedUnits: 340,
    assemblyLine: 'Dhaka Micro Line',
    status: 'In Production',
  },
];

export function ManufacturingView() {
  const { data: remoteOrders } = useGetWorkOrdersQuery();
  const [createWorkOrder] = useCreateWorkOrderMutation();

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  const [activeTab, setActiveTab] = useState<'bom' | 'workorders' | 'qms' | 'cmms'>('workorders');
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialKey, setTutorialKey] = useState('Module.Manufacturing');
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);

  // New Work order form
  const [newCode, setNewCode] = useState(`WO-2026-089${workOrders.length + 1}`);
  const [newProductName, setNewProductName] = useState('');
  const [newBomCode, setNewBomCode] = useState('BOM-CUSTOM-V1');
  const [newTargetUnits, setNewTargetUnits] = useState('200');
  const [newLine, setNewLine] = useState('Narayanganj Assembly Line 1');

  const displayOrders = useMemo(() => {
    if (remoteOrders && remoteOrders.length > 0) {
      return remoteOrders.map(ro => ({
        id: ro.id,
        code: ro.orderNumber || ro.code || `WO-${ro.id.slice(0, 8)}`,
        productName: ro.productName || 'Industrial Assembly',
        bomCode: ro.bomCode || 'BOM-MAIN-V1',
        targetUnits: ro.quantityPlanned || ro.targetUnits || 100,
        completedUnits: ro.quantityProduced || ro.completedUnits || 0,
        assemblyLine: ro.assemblyLine || 'Dhaka Main Line',
        status: (ro.status as any) || 'In Production',
      }));
    }
    return workOrders;
  }, [remoteOrders, workOrders]);

  const handleReleaseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;

    const planned = parseInt(newTargetUnits) || 100;
    try {
      await createWorkOrder({
        productId: '00000000-0000-0000-0000-000000000001',
        orderNumber: newCode,
        quantityPlanned: planned,
        status: 'In Production',
      }).unwrap();
    } catch {
      const order: WorkOrder = {
        id: Date.now().toString(),
        code: newCode,
        productName: newProductName,
        bomCode: newBomCode,
        targetUnits: planned,
        completedUnits: 0,
        assemblyLine: newLine,
        status: 'In Production',
      };
      setWorkOrders([order, ...workOrders]);
    }

    setIsReleaseModalOpen(false);
    setNewProductName('');
    setNewCode(`WO-2026-089${displayOrders.length + 2}`);
  };

  const handleIncrementProduction = (id: string, step: number = 25) => {
    setWorkOrders((prev) =>
      prev.map((wo) => {
        if (wo.id !== id) return wo;
        const nextCompleted = Math.min(wo.targetUnits, wo.completedUnits + step);
        const nextStatus = nextCompleted >= wo.targetUnits ? 'Completed' : 'In Production';
        return { ...wo, completedUnits: nextCompleted, status: nextStatus };
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚙️</span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Manufacturing, QMS & Equipment CMMS
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800">
              Sections 21-23
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Bill of Materials (BOM), production Work Orders, AQL sampling quality inspections, and machine preventive maintenance.
          </p>
        </div>

        <button
          onClick={() => {
            setTutorialKey(
              activeTab === 'qms' ? 'Module.QMS' : activeTab === 'cmms' ? 'Module.Maintenance' : 'Module.Manufacturing'
            );
            setShowTutorial(true);
          }}
          className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition flex items-center gap-1.5 cursor-pointer"
        >
          <span>💡</span> Module Tutorial & SOP
        </button>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey={tutorialKey} onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex space-x-1 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 rounded-2xl">
        <button
          onClick={() => setActiveTab('workorders')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'workorders'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          🏭 Work Orders & Shop Floor ({workOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('bom')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'bom'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          📑 Bill of Materials (BOM)
        </button>
        <button
          onClick={() => setActiveTab('qms')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'qms'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          ✅ Quality QMS & AQL 2.5
        </button>
        <button
          onClick={() => setActiveTab('cmms')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'cmms'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          🔧 Maintenance & CMMS
        </button>
      </div>

      {/* Work Orders Content */}
      {activeTab === 'workorders' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/40">
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Production Work Orders in Progress
              </span>
              <p className="text-[11px] text-slate-400">Track real-time lot completions and scrap ratios</p>
            </div>
            <button
              onClick={() => setIsReleaseModalOpen(true)}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 transition cursor-pointer flex items-center gap-1.5"
            >
              <span>＋</span> Release Work Order
            </button>
          </div>

          <div className="p-5 space-y-4">
            {displayOrders.map((wo) => {
              const percent = Math.round((wo.completedUnits / wo.targetUnits) * 100);
              return (
                <div
                  key={wo.id}
                  className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
                        {wo.code}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {wo.productName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      BOM: {wo.bomCode} • Target: {wo.targetUnits} Units • {wo.assemblyLine}
                    </p>

                    {/* Progress bar */}
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 mt-2.5 max-w-md overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          percent >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          wo.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {wo.status} ({percent}%)
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">
                        {wo.completedUnits} / {wo.targetUnits} Units Completed
                      </p>
                    </div>

                    {wo.status !== 'Completed' && (
                      <button
                        onClick={() => handleIncrementProduction(wo.id, 25)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                        title="Produce +25 units batch"
                      >
                        +25 Units
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BOM Content */}
      {activeTab === 'bom' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 text-xs shadow-xs">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Multi-Level Bill of Materials (BOM) Architecture
          </h3>
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
            <div className="flex justify-between items-center font-bold text-slate-800 dark:text-slate-200">
              <span>Finished Product: Enterprise Microcontroller Board</span>
              <span className="text-blue-600 dark:text-blue-400">Standard Cost: ৳1,450.00 / Unit</span>
            </div>
            <div className="mt-3 divide-y divide-slate-200/80 dark:divide-slate-700 text-slate-600 dark:text-slate-400">
              <div className="py-2.5 flex justify-between">
                <span>1. High Precision Microprocessor (IC-328P)</span>
                <span className="font-semibold text-slate-900 dark:text-white">1 Pc @ ৳850.00</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>2. Multi-layer Printed Circuit Board (FR4-4Layer)</span>
                <span className="font-semibold text-slate-900 dark:text-white">1 Pc @ ৳320.00</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>3. Passive SMD Components Kit</span>
                <span className="font-semibold text-slate-900 dark:text-white">1 Set @ ৳180.00</span>
              </div>
              <div className="py-2.5 flex justify-between text-slate-400">
                <span>Standard Scrap Rate Allowance (2%)</span>
                <span>৳100.00</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QMS Content */}
      {activeTab === 'qms' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 text-xs shadow-xs">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Quality Inspection & AQL 2.5 Sampling Logs
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  QI-2026-001 (Incoming Raw Materials)
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  PASSED
                </span>
              </div>
              <p className="text-slate-500 mt-1">Sample Size: 20 Pcs | Passed: 20 | Defect: 0</p>
              <p className="text-slate-400 text-[11px] mt-1">Inspector: Md. Al-Amin | GRN-001 Reference</p>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  QI-2026-002 (Finished Goods Audit)
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  PASSED
                </span>
              </div>
              <p className="text-slate-500 mt-1">Sample Size: 50 Pcs | Passed: 49 | Minor: 1 (Tolerance ok)</p>
              <p className="text-slate-400 text-[11px] mt-1">Inspector: Sarah Rahman | Ready for Warehouse Inward</p>
            </div>
          </div>
        </div>
      )}

      {/* CMMS Content */}
      {activeTab === 'cmms' && (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 text-xs shadow-xs">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Machine Preventive Maintenance & Calibration Orders
          </h3>
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/40 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                CNC Milling Station #02 (Preventive Calibration)
              </span>
              <p className="text-slate-500 mt-0.5">
                Scheduled: Bi-weekly lubrication & spindle alignment | MTBF: 420 hrs
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold">
              COMPLETED
            </span>
          </div>
        </div>
      )}

      {/* RELEASE WORK ORDER MODAL */}
      {isReleaseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                Release Production Work Order
              </h4>
              <button
                onClick={() => setIsReleaseModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReleaseOrder} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Product to Manufacture
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Smart IoT Gateway 4G Enclosure"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Work Order Code
                  </label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    BOM Specification Reference
                  </label>
                  <input
                    type="text"
                    required
                    value={newBomCode}
                    onChange={(e) => setNewBomCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Target Batch Units
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newTargetUnits}
                    onChange={(e) => setNewTargetUnits(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Assembly Line Location
                  </label>
                  <select
                    value={newLine}
                    onChange={(e) => setNewLine(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="Narayanganj Assembly Line 1">Narayanganj Assembly Line 1</option>
                    <option value="Gazipur Unit 2">Gazipur Unit 2</option>
                    <option value="Dhaka Micro Line">Dhaka Micro Line</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsReleaseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                >
                  Issue to Shop Floor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManufacturingView;