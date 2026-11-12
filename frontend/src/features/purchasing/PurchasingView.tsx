import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';

interface PurchaseOrderViewItem {
  id: string;
  poNumber: string;
  supplierName: string;
  orderDate: string;
  totalAmount: number;
  matchStatus: 'Matched' | 'QuantityDiscrepancy' | 'PendingGRN';
}

const samplePOs: PurchaseOrderViewItem[] = [
  { id: '1', poNumber: 'PO-2026-081', supplierName: 'Global Dell Distribution BD', orderDate: '2026-11-10', totalAmount: 4250000, matchStatus: 'Matched' },
  { id: '2', poNumber: 'PO-2026-082', supplierName: 'Schneider Electric Local Supply', orderDate: '2026-11-11', totalAmount: 850000, matchStatus: 'QuantityDiscrepancy' },
  { id: '3', poNumber: 'PO-2026-083', supplierName: 'Otobi Office Furnishings', orderDate: '2026-11-12', totalAmount: 1200000, matchStatus: 'PendingGRN' }
];

export function PurchasingView() {
  const [selectedPo, setSelectedPo] = useState<PurchaseOrderViewItem | null>(samplePOs[0]);
  const [showTutorial, setShowTutorial] = useState(false);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Procurement & 3-Way Matching (Section 7)</h2>
          <p className="text-xs text-slate-500">Automated verification: Purchase Order (PO) ↔ Goods Received (GRN) ↔ Supplier Bill</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTutorial(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1"
          >
            <span>💡</span> Tutorial
          </button>
          <button className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700">
            + New Purchase Order
          </button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Module.Purchasing" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: PO List */}
        <div className="md:col-span-2 bg-white rounded-lg border border-slate-200 shadow-xs p-4 space-y-3">
          <h3 className="font-bold text-sm text-slate-800 border-b pb-2">Active Purchase Orders</h3>
          <div className="divide-y divide-slate-100">
            {samplePOs.map(po => (
              <div 
                key={po.id} 
                onClick={() => setSelectedPo(po)}
                className={`py-3 px-2 flex justify-between items-center cursor-pointer rounded transition ${
                  selectedPo?.id === po.id ? 'bg-blue-50 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                }`}
              >
                <div>
                  <span className="font-bold text-xs text-slate-900 block">{po.poNumber}</span>
                  <span className="text-[11px] text-slate-500">{po.supplierName} • {po.orderDate}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-xs text-slate-900 block">৳ {po.totalAmount.toLocaleString()}</span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    po.matchStatus === 'Matched' ? 'bg-green-100 text-green-800' : po.matchStatus === 'QuantityDiscrepancy' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {po.matchStatus === 'Matched' ? '✓ 3-Way Matched' : po.matchStatus === 'QuantityDiscrepancy' ? '⚠️ Qty Discrepancy' : '⏳ Pending GRN'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: 3-Way Match Verification Inspector */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs p-4 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-bold text-sm text-slate-800 border-b pb-2">3-Way Match Audit Panel</h3>
            {selectedPo ? (
              <div className="mt-3 space-y-3 text-xs">
                <div className="p-2.5 rounded bg-slate-50 border space-y-1">
                  <div className="flex justify-between text-slate-500">
                    <span>PO Reference:</span>
                    <span className="font-bold text-slate-800">{selectedPo.poNumber}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Supplier:</span>
                    <span className="font-semibold text-slate-800">{selectedPo.supplierName}</span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">1. PO Ordered Qty:</span>
                    <span className="font-bold text-slate-800">50 Units</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">2. GRN Received Qty:</span>
                    <span className={`font-bold ${selectedPo.matchStatus === 'QuantityDiscrepancy' ? 'text-amber-600' : 'text-slate-800'}`}>
                      {selectedPo.matchStatus === 'QuantityDiscrepancy' ? '42 Units (Shortage)' : '50 Units (Inspected)'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">3. Supplier Bill Qty:</span>
                    <span className="font-bold text-slate-800">50 Units</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Price Tolerance:</span>
                    <span className="font-semibold text-green-600">0.00% Variance (Within 2% Policy)</span>
                  </div>
                </div>

                <div className="border-t pt-2">
                  <span className="text-slate-500 block mb-1">Audit Verdict:</span>
                  <div className={`p-2 rounded text-xs font-semibold ${
                    selectedPo.matchStatus === 'Matched' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {selectedPo.matchStatus === 'Matched' 
                      ? '✓ Automated 3-Way Match Passed. Payment voucher authorized.'
                      : '⚠️ Hold Payment: Physical warehouse receipt is 8 units less than billed amount.'}
                  </div>
                </div>
              </div>
            ) : (
              <span className="text-xs text-slate-400">Select a Purchase Order to view audit</span>
            )}
          </div>

          <button className="w-full py-2 bg-emerald-600 text-white font-bold rounded text-xs hover:bg-emerald-700">
            Generate Supplier Payment Voucher
          </button>
        </div>
      </div>
    </div>
  );
}

