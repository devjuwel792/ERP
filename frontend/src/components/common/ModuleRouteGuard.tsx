import React from 'react';
import { NavLink } from 'react-router-dom';
import { useModules } from '../../context/ModuleContext';
import { AlertTriangle, ArrowLeft, Store, Shield } from 'lucide-react';

interface ModuleRouteGuardProps {
  moduleKey: string;
  children: React.ReactNode;
}

export const ModuleRouteGuard: React.FC<ModuleRouteGuardProps> = ({ moduleKey, children }) => {
  const { isModuleEnabled, modules } = useModules();

  const isEnabled = isModuleEnabled(moduleKey);

  if (!isEnabled) {
    const mod = modules.find((m) => m.key.toLowerCase() === moduleKey.toLowerCase());
    const moduleName = mod?.name || moduleKey;

    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#1a1f2c] border border-[#e9ebec] dark:border-[#262d3d] rounded-lg shadow-xl p-8 text-center animate-in fade-in duration-200">
          <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 flex items-center justify-center mx-auto mb-4 shadow-xs">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 uppercase tracking-wider">
            FEATURE DISABLED (403)
          </span>

          <h2 className="text-lg font-bold text-[#495057] dark:text-white mt-3">
            {moduleName} is Inactive
          </h2>

          <p className="text-[13px] text-[#878a99] mt-2 leading-relaxed">
            This functional ERP subsystem (<code className="font-mono text-[#405189] font-semibold">{moduleKey}</code>) has been temporarily disabled or uninstalled by your enterprise administrator.
          </p>

          <div className="mt-4 p-3 rounded bg-[#f3f6f9] dark:bg-[#212738] border border-[#e9ebec] dark:border-[#262d3d] text-left text-[11px] text-[#878a99] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#495057] dark:text-[#ced4da]">
              <Shield className="w-3.5 h-3.5 text-[#405189]" />
              Modular Governance Policy:
            </div>
            <p>Access to these screens and database endpoints is currently suspended. You can activate this feature at any time from the Modules Marketplace.</p>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-2.5 justify-center">
            <NavLink
              to="/modules"
              className="w-full sm:w-auto px-4 py-2 rounded bg-[#405189] hover:bg-[#364473] text-white text-[12px] font-semibold transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" /> Modules Marketplace
            </NavLink>
            <NavLink
              to="/dashboard"
              className="w-full sm:w-auto px-4 py-2 rounded bg-gray-100 dark:bg-[#212738] hover:bg-gray-200 dark:hover:bg-[#2a3248] text-[#495057] dark:text-[#ced4da] text-[12px] font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
            </NavLink>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
