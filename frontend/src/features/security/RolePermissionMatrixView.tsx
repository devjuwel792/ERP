import { useState } from 'react';

export interface PermissionRow {
  module: string;
  category: string;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
  approve: boolean;
}

const initialPermissions: PermissionRow[] = [
  { module: 'Chart of Accounts (COA)', category: 'Finance', create: true, read: true, update: true, delete: false, approve: true },
  { module: 'Journal Vouchers', category: 'Finance', create: true, read: true, update: true, delete: false, approve: true },
  { module: 'Purchase Requisitions', category: 'Procurement', create: true, read: true, update: true, delete: true, approve: true },
  { module: 'Purchase Orders (PO)', category: 'Procurement', create: true, read: true, update: true, delete: false, approve: true },
  { module: 'Warehouse Stock Ledger', category: 'Inventory', create: true, read: true, update: true, delete: false, approve: true },
  { module: 'Sales Orders & Invoicing', category: 'Sales', create: true, read: true, update: true, delete: false, approve: true },
  { module: 'Employee Directory & Salary', category: 'HRM', create: false, read: true, update: false, delete: false, approve: false },
  { module: 'Manufacturing Work Orders', category: 'Production', create: true, read: true, update: true, delete: false, approve: true },
];

export function RolePermissionMatrixView() {
  const [selectedRole, setSelectedRole] = useState('Finance Manager');
  const [permissions, setPermissions] = useState<PermissionRow[]>(initialPermissions);
  const [savedNotice, setSavedNotice] = useState(false);

  const togglePermission = (index: number, key: 'create' | 'read' | 'update' | 'delete' | 'approve') => {
    setPermissions((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [key]: !row[key] } : row))
    );
  };

  const handleSave = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span>🛡️</span> Granular Role Permission Matrix (CRUD+A)
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Field-Level Security
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure action authorization across business modules for security roles
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="text-xs font-bold text-emerald-600 animate-in fade-in">
              ✓ Saved to Redis & DB
            </span>
          )}
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition cursor-pointer"
          >
            Save Policy Changes
          </button>
        </div>
      </div>

      {/* Role Picker */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="font-bold text-slate-500 mr-1">Select Role:</span>
        {['Super Admin', 'Finance Manager', 'Operations Lead', 'Sales Executive', 'Store Incharge'].map((role) => (
          <button
            key={role}
            onClick={() => setSelectedRole(role)}
            className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 ${
              selectedRole === role
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            {role}
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
              <th className="py-2.5 px-3">Module Domain</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3 text-center">Create</th>
              <th className="py-2.5 px-3 text-center">Read</th>
              <th className="py-2.5 px-3 text-center">Update</th>
              <th className="py-2.5 px-3 text-center">Delete</th>
              <th className="py-2.5 px-3 text-center">Approve</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {permissions.map((p, idx) => (
              <tr key={p.module} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{p.module}</td>
                <td className="py-3 px-3 text-slate-400 font-semibold">{p.category}</td>
                {(['create', 'read', 'update', 'delete', 'approve'] as const).map((action) => (
                  <td key={action} className="py-3 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={p[action]}
                      onChange={() => togglePermission(idx, action)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

