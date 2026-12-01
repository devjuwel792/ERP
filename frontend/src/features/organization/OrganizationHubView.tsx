import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  Building,
  Warehouse,
  Users,
  ShieldCheck,
  Store,
  Layers
} from 'lucide-react';
import { CompanyManagementView } from './CompanyManagementView';
import { BranchManagementView } from './BranchManagementView';
import { WarehouseManagementView } from './WarehouseManagementView';
import { StorageLocationManagementView } from './StorageLocationManagementView';
import { UserManagementView } from './UserManagementView';
import { RoleManagementView } from './RoleManagementView';
import { CounterManagementView } from './CounterManagementView';

export type OrganizationTab = 'company' | 'branches' | 'warehouses' | 'bins' | 'users' | 'roles' | 'counters';

interface OrganizationHubViewProps {
  initialTab?: OrganizationTab;
}

export const OrganizationHubView: React.FC<OrganizationHubViewProps> = ({ initialTab }) => {
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active tab from URL path or initialTab prop
  const currentTab: OrganizationTab = React.useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path.includes('/organization/branches') || path.endsWith('/branches')) return 'branches';
    if (path.includes('/organization/warehouses') || path.endsWith('/warehouses')) return 'warehouses';
    if (path.includes('/organization/bins') || path.endsWith('/bins')) return 'bins';
    if (path.includes('/organization/users') || path.endsWith('/users')) return 'users';
    if (path.includes('/organization/roles') || path.endsWith('/roles')) return 'roles';
    if (path.includes('/organization/counters') || path.endsWith('/counters')) return 'counters';
    if (path.includes('/organization/company') || path.endsWith('/company') || path.endsWith('/companies')) return 'company';
    return initialTab || 'company';
  }, [location.pathname, initialTab]);

  const tabs = [
    {
      id: 'company' as OrganizationTab,
      label: 'Company Profile & Settings',
      path: '/organization/company',
      icon: Building2,
      description: 'Business profile & ERP global settings',
    },
    {
      id: 'branches' as OrganizationTab,
      label: 'Branches',
      path: '/organization/branches',
      icon: Building,
      description: 'Offices, showrooms & hubs',
    },
    {
      id: 'warehouses' as OrganizationTab,
      label: 'Warehouses',
      path: '/organization/warehouses',
      icon: Warehouse,
      description: 'Physical storage & depots',
    },
    {
      id: 'bins' as OrganizationTab,
      label: 'Bins & Storage Locations',
      path: '/organization/bins',
      icon: Warehouse,
      description: 'Racks, aisles & bin locations',
    },
    {
      id: 'users' as OrganizationTab,
      label: 'Users',
      path: '/organization/users',
      icon: Users,
      description: 'Personnel & accounts',
    },
    {
      id: 'roles' as OrganizationTab,
      label: 'Roles & Permissions',
      path: '/organization/roles',
      icon: ShieldCheck,
      description: 'RBAC security matrix',
    },
    {
      id: 'counters' as OrganizationTab,
      label: 'POS Counters',
      path: '/organization/counters',
      icon: Store,
      description: 'Checkouts & cashier registers',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Organization Navigation Bar */}
      <div className="bg-white dark:bg-[#151529] p-2 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.path)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#4a37b3] text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Active View */}
      <div>
        {currentTab === 'company' && <CompanyManagementView />}
        {currentTab === 'branches' && <BranchManagementView />}
        {currentTab === 'warehouses' && <WarehouseManagementView />}
        {currentTab === 'bins' && <StorageLocationManagementView />}
        {currentTab === 'users' && <UserManagementView />}
        {currentTab === 'roles' && <RoleManagementView />}
        {currentTab === 'counters' && <CounterManagementView />}
      </div>
    </div>
  );
};

