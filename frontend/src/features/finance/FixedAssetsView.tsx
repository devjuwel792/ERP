import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

interface AssetRegisterItem {
  id: string;
  tag: string;
  name: string;
  cost: number;
  usefulLifeMonths: number;
  method: string;
  accumulated: number;
  bookValue: number;
  monthlyDep: number;
}

const sampleAssets: AssetRegisterItem[] = [
  { id: '1', tag: 'FA-VAN-01', name: 'Toyota HiAce Logistics Van (White)', cost: 2400000, usefulLifeMonths: 60, method: 'Straight-Line', accumulated: 440000, bookValue: 1960000, monthlyDep: 40000 },
  { id: '2', tag: 'FA-SRV-02', name: 'Dell PowerEdge R750 Rack Server', cost: 1200000, usefulLifeMonths: 36, method: 'Straight-Line', accumulated: 300000, bookValue: 900000, monthlyDep: 33333 },
  { id: '3', tag: 'FA-GEN-03', name: 'Perkins 100KVA Diesel Backup Generator', cost: 1800000, usefulLifeMonths: 120, method: 'Straight-Line', accumulated: 150000, bookValue: 1650000, monthlyDep: 15000 }
];

export function FixedAssetsView() {
  const [assets] = useState<AssetRegisterItem[]>(sampleAssets);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastPostedVoucher, setLastPostedVoucher] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  const handleRunDepreciation = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setLastPostedVoucher(`DEP-202611-${Math.floor(Math.random() * 9000 + 1000)}`);
    }, 800);
  };

  const totalAssetCost = assets.reduce((s, a) => s + a.cost, 0);
  const totalBookValue = assets.reduce((s, a) => s + a.bookValue, 0);
  const totalMonthlyDep = assets.reduce((s, a) => s + a.monthlyDep, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Fixed Asset Accounting & Depreciation (Section 5.8)</h2>
          <p className="text-xs text-slate-500">Asset capitalization, monthly depreciation automation, and automated GL posting</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTutorial(true)}
            className="px-3 py-2 text-xs font-semibold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1 shadow-2xs"
          >
            <span>💡</span> Tutorial
          </button>
          <button
            onClick={handleRunDepreciation}
            disabled={isProcessing}
            className="px-4 py-2 bg-indigo-600 text-white font-semibold text-xs rounded-md shadow-xs hover:bg-indigo-700 transition flex items-center gap-1.5"
          >
            <span>⚡</span>
            <span>{isProcessing ? 'Posting Journal Entry...' : 'Run Monthly Depreciation'}</span>
          </button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Core.Finance" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {lastPostedVoucher && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex justify-between items-center">
          <div>
            <span className="font-bold">✓ Depreciation Run Successful:</span>
            <span className="ml-2">Posted balanced voucher <strong>{lastPostedVoucher}</strong> (Dr: 5020 Depreciation Exp / Cr: 1519 Acc. Depreciation).</span>
          </div>
          <span className="font-bold text-emerald-900">৳ {totalMonthlyDep.toLocaleString()}</span>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase">Total Capitalized Assets</span>
          <span className="text-xl font-bold text-slate-900 block mt-1">৳ {totalAssetCost.toLocaleString()}</span>
          <span className="text-xs text-slate-400">{assets.length} Active Capital Assets</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase">Net Book Value (NBV)</span>
          <span className="text-xl font-bold text-blue-600 block mt-1">৳ {totalBookValue.toLocaleString()}</span>
          <span className="text-xs text-blue-500 font-medium">After accumulated amortization</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase">Monthly Depreciation Charge</span>
          <span className="text-xl font-bold text-rose-600 block mt-1">৳ {totalMonthlyDep.toLocaleString()}</span>
          <span className="text-xs text-rose-500 font-medium">Auto-debited to P&L monthly</span>
        </div>
      </div>

      {/* Assets Register Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 space-y-3">
        <h3 className="font-bold text-sm text-slate-800">Fixed Asset Register</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b">
              <tr>
                <th className="py-2.5 px-3">Asset Tag</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Original Cost</th>
                <th className="py-2.5 px-3">Life (Mos)</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Acc. Dep.</th>
                <th className="py-2.5 px-3">Book Value</th>
                <th className="py-2.5 px-3">Monthly Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assets.map(a => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-slate-800">{a.tag}</td>
                  <td className="py-2.5 px-3 text-slate-700">{a.name}</td>
                  <td className="py-2.5 px-3">৳ {a.cost.toLocaleString()}</td>
                  <td className="py-2.5 px-3">{a.usefulLifeMonths}</td>
                  <td className="py-2.5 px-3 text-slate-500">{a.method}</td>
                  <td className="py-2.5 px-3 text-rose-600">৳ {a.accumulated.toLocaleString()}</td>
                  <td className="py-2.5 px-3 font-semibold text-blue-700">৳ {a.bookValue.toLocaleString()}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">৳ {a.monthlyDep.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

