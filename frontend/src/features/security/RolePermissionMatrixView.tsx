import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  Save,
  Search,
  Filter,
  CheckCircle2,
  RefreshCw,
  Users,
  Lock,
  Layers,
  ChevronRight,
  Info,
  CheckSquare,
  Square,
  Download,
  Plus,
  X,
} from 'lucide-react';
import {
  useGetRolesQuery,
  useCreateRoleMutation,
  useGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
  type ModulePermissionItem,
} from '../organization/organizationApi';
import { useToast } from '../../context/ToastContext';

type ActionKey =
  | 'canRead'
  | 'canCreate'
  | 'canUpdate'
  | 'canDelete'
  | 'canHardDelete'
  | 'canDetailsView'
  | 'canExport'
  | 'canImport'
  | 'canPrint'
  | 'canApprove';

const ACTION_COLUMNS: { key: ActionKey; label: string; tooltip: string }[] = [
  { key: 'canRead', label: 'Read', tooltip: 'View records in list and search' },
  { key: 'canCreate', label: 'Create', tooltip: 'Add new entries and forms' },
  { key: 'canUpdate', label: 'Edit', tooltip: 'Modify existing active records' },
  { key: 'canDelete', label: 'Delete', tooltip: 'Soft-delete / deactivate records' },
  { key: 'canHardDelete', label: 'Hard Del', tooltip: 'Permanent purge from database' },
  { key: 'canDetailsView', label: 'Details', tooltip: 'Open dedicated detail view / voucher' },
  { key: 'canExport', label: 'Export', tooltip: 'Download Excel / CSV / JSON reports' },
  { key: 'canImport', label: 'Import', tooltip: 'Bulk upload data via CSV / Excel' },
  { key: 'canPrint', label: 'Print', tooltip: 'Generate printable invoices and vouchers' },
  { key: 'canApprove', label: 'Approve', tooltip: 'Execute approval workflow or reject' },
];

export function RolePermissionMatrixView() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const roleParam = searchParams.get('role');

  // Queries
  const { data: roles = [], isLoading: isLoadingRoles } = useGetRolesQuery();
  const [selectedRole, setSelectedRole] = useState<string>(roleParam || '');

  // Default to first role once roles load if no role in URL
  useEffect(() => {
    if (!selectedRole && roles.length > 0) {
      const initial = roleParam || roles[0].roleName;
      setSelectedRole(initial);
    }
  }, [roles, roleParam, selectedRole]);

  // Synchronize URL param with selected role
  const handleSelectRole = (roleName: string) => {
    setSelectedRole(roleName);
    setSearchParams({ role: roleName });
  };

  // Permissions Query for selected role
  const {
    data: roleMatrixData,
    isLoading: isLoadingMatrix,
    isFetching: isFetchingMatrix,
    refetch,
  } = useGetRolePermissionsQuery(selectedRole, {
    skip: !selectedRole,
  });

  const [updateRolePermissions, { isLoading: isSaving }] = useUpdateRolePermissionsMutation();
  const [createRole, { isLoading: isCreatingRole }] = useCreateRoleMutation();

  // Create Role Modal State
  const [isCreateRoleOpen, setIsCreateRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      toast.error('Role name is required.');
      return;
    }
    try {
      await createRole({ roleName: newRoleName.trim(), description: newRoleDesc.trim() }).unwrap();
      toast.success(`Role "${newRoleName.trim()}" created.`);
      const createdName = newRoleName.trim();
      setNewRoleName('');
      setNewRoleDesc('');
      setIsCreateRoleOpen(false);
      handleSelectRole(createdName);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to create role.');
    }
  };

  // Local editable permissions state
  const [localPermissions, setLocalPermissions] = useState<ModulePermissionItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    if (roleMatrixData?.permissions) {
      setLocalPermissions(roleMatrixData.permissions);
    }
  }, [roleMatrixData]);

  // Derive categories from module keys (e.g. Purchasing, Core, Module)
  const categories = useMemo(() => {
    const set = new Set<string>();
    localPermissions.forEach((p) => {
      const parts = p.moduleKey.split('.');
      if (parts[0] === 'Purchasing') set.add('Purchasing & Procurement');
      else if (parts[0] === 'Core') set.add('Core & Master Data');
      else if (parts[0] === 'Module') {
        if (parts[1] === 'Sales' || parts[1] === 'POS') set.add('Sales & POS');
        else if (parts[1] === 'Logistics' || parts[1] === 'Manufacturing') set.add('Supply Chain & Ops');
        else set.add('Management & HR');
      } else {
        set.add('Other Modules');
      }
    });
    return ['All', ...Array.from(set)];
  }, [localPermissions]);

  const getModuleCategory = (moduleKey: string) => {
    const parts = moduleKey.split('.');
    if (parts[0] === 'Purchasing') return 'Purchasing & Procurement';
    if (parts[0] === 'Core') return 'Core & Master Data';
    if (parts[0] === 'Module') {
      if (parts[1] === 'Sales' || parts[1] === 'POS') return 'Sales & POS';
      if (parts[1] === 'Logistics' || parts[1] === 'Manufacturing') return 'Supply Chain & Ops';
      return 'Management & HR';
    }
    return 'Other Modules';
  };

  // Filtered rows
  const filteredPermissions = useMemo(() => {
    return localPermissions.filter((mod) => {
      const cat = getModuleCategory(mod.moduleKey);
      if (selectedCategory !== 'All' && cat !== selectedCategory) return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return (
          mod.moduleName.toLowerCase().includes(term) ||
          mod.moduleKey.toLowerCase().includes(term) ||
          cat.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [localPermissions, selectedCategory, searchTerm]);

  // Toggle single cell
  const handleToggleCell = (moduleKey: string, field: ActionKey) => {
    setLocalPermissions((prev) =>
      prev.map((mod) => {
        if (mod.moduleKey === moduleKey) {
          return { ...mod, [field]: !mod[field] };
        }
        return mod;
      })
    );
  };

  // Toggle entire row (module)
  const handleToggleRow = (moduleKey: string) => {
    setLocalPermissions((prev) =>
      prev.map((mod) => {
        if (mod.moduleKey === moduleKey) {
          const allChecked = ACTION_COLUMNS.every((col) => !!mod[col.key]);
          const nextVal = !allChecked;
          const updated = { ...mod };
          ACTION_COLUMNS.forEach((col) => {
            (updated as any)[col.key] = nextVal;
          });
          return updated;
        }
        return mod;
      })
    );
  };

  // Toggle entire column across filtered rows
  const handleToggleColumn = (field: ActionKey) => {
    const filteredKeys = new Set(filteredPermissions.map((m) => m.moduleKey));
    const allColChecked = filteredPermissions.every((m) => !!m[field]);
    const nextVal = !allColChecked;

    setLocalPermissions((prev) =>
      prev.map((mod) => {
        if (filteredKeys.has(mod.moduleKey)) {
          return { ...mod, [field]: nextVal };
        }
        return mod;
      })
    );
  };

  // Toggle all visible cells
  const handleToggleAllVisible = () => {
    const filteredKeys = new Set(filteredPermissions.map((m) => m.moduleKey));
    const allChecked = filteredPermissions.every((m) =>
      ACTION_COLUMNS.every((col) => !!m[col.key])
    );
    const nextVal = !allChecked;

    setLocalPermissions((prev) =>
      prev.map((mod) => {
        if (filteredKeys.has(mod.moduleKey)) {
          const updated = { ...mod };
          ACTION_COLUMNS.forEach((col) => {
            (updated as any)[col.key] = nextVal;
          });
          return updated;
        }
        return mod;
      })
    );
  };

  // Save changes
  const handleSave = async () => {
    if (!selectedRole) return;
    try {
      await updateRolePermissions({
        roleName: selectedRole,
        permissions: localPermissions,
      }).unwrap();
      toast.success(`Permission policy matrix updated for role "${selectedRole}".`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update role permissions.');
    }
  };

  const selectedRoleObj = roles.find((r) => r.roleName === selectedRole);

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 text-slate-800 dark:text-slate-100 p-4 sm:p-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/organization/roles')}
            className="p-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Back to Security Roles"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-[#0088cc]" />
                Permissions Matrix
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Full Page RBAC
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure fine-grained action rights (Read, Create, Edit, Delete, Details, Export, Print, Approve) across all modules.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsCreateRoleOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Role
          </button>
          <button
            type="button"
            onClick={() => navigate('/organization/roles')}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Back to Roles
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoadingMatrix}
            className="inline-flex items-center gap-2 px-6 py-2 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Permissions</span>
          </button>
        </div>
      </div>

      {/* Role Switcher Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0088cc]" />
            Select Security Role to Configure:
          </span>
          {selectedRoleObj && (
            <span className="text-xs text-slate-500">
              {selectedRoleObj.userCount} Active Users assigned
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {isLoadingRoles ? (
            <div className="text-xs text-slate-400 py-2">Loading security roles...</div>
          ) : (
            roles.map((r) => {
              const isSelected = r.roleName === selectedRole;
              return (
                <button
                  key={r.roleName}
                  type="button"
                  onClick={() => handleSelectRole(r.roleName)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 border ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {r.isSystemRole ? (
                    <Lock className="w-3 h-3 text-amber-500" />
                  ) : (
                    <Layers className="w-3 h-3 text-slate-400" />
                  )}
                  <span>{r.roleName}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Filters & Actions Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Filter module (e.g. Purchase, Requisition, Sales)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-3 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-white focus:outline-hidden focus:border-blue-500"
          />
          <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer shrink-0 text-xs ${
                selectedCategory === cat
                  ? 'bg-[#0088cc] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Bulk toggle */}
        <button
          type="button"
          onClick={handleToggleAllVisible}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition shrink-0"
        >
          <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
          <span>Toggle All Visible</span>
        </button>
      </div>

      {/* Permissions Matrix Main Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {isLoadingMatrix || isFetchingMatrix ? (
          <div className="py-20 text-center text-slate-500">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#0088cc] mb-3" />
            <p className="text-sm font-medium">Loading permission policy matrix for {selectedRole}...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#e9f2fb] dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-bold border-b border-slate-300 dark:border-slate-700">
                  <th className="py-3 px-4 min-w-[240px]">
                    <div className="flex items-center gap-2">
                      <span>ERP Module & Sub-System</span>
                      <span className="text-[10px] font-normal text-slate-500">({filteredPermissions.length} modules)</span>
                    </div>
                  </th>
                  <th className="py-3 px-3 min-w-[140px]">Category</th>
                  {ACTION_COLUMNS.map((col) => (
                    <th key={col.key} className="py-3 px-2 text-center w-16" title={col.tooltip}>
                      <div className="flex flex-col items-center gap-1">
                        <span>{col.label}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleColumn(col.key)}
                          title={`Toggle all ${col.label}`}
                          className="text-[9px] uppercase font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          All
                        </button>
                      </div>
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center w-16">Row</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-12 text-center text-slate-400">
                      No modules found matching &ldquo;{searchTerm}&rdquo;
                    </td>
                  </tr>
                ) : (
                  filteredPermissions.map((mod) => {
                    const cat = getModuleCategory(mod.moduleKey);
                    const isPurchasing = mod.moduleKey.startsWith('Purchasing');

                    return (
                      <tr
                        key={mod.moduleKey}
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors ${
                          isPurchasing ? 'bg-blue-50/30 dark:bg-blue-950/20' : ''
                        }`}
                      >
                        {/* Module Name & Key */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {isPurchasing && (
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0"></span>
                            )}
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white text-xs">
                                {mod.moduleName}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                {mod.moduleKey}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-3 px-3">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {cat}
                          </span>
                        </td>

                        {/* 10 Granular Action Checkboxes */}
                        {ACTION_COLUMNS.map((col) => {
                          const checked = Boolean((mod as any)[col.key]);
                          return (
                            <td key={col.key} className="py-3 px-2 text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleCell(mod.moduleKey, col.key)}
                                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                              />
                            </td>
                          );
                        })}

                        {/* Toggle All for this Row */}
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleRow(mod.moduleKey)}
                            title="Toggle all actions for this module"
                            className="px-2 py-0.5 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded transition cursor-pointer"
                          >
                            All
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer info bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600" />
            <span>
              Configuring policy for role: <strong className="text-slate-800 dark:text-slate-200">{selectedRole}</strong>. Changes apply immediately upon saving.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => refetch()}
              className="hover:underline text-slate-600 dark:text-slate-400"
            >
              Reload Matrix
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isLoadingMatrix}
              className="px-5 py-2 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded-lg font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Save Matrix'}
            </button>
          </div>
        </div>
      </div>
      {/* Create Role Modal */}
      {isCreateRoleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateRole}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Create New Role</h3>
              <button
                type="button"
                onClick={() => setIsCreateRoleOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Role Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. PurchaseOfficer"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Role responsibilities..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsCreateRoleOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingRole}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                {isCreatingRole ? 'Creating...' : 'Create Role'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default RolePermissionMatrixView;
