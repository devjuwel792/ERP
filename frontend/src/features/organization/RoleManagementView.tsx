import React, { useState, useMemo } from 'react';
import {
  Shield,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  Save,
  Users,
  Check,
  ShieldCheck,
  Lock,
  Layers,
  Settings2,
  FileCheck,
  SlidersHorizontal
} from 'lucide-react';
import {
  useGetRolesQuery,
  useCreateRoleMutation,
  useGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
  type RoleItem,
  type ModulePermissionItem
} from './organizationApi';
import { toast } from '../../context/ToastContext';

export const RoleManagementView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Dialog states
  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  const [newRoleData, setNewRoleData] = useState({ roleName: '', description: '' });
  const [roleFormErrors, setRoleFormErrors] = useState<Record<string, string>>({});

  // Permissions Matrix Drawer State
  const [activeRoleForMatrix, setActiveRoleForMatrix] = useState<string | null>(null);

  // Queries & Mutations
  const { data: roles = [], isLoading, isFetching, refetch } = useGetRolesQuery();
  const [createRole, { isLoading: isCreatingRole }] = useCreateRoleMutation();

  // Matrix Query & Mutation
  const {
    data: roleMatrixData,
    isLoading: isLoadingMatrix,
    refetch: refetchMatrix
  } = useGetRolePermissionsQuery(activeRoleForMatrix || '', {
    skip: !activeRoleForMatrix,
  });
  const [updateRolePermissions, { isLoading: isSavingMatrix }] = useUpdateRolePermissionsMutation();

  // Local state for permissions matrix while editing
  const [localPermissions, setLocalPermissions] = useState<ModulePermissionItem[]>([]);

  // Sync loaded matrix to local state
  React.useEffect(() => {
    if (roleMatrixData?.permissions) {
      setLocalPermissions(roleMatrixData.permissions);
    }
  }, [roleMatrixData]);

  // Handle Add Role submit
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleData.roleName.trim()) {
      setRoleFormErrors({ roleName: 'Role name is required' });
      return;
    }

    try {
      await createRole({
        roleName: newRoleData.roleName.trim(),
        description: newRoleData.description.trim(),
      }).unwrap();
      toast.success(`Security role "${newRoleData.roleName}" provisioned.`, 'Role Created');
      setIsAddRoleOpen(false);
      setNewRoleData({ roleName: '', description: '' });
      setRoleFormErrors({});
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to create security role.', 'Creation Failed');
    }
  };

  // Open Permission Matrix
  const handleOpenPermissions = (roleName: string) => {
    setActiveRoleForMatrix(roleName);
  };

  // Toggle permission cell
  const handleTogglePermission = (
    moduleKey: string,
    field: keyof Omit<ModulePermissionItem, 'moduleKey' | 'moduleName'>
  ) => {
    setLocalPermissions((prev) =>
      prev.map((mod) => {
        if (mod.moduleKey === moduleKey) {
          return { ...mod, [field]: !mod[field] };
        }
        return mod;
      })
    );
  };

  // Toggle all permissions for a module
  const handleToggleModuleRow = (moduleKey: string) => {
    setLocalPermissions((prev) =>
      prev.map((mod) => {
        if (mod.moduleKey === moduleKey) {
          const allChecked =
            mod.canRead &&
            mod.canCreate &&
            mod.canUpdate &&
            mod.canDelete &&
            mod.canApprove &&
            (mod.canHardDelete ?? false) &&
            (mod.canDetailsView ?? false) &&
            (mod.canExport ?? false) &&
            (mod.canImport ?? false) &&
            (mod.canPrint ?? false);

          return {
            ...mod,
            canRead: !allChecked,
            canCreate: !allChecked,
            canUpdate: !allChecked,
            canDelete: !allChecked,
            canApprove: !allChecked,
            canHardDelete: !allChecked,
            canDetailsView: !allChecked,
            canExport: !allChecked,
            canImport: !allChecked,
            canPrint: !allChecked,
          };
        }
        return mod;
      })
    );
  };

  // Save Permissions Matrix
  const handleSavePermissions = async () => {
    if (!activeRoleForMatrix) return;
    try {
      await updateRolePermissions({
        roleName: activeRoleForMatrix,
        permissions: localPermissions,
      }).unwrap();
      toast.success(`Permission matrix updated for role "${activeRoleForMatrix}".`, 'Permissions Saved');
      setActiveRoleForMatrix(null);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update role permissions.', 'Save Failed');
    }
  };

  // Filtered roles
  const filteredRoles = useMemo(() => {
    return roles.filter((r) => {
      return (
        searchTerm.trim() === '' ||
        r.roleName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.description && r.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    });
  }, [roles, searchTerm]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: roles.length,
      system: roles.filter((r) => r.isSystemRole).length,
      custom: roles.filter((r) => !r.isSystemRole).length,
      assignedUsers: roles.reduce((acc, r) => acc + (r.userCount || 0), 0),
    };
  }, [roles]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-[#4a37b3]" />
            Roles & Permissions Matrix
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise RBAC access control, security profiles, and module-level permission matrices.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin text-[#4a37b3]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setNewRoleData({ roleName: '', description: '' });
              setRoleFormErrors({});
              setIsAddRoleOpen(true);
            }}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#4a37b3] hover:bg-[#3d2ca0] text-white text-sm font-semibold rounded-lg shadow-sm hover:shadow transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Role
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Roles
            </span>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#4a37b3]">
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              System Roles
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Lock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.system}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Custom Profiles
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.custom}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Assigned Users
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.assignedUsers}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#151529] p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search roles by name or description..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3] focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Roles Table */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
            <p className="text-sm">Loading security roles from database...</p>
          </div>
        ) : filteredRoles.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <Shield className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">No roles found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              Create a custom security role to grant granular module permissions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">Role Name</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Active Staff</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                {filteredRoles.map((r) => (
                  <tr
                    key={r.roleName}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-4 font-semibold text-gray-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-purple-50 dark:bg-[#1f1b3d] text-[#4a37b3]">
                          <Shield className="w-4 h-4" />
                        </div>
                        <span>{r.roleName}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-gray-600 dark:text-gray-400">
                      {r.description || 'Enterprise role access policy'}
                    </td>
                    <td className="py-4 px-4">
                      {r.isSystemRole ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                          <Lock className="w-3 h-3" />
                          System Built-in
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                          <Layers className="w-3 h-3" />
                          Custom Role
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        <Users className="w-3.5 h-3.5 text-gray-400" />
                        {r.userCount} Users
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenPermissions(r.roleName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#4a37b3]/10 hover:bg-[#4a37b3]/20 text-[#4a37b3] dark:text-purple-300 text-xs font-semibold rounded-lg transition-colors"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        Configure Permissions
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Role Dialog Modal */}
      {isAddRoleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Create Security Role</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Define a new role key for RBAC assignment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddRoleOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Role Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newRoleData.roleName}
                  onChange={(e) => setNewRoleData({ ...newRoleData, roleName: e.target.value })}
                  placeholder="e.g. AuditInspector"
                  className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                    roleFormErrors.roleName ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                  }`}
                />
                {roleFormErrors.roleName && (
                  <p className="mt-1 text-xs text-red-500">{roleFormErrors.roleName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Role Description
                </label>
                <textarea
                  rows={3}
                  value={newRoleData.description}
                  onChange={(e) => setNewRoleData({ ...newRoleData, description: e.target.value })}
                  placeholder="Explain responsibilities and authorized areas..."
                  className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddRoleOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingRole}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#4a37b3] hover:bg-[#3d2ca0] rounded-lg shadow-sm transition-all disabled:opacity-50"
                >
                  {isCreatingRole ? 'Saving...' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permission Matrix Drawer / Modal */}
      {activeRoleForMatrix && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#4a37b3]" />
                  Permissions Matrix: <span className="text-[#4a37b3]">{activeRoleForMatrix}</span>
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure CRUD and administrative action privileges across all active modules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoleForMatrix(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Matrix Table */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoadingMatrix ? (
                <div className="py-12 text-center text-gray-500">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
                  <p className="text-sm">Loading permission matrix...</p>
                </div>
              ) : (
                <div className="border border-gray-200 dark:border-gray-800 rounded-xl overflow-x-auto shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                      <tr>
                        <th className="py-3 px-4 min-w-[200px]">ERP Module</th>
                        <th className="py-3 px-2 text-center">Read</th>
                        <th className="py-3 px-2 text-center">Create</th>
                        <th className="py-3 px-2 text-center">Update</th>
                        <th className="py-3 px-2 text-center">Delete</th>
                        <th className="py-3 px-2 text-center">Hard Del</th>
                        <th className="py-3 px-2 text-center">Details</th>
                        <th className="py-3 px-2 text-center">Export</th>
                        <th className="py-3 px-2 text-center">Import</th>
                        <th className="py-3 px-2 text-center">Print</th>
                        <th className="py-3 px-2 text-center">Approve</th>
                        <th className="py-3 px-2 text-center">Toggle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                      {localPermissions.map((mod) => (
                        <tr
                          key={mod.moduleKey}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-xs">{mod.moduleName}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                                {mod.moduleKey}
                              </span>
                            </div>
                          </td>

                          {/* Read */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canRead}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canRead')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Create */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canCreate}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canCreate')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Update */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canUpdate}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canUpdate')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Delete */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canDelete}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canDelete')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Hard Delete */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={!!mod.canHardDelete}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canHardDelete')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Details View */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canDetailsView ?? true}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canDetailsView')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Export */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={!!mod.canExport}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canExport')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Import */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={!!mod.canImport}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canImport')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Print */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canPrint ?? true}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canPrint')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Approve */}
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={mod.canApprove}
                              onChange={() => handleTogglePermission(mod.moduleKey, 'canApprove')}
                              className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300 dark:border-gray-600"
                            />
                          </td>

                          {/* Toggle All */}
                          <td className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleModuleRow(mod.moduleKey)}
                              className="text-xs text-[#4a37b3] hover:underline font-semibold"
                            >
                              All
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-3 bg-gray-50/50 dark:bg-gray-900/40">
              <button
                type="button"
                onClick={() => setActiveRoleForMatrix(null)}
                className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                disabled={isSavingMatrix}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#4a37b3] hover:bg-[#3d2ca0] rounded-lg shadow-sm transition-all disabled:opacity-50"
              >
                {isSavingMatrix ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Permission Matrix
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
