import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../app/store';
import { logOut } from '../store/authSlice';
import { SearchPalette } from '../components/common/SearchPalette';
import { LanguageToggle } from '../components/common/LanguageToggle';

interface NavigationItem {
  path: string;
  label: string;
  icon: string;
  category: 'MAIN' | 'OPERATIONS' | 'CONTROL' | 'SYSTEM';
  badge?: string;
}

const NAV_ITEMS: NavigationItem[] = [
  // MAIN MENU
  { path: '/dashboard', label: 'Dashboard', icon: '📊', category: 'MAIN' },
  { path: '/screens', label: 'Screen Catalog', icon: '🖥️', category: 'MAIN', badge: '1,250+' },
  { path: '/roadmap', label: 'Phases Roadmap', icon: '🗺️', category: 'MAIN', badge: '0-7' },
  { path: '/common-system', label: 'Core System A-Z', icon: '⚡', category: 'MAIN', badge: '711' },

  // OPERATIONS
  { path: '/finance', label: 'Financial Accounting', icon: '📒', category: 'OPERATIONS' },
  { path: '/sales', label: 'Sales & Delivery', icon: '📈', category: 'OPERATIONS' },
  { path: '/purchasing', label: 'Procurement (P2P)', icon: '🚚', category: 'OPERATIONS' },
  { path: '/products', label: 'Master Catalog', icon: '📦', category: 'OPERATIONS' },
  { path: '/operations', label: 'Fleet & Logistics', icon: '🚛', category: 'OPERATIONS', badge: 'Live' },
  { path: '/pos', label: 'Retail Point of Sale', icon: '🛒', category: 'OPERATIONS' },
  { path: '/ecommerce', label: 'Omnichannel Store', icon: '🌐', category: 'OPERATIONS' },
  { path: '/manufacturing', label: 'Manufacturing & MRP', icon: '⚙️', category: 'OPERATIONS' },
  { path: '/projects', label: 'Project Milestones', icon: '📋', category: 'OPERATIONS' },

  // CONTROL & PEOPLE
  { path: '/budget', label: 'Budget & Cost Centers', icon: '📉', category: 'CONTROL' },
  { path: '/hrm', label: 'HRM & Payroll', icon: '👥', category: 'CONTROL' },
  { path: '/crm', label: 'CRM & Pipeline', icon: '🎯', category: 'CONTROL' },
  { path: '/contracts', label: 'Contracts & Legal', icon: '⚖️', category: 'CONTROL' },
  { path: '/fixedassets', label: 'Fixed Assets & Dep.', icon: '🏛️', category: 'CONTROL' },
  { path: '/workflows', label: 'BPM & Approvals', icon: '⚡', category: 'CONTROL' },
  { path: '/analytics', label: 'BI & AI Analytics', icon: '🧠', category: 'CONTROL' },
  { path: '/collaboration', label: 'Notice & Calendar', icon: '📅', category: 'CONTROL' },

  // SYSTEM & ADMIN
  { path: '/security/users', label: 'Users & IAM Roles', icon: '🛡️', category: 'SYSTEM' },
  { path: '/governance', label: 'Risk & Compliance', icon: '📋', category: 'SYSTEM' },
  { path: '/modules', label: 'Modules Marketplace', icon: '🧩', category: 'SYSTEM', badge: 'Upload' },
  { path: '/saas', label: 'SaaS Super Admin', icon: '👑', category: 'SYSTEM' },
  { path: '/organization', label: 'Company Hierarchy', icon: '🏢', category: 'SYSTEM' },
  { path: '/tutorials', label: 'Tutorials & SOP Hub', icon: '📚', category: 'SYSTEM', badge: 'Guide' },
];

export function HorizonAppLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    dispatch(logOut());
    navigate('/login');
  };

  // Filter navigation items by search
  const filteredNav = NAV_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const currentNavItem = NAV_ITEMS.find((n) => location.pathname.startsWith(n.path)) || NAV_ITEMS[0];

  return (
    <div className={`min-h-screen flex bg-[#f8fafc] text-slate-800 font-sans transition-colors duration-300 ${isDarkMode ? 'dark bg-slate-950 text-slate-100' : ''}`}>
      <SearchPalette
        onSelectScreen={(screen) => {
          navigate(`/screens/${screen.id}`);
        }}
      />

      {/* LEFT SIDEBAR (Horizon Style with Glass Backdrop & React Router NavLinks) */}
      <aside
        className={`print:hidden ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        } bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out z-30 shadow-xs sticky top-0 h-screen`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Logo Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <NavLink to="/dashboard" className="flex items-center gap-3 overflow-hidden group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-emerald-400 flex items-center justify-center text-white font-extrabold text-base shadow-sm shrink-0 group-hover:scale-105 transition">
                H
              </div>
              {!isSidebarCollapsed && (
                <div className="animate-in fade-in duration-200">
                  <h1 className="font-extrabold text-slate-900 dark:text-white text-base tracking-tight leading-none">
                    Horizon ERP
                  </h1>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    Enterprise Core
                  </span>
                </div>
              )}
            </NavLink>

            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Toggle Sidebar (Expand/Collapse)"
            >
              {isSidebarCollapsed ? '➡️' : '⬅️'}
            </button>
          </div>

          {/* Quick Search in Sidebar */}
          {!isSidebarCollapsed && (
            <div className="px-3 pt-3 pb-1">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search modules..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-800 dark:text-slate-200 pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-emerald-500 transition"
                />
                <span className="absolute left-2.5 top-2.5 text-xs text-slate-400">🔍</span>
              </div>
            </div>
          )}

          {/* Nav Links with Horizon Pills and Categories */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4 text-xs">
            {/* MAIN MENU */}
            <div>
              {!isSidebarCollapsed && (
                <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Main Menu
                </div>
              )}
              <div className="space-y-0.5">
                {filteredNav
                  .filter((item) => item.category === 'MAIN')
                  .map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-500/20'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`
                      }
                      title={item.label}
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <span className="text-sm shrink-0">{item.icon}</span>
                            {!isSidebarCollapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </div>
                          {!isSidebarCollapsed && item.badge && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                isActive
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
              </div>
            </div>

            {/* OPERATIONS MENU */}
            <div>
              {!isSidebarCollapsed && (
                <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Operations & Fleet
                </div>
              )}
              <div className="space-y-0.5">
                {filteredNav
                  .filter((item) => item.category === 'OPERATIONS')
                  .map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-500/20'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`
                      }
                      title={item.label}
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <span className="text-sm shrink-0">{item.icon}</span>
                            {!isSidebarCollapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </div>
                          {!isSidebarCollapsed && item.badge && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                isActive
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
              </div>
            </div>

            {/* CONTROL MENU */}
            <div>
              {!isSidebarCollapsed && (
                <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Management & People
                </div>
              )}
              <div className="space-y-0.5">
                {filteredNav
                  .filter((item) => item.category === 'CONTROL')
                  .map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-500/20'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`
                      }
                      title={item.label}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <span className="text-sm shrink-0">{item.icon}</span>
                        {!isSidebarCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </div>
                    </NavLink>
                  ))}
              </div>
            </div>

            {/* SYSTEM MENU */}
            <div>
              {!isSidebarCollapsed && (
                <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Platform & SaaS
                </div>
              )}
              <div className="space-y-0.5">
                {filteredNav
                  .filter((item) => item.category === 'SYSTEM')
                  .map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-500/20'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`
                      }
                      title={item.label}
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <span className="text-sm shrink-0">{item.icon}</span>
                            {!isSidebarCollapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </div>
                          {!isSidebarCollapsed && item.badge && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                isActive
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
              </div>
            </div>
          </div>

          {/* Bottom Card (Horizon Upgrade / Plan Card) */}
          {!isSidebarCollapsed && (
            <div className="p-3 border-t border-slate-100 dark:border-slate-800">
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-cyan-500/10 border border-emerald-500/20 relative overflow-hidden">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center text-sm">
                    💎
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                    PRO
                  </span>
                </div>
                <div className="font-bold text-xs text-slate-800 dark:text-slate-100">
                  Enterprise Tier
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  High-throughput operations
                </div>
                <NavLink
                  to="/modules"
                  className="mt-2.5 block w-full py-1.5 text-center text-xs font-bold rounded-lg bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 shadow-2xs hover:bg-emerald-50 transition"
                >
                  Manage Add-ons
                </NavLink>
              </div>

              {/* Dark mode toggle */}
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                <span className="flex items-center gap-1.5">
                  <span>🌙</span> Dark Mode
                </span>
                <button
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition ${
                    isDarkMode ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-md"></span>
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* RIGHT MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* TOPBAR (Horizon Header with Route Name, Date Picker, Notifications, and Quick Action) */}
        <header className="print:hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-20 border-b border-slate-200/80 dark:border-slate-800 px-6 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white capitalize">
                  {currentNavItem.label}
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Live Route: {location.pathname}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Last updated: Today, {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Quick Date Range Pill */}
            <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
              <span>📅</span>
              <span>Jan - Nov 2026</span>
              <span className="text-slate-400">▾</span>
            </div>

            {/* Notification Bell -> Navigates to /collaboration */}
            <NavLink
              to="/collaboration"
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center text-sm transition relative"
              title="Notifications"
            >
              <span>🔔</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-2 right-2 ring-2 ring-white dark:ring-slate-900"></span>
            </NavLink>

            {/* Command Palette Pill */}
            <div className="hidden md:flex text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 items-center gap-1.5">
              <span className="text-slate-400">Search:</span>
              <kbd className="font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px]">
                Ctrl + K
              </kbd>
            </div>

            <LanguageToggle />

            {/* Quick Action Button -> Navigates to /sales */}
            <button
              onClick={() => navigate('/sales')}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 transition flex items-center gap-1.5 active:scale-98"
            >
              <span>＋</span>
              <span>Quick Action</span>
            </button>

            {/* User Profile Menu with Logout */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 p-1.5 pl-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 transition cursor-pointer"
                title="User profile and settings"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="hidden sm:block text-left text-xs leading-none mr-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100 truncate max-w-[110px]">
                    {user?.name || 'Administrator'}
                  </div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {user?.roles?.[0] || 'SuperAdmin'}
                  </div>
                </div>
                <span className="text-[10px] text-slate-400">▾</span>
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                      {user?.name || 'Super Administrator'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {user?.email || 'admin@enterprise.erp'}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        {user?.roles?.join(', ') || 'SuperAdmin'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        Active
                      </span>
                    </div>
                  </div>

                  <div className="p-1 text-xs">
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        navigate('/organization');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left cursor-pointer"
                    >
                      <span>🏢</span>
                      <span>Tenant Organization</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        navigate('/screens');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left cursor-pointer"
                    >
                      <span>🖥️</span>
                      <span>Screen Catalog (1,250+)</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        navigate('/tutorials');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left cursor-pointer"
                    >
                      <span>📚</span>
                      <span>Help & SOP Guides</span>
                    </button>
                  </div>

                  <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800 px-1">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold transition text-left cursor-pointer"
                    >
                      <span>🚪</span>
                      <span>Sign Out / Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN BODY CONTENT VIA OUTLET */}
        <main className="p-6 flex-1 animate-in fade-in duration-200 print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default HorizonAppLayout;
