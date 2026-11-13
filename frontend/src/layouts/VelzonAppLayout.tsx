import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../app/store';
import { logOut } from '../store/authSlice';
import { useTheme } from '../context/ThemeContext';
import { SearchPalette } from '../components/common/SearchPalette';
import { LanguageToggle } from '../components/common/LanguageToggle';
import { ThemeCustomizerDrawer } from '../components/velzon/ThemeCustomizerDrawer';

interface SubmenuItem {
  path: string;
  label: string;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: {
    id: string;
    label: string;
    icon: string;
    path?: string;
    badge?: string;
    badgeClass?: string;
    subItems?: SubmenuItem[];
  }[];
}

const VELZON_NAV_GROUPS: NavGroup[] = [
  {
    title: 'MENU',
    items: [
      {
        id: 'dashboards',
        label: 'Dashboards',
        icon: '📊',
        path: '/dashboard',
        badge: 'Live',
        badgeClass: 'badge-soft-success',
        subItems: [
          { path: '/dashboard', label: 'Analytics' },
          { path: '/dashboard/finance', label: 'Finance' },
          { path: '/dashboard/sales', label: 'Sales & CRM' },
          { path: '/dashboard/company', label: 'Company Overview' },
          { path: '/dashboard/executive', label: 'Executive' },
        ],
      },
      {
        id: 'apps',
        label: 'Apps & Operations',
        icon: '💼',
        subItems: [
          { path: '/sales', label: 'Sales & Delivery' },
          { path: '/purchasing', label: 'Procurement (P2P)' },
          { path: '/products', label: 'Master Catalog & SKUs' },
          { path: '/operations', label: 'Fleet & Logistics (TMS)' },
          { path: '/pos', label: 'Retail Point of Sale' },
          { path: '/ecommerce', label: 'Omnichannel Store' },
          { path: '/manufacturing', label: 'Manufacturing & MRP' },
          { path: '/projects', label: 'Projects & Tasks' },
        ],
      },
      {
        id: 'finance-group',
        label: 'Finance & Accounts',
        icon: '💰',
        subItems: [
          { path: '/finance', label: 'General Ledger & COA' },
          { path: '/budget', label: 'Budget & Cost Control' },
          { path: '/fixedassets', label: 'Fixed Assets & Dep.' },
        ],
      },
      {
        id: 'hrm-group',
        label: 'HRM & People',
        icon: '👥',
        path: '/hrm',
        badge: 'HR',
        badgeClass: 'badge-soft-info',
        subItems: [
          { path: '/hrm', label: 'Employees & ATS' },
          { path: '/collaboration', label: 'Notice & Calendar' },
          { path: '/crm', label: 'CRM & Customer Leads' },
          { path: '/contracts', label: 'Commercial Contracts' },
        ],
      },
    ],
  },
  {
    title: 'PAGES & SYSTEM',
    items: [
      {
        id: 'catalog',
        label: 'Screen Catalog',
        icon: '🖥️',
        path: '/screens',
        badge: '1,250+',
        badgeClass: 'badge-soft-primary',
      },
      {
        id: 'roadmap-group',
        label: 'Roadmap & Standards',
        icon: '🗺️',
        subItems: [
          { path: '/roadmap', label: 'Phases Roadmap 0-7' },
          { path: '/common-system', label: 'Core System 36 Domains' },
          { path: '/tutorials', label: 'Tutorials & SOP Hub' },
        ],
      },
      {
        id: 'system-admin',
        label: 'System & Admin',
        icon: '⚙️',
        subItems: [
          { path: '/security/users', label: 'Users & IAM Roles' },
          { path: '/organization', label: 'Company Hierarchy' },
          { path: '/workflows', label: 'BPM & Approvals' },
          { path: '/governance', label: 'Risk & Compliance' },
          { path: '/modules', label: 'Modules Marketplace' },
          { path: '/saas', label: 'SaaS Super Admin' },
        ],
      },
      {
        id: 'authentication',
        label: 'Authentication',
        icon: '🔐',
        subItems: [
          { path: '/login', label: 'Sign In' },
          { path: '/forgot-password', label: 'Password Reset' },
          { path: '/2fa', label: 'Two-Step Verification' },
          { path: '/auth/verify-otp', label: 'OTP Code' },
        ],
      },
    ],
  },
];

export const VelzonAppLayout: React.FC = () => {
  const { theme, toggleThemeMode, toggleSidebarSize, setIsCustomizerOpen } = useTheme();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    dashboards: true,
    apps: false,
    'finance-group': false,
    'hrm-group': false,
  });

  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);

  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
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

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const toggleSubmenu = (id: string) => {
    setOpenSubmenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isCollapsed = theme.sidebarSize === 'compact';

  // Get Sidebar Background Class based on theme
  const getSidebarBgClass = () => {
    if (theme.sidebarColor === 'light') {
      return 'bg-white dark:bg-[#1a1f2c] text-[#495057] dark:text-[#ced4da] border-r border-[#e9ebec] dark:border-[#262d3d]';
    }
    if (theme.sidebarColor === 'gradient') {
      return 'bg-gradient-to-b from-[#405189] via-[#364574] to-[#212529] text-white border-r border-transparent';
    }
    // Default dark Velzon navy
    return 'bg-[#405189] dark:bg-[#1a1f2c] text-[#abb9e8] border-r border-[#364574] dark:border-[#262d3d]';
  };

  return (
    <div className={`min-h-screen flex flex-col bg-[#f3f6f9] dark:bg-[#141824] text-[#495057] dark:text-[#ced4da]`}>
      <SearchPalette
        onSelectScreen={(screen) => {
          navigate(`/screens/${screen.id}`);
        }}
      />

      <ThemeCustomizerDrawer />

      {/* Main Container Layout */}
      <div className="flex flex-1 min-h-screen">
        {/* LEFT SIDEBAR (Velzon Material Standard) */}
        <aside
          className={`${
            isCollapsed ? 'w-[70px]' : 'w-[250px]'
          } ${getSidebarBgClass()} shrink-0 transition-all duration-300 ease-in-out z-40 sticky top-0 h-screen flex flex-col justify-between hidden md:flex shadow-xs select-none`}
        >
          {/* Logo Header */}
          <div className="h-[70px] flex items-center justify-between px-5 border-b border-black/10 dark:border-white/5">
            <NavLink to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded bg-white/10 dark:bg-white/10 border border-white/20 flex items-center justify-center text-white font-extrabold text-sm shrink-0 shadow-xs">
                V
              </div>
              {!isCollapsed && (
                <div className="tracking-tight leading-none">
                  <span className="font-bold text-[17px] text-white tracking-wide">
                    VELZON
                  </span>
                  <span className="block text-[10px] text-emerald-400 font-semibold tracking-widest uppercase mt-0.5">
                    ENTERPRISE ERP
                  </span>
                </div>
              )}
            </NavLink>
          </div>

          {/* Navigation Links */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 text-[13px]">
            {VELZON_NAV_GROUPS.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/50 dark:text-white/40">
                    {group.title}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const hasSub = item.subItems && item.subItems.length > 0;
                    const isSubOpen = openSubmenus[item.id];
                    const isActive = item.path
                      ? location.pathname === item.path
                      : item.subItems?.some((sub) => location.pathname === sub.path);

                    return (
                      <div key={item.id}>
                        {hasSub ? (
                          <div>
                            <button
                              type="button"
                              onClick={() => toggleSubmenu(item.id)}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded text-[13px] font-medium transition cursor-pointer ${
                                isActive
                                  ? 'text-white bg-white/15 font-semibold'
                                  : 'text-white/80 hover:text-white hover:bg-white/10'
                              }`}
                              title={item.label}
                            >
                              <div className="flex items-center gap-2.5 overflow-hidden">
                                <span className="text-sm shrink-0">{item.icon}</span>
                                {!isCollapsed && (
                                  <span className="truncate">{item.label}</span>
                                )}
                              </div>
                              {!isCollapsed && (
                                <div className="flex items-center gap-1.5">
                                  {item.badge && (
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                        item.badgeClass || 'bg-white/20 text-white'
                                      }`}
                                    >
                                      {item.badge}
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] transition-transform duration-200 ${
                                      isSubOpen ? 'rotate-90' : ''
                                    }`}
                                  >
                                    ▶
                                  </span>
                                </div>
                              )}
                            </button>

                            {/* Submenu Items */}
                            {!isCollapsed && isSubOpen && item.subItems && (
                              <div className="pl-7 pr-1 py-1 space-y-0.5 border-l border-white/10 ml-4 mt-0.5 animate-in fade-in duration-150">
                                {item.subItems.map((sub) => {
                                  const isSubActive = location.pathname === sub.path;
                                  return (
                                    <NavLink
                                      key={sub.path}
                                      to={sub.path}
                                      className={`block px-2.5 py-1.5 rounded text-[12px] transition ${
                                        isSubActive
                                          ? 'text-white font-semibold bg-white/20'
                                          : 'text-white/70 hover:text-white hover:bg-white/10'
                                      }`}
                                    >
                                      {sub.label}
                                    </NavLink>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          <NavLink
                            to={item.path || '#'}
                            className={({ isActive }) =>
                              `w-full flex items-center justify-between px-3 py-2 rounded text-[13px] font-medium transition ${
                                isActive
                                  ? 'text-white bg-white/15 font-semibold shadow-xs'
                                  : 'text-white/80 hover:text-white hover:bg-white/10'
                              }`
                            }
                            title={item.label}
                          >
                            <div className="flex items-center gap-2.5 overflow-hidden">
                              <span className="text-sm shrink-0">{item.icon}</span>
                              {!isCollapsed && (
                                <span className="truncate">{item.label}</span>
                              )}
                            </div>
                            {!isCollapsed && item.badge && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                  item.badgeClass || 'bg-white/20 text-white'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </NavLink>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Sidebar Footer Card */}
          {!isCollapsed && (
            <div className="p-3 border-t border-black/10 dark:border-white/5 bg-black/10">
              <div className="p-2.5 rounded bg-white/10 border border-white/15 text-center">
                <span className="text-[11px] font-semibold text-white block">
                  Velzon Enterprise
                </span>
                <span className="text-[10px] text-white/70 block mt-0.5">
                  Material v2.5 • Neon DB
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Sidebar Off-canvas */}
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <div className="relative w-[250px] bg-[#405189] text-white flex flex-col justify-between z-10 shadow-2xl">
              <div className="h-[70px] flex items-center justify-between px-5 border-b border-white/10">
                <div className="font-bold text-lg text-white">VELZON ERP</div>
                <button
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="p-1.5 text-white/70 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-4 text-[13px]">
                {VELZON_NAV_GROUPS.map((group, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-white/50">
                      {group.title}
                    </div>
                    {group.items.map((item) => (
                      <div key={item.id}>
                        {item.subItems ? (
                          <div>
                            <div className="px-3 py-1.5 text-white/80 font-semibold text-[13px] flex items-center gap-2">
                              <span>{item.icon}</span>
                              <span>{item.label}</span>
                            </div>
                            <div className="pl-6 space-y-0.5 border-l border-white/10 ml-3">
                              {item.subItems.map((sub) => (
                                <NavLink
                                  key={sub.path}
                                  to={sub.path}
                                  onClick={() => setIsMobileSidebarOpen(false)}
                                  className="block px-2 py-1 text-white/70 hover:text-white text-[12px]"
                                >
                                  {sub.label}
                                </NavLink>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <NavLink
                            to={item.path || '#'}
                            onClick={() => setIsMobileSidebarOpen(false)}
                            className="flex items-center gap-2 px-3 py-1.5 text-white/80 hover:text-white"
                          >
                            <span>{item.icon}</span>
                            <span>{item.label}</span>
                          </NavLink>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* RIGHT COLUMN: TOPBAR + MAIN CONTENT + FOOTER */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* TOP NAVBAR (Height: 70px, Velzon Material Header) */}
          <header className="h-[70px] bg-white dark:bg-[#1a1f2c] border-b border-[#e9ebec] dark:border-[#262d3d] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
            {/* Left: Sidebar Toggle + Global Search */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setIsMobileSidebarOpen(true);
                  } else {
                    toggleSidebarSize();
                  }
                }}
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f6f9] dark:hover:bg-[#212738] transition cursor-pointer"
                title="Toggle Sidebar"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
                </svg>
              </button>

              {/* Global Search Bar */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
                    window.dispatchEvent(event);
                  }}
                  className="w-64 lg:w-80 h-9 bg-[#f3f6f9] dark:bg-[#212738] text-[13px] text-[#878a99] pl-9 pr-3 rounded border border-[#e9ebec] dark:border-[#262d3d] flex items-center justify-between cursor-pointer hover:border-[#405189] transition"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[#878a99]">🔍</span> Search anything...
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#1a1f2c] border border-[#e9ebec] dark:border-[#262d3d] text-[#878a99]">
                    Ctrl+K
                  </span>
                </button>
              </div>
            </div>

            {/* Right: Actions (Language, Theme, Fullscreen, Notifications, User) */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Language Selector */}
              <LanguageToggle />

              {/* Fullscreen Toggle */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f6f9] dark:hover:bg-[#212738] transition cursor-pointer hidden sm:flex"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? '⛶' : '🔲'}
              </button>

              {/* Dark / Light Mode Toggle */}
              <button
                type="button"
                onClick={toggleThemeMode}
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f6f9] dark:hover:bg-[#212738] transition cursor-pointer"
                title="Toggle Color Theme"
              >
                {theme.colorScheme === 'dark' ? '☀️' : '🌙'}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                  className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f6f9] dark:hover:bg-[#212738] transition cursor-pointer relative"
                  title="Notifications"
                >
                  <span>🔔</span>
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#f06548] animate-pulse"></span>
                </button>

                {isNotificationOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#1a1f2c] border border-[#e9ebec] dark:border-[#262d3d] rounded shadow-xl z-50 overflow-hidden animate-in fade-in duration-150">
                    <div className="p-3 bg-[#405189] text-white flex items-center justify-between">
                      <span className="font-semibold text-[13px]">Notifications</span>
                      <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold">
                        3 New
                      </span>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-[#e9ebec] dark:divide-[#262d3d] text-[12px]">
                      <div className="p-3 hover:bg-[#f3f6f9] dark:hover:bg-[#212738] cursor-pointer">
                        <p className="font-semibold text-[#495057] dark:text-[#ced4da]">
                          📦 Delivery Challan Issued
                        </p>
                        <p className="text-[11px] text-[#878a99] mt-0.5">
                          DC-2026-0089 dispatched to Meghna Logistics
                        </p>
                        <span className="text-[10px] text-emerald-500 font-medium">Just now</span>
                      </div>
                      <div className="p-3 hover:bg-[#f3f6f9] dark:hover:bg-[#212738] cursor-pointer">
                        <p className="font-semibold text-[#495057] dark:text-[#ced4da]">
                          💳 Salary Batch Approved
                        </p>
                        <p className="text-[11px] text-[#878a99] mt-0.5">
                          November payroll authorized for disbursement
                        </p>
                        <span className="text-[10px] text-[#878a99]">15 mins ago</span>
                      </div>
                      <div className="p-3 hover:bg-[#f3f6f9] dark:hover:bg-[#212738] cursor-pointer">
                        <p className="font-semibold text-[#495057] dark:text-[#ced4da]">
                          🛡️ New Role Permission Updated
                        </p>
                        <p className="text-[11px] text-[#878a99] mt-0.5">
                          FinanceManager assigned full GL audit grant
                        </p>
                        <span className="text-[10px] text-[#878a99]">1 hour ago</span>
                      </div>
                    </div>
                    <div className="p-2 border-t border-[#e9ebec] dark:border-[#262d3d] text-center bg-[#f3f6f9] dark:bg-[#212738]">
                      <button
                        onClick={() => setIsNotificationOpen(false)}
                        className="text-[11px] font-semibold text-[#405189] dark:text-[#8897c9] hover:underline"
                      >
                        View All Activity Logs →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Theme Customizer Gear Button */}
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(true)}
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f6f9] dark:hover:bg-[#212738] transition cursor-pointer"
                title="Theme Customizer"
              >
                <span className="animate-spin duration-1000">⚙️</span>
              </button>

              {/* User Profile Avatar Dropdown */}
              <div className="relative ml-1" ref={userRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded hover:bg-[#f3f6f9] dark:hover:bg-[#212738] transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[#405189] text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs ring-2 ring-[#405189]/20">
                    {user?.name?.[0] || 'A'}
                  </div>
                  <div className="text-left hidden lg:block leading-tight">
                    <span className="block text-[13px] font-semibold text-[#495057] dark:text-[#ced4da]">
                      {user?.name || 'Administrator'}
                    </span>
                    <span className="block text-[11px] text-[#878a99]">
                      Super Admin
                    </span>
                  </div>
                  <span className="text-[10px] text-[#878a99] hidden lg:block">▼</span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#1a1f2c] border border-[#e9ebec] dark:border-[#262d3d] rounded shadow-xl z-50 overflow-hidden py-1 text-[13px] animate-in fade-in duration-150">
                    <div className="px-4 py-2 border-b border-[#e9ebec] dark:border-[#262d3d]">
                      <p className="font-semibold text-[#495057] dark:text-[#ced4da] truncate">
                        {user?.email || 'admin@erp.com'}
                      </p>
                      <span className="text-[10px] text-emerald-500 font-bold uppercase">
                        Enterprise Active
                      </span>
                    </div>

                    <NavLink
                      to="/security/users"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-[#f3f6f9] dark:hover:bg-[#212738] text-[#495057] dark:text-[#ced4da]"
                    >
                      <span>👤</span> Profile & Security
                    </NavLink>
                    <NavLink
                      to="/organization"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-[#f3f6f9] dark:hover:bg-[#212738] text-[#495057] dark:text-[#ced4da]"
                    >
                      <span>🏢</span> Company Settings
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setIsCustomizerOpen(true);
                      }}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-[#f3f6f9] dark:hover:bg-[#212738] text-[#495057] dark:text-[#ced4da]"
                    >
                      <span>🎨</span> Customizer
                    </button>

                    <div className="border-t border-[#e9ebec] dark:border-[#262d3d] my-1" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-[#f06548] hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium"
                    >
                      <span>🚪</span> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* MAIN PAGE CONTENT WRAPPER */}
          <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
            <div className={theme.layoutWidth === 'boxed' ? 'max-w-7xl mx-auto' : 'w-full'}>
              <Outlet />
            </div>
          </main>

          {/* FOOTER (Velzon Standard) */}
          <footer className="h-14 bg-white dark:bg-[#1a1f2c] border-t border-[#e9ebec] dark:border-[#262d3d] px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between text-[12px] text-[#878a99] gap-2">
            <div>
              2026 © <span className="font-semibold text-[#405189] dark:text-[#8897c9]">Velzon</span>. Design & Develop by Themesbrand & Enterprise ERP Core.
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="font-medium text-[#495057] dark:text-[#ced4da]">v2.5.0</span>
              <a href="#/privacy" className="hover:underline">Privacy Policy</a>
              <a href="#/terms" className="hover:underline">Terms & Conditions</a>
              <a href="#/support" className="hover:underline">Support</a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
