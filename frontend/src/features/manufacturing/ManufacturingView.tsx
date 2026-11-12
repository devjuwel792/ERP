import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

export function ManufacturingView() {
  const [activeTab, setActiveTab] = useState<'bom' | 'workorders' | 'qms' | 'cmms'>('workorders');
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialKey, setTutorialKey] = useState('Module.Manufacturing');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚙️</span>
            <h2 className="text-lg font-bold text-slate-900">Manufacturing, QMS & Equipment CMMS</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Sections 21-23
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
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
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition flex items-center gap-1.5 shadow-2xs"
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
      <div className="flex space-x-1 border-b border-slate-200 bg-white p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('workorders')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'workorders' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🏭 Work Orders & Shop Floor (Sec 21)
        </button>
        <button
          onClick={() => setActiveTab('bom')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'bom' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          📑 Bill of Materials - BOM (Sec 21.1)
        </button>
        <button
          onClick={() => setActiveTab('qms')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'qms' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          ✅ Quality QMS & AQL (Sec 22)
        </button>
        <button
          onClick={() => setActiveTab('cmms')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'cmms' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🔧 Maintenance & CMMS (Sec 23)
        </button>
      </div>

      {/* Work Orders Content */}
      {activeTab === 'workorders' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <span className="text-xs font-bold text-slate-800">Production Work Orders in Progress</span>
            <button className="px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700">
              + Release Work Order
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs text-blue-700">WO-2026-0891</span>
                  <span className="text-xs font-semibold text-slate-900">Custom Industrial Controller Box</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">BOM: BOM-CTRL-V2 | Target: 250 Units | Narayanganj Assembly Line 1</p>
              </div>

              <div className="text-right">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  In Production (65%)
                </span>
                <p className="text-xs text-slate-600 mt-1 font-medium">162 / 250 Completed (0 Scrap)</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOM Content */}
      {activeTab === 'bom' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Multi-Level Bill of Materials Architecture</h3>
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <div className="flex justify-between items-center font-bold text-slate-800">
              <span>Finished Product: Enterprise Microcontroller Board</span>
              <span className="text-blue-700">Standard Cost: ৳1,450.00 / Unit</span>
            </div>
            <div className="mt-3 divide-y divide-slate-200/80">
              <div className="py-2 flex justify-between">
                <span>1. High Precision Microprocessor (IC-328P)</span>
                <span>1 Pc @ ৳850.00</span>
              </div>
              <div className="py-2 flex justify-between">
                <span>2. Multi-layer Printed Circuit Board (FR4-4Layer)</span>
                <span>1 Pc @ ৳320.00</span>
              </div>
              <div className="py-2 flex justify-between">
                <span>3. Passive SMD Components Kit</span>
                <span>1 Set @ ৳180.00</span>
              </div>
              <div className="py-2 flex justify-between text-slate-500">
                <span>Standard Scrap Rate Allowance (2%)</span>
                <span>৳100.00</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QMS Content */}
      {activeTab === 'qms' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Quality Inspection & AQL 2.5 Sampling</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">QI-2026-001 (Incoming Raw Materials)</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">PASSED</span>
              </div>
              <p className="text-slate-600 mt-1">Sample Size: 20 Pcs | Passed: 20 | Defect: 0</p>
              <p className="text-slate-400 text-[11px] mt-1">Inspector: Md. Al-Amin | GRN-001 Reference</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">QI-2026-002 (Finished Goods Audit)</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">PASSED</span>
              </div>
              <p className="text-slate-600 mt-1">Sample Size: 50 Pcs | Passed: 49 | Minor: 1 (Tolerance ok)</p>
              <p className="text-slate-400 text-[11px] mt-1">Inspector: Sarah Rahman | Ready for Warehouse Inward</p>
            </div>
          </div>
        </div>
      )}

      {/* CMMS Content */}
      {activeTab === 'cmms' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Machine Maintenance & Calibration Orders</h3>
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-800">CNC Milling Station #02 (Preventive Calibration)</span>
              <p className="text-slate-500 mt-0.5">Scheduled: Bi-weekly lubrication & spindle alignment | MTBF: 420 hrs</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-blue-100 text-blue-800 font-bold">COMPLETED</span>
          </div>
        </div>
      )}
    </div>
  );
}

