import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../app/store';
import { useGetRolePermissionsQuery, type ModulePermissionItem } from '../organization/organizationApi';

export type ActionKey =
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

export interface ModulePermissionsState {
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canHardDelete: boolean;
  canDetailsView: boolean;
  canExport: boolean;
  canImport: boolean;
  canPrint: boolean;
  canApprove: boolean;
  has: (action: ActionKey) => boolean;
  isLoading: boolean;
}

/**
 * Universal dynamic hook to check granular permissions for any module
 * against the PostgreSQL-backed Role Permission Matrix.
 * 
 * @param moduleKey - e.g. 'Purchasing.Requisitions', 'Sales.Orders', 'MasterData.Products'
 */
export function useModulePermission(moduleKey: string): ModulePermissionsState {
  const user = useSelector((state: RootState) => state.auth.user);
  const primaryRole = user?.roles?.[0] || 'Admin';
  const isSuperAdmin = !!(user?.roles?.includes('SuperAdmin') || user?.roles?.includes('Admin'));

  const { data: roleMatrix, isLoading } = useGetRolePermissionsQuery(primaryRole, {
    skip: !primaryRole,
  });

  return useMemo(() => {
    const perm = roleMatrix?.permissions?.find(
      (p: ModulePermissionItem) => p.moduleKey.toLowerCase() === moduleKey.toLowerCase()
    );

    const canRead = perm !== undefined ? Boolean(perm.canRead) : true;
    const canCreate = perm !== undefined ? Boolean(perm.canCreate) : isSuperAdmin;
    const canUpdate = perm !== undefined ? Boolean(perm.canUpdate) : isSuperAdmin;
    const canDelete = perm !== undefined ? Boolean(perm.canDelete) : isSuperAdmin;
    const canHardDelete = perm !== undefined ? Boolean(perm.canHardDelete) : isSuperAdmin;
    const canDetailsView = perm !== undefined ? Boolean(perm.canDetailsView) : true;
    const canExport = perm !== undefined ? Boolean(perm.canExport) : isSuperAdmin;
    const canImport = perm !== undefined ? Boolean(perm.canImport) : isSuperAdmin;
    const canPrint = perm !== undefined ? Boolean(perm.canPrint) : true;
    const canApprove = perm !== undefined ? Boolean(perm.canApprove) : isSuperAdmin;

    return {
      canRead,
      canCreate,
      canUpdate,
      canDelete,
      canHardDelete,
      canDetailsView,
      canExport,
      canImport,
      canPrint,
      canApprove,
      has: (action: ActionKey) => {
        if (!perm) return isSuperAdmin;
        return Boolean(perm[action]);
      },
      isLoading,
    };
  }, [roleMatrix, moduleKey, isSuperAdmin, isLoading]);
}

interface PermissionGateProps {
  module: string;
  action: ActionKey;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Reusable declarative JSX component to conditionally render UI controls
 * based on the active user's granular module permission.
 */
export function PermissionGate({ module, action, children, fallback = null }: PermissionGateProps) {
  const permissions = useModulePermission(module);

  if (permissions.isLoading) return null;
  if (!permissions.has(action)) return <>{fallback}</>;

  return <>{children}</>;
}
