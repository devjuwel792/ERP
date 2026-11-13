import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import {
  Store,
  DollarSign,
  ArrowDownRight,
  ArrowUpLeft,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  Building2,
  Receipt,
  Coins,
} from 'lucide-react';

export function PosCountersView() {
  const [loading, setLoading] = useState(false);
  const [counters, setCounters] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [selectedCounter, setSelectedCounter] = useState<any | null>(null);

  // Modals
  const [showCounterModal, setShowCounterModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);

  // Forms
  const [counterForm, setCounterForm] = useState({
    counterName: '',
    counterCode: '',
  });

  const [movementForm, setMovementForm] = useState({
    movementType: 'cash_in',
    amount: 500,
    reason: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/pos/counters');
      if (Array.isArray(res)) {
        setCounters(res);
        if (res.length > 0 && !selectedCounter) {
          setSelectedCounter(res[0]);
          loadMovements(res[0].id);
        }
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  const loadMovements = async (counterId: string) => {
    try {
      const res = await apiClient.get(`/pos/counters/${counterId}/movements`);
      if (Array.isArray(res)) setMovements(res);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/pos/counters', counterForm);
      setShowCounterModal(false);
      setCounterForm({ counterName: '', counterCode: '' });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleLogMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCounter) return;
    try {
      await apiClient.post('/pos/counters/movements', {
        counterId: selectedCounter.id,
        movementType: movementForm.movementType,
        amount: movementForm.amount,
        reason: movementForm.reason,
      });
      setShowMovementModal(false);
      setMovementForm({ movementType: 'cash_in', amount: 500, reason: '' });
      loadMovements(selectedCounter.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Store className="w-6 h-6" />
            </span>
            Cash Counters & Float Movements
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Physical retail workstation counters, float management, cash in/out movements, and till auditing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowMovementModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <DollarSign className="w-4 h-4 text-emerald-500" />
            Record Cash Movement
          </button>

          <button
            onClick={() => setShowCounterModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New Cash Counter
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Counter Workstations List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center justify-between">
              <span>Workstation Counters</span>
              <span className="text-xs font-normal text-slate-400">({counters.length} active)</span>
            </h3>

            <div className="space-y-2">
              {counters.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedCounter(c);
                    loadMovements(c.id);
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    selectedCounter?.id === c.id
                      ? 'border-purple-600 bg-purple-50/30 dark:bg-purple-950/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400">
                      {c.counterCode}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" /> Online
                    </span>
                  </div>
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm mt-1">{c.counterName}</h4>
                  <span className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                    <Building2 className="w-3 h-3" /> {c.branchName || 'Main Gulshan Outlet'}
                  </span>
                </div>
              ))}
              {counters.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">No cash counters registered.</p>
              )}
            </div>
          </div>
        </div>

        {/* Cash Movements Ledger */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Till Float Ledger: {selectedCounter ? selectedCounter.counterName : 'Selected Counter'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Realtime cash deposits, withdrawals & petty expenses</p>
              </div>
              <span className="text-xs font-mono text-slate-400">Movements: {movements.length}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-4">Movement Type</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Reason / Particulars</th>
                    <th className="px-6 py-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            m.movementType === 'cash_in'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : m.movementType === 'cash_out'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          }`}
                        >
                          {m.movementType === 'cash_in' ? (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpLeft className="w-3.5 h-3.5" />
                          )}
                          <span className="capitalize">{m.movementType.replace('_', ' ')}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                        {Number(m.amount).toLocaleString()} BDT
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-xs">
                        {m.reason || 'Counter cash replenishment'}
                      </td>
                      <td className="px-6 py-4 text-slate-400 text-xs">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {movements.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                        No cash movements recorded on this till yet. Click "Record Cash Movement" to log transactions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Counter Create Modal */}
      {showCounterModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Add Physical Cash Counter</h3>
            <form onSubmit={handleCreateCounter} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Counter Name *
                </label>
                <input
                  type="text"
                  required
                  value={counterForm.counterName}
                  onChange={(e) => setCounterForm({ ...counterForm, counterName: e.target.value })}
                  placeholder="e.g. Counter 02 (Fast Lane)"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Counter Code *
                </label>
                <input
                  type="text"
                  required
                  value={counterForm.counterCode}
                  onChange={(e) => setCounterForm({ ...counterForm, counterCode: e.target.value })}
                  placeholder="e.g. CNT-02"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCounterModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs"
                >
                  Save Counter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cash Movement Modal */}
      {showMovementModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Record Till Float Movement</h3>
            <form onSubmit={handleLogMovement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Movement Classification
                </label>
                <select
                  value={movementForm.movementType}
                  onChange={(e) => setMovementForm({ ...movementForm, movementType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                >
                  <option value="cash_in">Cash In (Float Deposit / Replenish)</option>
                  <option value="cash_out">Cash Out (Safe Drop / Skim)</option>
                  <option value="expense">Cash Expense (Store Petty Cash)</option>
                  <option value="adjustment">Cash Adjustment</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Amount (BDT) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={movementForm.amount}
                  onChange={(e) => setMovementForm({ ...movementForm, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Reason & Receipt Voucher Reference
                </label>
                <textarea
                  rows={2}
                  value={movementForm.reason}
                  onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                  placeholder="e.g. Morning float cash entry, purchased packaging tape..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMovementModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
                >
                  Save Cash Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

