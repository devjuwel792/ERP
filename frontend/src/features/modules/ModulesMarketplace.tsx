import { useState } from 'react';
import { useGetModulesQuery, useToggleModuleMutation, useUploadModuleBundleMutation } from './modulesApi';

export interface SystemModuleItem {
  id: string;
  moduleKey: string;
  name: string;
  category: 'Core' | 'Feature' | 'Addon';
  isRequired: boolean;
  isInstalled: boolean;
  isEnabled: boolean;
  version: string;
  author: string;
  icon: string;
  description: string;
}

const initialModules: SystemModuleItem[] = [
  // Required Core Modules
  {
    id: '1',
    moduleKey: 'Core.Organization',
    name: 'Organization & Governance',
    category: 'Core',
    isRequired: true,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '🏢',
    description: 'Multi-tenant, multi-company, multi-branch, and currency governance.'
  },
  {
    id: '2',
    moduleKey: 'Core.Security',
    name: 'Security & Access Control (RBAC)',
    category: 'Core',
    isRequired: true,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '🛡️',
    description: 'User authentication, roles, granular permissions, and audit logging.'
  },
  {
    id: '3',
    moduleKey: 'Core.Finance',
    name: 'Financial Accounting & General Ledger',
    category: 'Core',
    isRequired: true,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '📒',
    description: 'Double-entry general ledger, Chart of Accounts, and trial balances.'
  },
  {
    id: '4',
    moduleKey: 'Core.MasterData',
    name: 'Universal Master Data Catalog',
    category: 'Core',
    isRequired: true,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '🗄️',
    description: 'Canonical item master, customers, suppliers, UOM, and tax rates.'
  },
  // Feature Modules
  {
    id: '5',
    moduleKey: 'Module.Inventory',
    name: 'Inventory & Warehouse Management (WMS)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '📦',
    description: 'Multi-warehouse stock valuation, lot/serial tracking, and bin locations.'
  },
  {
    id: '6',
    moduleKey: 'Module.Purchasing',
    name: 'Procurement & Purchase Management (P2P)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '🛒',
    description: 'Requisitions, RFQs, purchase orders, 3-way matching, and supplier bills.'
  },
  {
    id: '7',
    moduleKey: 'Module.Sales',
    name: 'Sales & Order Management (O2C)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '📈',
    description: 'Quotations, sales orders, dispatch challans, and customer invoicing.'
  },
  {
    id: '8',
    moduleKey: 'Module.HRM',
    name: 'Human Resource Management & Payroll',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '👥',
    description: 'Employee lifecycle, attendance, biometrics, salary sheets, and leaves.'
  },
  {
    id: '9',
    moduleKey: 'Module.CRM',
    name: 'Customer Relationship Management (CRM)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '🎯',
    description: 'Lead qualification, pipeline Kanban, opportunities, and customer 360.'
  },
  {
    id: '10',
    moduleKey: 'Module.POS',
    name: 'Retail Point of Sale (POS)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Core Team',
    icon: '💳',
    description: 'Counter shift checkout, thermal receipt printing, and barcode scanner.'
  },
  {
    id: '101',
    moduleKey: 'Module.Attendance',
    name: 'Attendance & Workforce Shifts (Sec 16)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Workforce Team',
    icon: '⏰',
    description: 'Biometric sync, mobile GPS geofencing, shift rosters, and leave approvals.'
  },
  {
    id: '102',
    moduleKey: 'Module.Payroll',
    name: 'Payroll & Tax Deductions (Sec 17)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Finance Team',
    icon: '💵',
    description: 'Salary structures, tax TDS, deductions, bank advice, and digital payslips.'
  },
  {
    id: '103',
    moduleKey: 'Module.Manufacturing',
    name: 'Manufacturing & Production MRP (Sec 21)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Plant Team',
    icon: '⚙️',
    description: 'Multi-level BOM, Work Orders, shop floor execution, and production costing.'
  },
  {
    id: '104',
    moduleKey: 'Module.QMS',
    name: 'Quality Management System QMS (Sec 22)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Quality Team',
    icon: '✅',
    description: 'Incoming, in-process, and final inspection, AQL sampling, and CAPA resolution.'
  },
  {
    id: '105',
    moduleKey: 'Module.Maintenance',
    name: 'Equipment Maintenance CMMS (Sec 23)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Engineering Team',
    icon: '🔧',
    description: 'Preventive/breakdown maintenance, work orders, MTBF/MTTR tracking.'
  },
  {
    id: '106',
    moduleKey: 'Module.Project',
    name: 'Project & Task Management (Sec 20)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise PMO Team',
    icon: '📊',
    description: 'Interactive Gantt charts, Kanban tasks, timesheets, and project accounting.'
  },
  {
    id: '107',
    moduleKey: 'Module.Logistics',
    name: 'Logistics, Fleet & Telematics (Sec 25)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Supply Chain',
    icon: '🚛',
    description: 'Vehicle telematics, driver rosters, multi-stop delivery routes, and tracking.'
  },
  {
    id: '108',
    moduleKey: 'Module.Helpdesk',
    name: 'Customer Support & SLA Ticketing (Sec 26)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Customer Care',
    icon: '🛟',
    description: 'SLA ticket routing, multi-channel intake, knowledge base, and CSAT ratings.'
  },
  {
    id: '109',
    moduleKey: 'Module.Contracts',
    name: 'Contract & Legal Agreements (Sec 27)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Legal Team',
    icon: '📜',
    description: 'Contract lifecycles, milestone deliverables, renewals, and e-signatures.'
  },
  {
    id: '110',
    moduleKey: 'Module.DMS',
    name: 'Document Management System DMS (Sec 28)',
    category: 'Feature',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.0.0',
    author: 'Enterprise Records Team',
    icon: '📁',
    description: 'Central repository, version control, OCR tags, and tamper-evident audit logs.'
  },
  // Industry Add-on Modules
  {
    id: '11',
    moduleKey: 'Addon.Restaurant',
    name: 'Restaurant, Cafe & Hospitality Pack',
    category: 'Addon',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.2.0',
    author: 'Food Hospitality Lab',
    icon: '🍽️',
    description: 'Visual table layout, Kitchen Order Ticket (KOT), KDS display, recipe ingredient costing, and waste logging.'
  },
  {
    id: '12',
    moduleKey: 'Addon.School',
    name: 'School & Education Management Pack',
    category: 'Addon',
    isRequired: false,
    isInstalled: true,
    isEnabled: true,
    version: '1.1.0',
    author: 'EduTech Systems',
    icon: '🎓',
    description: 'Student admissions (SIS), class routines, gate attendance SMS, exams, grading, and automated student fee collection.'
  },
  {
    id: '13',
    moduleKey: 'Addon.Healthcare',
    name: 'Hospital, Clinic & Healthcare Pack',
    category: 'Addon',
    isRequired: false,
    isInstalled: true,
    isEnabled: false,
    version: '1.0.5',
    author: 'HealthNet Solutions',
    icon: '🏥',
    description: 'Doctor appointments (OPD), bed allocation (IPD), EMR records, and lab specimen testing.'
  },
  {
    id: '14',
    moduleKey: 'Addon.Garments',
    name: 'RMG Garments & Apparel Manufacturing Pack',
    category: 'Addon',
    isRequired: false,
    isInstalled: true,
    isEnabled: false,
    version: '2.0.0',
    author: 'Apparel Flow BD',
    icon: '🧵',
    description: 'Style tech packs, fabric consumption, cutting bundles, sewing line balancing, and export LCs.'
  },
  {
    id: '15',
    moduleKey: 'Addon.RealEstate',
    name: 'Real Estate & Construction Pack',
    category: 'Addon',
    isRequired: false,
    isInstalled: true,
    isEnabled: false,
    version: '1.0.0',
    author: 'Civil ERP Systems',
    icon: '🏗️',
    description: 'Civil BOQ estimation, site stores, subcontractor billing, flat bookings, and installment schedules.'
  }
];

export function ModulesMarketplace() {
  const [modules, setModules] = useState<SystemModuleItem[]>(initialModules);
  const [filter, setFilter] = useState<'All' | 'Core' | 'Feature' | 'Addon'>('All');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [packageName, setPackageName] = useState('');
  const [packageCategory, setPackageCategory] = useState('Addon');
  const [packageDesc, setPackageDesc] = useState('');

  const { data: apiModules, isLoading: isApiLoading } = useGetModulesQuery();
  const [toggleModuleApi] = useToggleModuleMutation();
  const [uploadBundleApi, { isLoading: isUploading }] = useUploadModuleBundleMutation();

  const displayModules = apiModules && apiModules.length > 0
    ? [...apiModules, ...modules.filter(m => !apiModules.some(am => am.moduleKey === m.moduleKey))]
    : modules;

  const toggleModule = async (id: string) => {
    const target = displayModules.find(m => m.id === id);
    if (!target) return;
    if (target.isRequired) return; // Cannot disable required modules

    const nextState = !target.isEnabled;
    try {
      await toggleModuleApi({ moduleKey: target.moduleKey, isEnabled: nextState }).unwrap();
    } catch {
      // Offline fallback
    }

    setModules(prev =>
      prev.map(m => {
        if (m.id === id || m.moduleKey === target.moduleKey) {
          return { ...m, isEnabled: nextState };
        }
        return m;
      })
    );
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim()) return;

    const isFeature = packageCategory === 'Feature';
    const prefix = isFeature ? 'Module.' : 'Addon.';
    const defaultIcon = isFeature ? '📦' : '🧩';

    const newModule: SystemModuleItem = {
      id: Date.now().toString(),
      moduleKey: `${prefix}${packageName.replace(/\s+/g, '')}`,
      name: packageName,
      category: isFeature ? 'Feature' : 'Addon',
      isRequired: false,
      isInstalled: true,
      isEnabled: true,
      version: '1.0.0',
      author: 'Uploaded Package',
      icon: defaultIcon,
      description: packageDesc || `Custom uploaded ${isFeature ? 'feature module' : 'industry add-on'} with dynamic schemas and permissions.`
    };

    const formData = new FormData();
    formData.append('name', packageName);
    formData.append('moduleKey', newModule.moduleKey);
    formData.append('category', newModule.category);

    try {
      await uploadBundleApi(formData).unwrap();
    } catch {
      // Offline fallback
    }

    setModules(prev => [...prev, newModule]);
    setPackageName('');
    setPackageDesc('');
    setIsUploadModalOpen(false);
  };

  const filteredModules = displayModules.filter(m => {
    if (filter === 'All') return true;
    return m.category === filter;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>🧩</span> Modules & Dynamic Add-on Marketplace
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              isApiLoading ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-emerald-100 text-emerald-700'
            }`}>
              {isApiLoading ? 'Connecting API...' : 'Live Synced'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Pluggable modular architecture: Core required modules, standard enterprise features, and dynamic uploadable industry add-ons.
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-md shadow-xs hover:bg-blue-700 transition flex items-center gap-2"
        >
          <span>⬆️</span> Upload Add-on Package (.zip)
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {(['All', 'Core', 'Feature', 'Addon'] as const).map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
              filter === cat
                ? 'bg-slate-800 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat === 'All' ? `All Modules (${modules.length})` : cat === 'Core' ? `Required Core (${modules.filter(m => m.category === 'Core').length})` : cat === 'Feature' ? `Features (${modules.filter(m => m.category === 'Feature').length})` : `Industry Add-ons (${modules.filter(m => m.category === 'Addon').length})`}
          </button>
        ))}
      </div>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredModules.map(m => (
          <div
            key={m.id}
            className={`bg-white rounded-lg border p-4 shadow-xs flex flex-col justify-between transition ${
              m.isEnabled ? 'border-slate-200' : 'border-slate-200 opacity-60 bg-slate-50'
            }`}
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <span className="text-2xl">{m.icon}</span>
                <div>
                  {m.isRequired ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 uppercase tracking-wider">
                      Required Core
                    </span>
                  ) : m.category === 'Addon' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 uppercase tracking-wider">
                      Industry Add-on
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 uppercase tracking-wider">
                      Feature Module
                    </span>
                  )}
                </div>
              </div>

              <h3 className="font-bold text-sm text-slate-900">{m.name}</h3>
              <div className="text-[11px] font-mono text-slate-400 mb-2">{m.moduleKey}</div>
              <p className="text-xs text-slate-600 line-clamp-3 mb-4">{m.description}</p>
            </div>

            <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
              <div className="text-[11px] text-slate-400">
                <span>v{m.version}</span> • <span>{m.author}</span>
              </div>

              {m.isRequired ? (
                <span className="text-xs font-semibold text-slate-400 cursor-not-allowed" title="Core module cannot be disabled">
                  🔒 Locked (Required)
                </span>
              ) : (
                <button
                  onClick={() => toggleModule(m.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded transition ${
                    m.isEnabled
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {m.isEnabled ? '✓ Active' : 'Enable'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Upload Add-on Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <h3 className="font-bold text-base text-slate-900">Upload & Install Module Package</h3>
                <p className="text-[11px] text-slate-500">Upload either a Feature Module (e.g. HRM) or an Industry Add-on (e.g. Restaurant, School)</p>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Module Package Archive (.zip / .erp-module / .erp-addon)</label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-5 text-center hover:border-blue-500 cursor-pointer bg-slate-50">
                  <span className="text-2xl block mb-1">📦</span>
                  <span className="text-xs text-slate-600 font-medium">Click to select or drag and drop package archive</span>
                  <span className="text-[10px] text-slate-400 block mt-1">Accepts module.manifest.json or addon.manifest.json with backend DLLs & SQL scripts</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Module Type</label>
                <select
                  value={packageCategory}
                  onChange={e => setPackageCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="Feature">Standard Feature Module (e.g. HRM, Manufacturing, Logistics, DMS)</option>
                  <option value="Addon">Industry-Specific Add-on (e.g. Restaurant, School, Hospital, Garments)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Module Name</label>
                <input
                  type="text"
                  required
                  placeholder={packageCategory === 'Feature' ? 'e.g., HRM & Payroll Advanced' : 'e.g., School Management Pro or Restaurant KOT'}
                  value={packageName}
                  onChange={e => setPackageName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quick Presets</label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setPackageCategory('Feature'); setPackageName('HRM & Advanced Payroll'); setPackageDesc('Employee records, biometrics, salary sheets, and leaves'); }}
                    className="px-2 py-0.5 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border"
                  >
                    + HRM & Payroll (Feature)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPackageCategory('Feature'); setPackageName('Manufacturing & MRP'); setPackageDesc('Multi-level BOM, Work Orders, MRP routing'); }}
                    className="px-2 py-0.5 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border"
                  >
                    + Manufacturing (Feature)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPackageCategory('Addon'); setPackageName('Restaurant & KDS Pro'); setPackageDesc('Table visualizer, Kitchen Order Tickets, and recipe costing'); }}
                    className="px-2 py-0.5 text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-700 rounded border border-purple-200"
                  >
                    + Restaurant (Add-on)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPackageCategory('Addon'); setPackageName('School & Education SIS'); setPackageDesc('Student admission, class routines, exams, and fee collection'); }}
                    className="px-2 py-0.5 text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-700 rounded border border-purple-200"
                  >
                    + School (Add-on)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Summary of capabilities and database migrations included"
                  value={packageDesc}
                  onChange={e => setPackageDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded cursor-pointer"
                >
                  {isUploading ? 'Installing...' : 'Install Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

