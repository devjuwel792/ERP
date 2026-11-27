import React, { useState } from 'react';
import { useModules } from '../../context/ModuleContext';
import { useConfirm } from '../../context/ConfirmContext';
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
  Link2,
  ShieldAlert,
  Info,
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
  const { confirm } = useConfirm();
  const {
    modules,
    toggleModule: toggleContextModule,
    installModule,
    uninstallModule,
    removeModule,
    installAddon,
    getMissingDependencies,
    getDependentModules,
  } = useModules();
  const [filter, setFilter] = useState<'All' | 'Core' | 'Feature' | 'Addon'>('All');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [packageName, setPackageName] = useState('');
  const [packageCategory, setPackageCategory] = useState<'Feature' | 'Addon'>('Addon');
  const [packageDesc, setPackageDesc] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dependency governance dialog state
  const [depWarningModal, setDepWarningModal] = useState<{
    isOpen: boolean;
    type: 'missing-deps' | 'dependent-active';
    moduleKey: string;
    moduleName: string;
    dependencies?: string[];
    dependents?: { key: string; name: string }[];
  } | null>(null);

  const [toggleModuleApi] = useToggleModuleMutation();
  const [uploadBundleApi, { isLoading: isUploading }] = useUploadModuleBundleMutation();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const executeToggle = async (moduleKey: string, nextState: boolean) => {
    // Toggle in React context & localStorage immediately
    toggleContextModule(moduleKey);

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

  const handleToggle = async (moduleKey: string, isRequired: boolean) => {
    if (isRequired) return;

    const mod = modules.find((m) => m.key.toLowerCase() === moduleKey.toLowerCase());
    if (!mod) return;
    const nextState = !mod.isEnabled;

    if (nextState) {
      // User is attempting to ENABLE: check missing dependencies
      const missing = getMissingDependencies(moduleKey);
      if (missing.length > 0) {
        setDepWarningModal({
          isOpen: true,
          type: 'missing-deps',
          moduleKey,
          moduleName: mod.name,
          dependencies: missing,
        });
        return;
      }
    } else {
      // User is attempting to DISABLE: check active dependent modules
      const dependents = getDependentModules(moduleKey);
      if (dependents.length > 0) {
        setDepWarningModal({
          isOpen: true,
          type: 'dependent-active',
          moduleKey,
          moduleName: mod.name,
          dependents: dependents.map((d) => ({ key: d.key, name: d.name })),
        });
        return;
      }
    }

    await executeToggle(moduleKey, nextState);
  };

  const handleEnableWithDependencies = async (targetKey: string, missingDeps: string[]) => {
    // Enable each missing dependency first
    for (const depKey of missingDeps) {
      toggleContextModule(depKey);
      try {
        await toggleModuleApi({ moduleKey: depKey, isEnabled: true }).unwrap();
      } catch {
        // Offline fallback
      }
    }

    // Then enable target module
    toggleContextModule(targetKey);
    try {
      await toggleModuleApi({ moduleKey: targetKey, isEnabled: true }).unwrap();
    } catch {
      // Offline fallback
    }

    setDepWarningModal(null);
    showToast(`Enabled '${targetKey}' along with required dependencies: ${missingDeps.join(', ')}.`);
  };

  const handleInstall = (moduleKey: string, name: string) => {
    installModule(moduleKey);
    showToast(`Module '${name}' (${moduleKey}) installed and enabled.`);
  };

  const handleUninstall = async (moduleKey: string, name: string) => {
    const confirmed = await confirm({
      title: 'Uninstall Module?',
      message: `Are you sure you want to uninstall '${name}'? Its features will be disabled but it can be re-installed at any time.`,
      type: 'warning',
      confirmText: 'Yes, Uninstall',
      cancelText: 'Keep Installed',
      identifier: moduleKey,
    });
    if (confirmed) {
      uninstallModule(moduleKey);
      showToast(`Module '${name}' uninstalled. It can be re-installed at any time.`);
    }
  };

  const handleRemove = async (moduleKey: string, name: string) => {
    const confirmed = await confirm({
      title: 'Purge Module from Catalog?',
      message: `Are you sure you want to purge and remove '${name}' (${moduleKey}) from catalog? This action is permanent.`,
      type: 'danger',
      confirmText: 'Yes, Purge Module',
      cancelText: 'Cancel',
      identifier: moduleKey,
    });
    if (confirmed) {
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
        return <Puzzle className="w-5 h-5 text-[#4eb529]" />;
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
              <Layers className="w-5 h-5 text-[#4eb529]" />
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
          className="px-4 py-2 bg-[#4eb529] hover:bg-[#3d9221] text-white text-[12px] font-semibold rounded shadow-xs transition flex items-center gap-2 cursor-pointer self-start md:self-auto shrink-0"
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
                ? 'bg-[#4eb529] text-white shadow-xs'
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
        {filteredModules.map((m) => {
          const missingDeps = getMissingDependencies(m.key);
          return (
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
                <p className="text-[12px] text-[#878a99] line-clamp-3 mb-3 leading-relaxed">
                  {m.description}
                </p>

                {/* Dependencies Badge List */}
                {m.dependencies && m.dependencies.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[#f3f6f9] dark:border-[#2a2f34]/60">
                    <div className="text-[11px] font-semibold text-[#878a99] mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Link2 className="w-3 h-3 text-[#4eb529]" />
                        Requires:
                      </span>
                      {missingDeps.length > 0 ? (
                        <span className="text-[9px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-800">
                          {missingDeps.length} Missing
                        </span>
                      ) : (
                        <span className="text-[9px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                          All Satisfied
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {m.dependencies.map((depKey) => {
                        const depMod = modules.find((x) => x.key.toLowerCase() === depKey.toLowerCase());
                        const isDepActive = depMod?.isInstalled && depMod?.isEnabled;
                        return (
                          <span
                            key={depKey}
                            className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded font-medium transition ${
                              isDepActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 font-semibold'
                            }`}
                            title={
                              isDepActive
                                ? `Active Dependency: ${depMod?.name || depKey}`
                                : `Inactive / Missing Dependency: ${depMod?.name || depKey}`
                            }
                          >
                            {isDepActive ? (
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            ) : (
                              <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />
                            )}
                            {depMod ? depMod.name.replace(/^(Feature\.|Core\.|Addon\.)/, '').split('&')[0].trim() : depKey}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Prominent Warning Callout if Dependencies Missing */}
                {missingDeps.length > 0 && (
                  <div className="mt-2.5 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded flex items-start gap-1.5 text-[11px] text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block text-[11px]">Dependency Warning:</span>
                      <span className="text-[10px] leading-tight block mt-0.5">
                        Requires{' '}
                        <span className="font-semibold underline">
                          {missingDeps.map((k) => modules.find((mod) => mod.key === k)?.name || k).join(', ')}
                        </span>{' '}
                        before activation.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-[#e9ebec] dark:border-[#2a2f34] pt-3 mt-3 flex items-center justify-between">
                <div className="text-[11px] text-[#878a99]">
                  <span>v{m.version}</span>
                  {!m.isInstalled ? (
                    <span className="ml-2 text-rose-500 font-semibold">• Not Installed</span>
                  ) : !m.isEnabled ? (
                    <span className="ml-2 text-amber-500 font-semibold">• Disabled</span>
                  ) : (
                    <span className="ml-2 text-emerald-600 font-semibold">• Active</span>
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
                        className="px-3 py-1 text-[11px] font-semibold bg-[#4eb529] hover:bg-[#3d9221] text-white rounded transition cursor-pointer flex items-center gap-1 shadow-2xs"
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
                            : missingDeps.length > 0
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 hover:bg-amber-200'
                            : 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-300'
                        }`}
                        title={m.isEnabled ? 'Disable module' : missingDeps.length > 0 ? 'Dependencies missing - click to review' : 'Enable module'}
                      >
                        {m.isEnabled ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Active
                          </>
                        ) : missingDeps.length > 0 ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Disabled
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
          );
        })}
      </div>

      {/* Upload Add-on Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded-lg shadow-2xl max-w-md w-full p-6 border border-[#e9ebec] dark:border-[#2a2f34] space-y-4 animate-in fade-in">
            <div className="flex justify-between items-center border-b border-[#e9ebec] dark:border-[#2a2f34] pb-3">
              <div>
                <h3 className="font-bold text-base text-[#495057] dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#4eb529]" />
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
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 text-[12px]">
              <div>
                <label className="block font-semibold text-[#495057] dark:text-[#ced4da] mb-1">
                  Package Archive (.zip / .erp-addon)
                </label>
                <div className="border-2 border-dashed border-[#e9ebec] dark:border-[#2a2f34] rounded-lg p-5 text-center hover:border-[#4eb529] cursor-pointer bg-[#fbfcfd] dark:bg-[#31363c]">
                  <Package className="w-7 h-7 text-[#4eb529] mx-auto mb-1.5" />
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
                  className="w-full px-3 py-2 text-[12px] border border-[#e9ebec] dark:border-[#2a2f34] rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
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
                  className="w-full px-3 py-2 text-[12px] border border-[#e9ebec] dark:border-[#2a2f34] rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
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
                  className="w-full px-3 py-2 text-[12px] border border-[#e9ebec] dark:border-[#2a2f34] rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[#495057] dark:text-white focus:outline-none focus:border-[#4eb529]"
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
                  className="px-4 py-1.5 text-[12px] font-semibold bg-[#4eb529] hover:bg-[#3d9221] disabled:opacity-50 text-white rounded cursor-pointer"
                >
                  {isUploading ? 'Installing...' : 'Install Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dependency Governance Warning & Confirmation Modal */}
      {depWarningModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#262a2f] rounded-lg shadow-2xl max-w-lg w-full p-6 border border-[#e9ebec] dark:border-[#2a2f34] space-y-4 animate-in fade-in">
            {depWarningModal.type === 'missing-deps' ? (
              <>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 shrink-0">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#495057] dark:text-white">
                      Activation Blocked: Missing Dependencies
                    </h3>
                    <p className="text-[12px] text-[#878a99] mt-0.5">
                      The module <span className="font-bold text-[#495057] dark:text-white">'{depWarningModal.moduleName}'</span> ({depWarningModal.moduleKey}) requires the following modules to be enabled first:
                    </p>
                  </div>
                </div>

                <div className="bg-[#f8f9fa] dark:bg-[#1a1d21] border border-[#e9ebec] dark:border-[#2a2f34] rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold text-[#878a99] uppercase tracking-wider">
                    Required Missing Modules ({depWarningModal.dependencies?.length || 0}):
                  </div>
                  <ul className="space-y-1.5 text-[12px]">
                    {depWarningModal.dependencies?.map((depKey) => {
                      const depMod = modules.find((m) => m.key.toLowerCase() === depKey.toLowerCase());
                      return (
                        <li key={depKey} className="flex items-center justify-between p-2 rounded bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34]">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-rose-500" />
                            <div>
                              <span className="font-semibold text-[#495057] dark:text-white block">
                                {depMod?.name || depKey}
                              </span>
                              <span className="text-[10px] font-mono text-[#878a99]">{depKey}</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            Disabled / Missing
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <p className="text-[11px] text-[#878a99] leading-relaxed">
                  You can enable all prerequisite dependencies automatically right now, or close this dialog and enable them manually from the marketplace.
                </p>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#e9ebec] dark:border-[#2a2f34]">
                  <button
                    type="button"
                    onClick={() => setDepWarningModal(null)}
                    className="px-3.5 py-1.5 text-[12px] font-semibold text-[#878a99] hover:bg-[#f3f6f9] dark:hover:bg-[#31363c] rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleEnableWithDependencies(
                        depWarningModal.moduleKey,
                        depWarningModal.dependencies || []
                      )
                    }
                    className="px-4 py-1.5 text-[12px] font-semibold bg-[#4eb529] hover:bg-[#3d9221] text-white rounded cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Enable Dependencies & Activate
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 shrink-0">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#495057] dark:text-white">
                      Dependency Warning: Active Dependent Modules
                    </h3>
                    <p className="text-[12px] text-[#878a99] mt-0.5">
                      Disabling <span className="font-bold text-[#495057] dark:text-white">'{depWarningModal.moduleName}'</span> ({depWarningModal.moduleKey}) may cause runtime errors or broken workflows because the following active modules rely on it:
                    </p>
                  </div>
                </div>

                <div className="bg-[#f8f9fa] dark:bg-[#1a1d21] border border-[#e9ebec] dark:border-[#2a2f34] rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold text-[#878a99] uppercase tracking-wider">
                    Affected Active Modules ({depWarningModal.dependents?.length || 0}):
                  </div>
                  <ul className="space-y-1.5 text-[12px]">
                    {depWarningModal.dependents?.map((dep) => (
                      <li key={dep.key} className="flex items-center justify-between p-2 rounded bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34]">
                        <div className="flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-amber-500" />
                          <div>
                            <span className="font-semibold text-[#495057] dark:text-white block">
                              {dep.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#878a99]">{dep.key}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          Active Dependent
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-[11px] text-[#878a99] leading-relaxed">
                  Are you sure you want to proceed with disabling this core prerequisite?
                </p>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#e9ebec] dark:border-[#2a2f34]">
                  <button
                    type="button"
                    onClick={() => setDepWarningModal(null)}
                    className="px-3.5 py-1.5 text-[12px] font-semibold bg-gray-100 dark:bg-gray-800 text-[#495057] dark:text-white hover:bg-gray-200 rounded cursor-pointer"
                  >
                    Keep Active (Cancel)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const key = depWarningModal.moduleKey;
                      setDepWarningModal(null);
                      await executeToggle(key, false);
                    }}
                    className="px-4 py-1.5 text-[12px] font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <XCircle className="w-4 h-4" /> Force Disable Anyway
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
