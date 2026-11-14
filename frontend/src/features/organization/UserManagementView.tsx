import React, { useState, useMemo } from 'react';
import {
  Users as UsersIcon,
  Plus,
  Search,
  Edit2,
  Trash2,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  AlertTriangle,
  Save,
  Building2,
  Shield,
  UserCheck,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Briefcase
} from 'lucide-react';
import {
  useGetUsersQuery,
  useGetBranchesQuery,
  useGetCompaniesQuery,
  useGetRolesQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  type UserItem
} from './organizationApi';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { toast } from '../../context/ToastContext';

export const UserManagementView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Dialog & Delete Modal
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; user: UserItem | null }>({
    open: false,
    user: null,
  });

  // Queries & Mutations
  const { data: users = [], isLoading, isFetching, refetch } = useGetUsersQuery();
  const { data: branches = [] } = useGetBranchesQuery();
  const { data: companies = [] } = useGetCompaniesQuery();
  const { data: roles = [] } = useGetRolesQuery();

  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

  // Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phoneNumber: '',
    role: 'Staff',
    companyId: '',
    branchId: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Branch map
  const branchMap = useMemo(() => {
    const map = new Map<string, string>();
    branches.forEach((b) => map.set(b.id, b.name));
    return map;
  }, [branches]);

  // Open Add Dialog
  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      phoneNumber: '',
      role: roles[0]?.roleName || 'Staff',
      companyId: companies[0]?.id || '',
      branchId: branches[0]?.id || '',
      isActive: true,
    });
    setFormErrors({});
    setShowPassword(false);
    setIsDialogOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (u: UserItem) => {
    setEditingUser(u);
    setFormData({
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      password: '',
      phoneNumber: u.phoneNumber || '',
      role: u.role,
      companyId: u.companyId || companies[0]?.id || '',
      branchId: u.branchId || '',
      isActive: u.isActive,
    });
    setFormErrors({});
    setShowPassword(false);
    setIsDialogOpen(true);
  };

  // Form Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim() || !formData.email.includes('@')) errors.email = 'Valid email is required';
    if (!editingUser && (!formData.password || formData.password.length < 6)) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (!formData.role) errors.role = 'Role is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingUser) {
        await updateUser({
          id: editingUser.id,
          firstName: formData.firstName,
          lastName: formData.lastName,
          phoneNumber: formData.phoneNumber,
          role: formData.role,
          isActive: formData.isActive,
        }).unwrap();
        toast.success(`User "${formData.firstName} ${formData.lastName}" profile updated.`, 'User Updated');
      } else {
        await createUser({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          phoneNumber: formData.phoneNumber,
          role: formData.role,
          companyId: formData.companyId,
          branchId: formData.branchId || undefined,
        }).unwrap();
        toast.success(`New user account for "${formData.firstName} ${formData.lastName}" created.`, 'User Created');
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not save user.', 'Operation Failed');
    }
  };

  // Toggle active status
  const handleToggleStatus = async (u: UserItem) => {
    try {
      await updateUser({
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        phoneNumber: u.phoneNumber,
        role: u.role,
        isActive: !u.isActive,
      }).unwrap();
      toast.success(
        `Account for ${u.firstName} ${u.lastName} set to ${!u.isActive ? 'Active' : 'Inactive'}.`,
        u.isActive ? 'User Deactivated' : 'User Activated'
      );
    } catch (err: any) {
      toast.error(err?.data?.message || 'Could not update user status.', 'Status Update Failed');
    }
  };

  // Delete Confirm
  const handleDeleteConfirm = async () => {
    if (!deleteModal.user) return;
    try {
      await deleteUser(deleteModal.user.id).unwrap();
      toast.success(`User "${deleteModal.user.firstName} ${deleteModal.user.lastName}" deleted.`, 'User Removed');
      setDeleteModal({ open: false, user: null });
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete user.', 'Delete Failed');
    }
  };

  // Filtered list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        searchTerm.trim() === '' ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.phoneNumber && u.phoneNumber.includes(searchTerm));
      const matchRole = !roleFilter || u.role === roleFilter;
      const matchBranch = !branchFilter || u.branchId === branchFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && u.isActive) ||
        (statusFilter === 'inactive' && !u.isActive);
      return matchSearch && matchRole && matchBranch && matchStatus;
    });
  }, [users, searchTerm, roleFilter, branchFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((u) => u.isActive).length,
      inactive: users.filter((u) => !u.isActive).length,
      admins: users.filter((u) => u.role === 'Admin' || u.role === 'SuperAdmin').length,
    };
  }, [users]);

  // Select options
  const roleFilterOptions = useMemo(() => {
    return [
      { value: '', label: 'All Roles' },
      ...roles.map((r) => ({ value: r.roleName, label: r.roleName })),
    ];
  }, [roles]);

  const formRoleOptions = useMemo(() => {
    return roles.map((r) => ({ value: r.roleName, label: r.roleName }));
  }, [roles]);

  const branchFilterOptions = useMemo(() => {
    return [
      { value: '', label: 'All Branches' },
      ...branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
    ];
  }, [branches]);

  const formBranchOptions = useMemo(() => {
    return [
      { value: '', label: 'None (Global / HQ Access)' },
      ...branches.map((b) => ({ value: b.id, label: `${b.name} (${b.code})` })),
    ];
  }, [branches]);

  const formCompanyOptions = useMemo(() => {
    return companies.map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }));
  }, [companies]);

  // Initials generator
  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#151529] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <UsersIcon className="w-7 h-7 text-[#4a37b3]" />
            User Accounts & Provisioning
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage enterprise personnel, branch staff assignment, roles, and credential status.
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
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#4a37b3] hover:bg-[#3d2ca0] text-white text-sm font-semibold rounded-lg shadow-sm hover:shadow transition-all"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Users
            </span>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#4a37b3]">
              <UsersIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active Accounts
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.active}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Administrators
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.admins}</div>
        </div>

        <div className="bg-white dark:bg-[#151529] p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Inactive Accounts
            </span>
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-400">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-gray-500 dark:text-gray-400">{stats.inactive}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#151529] p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search users by name, email, phone..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#4a37b3] focus:border-transparent transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {roles.length > 0 && (
            <div className="w-44">
              <SearchableSelect
                options={roleFilterOptions}
                value={roleFilter}
                onChange={setRoleFilter}
                placeholder="Filter by Role"
              />
            </div>
          )}

          {branches.length > 0 && (
            <div className="w-44">
              <SearchableSelect
                options={branchFilterOptions}
                value={branchFilter}
                onChange={setBranchFilter}
                placeholder="Filter by Branch"
              />
            </div>
          )}

          <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-1">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                statusFilter === 'all'
                  ? 'bg-white dark:bg-[#151529] text-[#4a37b3] shadow-sm font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                statusFilter === 'active'
                  ? 'bg-white dark:bg-[#151529] text-emerald-600 shadow-sm font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                statusFilter === 'inactive'
                  ? 'bg-white dark:bg-[#151529] text-gray-500 shadow-sm font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Inactive
            </button>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-[#151529] rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#4a37b3] mb-3" />
            <p className="text-sm">Loading users from database...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <UsersIcon className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">No users found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              {searchTerm || roleFilter || branchFilter || statusFilter !== 'all'
                ? 'Try adjusting your search criteria or filters.'
                : 'Get started by creating your first team member account.'}
            </p>
            {!searchTerm && !roleFilter && !branchFilter && statusFilter === 'all' && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#4a37b3] text-white text-sm font-medium rounded-lg hover:bg-[#3d2ca0]"
              >
                <Plus className="w-4 h-4" />
                Add User
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">User Identity</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Branch Scope</th>
                  <th className="py-3.5 px-4">Security / MFA</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 text-gray-700 dark:text-gray-300">
                {filteredUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-4 font-medium text-gray-900 dark:text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#4a37b3] to-purple-400 text-white font-bold flex items-center justify-center text-xs shadow-sm">
                          {getInitials(u.firstName, u.lastName)}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {u.firstName} {u.lastName}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" />
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-gray-600 dark:text-gray-400">
                      {u.phoneNumber ? (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          <span>{u.phoneNumber}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                          u.role === 'SuperAdmin' || u.role === 'Admin'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300'
                            : u.role === 'FinanceManager'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                        <Building2 className="w-3.5 h-3.5 text-gray-400" />
                        {u.branchId ? branchMap.get(u.branchId) || 'Assigned Branch' : 'HQ (All Branches)'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        MFA Enforced
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200'
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            u.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        />
                        {u.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(u)}
                          className="p-1.5 text-gray-500 hover:text-[#4a37b3] dark:text-gray-400 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                          title="Edit User"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ open: true, user: u })}
                          className="p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                          title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit User Dialog */}
      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingUser ? 'Edit User Profile' : 'Add New User Account'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Configure identity credentials, role permissions, and branch scope.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* First & Last Name */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="e.g. Shakil"
                    className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      formErrors.firstName ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                    }`}
                  />
                  {formErrors.firstName && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.firstName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="e.g. Ahmed"
                    className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      formErrors.lastName ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                    }`}
                  />
                  {formErrors.lastName && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.lastName}</p>
                  )}
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    disabled={!!editingUser}
                    placeholder="user@company.com"
                    className={`w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                      editingUser ? 'opacity-70 cursor-not-allowed' : ''
                    } ${formErrors.email ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}`}
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="+880 1700-000000"
                    className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3]"
                  />
                </div>
              </div>

              {/* Password (only on add) */}
              {!editingUser && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Initial Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Minimum 6 characters"
                      className={`w-full px-3.5 py-2.5 pr-10 text-sm bg-gray-50 dark:bg-gray-800/80 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4a37b3] ${
                        formErrors.password ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {formErrors.password && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.password}</p>
                  )}
                </div>
              )}

              {/* Role & Branch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Security Role <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={formRoleOptions}
                    value={formData.role}
                    onChange={(val) => setFormData({ ...formData, role: val })}
                    placeholder="Select Role"
                  />
                  {formErrors.role && (
                    <p className="mt-1 text-xs text-red-500">{formErrors.role}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Assigned Branch
                  </label>
                  <SearchableSelect
                    options={formBranchOptions}
                    value={formData.branchId}
                    onChange={(val) => setFormData({ ...formData, branchId: val })}
                    placeholder="Branch Allocation"
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <label className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-[#4a37b3] focus:ring-[#4a37b3] border-gray-300"
                />
                <div>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    Active User Account
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    User can authenticate and access authorized ERP features
                  </p>
                </div>
              </label>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsDialogOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#4a37b3] hover:bg-[#3d2ca0] rounded-lg shadow-sm transition-all disabled:opacity-50"
                >
                  {isCreating || isUpdating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {editingUser ? 'Update User' : 'Save User'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.open && deleteModal.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white">
              Remove User Account
            </h3>
            <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
              Are you sure you want to deactivate and remove account for{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                "{deleteModal.user.firstName} {deleteModal.user.lastName}" ({deleteModal.user.email})
              </span>
              ?
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, user: null })}
                className="px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-all disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
