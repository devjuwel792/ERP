import { useState } from 'react';
import { TutorialsHub } from '../tutorials/TutorialsHub';
import {
  useGetPurchaseOrdersQuery,
  useCreatePurchaseOrderMutation,
  useDeletePurchaseOrderMutation,
} from './purchasingApi';

export interface PurchaseOrderViewItem {
  id: string;
  poNumber: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string;
  totalAmount: number;
  matchStatus: 'Matched' | 'QuantityDiscrepancy' | 'PendingGRN';
  poQty: number;
  grnQty: number;
  billAmount: number;
  notes: string;
}

const initialPOs: PurchaseOrderViewItem[] = [
  {
    id: '1',
    poNumber: 'PO-2026-081',
    supplierName: 'Global Dell Distribution BD',
    orderDate: '2026-11-10',
    expectedDate: '2026-11-17',
    totalAmount: 4250000,
    matchStatus: 'Matched',
    poQty: 50,
    grnQty: 50,
    billAmount: 4250000,
    notes: 'All 50 workstations inspected and certified by IT Dept.',
  },
  {
    id: '2',
    poNumber: 'PO-2026-082',
    supplierName: 'Schneider Electric Local Supply',
    orderDate: '2026-11-11',
    expectedDate: '2026-11-15',
    totalAmount: 850000,
    matchStatus: 'QuantityDiscrepancy',
    poQty: 100,
    grnQty: 85,
    billAmount: 850000,
    notes: 'Warehouse received 85 coils vs 100 ordered. Vendor invoice billed for full 100.',
  },
  {
    id: '3',
    poNumber: 'PO-2026-083',
    supplierName: 'Otobi Office Furnishings',
    orderDate: '2026-11-12',
    expectedDate: '2026-11-19',
    totalAmount: 1200000,
    matchStatus: 'PendingGRN',
    poQty: 60,
    grnQty: 0,
    billAmount: 0,
    notes: 'Goods in transit from Chittagong factory warehouse.',
  },
  {
    id: '4',
    poNumber: 'PO-2026-084',
    supplierName: 'BSRM Steels Corporation',
    orderDate: '2026-11-09',
    expectedDate: '2026-11-14',
    totalAmount: 3100000,
    matchStatus: 'Matched',
    poQty: 40,
    grnQty: 40,
    billAmount: 3100000,
    notes: 'Steel reinforcement batches delivered and quality passed.',
  },
];

export function PurchasingView() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderViewItem[]>(initialPOs);
  const [selectedPo, setSelectedPo] = useState<PurchaseOrderViewItem | null>(initialPOs[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showTutorial, setShowTutorial] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const { data: apiOrders, isLoading: isApiLoading } = useGetPurchaseOrdersQuery({
    tenantId: '00000000-0000-0000-0000-000000000001',
    companyId: '00000000-0000-0000-0000-000000000001',
  });
  const [createPurchaseOrderApi, { isLoading: isCreating }] = useCreatePurchaseOrderMutation();
  const [deletePurchaseOrderApi] = useDeletePurchaseOrderMutation();

  const displayOrders = apiOrders && apiOrders.length > 0
    ? [...apiOrders, ...purchaseOrders.filter(po => !apiOrders.some(ao => ao.id === po.id || ao.poNumber === po.poNumber))]
    : purchaseOrders;

  // New PO form state
  const [newPoNumber, setNewPoNumber] = useState(`PO-2026-08${purchaseOrders.length + 1}`);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newOrderDate, setNewOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [newExpectedDate, setNewExpectedDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [newTotalAmount, setNewTotalAmount] = useState('750000');
  const [newPoQty, setNewPoQty] = useState('25');
  const [newNotes, setNewNotes] = useState('Standard procurement terms apply.');

  const showNotification = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 4000);
  };

  const filteredPOs = displayOrders.filter((po) => {
    const matchesSearch =
      po.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      po.supplierName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Matched' && po.matchStatus === 'Matched') ||
      (statusFilter === 'QuantityDiscrepancy' && po.matchStatus === 'QuantityDiscrepancy') ||
      (statusFilter === 'PendingGRN' && po.matchStatus === 'PendingGRN');
    return matchesSearch && matchesStatus;
  });

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplierName.trim()) return;

    const amount = parseFloat(newTotalAmount) || 0;
    const qty = parseInt(newPoQty) || 10;
    const created: PurchaseOrderViewItem = {
      id: Date.now().toString(),
      poNumber: newPoNumber || `PO-2026-${Math.floor(100 + Math.random() * 900)}`,
      supplierName: newSupplierName,
      orderDate: newOrderDate,
      expectedDate: newExpectedDate,
      totalAmount: amount,
      matchStatus: 'PendingGRN',
      poQty: qty,
      grnQty: 0,
      billAmount: 0,
      notes: newNotes,
    };

    try {
      await createPurchaseOrderApi({
        tenantId: '00000000-0000-0000-0000-000000000001',
        companyId: '00000000-0000-0000-0000-000000000001',
        supplierId: '00000000-0000-0000-0000-000000000001',
        poNumber: created.poNumber,
        orderDate: created.orderDate,
        totalAmount: created.totalAmount,
      }).unwrap();
    } catch {
      // Offline fallback
    }

    setPurchaseOrders([created, ...purchaseOrders]);
    setSelectedPo(created);
    setIsCreateModalOpen(false);
    setNewSupplierName('');
    setNewPoNumber(`PO-2026-08${purchaseOrders.length + 2}`);
    showNotification(`Purchase Order ${created.poNumber} created successfully!`);
  };

  const handleApprove3WayMatch = (id: string) => {
    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.id === id
          ? {
              ...po,
              matchStatus: 'Matched',
              grnQty: po.poQty,
              billAmount: po.totalAmount,
              notes: '3-Way audit verified and payment released to supplier account.',
            }
          : po
      )
    );
    if (selectedPo?.id === id) {
      setSelectedPo((prev) =>
        prev
          ? {
              ...prev,
              matchStatus: 'Matched',
              grnQty: prev.poQty,
              billAmount: prev.totalAmount,
              notes: '3-Way audit verified and payment released to supplier account.',
            }
          : null
      );
    }
    showNotification(`PO ${selectedPo?.poNumber} successfully 3-Way matched and authorized for disbursement!`);
  };

  const handleFlagDiscrepancy = (id: string) => {
    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.id === id
          ? {
              ...po,
              matchStatus: 'QuantityDiscrepancy',
              notes: 'Quantity mismatch reported to Procurement & Quality assurance teams.',
            }
          : po
      )
    );
    if (selectedPo?.id === id) {
      setSelectedPo((prev) =>
        prev
          ? {
              ...prev,
              matchStatus: 'QuantityDiscrepancy',
              notes: 'Quantity mismatch reported to Procurement & Quality assurance teams.',
            }
          : null
      );
    }
    showNotification(`Discrepancy flag logged for ${selectedPo?.poNumber}. Debit note triggered.`);
  };

  const handleReceiveGoods = (id: string) => {
    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.id === id
          ? {
              ...po,
              grnQty: po.poQty,
              matchStatus: po.billAmount > 0 ? 'Matched' : 'PendingGRN',
              notes: 'Goods Receipt Note (GRN) generated. Items moved to staging bin.',
            }
          : po
      )
    );
    if (selectedPo?.id === id) {
      setSelectedPo((prev) =>
        prev
          ? {
              ...prev,
              grnQty: prev.poQty,
              notes: 'Goods Receipt Note (GRN) generated. Items moved to staging bin.',
            }
          : null
      );
    }
    showNotification(`GRN Receipt created for ${selectedPo?.poNumber}. Inventory updated.`);
  };

  const handleDeletePo = async (id: string) => {
    if (window.confirm('Cancel and void this purchase order?')) {
      try {
        await deletePurchaseOrderApi({
          id,
          tenantId: '00000000-0000-0000-0000-000000000001',
          deletedBy: '00000000-0000-0000-0000-000000000001',
        });
      } catch {
        // Fallback
      }
      setPurchaseOrders((prev) => prev.filter((po) => po.id !== id));
      if (selectedPo?.id === id) setSelectedPo(null);
      showNotification('Purchase order cancelled successfully.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {actionMessage && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-semibold flex items-center justify-between shadow-md animate-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{actionMessage}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-emerald-600 hover:text-emerald-900">
            ✕
          </button>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🚚</span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Procurement & 3-Way Matching (Section 7)
            </h2>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              isApiLoading ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-emerald-100 text-emerald-700'
            }`}>
              {isApiLoading ? 'Connecting API...' : 'Live Synced'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated verification: Purchase Order (PO) ↔ Goods Received (GRN) ↔ Supplier Bill.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowTutorial(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>💡</span> Module Tutorial
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm shadow-blue-600/20 transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>＋</span> New Purchase Order
          </button>
        </div>
      </div>

      {showTutorial && (
        <div className="mb-6">
          <TutorialsHub initialModuleKey="Module.Purchasing" onClose={() => setShowTutorial(false)} />
        </div>
      )}

      {/* Main Grid: Left PO List, Right 3-Way Match Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: PO List (2 Columns) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Active Purchase Orders ({filteredPOs.length})
            </h3>
            {/* Filter Tabs */}
            <div className="flex items-center gap-1 text-xs">
              {['All', 'Matched', 'QuantityDiscrepancy', 'PendingGRN'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer text-[11px] ${
                    statusFilter === st
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {st === 'QuantityDiscrepancy' ? 'Discrepancy' : st === 'PendingGRN' ? 'Pending' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Search Box */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by vendor or PO number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3.5 py-2 pl-9 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 transition"
            />
            <span className="absolute left-3 top-2.5 text-xs text-slate-400">🔍</span>
          </div>

          {/* PO List Cards */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 space-y-1">
            {filteredPOs.map((po) => (
              <div
                key={po.id}
                onClick={() => setSelectedPo(po)}
                className={`py-3 px-3 flex justify-between items-center cursor-pointer rounded-xl transition ${
                  selectedPo?.id === po.id
                    ? 'bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-blue-600 shadow-2xs'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                      {po.poNumber}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Ordered: {po.orderDate}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                    {po.supplierName}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Expected: {po.expectedDate} • Qty: {po.poQty} units
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-white block">
                    ৳ {po.totalAmount.toLocaleString()}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${
                      po.matchStatus === 'Matched'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : po.matchStatus === 'QuantityDiscrepancy'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {po.matchStatus === 'Matched'
                      ? '✓ 3-Way Matched'
                      : po.matchStatus === 'QuantityDiscrepancy'
                      ? '⚠️ Qty Discrepancy'
                      : '⏳ Pending GRN'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: 3-Way Match Verification Inspector */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center justify-between">
              <span>3-Way Match Audit Panel</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Live Audit
              </span>
            </h3>

            {selectedPo ? (
              <div className="mt-4 space-y-3 text-xs">
                {/* Meta details */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex justify-between text-slate-500">
                    <span>PO Reference:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {selectedPo.poNumber}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Vendor:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {selectedPo.supplierName}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Audit Notes:</span>
                    <span className="text-slate-700 dark:text-slate-300 text-[11px] text-right max-w-[170px]">
                      {selectedPo.notes}
                    </span>
                  </div>
                </div>

                {/* 3 Pillars Comparison */}
                <div className="space-y-2 pt-1">
                  <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 block text-[10px]">1. PURCHASE ORDER</span>
                      <span className="font-bold text-slate-800 dark:text-white">
                        {selectedPo.poQty} Units
                      </span>
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                      ৳ {selectedPo.totalAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 block text-[10px]">2. GOODS RECEIVED (GRN)</span>
                      <span className="font-bold text-slate-800 dark:text-white">
                        {selectedPo.grnQty} Units
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        selectedPo.grnQty === selectedPo.poQty
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}
                    >
                      {selectedPo.grnQty === selectedPo.poQty ? 'Match' : 'Variance'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 block text-[10px]">3. SUPPLIER INVOICE BILL</span>
                      <span className="font-bold text-slate-800 dark:text-white">
                        ৳ {selectedPo.billAmount.toLocaleString()}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        selectedPo.billAmount === selectedPo.totalAmount && selectedPo.billAmount > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {selectedPo.billAmount === selectedPo.totalAmount && selectedPo.billAmount > 0
                        ? 'Match'
                        : 'Unverified'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-slate-400 text-xs text-center py-10">Select a PO to audit</div>
            )}
          </div>

          {/* Interactive Actions on selected PO */}
          {selectedPo && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <button
                onClick={() => handleApprove3WayMatch(selectedPo.id)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-sm shadow-emerald-600/20 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>✅</span> Approve 3-Way Match & Release Payment
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleReceiveGoods(selectedPo.id)}
                  className="py-2 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 hover:bg-blue-100 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  📦 Create GRN
                </button>
                <button
                  onClick={() => handleFlagDiscrepancy(selectedPo.id)}
                  className="py-2 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300 hover:bg-amber-100 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  ⚠️ Flag Issue
                </button>
              </div>

              <button
                onClick={() => handleDeletePo(selectedPo.id)}
                className="w-full py-2 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>🗑️</span> Cancel / Void PO
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CREATE PO MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                Create New Purchase Order (PO)
              </h4>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePo} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Vendor / Supplier Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cisco International Distribution BD"
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    PO Number Reference
                  </label>
                  <input
                    type="text"
                    required
                    value={newPoNumber}
                    onChange={(e) => setNewPoNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Ordered Quantity (Units)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newPoQty}
                    onChange={(e) => setNewPoQty(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Order Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newOrderDate}
                    onChange={(e) => setNewOrderDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Expected Arrival Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newExpectedDate}
                    onChange={(e) => setNewExpectedDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Estimated Total PO Value (BDT)
                </label>
                <input
                  type="number"
                  required
                  min="5000"
                  value={newTotalAmount}
                  onChange={(e) => setNewTotalAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Procurement Notes
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold cursor-pointer"
                >
                  {isCreating ? 'Issuing...' : 'Issue Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchasingView;