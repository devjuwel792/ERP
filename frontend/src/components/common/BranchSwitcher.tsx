import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setCurrentBranch } from '../../store/authSlice';
import { useGetBranchesQuery, type BranchItem } from '../../features/organization/organizationApi';
import { 
  Building2, 
  MapPin, 
  Check, 
  ChevronDown, 
  Search, 
  Store, 
  Warehouse, 
  Layers, 
  Globe2,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

export function BranchSwitcher() {
  const dispatch = useAppDispatch();
  const currentBranchId = useAppSelector((state) => state.auth.currentBranchId);
  const { data: branches = [], isLoading } = useGetBranchesQuery();
  
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Find currently active branch
  const activeBranch = useMemo(() => {
    if (!currentBranchId || currentBranchId === 'all') return null;
    return branches.find((b) => b.id === currentBranchId) || null;
  }, [branches, currentBranchId]);

  // Is HQ mode (all branches or HQ selected)
  const isHQMode = !activeBranch || activeBranch.isHeadquarters;

  // Filtered branches
  const filteredBranches = useMemo(() => {
    return branches.filter((b) => 
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.city && b.city.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [branches, searchTerm]);

  const handleSelectBranch = (branchId: string | null) => {
    dispatch(setCurrentBranch(branchId || ''));
    setIsOpen(false);
  };

  // Helper for branch type icon & label
  const getBranchBadge = (type?: string, isHq?: boolean) => {
    if (isHq) {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700/50">
          <ShieldCheck className="w-2.5 h-2.5" /> HQ
        </span>
      );
    }
    switch (type) {
      case 'DepotWarehouse':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
            <Warehouse className="w-2.5 h-2.5" /> Warehouse
          </span>
        );
      case 'RegionalHub':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Globe2 className="w-2.5 h-2.5" /> Regional Hub
          </span>
        );
      case 'RetailShowroom':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            <Store className="w-2.5 h-2.5" /> Showroom
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <MapPin className="w-2.5 h-2.5" /> Branch
          </span>
        );
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* â”€â”€ TOPBAR TRIGGER BUTTON â”€â”€ */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer text-left ${
          isHQMode
            ? 'bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-950/40 dark:to-violet-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-200 hover:border-indigo-300 shadow-2xs'
            : 'bg-white dark:bg-[#31363c] border-slate-200 dark:border-[#2a2f34] text-slate-800 dark:text-slate-100 hover:border-blue-400 shadow-2xs'
        }`}
        title="Switch Branch or View HQ Consolidated"
      >
        <div
          className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
            isHQMode
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-blue-600 text-white shadow-xs'
          }`}
        >
          {isHQMode ? <Building2 className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
        </div>

        <div className="hidden md:flex flex-col text-left pr-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-tight line-clamp-1 max-w-[150px] lg:max-w-[200px]">
              {isHQMode ? 'Corporate HQ' : activeBranch?.name}
            </span>
            {isHQMode ? (
              <span className="text-[9px] font-black uppercase px-1 py-0.2 bg-indigo-600 text-white rounded">
                ALL HQ
              </span>
            ) : (
              <span className="text-[9px] font-mono font-semibold px-1 py-0.2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded">
                {activeBranch?.code}
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            {isHQMode ? 'Consolidated Multi-Branch View' : activeBranch?.city || 'Operating Branch'}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-indigo-600' : ''
          }`}
        />
      </button>

      {/* â”€â”€ DROPDOWN MENU â”€â”€ */}
      {isOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#262a2f] border border-slate-200 dark:border-[#2a2f34] rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-indigo-500/30 flex items-center justify-center text-indigo-300">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold tracking-wide">Enterprise Branch Context</h4>
                <p className="text-[10px] text-slate-300">Single Company â€¢ Multi-Branch Governance</p>
              </div>
            </div>
            <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded font-mono font-semibold text-indigo-200">
              {branches.length} Branches
            </span>
          </div>

          {/* Search Bar */}
          <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search branches by name, code or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                autoFocus
              />
            </div>
          </div>

          {/* HQ Consolidated Option (Always on Top) */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => handleSelectBranch(null)}
              className={`w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition cursor-pointer ${
                isHQMode
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Layers className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    ðŸ¢ Corporate HQ â€” All Branches View
                  </span>
                  {isHQMode && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  Full multi-branch visibility, aggregated stock, and central governance.
                </p>
              </div>
            </button>
          </div>

          {/* Operational Branches List */}
          <div className="max-h-60 overflow-y-auto p-2 space-y-1 divide-y-0">
            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Operating Branches & Warehouses ({filteredBranches.length})
            </div>

            {filteredBranches.map((b) => {
              const isSelected = activeBranch?.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectBranch(b.id)}
                  className={`w-full flex items-center justify-between gap-2.5 p-2 rounded-lg text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 text-blue-950 dark:text-blue-100'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/50 border border-transparent text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-600 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold tracking-tight truncate">
                          {b.name}
                        </span>
                        <span className="text-[9px] font-mono px-1 py-0.2 bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded">
                          {b.code}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>{b.city || 'Dhaka'}</span>
                        {b.managerName && (
                          <>
                            <span>â€¢</span>
                            <span className="truncate max-w-[120px]">{b.managerName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {getBranchBadge(b.branchType, b.isHeadquarters)}
                    {isSelected && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                  </div>
                </button>
              );
            })}

            {filteredBranches.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                No branches matching "{searchTerm}"
              </div>
            )}
          </div>

          {/* Footer: Manage Branches */}
          <div className="p-2.5 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-[11px] text-slate-500">HQ Central Control</span>
            <Link
              to="/organization/branches"
              onClick={() => setIsOpen(false)}
              className="text-indigo-600 dark:text-indigo-400 font-semibold text-[11px] hover:underline flex items-center gap-1"
            >
              Manage Branches <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

