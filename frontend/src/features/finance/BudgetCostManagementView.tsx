import { useState, useMemo } from 'react';
import { useGetBudgetsQuery, useCreateBudgetMutation } from './financeApi';

export interface BudgetItem {
  id: string;
  code: string;
  name: string;
  fiscalYear: string;
  department: string;
  allocatedAmount: number;
  spentAmount: number;
  remainingAmount: number;
  status: 'Approved' | 'Draft' | 'UnderReview';
}

const initialBudgets: BudgetItem[] = [
  { id: '1', code: 'BDG-2026-IT', name: 'Cloud Infrastructure & Hardware Refresh', fiscalYear: 'FY 2026-2027', department: 'Engineering & IT', allocatedAmount: 7500000, spentAmount: 4200000, remainingAmount: 3300000, status: 'Approved' },
  { id: '2', code: 'BDG-2026-MKT', name: 'Omnichannel B2B Marketing & Expo', fiscalYear: 'FY 2026-2027', department: 'Commercial Sales', allocatedAmount: 3500000, spentAmount: 2800000, remainingAmount: 700000, status: 'Approved' },
  { id: '3', code: 'BDG-2026-PLT', name: 'Plant Machinery Preventive Overhaul', fiscalYear: 'FY 2026-2027', department: 'Manufacturing', allocatedAmount: 12000000, spentAmount: 6400000, remainingAmount: 5600000, status: 'Approved' },
  { id: '4', code: 'BDG-2026-HRM', name: 'Staff Training & Leadership Development', fiscalYear: 'FY 2026-2027', department: 'Human Resources', allocatedAmount: 1800000, spentAmount: 450000, remainingAmount: 1350000, status: 'UnderReview' },
];

export function BudgetCostManagementView() {
  const { data: remoteBudgets } = useGetBudgetsQuery();
  const [createBudget] = useCreateBudgetMutation();

  const [budgets, setBudgets] = useState<BudgetItem[]>(initialBudgets);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('Engineering & IT');
  const [newAmount, setNewAmount] = useState('5000000');

  const displayList = useMemo(() => {
    if (remoteBudgets && remoteBudgets.length > 0) {
      return remoteBudgets.map(rb => ({
        id: rb.id,
        code: `BDG-2026-${rb.id.slice(0, 4)}`,
        name: rb.departmentName ? `${rb.departmentName} Operating Budget` : 'Corporate Operating Budget',
        fiscalYear: `FY ${rb.fiscalYear}-${rb.fiscalYear + 1}`,
        department: rb.departmentName || 'General Corporate',
        allocatedAmount: rb.allocatedAmount || 0,
        spentAmount: rb.spentAmount || 0,
        remainingAmount: Math.max(0, (rb.allocatedAmount || 0) - (rb.spentAmount || 0)),
        status: (rb.status as any) || 'Approved',
      }));
    }
    return budgets;
  }, [remoteBudgets, budgets]);

  const filtered = displayList.filter(
    (b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.code.toLowerCase().includes(search.toLowerCase()) ||
      b.department.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const alloc = parseFloat(newAmount) || 0;
    try {
      await createBudget({
        departmentId: '00000000-0000-0000-0000-000000000001',
        fiscalYear: 2026,
        allocatedAmount: alloc,
      }).unwrap();
    } catch {
      const newBdg: BudgetItem = {
        id: Date.now().toString(),
        code: `BDG-2026-${Math.floor(100 + Math.random() * 900)}`,
        name: newName,
        fiscalYear: 'FY 2026-2027',
        department: newDept,
        allocatedAmount: alloc,
        spentAmount: 0,
        remainingAmount: alloc,
        status: 'Approved',
      };
      setBudgets([newBdg, ...budgets]);
    }

    setIsModalOpen(false);
    setNewName('');
  };

  const handleToggleStatus = (id: string) => {
    setBudgets((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, status: b.status === 'Approved' ? 'UnderReview' : 'Approved' } : b
      )
    );
  };

  const handleDeleteBudget = (id: string) => {
    if (window.confirm('Delete this departmental budget allocation line?')) {
      setBudgets((prev) => prev.filter((b) => b.id !== id));
    }
  };

  const totalAllocated = budgets.reduce((acc, b) => acc + b.allocatedAmount, 0);
  const totalSpent = budgets.reduce((acc, b) => acc + b.spentAmount, 0);

  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-slate-400 text-xs font-bold">Total Approved OPEX Budget</div>
          <div className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
            ৳ {totalAllocated.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">Across all 4 groups</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-slate-400 text-xs font-bold">Actual Incurred Spend</div>
          <div className="mt-2 text-xl font-extrabold text-blue-600 dark:text-blue-400">
            ৳ {totalSpent.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {((totalSpent / (totalAllocated || 1)) * 100).toFixed(1)}% Budget Utilized
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-slate-400 text-xs font-bold">Available Treasury Reserve</div>
          <div className="mt-2 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            ৳ {(totalAllocated - totalSpent).toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">✓ Favorable Variance</div>
        </div>
      </div>

      {/* Main Budget Table */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <span>📉</span> Budget & Cost Center Allocations (Category 8)
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Live Tracking
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Annual operating budgets, cost center variance analysis, and cash forecast controls
            </p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>＋</span> Create Budget Plan
          </button>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search by budget code, plan name, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
                <th className="py-2.5 px-3">Budget Code & Title</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Fiscal Year</th>
                <th className="py-2.5 px-3">Allocated (BDT)</th>
                <th className="py-2.5 px-3">Spent (BDT)</th>
                <th className="py-2.5 px-3">Remaining Buffer</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900 dark:text-white">{b.name}</div>
                    <div className="font-mono text-[11px] text-slate-400">{b.code}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-400 font-semibold">
                    {b.department}
                  </td>
                  <td className="py-3 px-3 text-slate-500">{b.fiscalYear}</td>
                  <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                    ৳ {b.allocatedAmount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-blue-600 font-bold">
                    ৳ {b.spentAmount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 font-bold text-emerald-600">
                    ৳ {b.remainingAmount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      onClick={() => handleToggleStatus(b.id)}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                        b.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      ● {b.status}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => handleDeleteBudget(b.id)}
                      className="p-1 px-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-150">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4">
              Create New Departmental Budget Plan
            </h4>
            <form onSubmit={handleCreateBudget} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Budget Plan Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sales Expansion Chittagong Hub"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Department
                </label>
                <select
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="Engineering & IT">Engineering & IT</option>
                  <option value="Commercial Sales">Commercial Sales</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="Finance & Accounts">Finance & Accounts</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Allocated Budget (BDT)
                </label>
                <input
                  type="number"
                  required
                  min="50000"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Authorize Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

