import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface ModuleState {
  key: string;
  name: string;
  category: 'Core' | 'Feature' | 'Addon';
  isEnabled: boolean;
  isRequired: boolean;
  isInstalled: boolean;
  version: string;
  icon: string;
  description: string;
  dependencies?: string[];
}

const DEFAULT_MODULES: ModuleState[] = [
  {
    key: 'Core.Organization',
    name: 'Organization & Branch Governance',
    category: 'Core',
    isEnabled: true,
    isRequired: true,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Building2',
    description: 'Multi-company hierarchy, branch operational configurations, and counter governance.',
  },
  {
    key: 'Core.Security',
    name: 'Security & Access Control (RBAC)',
    category: 'Core',
    isEnabled: true,
    isRequired: true,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Shield',
    description: 'User identity authentication, role permissions, audit trails, and multi-tenant security.',
  },
  {
    key: 'Core.Finance',
    name: 'Financial Accounting & General Ledger',
    category: 'Core',
    isEnabled: true,
    isRequired: true,
    isInstalled: true,
    version: '1.0.0',
    icon: 'DollarSign',
    description: 'Double-entry general ledger, Chart of Accounts, Journal entries, and balance sheets.',
  },
  {
    key: 'Feature.ProductManagement',
    name: 'Product Management & Catalog',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Package',
    description: 'Universal master product catalog, brands, categories, multi-attributes/variants, units, and branch-specific pricing & visibility overrides.',
    dependencies: ['Core.Organization', 'Core.Finance'],
  },
  {
    key: 'Feature.Sales',
    name: 'Sales & Distribution (O2C)',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'ShoppingCart',
    description: 'Sales quotations, sales orders, delivery challans, and customer master catalog.',
    dependencies: ['Feature.ProductManagement', 'Core.Finance'],
  },
  {
    key: 'Feature.Procurement',
    name: 'Procurement & Purchase (P2P)',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'ClipboardList',
    description: 'Purchase requisitions, purchase orders, RFQs, tenders, and supplier master.',
    dependencies: ['Feature.ProductManagement', 'Core.Finance'],
  },
  {
    key: 'Feature.Inventory',
    name: 'Inventory & Warehouse Management (WMS)',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Boxes',
    description: 'Product SKU catalog, multi-warehouse locations, bin tracking, and stock valuation.',
    dependencies: ['Feature.ProductManagement'],
  },
  {
    key: 'Feature.Manufacturing',
    name: 'Manufacturing & Production (MRP)',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Factory',
    description: 'Bill of Materials (BOM), work orders, routing, and quality inspection QMS.',
    dependencies: ['Feature.ProductManagement', 'Feature.Inventory'],
  },
  {
    key: 'Feature.Projects',
    name: 'Projects & Tasks Management',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'FolderKanban',
    description: 'Project portfolio, milestone planning, and employee timesheet approvals.',
  },
  {
    key: 'Feature.Logistics',
    name: 'Logistics & Fleet Transport (TMS)',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Truck',
    description: 'Vehicle fleet management, dispatch challans, trip costs, and driver logs.',
    dependencies: ['Feature.Sales'],
  },
  {
    key: 'Feature.POS',
    name: 'Retail Point of Sale & Terminal',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Store',
    description: 'Cashier POS terminal, shift opening/closing, Z-reports, and omnichannel store.',
    dependencies: ['Feature.ProductManagement', 'Core.Organization'],
  },
  {
    key: 'Feature.HRM',
    name: 'Human Resources & Workforce',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Users',
    description: 'Employee records, biometric attendance roster, leave approvals, and payroll.',
  },
  {
    key: 'Feature.CRM',
    name: 'Customer Relationship & Support',
    category: 'Feature',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.0.0',
    icon: 'Headphones',
    description: 'Lead pipeline, deals, customer service tickets, and legal contract management.',
  },
  {
    key: 'Addon.WmsBarcode',
    name: 'WMS Barcode & Mobile RFID Scanner',
    category: 'Addon',
    isEnabled: true,
    isRequired: false,
    isInstalled: true,
    version: '1.2.0',
    icon: 'Boxes',
    description: 'Handheld scanner integration for fast stock receiving, pick-pack-ship, and cycle count.',
    dependencies: ['Feature.Inventory'],
  },
  {
    key: 'Addon.Restaurant',
    name: 'Restaurant Table & Kitchen Display (KDS)',
    category: 'Addon',
    isEnabled: false,
    isRequired: false,
    isInstalled: false,
    version: '1.0.0',
    icon: 'Store',
    description: 'Kitchen order tickets (KOT), dining table floor plans, and waitstaff mobile order taking.',
    dependencies: ['Feature.ProductManagement', 'Feature.POS'],
  },
  {
    key: 'Addon.WhatsApp',
    name: 'WhatsApp Enterprise Automated Dispatch',
    category: 'Addon',
    isEnabled: false,
    isRequired: false,
    isInstalled: false,
    version: '1.1.0',
    icon: 'Headphones',
    description: 'Automated WhatsApp invoice delivery, dispatch challan alerts, and payment reminders.',
    dependencies: ['Feature.Sales'],
  },
];

interface ModuleContextType {
  modules: ModuleState[];
  isModuleEnabled: (key: string) => boolean;
  toggleModule: (key: string) => void;
  installModule: (key: string) => void;
  uninstallModule: (key: string) => void;
  removeModule: (key: string) => void;
  uninstallAddon: (key: string) => void;
  installAddon: (addon: Partial<ModuleState>) => void;
  getMissingDependencies: (key: string) => string[];
  getDependentModules: (key: string) => ModuleState[];
}

const ModuleContext = createContext<ModuleContextType | undefined>(undefined);

export const ModuleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [modules, setModules] = useState<ModuleState[]>(() => {
    try {
      const savedList = localStorage.getItem('erp_module_full_list');
      if (savedList) {
        const parsedList = JSON.parse(savedList) as ModuleState[];
        // Merge missing default modules into savedList
        const existingKeys = new Set(parsedList.map((m) => m.key.toLowerCase()));
        const missingDefaults = DEFAULT_MODULES.filter((m) => !existingKeys.has(m.key.toLowerCase()));
        
        // Also update dependencies metadata on existing modules
        const merged = parsedList.map((m) => {
          const def = DEFAULT_MODULES.find((d) => d.key.toLowerCase() === m.key.toLowerCase());
          return def ? { ...m, dependencies: def.dependencies, description: def.description, icon: def.icon } : m;
        });

        return [...merged, ...missingDefaults];
      }
      const saved = localStorage.getItem('erp_module_states');
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, boolean>;
        return DEFAULT_MODULES.map((mod) => ({
          ...mod,
          isEnabled: mod.isRequired ? true : (parsed[mod.key] ?? mod.isEnabled),
        }));
      }
    } catch {
      // Fallback
    }
    return DEFAULT_MODULES;
  });

  // Save to localStorage on state changes
  useEffect(() => {
    try {
      localStorage.setItem('erp_module_full_list', JSON.stringify(modules));
      const stateMap: Record<string, boolean> = {};
      modules.forEach((mod) => {
        stateMap[mod.key] = mod.isEnabled;
      });
      localStorage.setItem('erp_module_states', JSON.stringify(stateMap));
    } catch {
      // Ignore
    }
  }, [modules]);

  const isModuleEnabled = useCallback((key: string): boolean => {
    if (!key) return true;
    const found = modules.find((m) => m.key.toLowerCase() === key.toLowerCase());
    return found ? (found.isInstalled && found.isEnabled) : true;
  }, [modules]);

  const getMissingDependencies = useCallback((key: string): string[] => {
    const target = modules.find((m) => m.key.toLowerCase() === key.toLowerCase());
    if (!target || !target.dependencies || target.dependencies.length === 0) return [];

    return target.dependencies.filter((depKey) => {
      const depMod = modules.find((m) => m.key.toLowerCase() === depKey.toLowerCase());
      // Missing if not found, not installed, or not enabled
      return !depMod || !depMod.isInstalled || !depMod.isEnabled;
    });
  }, [modules]);

  const getDependentModules = useCallback((key: string): ModuleState[] => {
    return modules.filter((m) => 
      m.isInstalled && m.isEnabled && m.dependencies?.some((d) => d.toLowerCase() === key.toLowerCase())
    );
  }, [modules]);

  const toggleModule = (key: string) => {
    setModules((prev) =>
      prev.map((mod) => {
        if (mod.key.toLowerCase() === key.toLowerCase()) {
          if (mod.isRequired) return mod;
          return { ...mod, isEnabled: !mod.isEnabled };
        }
        return mod;
      })
    );
  };

  const installModule = (key: string) => {
    setModules((prev) =>
      prev.map((mod) => {
        if (mod.key.toLowerCase() === key.toLowerCase()) {
          return { ...mod, isInstalled: true, isEnabled: true };
        }
        return mod;
      })
    );
  };

  const uninstallModule = (key: string) => {
    setModules((prev) =>
      prev.map((mod) => {
        if (mod.key.toLowerCase() === key.toLowerCase()) {
          if (mod.isRequired) return mod;
          return { ...mod, isInstalled: false, isEnabled: false };
        }
        return mod;
      })
    );
  };

  const removeModule = (key: string) => {
    setModules((prev) =>
      prev.filter((mod) => {
        if (mod.key.toLowerCase() === key.toLowerCase()) {
          return mod.isRequired;
        }
        return true;
      })
    );
  };

  const uninstallAddon = (key: string) => {
    uninstallModule(key);
  };

  const installAddon = (addon: Partial<ModuleState>) => {
    setModules((prev) => {
      const exists = prev.some((m) => m.key.toLowerCase() === (addon.key || '').toLowerCase());
      if (exists) {
        return prev.map((m) =>
          m.key.toLowerCase() === (addon.key || '').toLowerCase()
            ? { ...m, ...addon, isInstalled: true, isEnabled: true }
            : m
        );
      }
      const newModule: ModuleState = {
        key: addon.key || `Addon.${Date.now()}`,
        name: addon.name || 'Custom Addon',
        category: 'Addon',
        isEnabled: true,
        isRequired: false,
        isInstalled: true,
        version: addon.version || '1.0.0',
        icon: addon.icon || 'Boxes',
        description: addon.description || 'Custom uploaded enterprise add-on package.',
        dependencies: addon.dependencies || [],
      };
      return [...prev, newModule];
    });
  };

  return (
    <ModuleContext.Provider
      value={{
        modules,
        isModuleEnabled,
        toggleModule,
        installModule,
        uninstallModule,
        removeModule,
        uninstallAddon,
        installAddon,
        getMissingDependencies,
        getDependentModules,
      }}
    >
      {children}
    </ModuleContext.Provider>
  );
};

export const useModules = () => {
  const context = useContext(ModuleContext);
  if (!context) {
    throw new Error('useModules must be used within a ModuleProvider');
  }
  return context;
};
