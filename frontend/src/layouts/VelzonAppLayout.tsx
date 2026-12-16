import React, { useState, useRef, useEffect, useMemo } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../app/store';
import { logOut } from '../store/authSlice';
import { useTheme } from '../context/ThemeContext';
import type { BrandColor } from '../context/ThemeContext';
import { useModules } from '../context/ModuleContext';
import { SearchPalette } from '../components/common/SearchPalette';
import { LanguageToggle } from '../components/common/LanguageToggle';
import { BranchSwitcher } from '../components/common/BranchSwitcher';
import { ThemeCustomizerDrawer } from '../components/velzon/ThemeCustomizerDrawer';
import {
  LayoutDashboard,
  DollarSign,
  ShoppingCart,
  ClipboardList,
  Boxes,
  Factory,
  FolderKanban,
  Truck,
  Store,
  Users,
  Headphones,
  Settings,
  Monitor,
  Shield,
  Search,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Bell,
  User,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  Building2,
  Paintbrush,
  Package,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  FileSpreadsheet,
  Layers,
  Trash2,
  ShieldAlert,
  CheckSquare,
} from 'lucide-react';

interface SubmenuItem {
  path: string;
  label: string;
  badge?: string;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path?: string;
  badge?: string;
  badgeClass?: string;
  moduleKey?: string;
  subItems?: SubmenuItem[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const VELZON_NAV_GROUPS: NavGroup[] = [
  {
    title: 'MENU',
    items: [
      {
        id: 'dashboards',
        label: 'Dashboards',
        icon: LayoutDashboard,
        badge: 'Live',
        badgeClass: 'badge-soft-success',
        subItems: [
          { path: '/dashboard', label: 'Analytics Overview' },
          { path: '/dashboard/executive', label: 'Executive Cockpit' },
          { path: '/dashboard/finance', label: 'Finance Dashboard' },
          { path: '/dashboard/sales', label: 'Sales & CRM Dashboard' },
          { path: '/dashboard/company', label: 'Company Overview' },
        ],
      },
      {
        id: 'organization-management-module',
        label: 'Company Management',
        icon: Building2,
        badge: 'Core',
        badgeClass: 'badge-soft-primary',
        moduleKey: 'Core.Organization',
        subItems: [
          { path: '/organization/company', label: 'Company Profile & Settings' },
          { path: '/organization/branches', label: 'Branches' },
          { path: '/organization/warehouses', label: 'Warehouses' },
          { path: '/organization/users', label: 'Users' },
          { path: '/organization/roles', label: 'Roles Management' },
          { path: '/security/permissions-matrix', label: 'Permissions Matrix' },
          { path: '/organization/counters', label: 'POS Cash Counters' },
        ],
      },
      {
        id: 'product-management-module',
        label: 'Product Management',
        icon: Package,
        badge: 'Catalog',
        badgeClass: 'badge-soft-success',
        moduleKey: 'Feature.ProductManagement',
        subItems: [
          { path: '/product-management/catalog', label: 'Product Catalog & Master' },
          { path: '/product-management/branch-pricing', label: 'Branch Pricing & Availability' },
          { path: '/product-management/brands', label: 'Brands' },
          { path: '/product-management/categories', label: 'Categories' },
          { path: '/product-management/attributes', label: 'Attributes & Variations' },
          { path: '/product-management/units', label: 'Units of Measure' },
          { path: '/product-management/bundles', label: 'Product Bundles & Kits' },
          { path: '/product-management/workflow-guide', label: 'Workflow Guide (Canvas)' },
        ],
      },
      {
        id: 'inventory-transfer-module',
        label: 'Inventory Transfer',
        icon: Boxes,
        badge: 'WMS',
        badgeClass: 'badge-soft-warning',
        moduleKey: 'Feature.Inventory',
        subItems: [
          { path: '/transfer-request', label: 'Transfer Request' },
          { path: '/transfers', label: 'Transfer Management (OUT/IN)' },
          { path: '/inventory/stock', label: 'Stock Balances' },
          { path: '/wastes', label: 'Waste Management' },
        ],
      },
      {
        id: 'finance-module',
        label: 'Finance & Accounts',
        icon: DollarSign,
        badge: 'GL',
        badgeClass: 'badge-soft-success',
        moduleKey: 'Core.Finance',
        subItems: [
          { path: '/finance', label: 'Financial Statements' },
          { path: '/finance/coa', label: 'Chart of Accounts (COA)' },
          { path: '/finance/journals', label: 'Journal Vouchers (JV)' },
          { path: '/finance/ap/bills', label: 'AP Vendor Bills' },
          { path: '/budget', label: 'Budget & Cost Centers' },
          { path: '/fixedassets', label: 'Fixed Assets & Dep.' },
        ],
      },
      {
        id: 'sales-module',
        label: 'Sales & Distribution',
        icon: ShoppingCart,
        badge: 'Orders',
        badgeClass: 'badge-soft-primary',
        moduleKey: 'Feature.Sales',
        subItems: [
          { path: '/customers', label: 'Customer Directory' },
          { path: '/quotations', label: 'Quotations & Bids' },
          { path: '/sales', label: 'Sales Orders' },
          { path: '/sales/delivery-schedule', label: 'Delivery Schedule' },
          { path: '/delivery-challans', label: 'Delivery Challans' },
          { path: '/sales/collections', label: 'Sales Collections' },
          { path: '/sales/field-collections', label: 'Field Collections' },
          { path: '/sales/returns', label: 'Sales Returns & Exchanges' },
          { path: '/sales/warranties', label: 'Warranties & RMA Claims' },
          { path: '/sales/targets', label: 'Sales Targets & Commission' },
          { path: '/sales/workflow-guide', label: 'Workflow Guide (Canvas)' },
        ],
      },
      {
        id: 'procurement-module',
        label: 'Purchase & Procurement',
        icon: ClipboardList,
        badge: 'P2P',
        badgeClass: 'badge-soft-info',
        moduleKey: 'Feature.Procurement',
        subItems: [
          { path: '/purchasing/dashboard', label: 'Procurement Dashboard' },
          { path: '/purchase-requisitions', label: 'Purchase Requisitions (PR)' },
          { path: '/rfqs', label: 'RFQs & Tenders' },
          { path: '/purchasing/quotations', label: 'Supplier Quotations' },
          { path: '/purchasing/comparative-statements', label: 'Comparative Statement (CS)' },
          { path: '/purchasing/orders', label: 'Purchase Orders (PO)' },
          { path: '/purchasing/grn', label: 'Goods Receiving (GRN)' },
          { path: '/purchasing/purchases', label: 'Purchase Bills & Invoices' },
          { path: '/purchasing/payments', label: 'Purchase Payments' },
          { path: '/purchasing/returns', label: 'Purchase Returns' },
          { path: '/purchasing/imports', label: 'Import & LC Management' },
          { path: '/suppliers', label: 'Suppliers & Vendors' },
          { path: '/purchasing/reports', label: 'Purchase Reports' },
          { path: '/purchasing/workflow-guide', label: 'Workflow Guide (Canvas)' },
        ],
      },
      {
        id: 'courier-module',
        label: 'Courier & Logistics',
        icon: Truck,
        badge: 'API',
        badgeClass: 'badge-soft-success',
        subItems: [
          { path: '/courier', label: 'Courier Dashboard' },
          { path: '/courier/shipments', label: 'All Shipments' },
          { path: '/courier/shipments/create', label: 'Book New Shipment' },
          { path: '/courier/accounts', label: 'Pathao & Steadfast Accounts' },
          { path: '/courier/cod', label: 'COD & Settlements' },
          { path: '/courier/returns', label: 'Courier Returns (RMA)' },
        ],
      },
      {
        id: 'approval-module',
        label: 'Central Approval',
        icon: CheckSquare,
        badge: 'Hub',
        badgeClass: 'badge-soft-danger',
        subItems: [
          { path: '/approvals', label: 'Approval Hub' },
          { path: '/approvals/purchase-requisitions', label: 'Purchase Requisition Approval' },
          { path: '/approvals/center', label: 'Universal Approval Queue' },
          { path: '/purchasing/approval-workflows', label: 'Approval Workflow Rules' },
        ],
      },
      {
        id: 'inventory-module',
        label: 'Inventory & WMS',
        icon: Boxes,
        badge: 'Stock',
        badgeClass: 'badge-soft-warning',
        moduleKey: 'Feature.Inventory',
        subItems: [
          { path: '/stock', label: 'Stock Valuation & Batches' },
          { path: '/organization/warehouses', label: 'Warehouses' },
          { path: '/organization/bins', label: 'Bin / Storage Locations' },
          { path: '/inventory/adjustments', label: 'Stock Adjustments' },
          { path: '/inventory/wastes', label: 'Waste & Scrap Loss' },
        ],
      },
      {
        id: 'manufacturing-module',
        label: 'Manufacturing & MRP',
        icon: Factory,
        moduleKey: 'Feature.Manufacturing',
        subItems: [
          { path: '/manufacturing', label: 'Work Orders' },
          { path: '/bom', label: 'Bill of Materials (BOM)' },
          { path: '/quality', label: 'Quality Control (QMS)' },
        ],
      },
      {
        id: 'projects-module',
        label: 'Projects & Tasks',
        icon: FolderKanban,
        moduleKey: 'Feature.Projects',
        subItems: [
          { path: '/projects', label: 'Projects Overview' },
          { path: '/projects/milestones', label: 'Milestones Tracking' },
          { path: '/timesheets', label: 'Timesheets Approval' },
        ],
      },
      {
        id: 'logistics-module',
        label: 'Logistics & Fleet (TMS)',
        icon: Truck,
        moduleKey: 'Feature.Logistics',
        subItems: [
          { path: '/operations', label: 'Fleet & Tracking' },
          { path: '/delivery-challans', label: 'Dispatch Challans' },
        ],
      },
      {
        id: 'pos-module',
        label: 'Retail, POS & E-Com',
        icon: Store,
        moduleKey: 'Feature.POS',
        subItems: [
          { path: '/pos', label: 'Cashier Terminal (POS)' },
          { path: '/organization/counters', label: 'Billing Counters (HQ & Branch)' },
          { path: '/pos/shifts', label: 'Shifts & Z-Reports' },
          { path: '/ecommerce', label: 'Omnichannel Storefront' },
          { path: '/ecommerce/sales', label: 'E-Com Sales & POS' },
          { path: '/ecommerce/sales-carts', label: 'Sales Carts' },
          { path: '/ecommerce/orders', label: 'E-Com Orders' },
          { path: '/ecommerce/sale-returns', label: 'E-Com Sale Returns' },
          { path: '/ecommerce/customers', label: 'E-Com Customers' },
          { path: '/ecommerce/warranty-claims', label: 'E-Com Warranty Claims' },
        ],
      },
      {
        id: 'hrm-module',
        label: 'HRM & People',
        icon: Users,
        badge: 'HR',
        badgeClass: 'badge-soft-info',
        moduleKey: 'Feature.HRM',
        subItems: [
          { path: '/hrm', label: 'Employees & Staff' },
          { path: '/attendance', label: 'Attendance & Roster' },
          { path: '/leaves', label: 'Leave Applications' },
          { path: '/collaboration', label: 'Notice & Calendar' },
        ],
      },
      {
        id: 'crm-module',
        label: 'CRM & Helpdesk',
        icon: Headphones,
        moduleKey: 'Feature.CRM',
        subItems: [
          { path: '/crm', label: 'CRM Pipeline & Leads' },
          { path: '/support', label: 'Support Tickets' },
          { path: '/contracts', label: 'Commercial Contracts' },
        ],
      },
    ],
  },
  {
    title: 'SYSTEM & ARCHITECTURE',
    items: [
      {
        id: 'system-module',
        label: 'System & Admin',
        icon: Settings,
        subItems: [
          { path: '/profile', label: 'My Account Settings' },
          { path: '/profile/sessions', label: 'Active User Sessions' },
          { path: '/workflows', label: 'BPM & Approvals' },
          { path: '/governance', label: 'Risk & Compliance' },
          { path: '/modules', label: 'Modules Marketplace' },
          { path: '/saas', label: 'SaaS Administration' },
        ],
      },
      {
        id: 'architecture-module',
        label: 'Documentation & Architecture',
        icon: Monitor,
        badge: '1,250+',
        badgeClass: 'badge-soft-primary',
        subItems: [
          { path: '/screens', label: 'Master Screen Catalog' },
          { path: '/roadmap', label: 'Phases 0-7 Roadmap' },
          { path: '/common-system', label: '36 Domain Specifications' },
          { path: '/tutorials', label: 'Tutorials & SOP Hub' },
        ],
      },
      {
        id: 'authentication',
        label: 'Authentication',
        icon: Shield,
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
  const { theme, activeBrandColor, toggleThemeMode, toggleSidebarSize, setIsCustomizerOpen } = useTheme();
  // Dynamic brand colors — driven by ThemeContext
  const p = activeBrandColor.primary;
  const rgb = activeBrandColor.primaryRgb;
  const { isModuleEnabled } = useModules();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    dashboards: true,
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

  // Filter out any disabled feature modules from sidebar (memoized to prevent render loops)
  const visibleNavGroups = useMemo(() => {
    return VELZON_NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!item.moduleKey) return true;
        return isModuleEnabled(item.moduleKey);
      }),
    })).filter((group) => group.items.length > 0);
  }, [isModuleEnabled]);

  // Auto-expand active submenus on route change without triggering infinite update loops
  useEffect(() => {
    setOpenSubmenus((prev) => {
      let changed = false;
      const next = { ...prev };
      visibleNavGroups.forEach((group) => {
        group.items.forEach((item) => {
          if (
            item.subItems?.some(
              (sub) =>
                location.pathname === sub.path ||
                (sub.path !== '/' && location.pathname.startsWith(sub.path + '/'))
            )
          ) {
            if (!next[item.id]) {
              next[item.id] = true;
              changed = true;
            }
          }
        });
      });
      return changed ? next : prev;
    });
  }, [location.pathname, visibleNavGroups]);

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

  // Get Sidebar Background Class based on theme — dark/gradient bg uses brand color via inline style
  const getSidebarBgClass = () => {
    if (theme.sidebarColor === 'light') {
      return 'bg-white dark:bg-[#1c1c36] text-[#495057] dark:text-[#ced4da] border-r border-[#e9ebec] dark:border-[#2a2f34]';
    }
    if (theme.sidebarColor === 'gradient') {
      return 'text-white border-r border-transparent'; // bg applied via inline style
    }
    return 'text-white border-r'; // bg applied via inline style
  };

  const getSidebarBgStyle = (): React.CSSProperties => {
    if (theme.sidebarColor === 'light') return {};
    if (theme.sidebarColor === 'gradient') {
      return { background: `linear-gradient(to bottom, ${p}, ${activeBrandColor.hover}, #212529)` };
    }
    return { backgroundColor: p, borderColor: activeBrandColor.hover };
  };

  const isLightSidebar = theme.sidebarColor === 'light';

  // Active / inactive menu item classes — text uses CSS var so it's dynamic
  const sidebarActiveCls = isLightSidebar ? 'font-semibold' : 'text-white bg-white/15 font-semibold';
  const sidebarActiveStyle: React.CSSProperties = isLightSidebar
    ? { color: p, backgroundColor: `rgba(${rgb}, 0.12)` } : {};
  const sidebarInactiveCls = isLightSidebar
    ? 'text-[#6d7080] hover:bg-[#f3f3f9]'
    : 'text-white/80 hover:text-white hover:bg-white/10';

  const sidebarSubActiveCls = isLightSidebar ? 'font-semibold' : 'text-white font-semibold bg-white/20';
  const sidebarSubActiveStyle: React.CSSProperties = isLightSidebar
    ? { color: p, backgroundColor: `rgba(${rgb}, 0.12)` } : {};
  const sidebarSubInactiveCls = isLightSidebar
    ? 'text-[#7c7f90] hover:bg-[#f3f3f9]'
    : 'text-white/70 hover:text-white hover:bg-white/10';
  const sidebarGroupTitleCls = isLightSidebar ? 'text-[#919da9]' : 'text-white/50 dark:text-white/40';
  const sidebarSubmenuBorderCls = isLightSidebar ? 'border-[#e9ebec]' : 'border-white/10';
  const sidebarLogoMarkCls = isLightSidebar
    ? 'border' : 'bg-white/10 dark:bg-white/10 border-white/20 text-white';
  const sidebarLogoMarkStyle: React.CSSProperties = isLightSidebar
    ? { backgroundColor: `rgba(${rgb}, 0.1)`, borderColor: `rgba(${rgb}, 0.2)`, color: p } : {};
  const sidebarLogoTextCls = isLightSidebar ? 'text-[#495057]' : 'text-white';
  const sidebarFooterCls = isLightSidebar
    ? 'bg-[#f3f3f9] border-[#e9ebec]'
    : 'bg-black/10 dark:bg-white/5';

  return (
    <div className={`min-h-screen flex flex-col bg-[#f2f2f7] dark:bg-[#1a1d21] text-[#495057] dark:text-[#ced4da]`}>
      <SearchPalette
        onSelectScreen={(screen) => {
          const clean = screen.route?.replace(/`/g, '').trim();
          if (clean && clean.startsWith('/') && !clean.includes(':')) {
            navigate(clean);
          } else {
            navigate(`/screens/${screen.id}`);
          }
        }}
      />

      <ThemeCustomizerDrawer />

      {/* Main Container Layout */}
      <div className="flex flex-1 min-h-screen print:block print:min-h-0">
        {/* LEFT SIDEBAR (Velzon Material Standard) */}
        <aside
          className={`print:hidden ${
            isCollapsed ? 'w-[70px]' : 'w-[250px]'
          } ${getSidebarBgClass()} shrink-0 transition-all duration-300 ease-in-out z-40 sticky top-0 h-screen flex flex-col justify-between hidden md:flex shadow-xs select-none`}
          style={getSidebarBgStyle()}
        >
          {/* Logo Header */}
          <div className={`h-[70px] flex items-center justify-between px-5 border-b ${isLightSidebar ? 'border-[#e9ebec]' : 'border-black/10 dark:border-white/5'}`}>
            <NavLink to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
              <div className={`w-8 h-8 rounded border flex items-center justify-center font-extrabold text-sm shrink-0 shadow-xs ${sidebarLogoMarkCls}`} style={sidebarLogoMarkStyle}>
                V
              </div>
              {!isCollapsed && (
                <div className="tracking-tight leading-none">
                  <span className={`font-bold text-[17px] tracking-wide ${sidebarLogoTextCls}`}>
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
            {visibleNavGroups.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-1">
                {!isCollapsed && group.title ? (
                  <div className={`px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider ${sidebarGroupTitleCls}`}>
                    {group.title}
                  </div>
                ) : null}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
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
                                  ? sidebarActiveCls
                                  : sidebarInactiveCls
                              }`}
                              style={isActive ? sidebarActiveStyle : {}}
                              title={item.label}
                            >
                              <div className="flex items-center gap-2.5 overflow-hidden">
                                <ItemIcon className="w-4 h-4 shrink-0" />
                                {!isCollapsed && (
                                  <span className="truncate">{item.label}</span>
                                )}
                              </div>
                              {!isCollapsed && (
                                <div className="flex items-center gap-1.5">
                                  {item.badge && (
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                        item.badgeClass || (isLightSidebar ? '' : 'bg-white/20 text-white')
                                      }`}
                                      style={!item.badgeClass && isLightSidebar ? { backgroundColor: `rgba(${rgb}, 0.12)`, color: p } : {}}
                                    >
                                      {item.badge}
                                    </span>
                                  )}
                                  <ChevronRight
                                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                      isSubOpen ? 'rotate-90' : ''
                                    }`}
                                  />
                                </div>
                              )}
                            </button>

                            {/* Submenu Items */}
                            {!isCollapsed && isSubOpen && item.subItems && (
                              <div className={`pl-7 pr-1 py-1 space-y-0.5 border-l ml-4 mt-0.5 animate-in fade-in duration-150 ${sidebarSubmenuBorderCls}`}>
                                {item.subItems.map((sub) => {
                                  const isSubActive =
                                    location.pathname === sub.path ||
                                    (sub.path !== '/' && location.pathname.startsWith(sub.path + '/'));
                                  return (
                                    <NavLink
                                      key={sub.path}
                                      to={sub.path}
                                      className={`block px-2.5 py-1.5 rounded text-[12px] transition ${
                                        isSubActive
                                          ? sidebarSubActiveCls
                                          : sidebarSubInactiveCls
                                      }`}
                                      style={isSubActive ? sidebarSubActiveStyle : {}}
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
                                  ? `${sidebarActiveCls} shadow-xs`
                                  : sidebarInactiveCls
                              }`
                            }
                            title={item.label}
                          >
                            <div className="flex items-center gap-2.5 overflow-hidden">
                              <ItemIcon className="w-4 h-4 shrink-0" />
                              {!isCollapsed && (
                                <span className="truncate">{item.label}</span>
                              )}
                            </div>
                            {!isCollapsed && item.badge && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                  item.badgeClass || (isLightSidebar ? '' : 'bg-white/20 text-white')
                                }`}
                                style={!item.badgeClass && isLightSidebar ? { backgroundColor: `rgba(${rgb}, 0.12)`, color: p } : {}}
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
            <div className={`p-3 border-t ${isLightSidebar ? 'border-[#e9ebec] bg-[#f3f3f9]' : 'border-black/10 dark:border-white/5 bg-black/10 dark:bg-white/5'}`}>
              <div className={`p-2.5 rounded border text-center ${isLightSidebar ? 'bg-white border-[#e9ebec]' : 'bg-white/10 border-white/15'}`}>
                <span className={`text-[11px] font-semibold block ${isLightSidebar ? 'text-[#495057]' : 'text-white'}`}>
                  Velzon Enterprise
                </span>
                <span className={`text-[10px] block mt-0.5 ${isLightSidebar ? 'text-[#878a99]' : 'text-white/70'}`}>
                  Neon PostgreSQL + Dapper
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* MOBILE SIDEBAR DRAWER OVERLAY */}
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <div
              className="relative w-64 text-white flex flex-col h-full z-10 shadow-2xl"
              style={{ backgroundColor: p }}
            >
              <div className="h-[70px] flex items-center justify-between px-5 border-b border-white/10">
                <span className="font-bold text-lg tracking-wide">VELZON ERP</span>
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="p-1 rounded text-white/70 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-[13px]">
                {visibleNavGroups.map((group, idx) => (
                  <div key={idx} className="space-y-1">
                    {group.title ? (
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50 px-2">
                        {group.title}
                      </div>
                    ) : null}
                    {group.items.map((item) => {
                      const MobileIcon = item.icon;
                      return (
                        <div key={item.id}>
                          {item.subItems ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 px-3 py-1.5 text-white/90 font-medium">
                                <MobileIcon className="w-4 h-4" />
                                <span>{item.label}</span>
                              </div>
                              <div className="pl-6 space-y-0.5">
                                {item.subItems.map((sub) => (
                                  <NavLink
                                    key={sub.path}
                                    to={sub.path}
                                    onClick={() => setIsMobileSidebarOpen(false)}
                                    className="block px-3 py-1 text-white/70 hover:text-white text-[12px]"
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
                              <MobileIcon className="w-4 h-4" />
                              <span>{item.label}</span>
                            </NavLink>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* RIGHT COLUMN: TOPBAR + MAIN CONTENT + FOOTER */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* TOP NAVBAR (Height: 70px, Velzon Material Header) */}
          <header className="print:hidden h-[70px] bg-white dark:bg-[#262a2f] border-b border-[#e9ebec] dark:border-[#2a2f34] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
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
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition cursor-pointer"
                title="Toggle Sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Global Search Bar */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
                    window.dispatchEvent(event);
                  }}
                  className="w-64 lg:w-80 h-9 bg-[#f3f6f9] dark:bg-[#31363c] text-[13px] text-[#878a99] pl-9 pr-3 rounded border border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between cursor-pointer hover:border-[var(--color-primary)] transition"
                >
                  <span className="flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-[#878a99]" /> Search anything...
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34] text-[#878a99]">
                    Ctrl+K
                  </span>
                </button>
              </div>
            </div>

            {/* Right: Actions (Branch Switcher, Language, Theme, Fullscreen, Notifications, User) */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* HQ Multi-Branch Governance Switcher */}
              <BranchSwitcher />

              {/* Language Selector */}
              <LanguageToggle />

              {/* Fullscreen Toggle */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition cursor-pointer hidden sm:flex"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>

              {/* Dark / Light Mode Toggle */}
              <button
                type="button"
                onClick={toggleThemeMode}
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition cursor-pointer"
                title="Toggle Color Theme"
              >
                {theme.colorScheme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-[#878a99]" />
                )}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                  className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition cursor-pointer relative"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#f06548] animate-pulse"></span>
                </button>

                {isNotificationOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34] rounded shadow-xl z-50 overflow-hidden animate-in fade-in duration-150">
                    <div
                      className="p-3 text-white flex items-center justify-between"
                      style={{ backgroundColor: p }}
                    >
                      <span className="font-semibold text-[13px]">Notifications</span>
                      <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold">
                        3 New
                      </span>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-[#e9ebec] dark:divide-[#2a2f34] text-[12px]">
                      <div className="p-3 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] cursor-pointer">
                        <div className="flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5 text-blue-500" />
                          <p className="font-semibold text-[#495057] dark:text-[#ced4da]">
                            Delivery Challan Issued
                          </p>
                        </div>
                        <p className="text-[11px] text-[#878a99] mt-0.5">
                          DC-2026-0089 dispatched to Meghna Logistics
                        </p>
                        <span className="text-[10px] text-emerald-500 font-medium">Just now</span>
                      </div>
                      <div className="p-3 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] cursor-pointer">
                        <div className="flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
                          <p className="font-semibold text-[#495057] dark:text-[#ced4da]">
                            Salary Batch Approved
                          </p>
                        </div>
                        <p className="text-[11px] text-[#878a99] mt-0.5">
                          November payroll authorized for disbursement
                        </p>
                        <span className="text-[10px] text-[#878a99]">15 mins ago</span>
                      </div>
                      <div className="p-3 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] cursor-pointer">
                        <div className="flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                          <p className="font-semibold text-[#495057] dark:text-[#ced4da]">
                            Role Permission Updated
                          </p>
                        </div>
                        <p className="text-[11px] text-[#878a99] mt-0.5">
                          FinanceManager assigned full GL audit grant
                        </p>
                        <span className="text-[10px] text-[#878a99]">1 hour ago</span>
                      </div>
                    </div>
                    <div className="p-2 border-t border-[#e9ebec] dark:border-[#2a2f34] text-center bg-[#f3f6f9] dark:bg-[#31363c]">
                      <button
                        onClick={() => setIsNotificationOpen(false)}
                        className="text-[11px] font-semibold hover:underline cursor-pointer"
                        style={{ color: p }}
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
                className="w-9 h-9 rounded flex items-center justify-center text-[#878a99] hover:text-[#495057] dark:hover:text-white hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition cursor-pointer"
                title="Theme Customizer"
              >
                <Settings className="w-4 h-4 hover:rotate-90 transition-transform duration-300" />
              </button>

              {/* User Profile Avatar Dropdown */}
              <div className="relative ml-1" ref={userRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] transition cursor-pointer"
                >
                  <div
                    className="w-8 h-8 rounded-full text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs"
                    style={{ backgroundColor: p, boxShadow: `0 0 0 2px rgba(${rgb}, 0.2)` }}
                  >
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
                  <ChevronDown className="w-3.5 h-3.5 text-[#878a99] hidden lg:block" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#262a2f] border border-[#e9ebec] dark:border-[#2a2f34] rounded shadow-xl z-50 overflow-hidden py-1 text-[13px] animate-in fade-in duration-150">
                    <div className="px-4 py-2 border-b border-[#e9ebec] dark:border-[#2a2f34]">
                      <p className="font-semibold text-[#495057] dark:text-[#ced4da] truncate">
                        {user?.email || 'admin@erp.com'}
                      </p>
                      <span className="text-[10px] text-emerald-500 font-bold uppercase flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Enterprise Active
                      </span>
                    </div>

                    <NavLink
                      to="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] text-[#495057] dark:text-[#ced4da]"
                    >
                      <User className="w-4 h-4" style={{ color: p }} /> My Account Settings
                    </NavLink>
                    <NavLink
                      to="/organization"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] text-[#495057] dark:text-[#ced4da]"
                    >
                      <Building2 className="w-4 h-4 text-[#878a99]" /> Company Management
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setIsCustomizerOpen(true);
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 hover:bg-[#f3f3f9] dark:hover:bg-[#31363c] text-[#495057] dark:text-[#ced4da] cursor-pointer"
                    >
                      <Paintbrush className="w-4 h-4 text-[#878a99]" /> Theme Customizer
                    </button>

                    <div className="border-t border-[#e9ebec] dark:border-[#2a2f34] my-1" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-[#f06548] hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-[#f06548]" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* MAIN PAGE CONTENT WRAPPER */}
          <main className="flex-1 p-4 sm:p-6 overflow-y-auto print:p-0 print:overflow-visible">
            <div className={theme.layoutWidth === 'boxed' ? 'max-w-7xl mx-auto print:max-w-none' : 'w-full'}>
              <Outlet />
            </div>
          </main>

          {/* FOOTER */}
          <footer className="print:hidden h-14 bg-white dark:bg-[#262a2f] border-t border-[#e9ebec] dark:border-[#2a2f34] px-6 flex items-center justify-between text-[12px] text-[#878a99]">
            <div>
              2026 © <span className="font-semibold text-[#495057] dark:text-[#ced4da]">Velzon ERP</span> — Enterprise Clean Architecture
            </div>
            <div className="flex items-center gap-4">
              <NavLink to="/roadmap" className="hover:text-[var(--color-primary)] transition">
                Phases Roadmap
              </NavLink>
              <NavLink to="/screens" className="hover:text-[var(--color-primary)] transition">
                1,250+ Screens
              </NavLink>
              <span className="text-[#45cb85] font-semibold">v2.5.0-Prod</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};
