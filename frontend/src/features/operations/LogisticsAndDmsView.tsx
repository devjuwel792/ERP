import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

export function LogisticsAndDmsView() {
  const [activeTab, setActiveTab] = useState<'fleet' | 'helpdesk' | 'contracts' | 'dms'>('fleet');
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialKey, setTutorialKey] = useState('Module.Logistics');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🚛</span>
            <h2 className="text-lg font-bold text-slate-900">Logistics, Fleet, Helpdesk & Legal DMS</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              Sections 24-28
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Consignment tracking, vehicle telematics, SLA support ticketing, commercial contracts, and document vault with OCR indexing.
          </p>
        </div>

        <button
          onClick={() => {
            setTutorialKey(
              activeTab === 'helpdesk'
                ? 'Module.Helpdesk'
                : activeTab === 'contracts'
                ? 'Module.Contracts'
                : activeTab === 'dms'
                ? 'Module.DMS'
                : 'Module.Logistics'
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
          onClick={() => setActiveTab('fleet')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'fleet' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🚚 Fleet & Logistics (Sec 25)
        </button>
        <button
          onClick={() => setActiveTab('helpdesk')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'helpdesk' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🛟 Helpdesk & SLA (Sec 26)
        </button>
        <button
          onClick={() => setActiveTab('contracts')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'contracts' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          📜 Legal Contracts (Sec 27)
        </button>
        <button
          onClick={() => setActiveTab('dms')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition ${
            activeTab === 'dms' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          📁 Document Vault & OCR (Sec 28)
        </button>
      </div>

      {/* Fleet & Logistics */}
      {activeTab === 'fleet' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">Active Delivery Consignments & Vehicle Roster</h3>
            <span className="text-emerald-600 font-semibold">● 1 In-Transit | 1 Available</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-mono font-bold text-blue-700">TRK-889021</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">IN TRANSIT</span>
              </div>
              <p className="font-semibold text-slate-800 mt-2">Destination: Chattogram Regional Depot</p>
              <p className="text-slate-500 mt-1">Vehicle: Dhaka Metro-TA 11-4521 (Tata Prima 10 Ton)</p>
              <p className="text-slate-400 text-[11px] mt-1">Driver: Abdul Karim (+8801819000002) | Speed: 62 km/h</p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
              <div className="flex justify-between items-center">
                <span className="font-mono font-bold text-slate-700">FLEET-VEH-02</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">AVAILABLE</span>
              </div>
              <p className="font-semibold text-slate-800 mt-2">Vehicle: Isuzu 5-Ton Delivery Van</p>
              <p className="text-slate-500 mt-1">Status: Parked at Tejgaon Logistics Hub</p>
              <p className="text-slate-400 text-[11px] mt-1">Fitness Valid Until: 24 Dec 2026</p>
            </div>
          </div>
        </div>
      )}

      {/* Helpdesk */}
      {activeTab === 'helpdesk' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">SLA Customer Support Tickets</h3>
            <button className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold">+ Open Ticket</button>
          </div>

          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-blue-700">TICK-1042</span>
                <span className="font-semibold text-slate-800">Integration verification of offline PowerSync POS terminal</span>
              </div>
              <p className="text-slate-500 mt-1">Customer: Apex Footwear Ltd | Channel: Email | SLA Target: 2h Remaining</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 font-bold">HIGH PRIORITY</span>
          </div>
        </div>
      )}

      {/* Contracts */}
      {activeTab === 'contracts' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Commercial Contracts & SLA Repository</h3>
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-800">SLA-2026-CLOUD: Enterprise 99.9% Uptime Agreement</span>
              <p className="text-slate-500 mt-1">Counterparty: Dhaka Enterprise Group Ltd | Value: ৳1,200,000 / Year</p>
              <p className="text-slate-400 text-[11px] mt-0.5">Valid: 01 Jan 2026 - 31 Dec 2026 (Auto-renew enabled)</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-bold">ACTIVE & SIGNED</span>
          </div>
        </div>
      )}

      {/* DMS */}
      {activeTab === 'dms' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
          <h3 className="font-bold text-slate-900">Enterprise Document Vault & OCR Search</h3>
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <span>📄</span>
                <span className="font-bold text-slate-800">Annual_Financial_Audit_Report_2026.pdf</span>
                <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 text-[10px] font-mono">v1.2</span>
              </div>
              <p className="text-slate-500 mt-1">Folder: /Corporate/Audit/ | Size: 4.2 MB | OCR Indexed: "Dapper", "Npgsql", "Trial Balance"</p>
            </div>
            <button className="px-3 py-1 rounded bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100">
              Download
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

