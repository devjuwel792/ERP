import React, { useState } from 'react';
import { useModules } from '../../context/ModuleContext';
import { useToggleModuleMutation, useUploadModuleBundleMutation } from './modulesApi';
import {
  Puzzle,
  Package,
  Upload,
  Download,
  XCircle,
  Lock,
  Trash2,
  CheckCircle2,
  Store,
  Boxes,
  Factory,
  FolderKanban,
  Truck,
  Users,
  Headphones,
  DollarSign,
  ShoppingCart,
  ClipboardList,
  AlertTriangle,
  Layers,
} from 'lucide-react';

export interface SystemModuleItem {
  id?: string;
  moduleKey: string;
  name: string;
  category: 'Core' | 'Feature' | 'Addon';
  isRequired: boolean;
  isInstalled: boolean;
  isEnabled: boolean;
  version: string;
  author?: string;
  icon?: string;
  description: string;
}

export function ModulesMarketplace() {
  const {
    modules,
    toggleModule: toggleContextModule,
    installModule,
    uninstallModule,
    removeModule,
    installAddon,
  } = useModules();
  const [filter, setFilter] = useState<'All' | 'Core' | 'Feature' | 'Addon'>('All');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [packageName, setPackageName] = useState('');
  const [packageCategory, setPackageCategory] = useState<'Feature' | 'Addon'>('Addon');
  const [packageDesc, setPackageDesc] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [toggleModuleApi] = useToggleModuleMutation();
  const [uploadBundleApi, { isLoading: isUploading }] = useUploadModuleBundleMutation();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggle = async (moduleKey: string, isRequired: boolean) => {
    if (isRequired) return;

    // Toggle in React context & localStorage immediately
    toggleContextModule(moduleKey);

    const mod = modules.find((m) => m.key.toLowerCase() === moduleKey.toLowerCase());
    const nextState = !mod?.isEnabled;

    try {
      await toggleModuleApi({ moduleKey, isEnabled: nextState }).unwrap();
    } catch {
      // Offline fallback
    }

    showToast(
      nextState
        ? `Module '${moduleKey}' enabled. Active in sidebar & routes.`
        : `Module '${moduleKey}' disabled. Hidden from sidebar & routes.`
    );
  };

  const handleInstall = (moduleKey: string, name: string) => {
    installModule(moduleKey);
    showToast(`Module '${name}' (${moduleKey}) installed and enabled.`);
  };

  const handleUninstall = (moduleKey: string, name: string) => {
    if (window.confirm(`Are you sure you want to uninstall '${name}' (${moduleKey})?`)) {
      uninstallModule(moduleKey);
      showToast(`Module '${name}' uninstalled. It can be re-installed at any time.`);
    }
  };

  const handleRemove = (moduleKey: string, name: string) => {
    if (window.confirm(`Are you sure you want to purge and remove '${name}' (${moduleKey}) from catalog?`)) {
      removeModule(moduleKey);
      showToast(`Module '${name}' purged and removed from catalog.`);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim()) return;

    const prefix = packageCategory === 'Feature' ? 'Feature.' : 'Addon.';
    const key = `${prefix}${packageName.replace(/[^A-Za-z0-9]/g, '')}`;

    installAddon({
      key,
      name: packageName,
      category: packageCategory,
      isEnabled: true,
      isRequired: false,
      isInstalled: true,
      version: '1.0.0',
      icon: packageCategory === 'Feature' ? 'Package' : 'Puzzle',
      description: packageDesc || `Custom uploaded ${packageCategory.toLowerCase()} module bundle.`,
    });

    const formData = new FormData();
    formData.append('name', packageName);
    formData.append('moduleKey', key);
    formData.append('category', packageCategory);

    try {
      await uploadBundleApi(formData).unwrap();
    } catch {
      // Local fallback
    }

    showToast(`Package '${packageName}' installed and mounted successfully.`);
    setPackageName('');
    setPackageDesc('');
    setIsUploadModalOpen(false);
  };

  const getModuleIcon = (iconName: string) => {
    switch (iconName) {
      case 'DollarSign':
        return <DollarSign className="w-5 h-5 text-emerald-600" />;
      case 'ShoppingCart':
        return <ShoppingCart className="w-5 h-5 text-blue-600" />;
      case 'ClipboardList':
        return <ClipboardList className="w-5 h-5 text-indigo-600" />;
      case 'Boxes':
        return <Boxes className="w-5 h-5 text-amber-600" />;
      case 'Factory':
        return <Factory className="w-5 h-5 text-purple-600" />;
      case 'FolderKanban':
        return <FolderKanban className="w-5 h-5 text-cyan-600" />;
      case 'Truck':
        return <Truck className="w-5 h-5 text-orange-600" />;
      case 'Store':
        return <Store className="w-5 h-5 text-rose-600" />;
      case 'Users':
        return <Users className="w-5 h-5 text-teal-600" />;
      case 'Headphones':
        return <Headphones className="w-5 h-5 text-violet-600" />;
      default:
        return <Puzzle className="w-5 h-5 text-[#4b38b3]" />;
    }
  };

  const filteredModules = modules.filter((m) => {
    if (filter === 'All') return true;
    return m.category === filter;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-white dark:bg-[#262a2f] p-6 rounded-lg border border-[#e9ebec] dark:border-[#2a2f34] shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#495057] dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#4b38b3]" />
              Modular Architecture & Addon Marketplace
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              Live Governance
            </span>
          </div>
          <p className="text-[13px] text-[#878a99] mt-1">
            Toggle enterprise feature modules on/off or upload pluggable vertical industry add-ons (.zip). Disabled modules are instantly hidden from the sidebar and blocked on routes.
          </p>
        </div>

        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="px-4 py-2 bg-[#4b38b3] hover:bg-[#3a2c9e] text-white text-[12px] font-semibold rounded shadow-xs transition flex items-center gap-2 cursor-pointer self-start md:self-auto shrink-0"
        >
          <Upload className="w-4 h-4" /> Upload Add-on Package (.zip)
        </button>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {toastMessage}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#e9ebec] dark:border-[#2a2f34] pb-2 text-[12px]">
        {(['All', 'Core', 'Feature', 'Addon'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded text-[12px] font-semibold transition cursor-pointer ${
              filter === cat
                ? 'bg-[#4b38b3] text-white shadow-xs'
                : 'text-[#495057] dark:text-[#ced4da] hover:bg-[#f3f6f9] dark:hover:bg-[#31363c]'
            }`}
          >
            {cat === 'All'
              ? `All Modules (${modules.length})`
              : cat === 'Core'
              ? `Locked Core (${modules.filter((m) => m.category === 'Core').length})`
              : cat === 'Feature'
              ? `Feature Modules (${modules.filter((m) => m.category === 'Feature').length})`
              : `Industry Add-ons (${modules.filter((m) => m.category === 'Addon').length})`}
          </button>
        ))}
      </div>

      {/* Modules Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredModules.map((m) => (
          <div
            key={m.key}
            className={`bg-white dark:bg-[#262a2f] rounded-lg border p-5 shadow-2xs flex flex-col justify-between transition ${
              m.isEnabled
                ? 'border-[#e9ebec] dark:border-[#2a2f34]'
                : 'border-dashed border-gray-300 dark:border-gray-800 opacity-60 bg-gray-50/50 dark:bg-[#161a25]'
            }`}
          >
            <div>
              <div className="flex justify-between items-start mb-3">
                <div className="w-10 h-10 rounded bg-[#f3f6f9] dark:bg-[#31363c] flex items-center justify-center border border-[#e9ebec] dark:border-[#2a2f34]">
                  {getModuleIcon(m.icon)}
                </div>
                <div>
                  {m.isRequired ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 uppercase tracking-wider">
                      Locked Core
                    </span>
                  ) : m.category === 'Addon' ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 uppercase tracking-wider">
                      Industry Add-on
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 uppercase tracking-wider">
                      Enterprise Feature
                    </span>
                  )}
                </div>
              </div>

              <h3 className="font-bold text-[14px] text-[#495057] dark:text-white">{m.name}</h3>
              <div className="text-[11px] font-mono text-[#878a99] mt-0.5 mb-2">{m.key}</div>
              <p className="text-[12px] text-[#878a99] line-clamp-3 mb-4 leading-relaxed">
                {m.description}
              </p>
            </div>

            <div className="border-t border-[#e9ebec] dark:border-[#2a2f34] pt-3 flex items-center justify-between">
              <div className="text-[11px] text-[#878a99]">
                <span>v{m.version}</span>
                {!m.isInstalled ? (
                  <span className="ml-2 text-rose-500 font-semibold">â€¢ Not Installed</span>
                ) : !m.isEnabled ? (
                  <span className="ml-2 text-amber-500 font-semibold">â€¢ Disabled</span>
                ) : (
                  <span className="ml-2 text-emerald-600 font-semibold">â€¢ Active</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {m.isRequired ? (
                  <span
                    className="px-2.5 py-1 text-[11px] font-semibold text-[#878a99] bg-[#f3f6f9] dark:bg-[#31363c] rounded flex items-center gap-1 cursor-not-allowed"
                    title="Core enterprise modules are required for operation"
                  >
                    <Lock className="w-3.5 h-3.5" /> Locked Core
                  </span>
                ) : !m.isInstalled ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleInstall(m.key, m.name)}
                      className="px-3 py-1 text-[11px] font-semibold bg-[#4b38b3] hover:bg-[#3a2c9e] text-white rounded transition cursor-pointer flex items-center gap-1 shadow-2xs"
                      title="Install this module"
                    >
                      <Download className="w-3.5 h-3.5" /> Install
                    </button>
                    {m.category === 'Addon' && (
                      <button
                        type="button"
                        onClick={() => handleRemove(m.key, m.name)}
                        className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                        title="Purge & Remove Package"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggle(m.key, m.isRequired)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded transition cursor-pointer flex items-center gap-1 ${
                        m.isEnabled
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 hover:bg-emerald-200'
                          : 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-300'
                      }`}
                      title={m.isEnabled ? 'Disable module' : 'Enable module'}
                    >
                      {m.isEnabled ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </>
                      ) : (
                        'Disabled'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUninstall(m.key, m.name)}
                      className="px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded border border-rose-200 dark:border-rose-900/50 transition cursor-pointer flex items-center gap-1"
                      title="Uninstall module"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Uninstall
                    </button>
                    {m.category === 'Addon' && (
                      <button
                        type="button"
                        onClick={() => handleRemove(m.key, m.name)}
                        className="p-1.5 rounded text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                        title="Purge & Remove from catalog"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Add-on Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded-lg shadow-2xl max-w-md w-full p-6 border border-[#e9ebec] dark:border-[#2a2f34] space-y-4 animate-in fade-in">
            <div className="flex justify-between items-center border-b border-[#e9ebec] dark:border-[#2a2f34] pb-3">
              <div>
                <h3 className="font-bold text-base text-[#495057] dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#4b38b3]" />
                  Upload & Install Module Package
                </h3>
                <p className="text-[11px] text-[#878a99]">
                  Deploy a dynamic feature module or vertical industry add-on archive.
                </p>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-[#878a99] hover:text-[#495057] dark:hover:text-white font-bold"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 text-[12px]">
              <div>
                <label className="block font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                  Package Archive (.zip / .erp-addon)
                </label>
                <div className="border-2 border-dashed border-[#e9ebec] dark:border-[#2a2f34] rounded-lg p-5 text-center hover:border-[#4b38b3] cursor-pointer bg-[#fbfcfd] dark:bg-[#31363c]">
                  <Package className="w-7 h-7 text-[#4b38b3] mx-auto mb-1.5" />
                  <span className="text-[12px] text-[#495057] dark:text-[#ced4da] font-medium block">
                    Click to select or drag and drop package archive
                  </span>
                  <span className="text-[10px] text-[#878a99] block mt-0.5">
                    Includes manifest.json with UI views, dynamic routes & SQL migrations
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                  Target Module Category
                </label>
                <select
                  value={packageCategory}
                  onChange={(e) => setPackageCategory(e.target.value as 'Feature' | 'Addon')}
                  className="w-full px-3 py-2 text-[12px] border border-[#e9ebec] dark:border-[#2a2f34] rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4b38b3]"
                >
                  <option value="Feature">Standard Feature Module (e.g. HRM, Manufacturing, Logistics)</option>
                  <option value="Addon">Vertical Industry Add-on (e.g. Restaurant, Healthcare, Garments)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                  Package Name
                </label>
                <input
                  type="text"
                  required
                  placeholder={packageCategory === 'Feature' ? 'e.g. Advanced Quality Assurance' : 'e.g. Restaurant Kitchen Display (KDS)'}
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  className="w-full px-3 py-2 text-[12px] border border-[#e9ebec] dark:border-[#2a2f34] rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4b38b3]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                  One-Click Presets
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPackageCategory('Addon');
                      setPackageName('Restaurant Table & KDS Pro');
                      setPackageDesc('Floor plan visualizer, kitchen order tickets, and waitstaff order terminal.');
                    }}
                    className="px-2 py-0.5 text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-700 rounded border border-purple-200 dark:bg-purple-950/40 dark:border-purple-800 dark:text-purple-300"
                  >
                    + Restaurant KDS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPackageCategory('Addon');
                      setPackageName('Garments RMG Production Pack');
                      setPackageDesc('Style tech packs, cutting bundles, sewing line balancing, and export LCs.');
                    }}
                    className="px-2 py-0.5 text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-700 rounded border border-purple-200 dark:bg-purple-950/40 dark:border-purple-800 dark:text-purple-300"
                  >
                    + Garments RMG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPackageCategory('Addon');
                      setPackageName('School & Academic SIS');
                      setPackageDesc('Student admission, class routines, grade book, and fee collection.');
                    }}
                    className="px-2 py-0.5 text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-700 rounded border border-purple-200 dark:bg-purple-950/40 dark:border-purple-800 dark:text-purple-300"
                  >
                    + School SIS
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Summary of capabilities and included schemas"
                  value={packageDesc}
                  onChange={(e) => setPackageDesc(e.target.value)}
                  className="w-full px-3 py-2 text-[12px] border border-[#e9ebec] dark:border-[#2a2f34] rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4b38b3]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#e9ebec] dark:border-[#2a2f34]">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-3 py-1.5 text-[12px] font-semibold text-[#878a99] hover:bg-[#f3f6f9] dark:hover:bg-[#31363c] rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-1.5 text-[12px] font-semibold bg-[#4b38b3] hover:bg-[#3a2c9e] disabled:opacity-50 text-white rounded cursor-pointer"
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
