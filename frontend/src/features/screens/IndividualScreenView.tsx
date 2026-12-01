import { useState, useMemo } from 'react';
import { useParams, useNavigate, useLocation, NavLink } from 'react-router-dom';
import screensData from './screensCatalogData.json';

// Feature-specific screen components imported directly from their respective feature folders:
import { TwoFactorAuthView, ForgotPasswordView, ActiveSessionsView } from '../auth';
import { CompanyForm, CompanyListView, BranchListView, DepartmentListView } from '../organization';
import { ChartOfAccountsView, JournalVoucherListView, FinancialReportsView, AccountsPayableBillView, FixedAssetsView } from '../finance';
import { BudgetCostManagementView } from '../finance/BudgetCostManagementView';
import { UserListView } from '../security/UserListView';
import { RolePermissionMatrixView } from '../security/RolePermissionMatrixView';
import { EcommerceStorefrontView } from '../ecommerce/EcommerceStorefrontView';
import { ContractManagementView } from '../contracts/ContractManagementView';
import { RiskComplianceView } from '../governance/RiskComplianceView';
import { ProductsList, CategoriesView, CustomerMasterView, SupplierMasterView, CatalogManagementView } from '../masters';
import { PurchaseOrdersAllView, PurchaseRequisitionListView, RfqTenderView, SupplierQuotationsView } from '../purchasing';
import { SalesOrdersList, QuotationsListView, DeliveryChallansView, ReturnsManagementView, WarrantyManagementView } from '../sales';
import { PosTerminalView, PosShiftsView, PosCountersView } from '../pos';
import { WarehousesListView, StockBalancesView, LogisticsAndDmsView } from '../operations';
import { WasteManagementView } from '../inventory';
import { ManufacturingView, BillOfMaterialsListView, QualityInspectionQmsView } from '../manufacturing';
import { ProjectsView, ProjectMilestonesView, TimesheetsApprovalView } from '../projects';
import { HrmView, AttendanceRosterView, LeaveApplicationsView } from '../hrm';
import { CrmPipelineView, SupportTicketsListView } from '../crm';
import { WorkflowAndBpmView } from '../workflows/WorkflowAndBpmView';
import { AnalyticsAndBiView } from '../analytics/AnalyticsAndBiView';
import { ModulesMarketplace } from '../modules/ModulesMarketplace';
import { SaasAndComplianceView } from '../saas/SaasAndComplianceView';
import { CollaborationAndCalendarView } from '../collaboration/CollaborationAndCalendarView';

export interface ScreenItem {
  id: number;
  catId: number;
  category: string;
  subCategory: string;
  name: string;
  route: string;
  description: string;
}

const CATEGORY_ICONS: Record<number, string> = {
  1: '🔐',
  2: '🚀',
  3: '📊',
  4: '🏢',
  5: '👥',
  6: '📦',
  7: '💰',
  8: '📉',
  9: '🚚',
  10: '📦',
  11: '🏭',
  12: '📈',
  13: '🎯',
  14: '📣',
  15: '🛒',
  16: '🌐',
  17: '👔',
  18: '⏱️',
  19: '💵',
  20: '🎓',
  21: '📑',
  22: '⚙️',
  23: '🛡️',
  24: '🔧',
  25: '💻',
  26: '🚛',
  27: '🎧',
  28: '⚖️',
  29: '📁',
  30: '📈',
  31: '⚡',
  32: '💬',
  33: '🔔',
  34: '📅',
  35: '📋',
  36: '🔌',
  37: '🤖',
  38: '⚙️',
  39: '👑',
  40: '📱',
  41: '🧩',
};

const screens = screensData as ScreenItem[];

export function IndividualScreenView() {
  const { screenId } = useParams<{ screenId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Find selected screen by screenId or by matching URL route
  const currentScreen = useMemo(() => {
    if (screenId) {
      const idNum = parseInt(screenId);
      if (!isNaN(idNum)) {
        const found = screens.find((s) => s.id === idNum);
        if (found) return found;
      }
    }

    const currentPath = location.pathname.toLowerCase().replace(/\/$/, '') || '/dashboard';

    // 1. Exact route match
    let match = screens.find((s) => {
      const r = s.route.replace(/`/g, '').trim().toLowerCase().replace(/\/$/, '');
      return r === currentPath;
    });

    // 2. Prefix match (e.g. nested subpaths)
    if (!match && currentPath !== '' && currentPath !== '/') {
      match = screens.find((s) => {
        const r = s.route.replace(/`/g, '').trim().toLowerCase().replace(/\/$/, '');
        return r && r !== '/' && (currentPath.startsWith(r) || r.startsWith(currentPath));
      });
    }

    return match || screens[0];
  }, [screenId, location.pathname]);

  const [viewMode, setViewMode] = useState<'LIVE_UI' | 'API_CONTRACT'>('LIVE_UI');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const cleanRoute = currentScreen.route.replace(/`/g, '');
  const icon = CATEGORY_ICONS[currentScreen.catId] || '🖥️';

  // Delegate screen rendering to its dedicated component in its respective feature folder
  const renderFeatureSpecificScreen = () => {
    const name = currentScreen.name.toLowerCase();
    const route = cleanRoute.toLowerCase();
    const cat = currentScreen.catId;

    // 1. Auth & Security screens (features/auth/)
    if (cat === 1) {
      if (name.includes('2fa') || name.includes('two-factor') || name.includes('otp')) return <TwoFactorAuthView />;
      if (name.includes('forgot') || name.includes('reset')) return <ForgotPasswordView />;
      if (name.includes('session')) return <ActiveSessionsView />;
    }

    // 4. Organization management screens (features/organization/)
    if (cat === 4) {
      if (name.includes('create') || name.includes('register') || name.includes('info') || route.includes('create')) return <CompanyForm />;
      if (name.includes('branch')) return <BranchListView />;
      if (name.includes('department')) return <DepartmentListView />;
      return <CompanyListView onNewCompany={() => navigate('/screens/90')} />;
    }

    // 5. User & Permission Management (features/security/)
    if (cat === 5) {
      if (name.includes('permission') || name.includes('matrix') || name.includes('role')) return <RolePermissionMatrixView />;
      return <UserListView />;
    }

    // 6, 7, 8, 12, 14. Finance & Accounting screens (features/finance/)
    if (cat === 6) {
      if (name.includes('journal') || name.includes('voucher')) return <JournalVoucherListView />;
      return <ChartOfAccountsView />;
    }
    if (cat === 7) return <AccountsPayableBillView />;
    if (cat === 8 || name.includes('budget')) return <BudgetCostManagementView />;
    if (cat === 12) return <FinancialReportsView />;
    if (cat === 14) return <FixedAssetsView />;

    // 15, 16, 17. Master Data screens (features/masters/)
    if (cat === 15 || name.includes('brand') || name.includes('attribute') || name.includes('tax') || name.includes('variant') || route.includes('catalog')) {
      if (name.includes('brand') || name.includes('attribute') || name.includes('tax') || name.includes('variant') || route.includes('catalog')) {
        return <CatalogManagementView />;
      }
      if (name.includes('category')) return <CategoriesView />;
      if (name.includes('customer')) return <CustomerMasterView />;
      if (name.includes('supplier') || name.includes('vendor')) return <SupplierMasterView />;
      return <ProductsList />;
    }

    // 16. E-commerce screens (features/ecommerce/)
    if (cat === 16 || name.includes('ecommerce') || name.includes('storefront')) {
      return <EcommerceStorefrontView />;
    }

    // 18, 19, 20, 21. Operations & Inventory WMS (features/operations/ & features/inventory/)
    if (name.includes('waste') || name.includes('scrap') || route.includes('waste')) {
      return <WasteManagementView />;
    }
    if (name.includes('fleet') || name.includes('logistics') || name.includes('consignment') || name.includes('trip sheet') || name.includes('dms') || name.includes('document vault') || route.includes('logistics') || route.includes('fleet')) {
      return <LogisticsAndDmsView />;
    }
    if (cat === 18) return <WarehousesListView />;
    if (cat === 19 || cat === 20 || cat === 21) return <StockBalancesView />;

    // 22, 23, 24. Purchasing & Procurement (features/purchasing/)
    if (name.includes('return') && (name.includes('purchase') || route.includes('purchasing') || name.includes('debit note'))) {
      return <ReturnsManagementView />;
    }
    if ((name.includes('quotation') || route.includes('quotation')) && (name.includes('supplier') || name.includes('vendor') || name.includes('bid') || name.includes('comparison') || route.includes('purchasing'))) {
      return <SupplierQuotationsView />;
    }
    if (cat === 22) {
      if (name.includes('rfq') || name.includes('tender')) return <RfqTenderView />;
      return <PurchaseRequisitionListView />;
    }
    if (cat === 23 || cat === 24) return <PurchaseOrdersAllView />;

    // 25, 26, 27. Sales & Distribution (features/sales/)
    if (name.includes('warranty') || name.includes('rma') || route.includes('warrant')) {
      return <WarrantyManagementView />;
    }
    if (name.includes('return') || route.includes('sales/returns') || name.includes('refund')) {
      return <ReturnsManagementView />;
    }
    if (cat === 25) return <QuotationsListView />;
    if (cat === 26) return <SalesOrdersList />;
    if (cat === 27) return <DeliveryChallansView />;

    // 28. POS (features/pos/)
    if (cat === 28 || name.includes('pos') || route.includes('pos')) {
      if (name.includes('counter') || name.includes('till') || name.includes('float') || route.includes('counter')) return <PosCountersView />;
      if (name.includes('shift') || name.includes('z-report')) return <PosShiftsView />;
      return <PosTerminalView />;
    }

    // 30, 31, 32, 33. HRM & People (features/hrm/)
    if (cat === 30) return <HrmView />;
    if (cat === 31 && !name.includes('workflow')) return <AttendanceRosterView />;
    if (cat === 32) return <LeaveApplicationsView />;
    if (cat === 33) return <HrmView />;

    // 37, 38, 39. Manufacturing, QMS & CMMS (features/manufacturing/)
    if (cat === 37) {
      if (name.includes('bom') || name.includes('materials')) return <BillOfMaterialsListView />;
      return <ManufacturingView />;
    }
    if (cat === 38) return <QualityInspectionQmsView />;
    if (cat === 39) return <ManufacturingView />;

    // 40. Projects & Timesheets (features/projects/)
    if (cat === 40 || name.includes('project') || name.includes('timesheet') || name.includes('wbs') || name.includes('milestone')) {
      if (name.includes('milestone')) return <ProjectMilestonesView />;
      if (name.includes('timesheet')) return <TimesheetsApprovalView />;
      return <ProjectsView />;
    }

    // 42, 43. CRM & Support Tickets (features/crm/)
    if (cat === 42 || name.includes('lead') || name.includes('opportunity') || name.includes('pipeline') || route.includes('crm')) return <CrmPipelineView />;
    if (cat === 43 || name.includes('ticket') || name.includes('helpdesk') || name.includes('support')) return <SupportTicketsListView />;

    // 31. Workflow BPM (features/workflows/)
    if (name.includes('workflow') || name.includes('approval') || name.includes('bpm')) return <WorkflowAndBpmView />;

    // 30. Analytics & BI (features/analytics/)
    if (name.includes('analytics') || name.includes('bi ') || name.includes('dashboard')) return <AnalyticsAndBiView />;

    // 28. Contract & Legal Management (features/contracts/)
    if (name.includes('contract') || name.includes('agreement') || name.includes('legal')) return <ContractManagementView />;

    // 35. Risk, Audit & Compliance (features/governance/)
    if (cat === 35 || name.includes('risk') || name.includes('compliance') || name.includes('audit')) return <RiskComplianceView />;

    // 41. Dynamic Modules & Plugins (features/modules/)
    if (cat === 41 || name.includes('module') || name.includes('plugin') || name.includes('marketplace')) return <ModulesMarketplace />;

    // 39. SaaS Super Admin (features/saas/)
    if (name.includes('saas') || name.includes('tenant') || name.includes('subscription')) return <SaasAndComplianceView />;

    // Collaboration & Notice Board & Calendar (features/collaboration/)
    if (name.includes('calendar') || name.includes('chat') || name.includes('notice') || name.includes('bulletin') || name.includes('meeting room') || route.includes('calendar') || route.includes('collaboration')) return <CollaborationAndCalendarView />;

    // Default Fallback
    return <SalesOrdersList />;
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-xl text-xs font-semibold flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span>✅</span>
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600">✕</button>
        </div>
      )}

      {/* Screen Navigation Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        {/* Breadcrumbs */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <NavLink
              to="/screens"
              className="text-slate-500 hover:text-emerald-600 flex items-center gap-1 font-semibold"
            >
              <span>🖥️</span> Screen Catalog (1,250+)
            </NavLink>
            <span className="text-slate-300">/</span>
            <span className="text-slate-600 dark:text-slate-400 font-medium">
              {currentScreen.category}
            </span>
            <span className="text-slate-300">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {currentScreen.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {currentScreen.id > 1 && (
              <button
                onClick={() => navigate(`/screens/${currentScreen.id - 1}`)}
                className="p-1.5 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="Previous Screen"
              >
                ← Prev
              </button>
            )}

            <select
              value={currentScreen.id}
              onChange={(e) => navigate(`/screens/${e.target.value}`)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-emerald-500 max-w-[220px] truncate"
            >
              {screens.map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.id} {s.name}
                </option>
              ))}
            </select>

            {currentScreen.id < screens.length && (
              <button
                onClick={() => navigate(`/screens/${currentScreen.id + 1}`)}
                className="p-1.5 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="Next Screen"
              >
                Next →
              </button>
            )}
          </div>
        </div>

        {/* Header Details & Mode Switcher */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center text-xl shrink-0 border border-emerald-200 dark:border-emerald-800">
              {icon}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {currentScreen.name}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  Feature-Folder Component
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {currentScreen.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                navigator.clipboard.writeText(cleanRoute);
                showToast(`Route ${cleanRoute} copied!`);
              }}
              className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
              title="Copy route path"
            >
              <span>🔗</span>
              <span>{cleanRoute}</span>
              <span className="text-[10px] text-slate-400">📋</span>
            </button>

            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <button
                onClick={() => setViewMode('LIVE_UI')}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  viewMode === 'LIVE_UI'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                🎨 Live Feature Screen
              </button>
              <button
                onClick={() => setViewMode('API_CONTRACT')}
                className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  viewMode === 'API_CONTRACT'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                ⚡ Backend API Contract
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RENDER DEDICATED SCREEN VIEW */}
      {viewMode === 'LIVE_UI' ? (
        <div className="animate-in fade-in duration-150">
          {renderFeatureSpecificScreen()}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Backend Architecture & Data Access Contract
            </h3>
            <p className="text-xs text-slate-400">
              Clean Architecture CQRS, MediatR handlers, and parameterized Dapper SQL for {currentScreen.name}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-slate-900 text-slate-200 space-y-2 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-emerald-400">REST API Route</span>
              <div className="p-2 bg-slate-950 rounded text-emerald-400 font-bold">
                GET {cleanRoute}
              </div>

              <span className="text-[10px] uppercase font-bold text-blue-400 block pt-2">MediatR CQRS Handler</span>
              <div className="p-2 bg-slate-950 rounded text-slate-300">
                public record Get{currentScreen.name.replace(/\s+/g, '')}Query(Guid TenantId, int Page, int PageSize) : IRequest&lt;PagedResult&lt;{currentScreen.name.replace(/\s+/g, '')}Dto&gt;&gt;;
              </div>

              <span className="text-[10px] uppercase font-bold text-amber-400 block pt-2">Security Policy</span>
              <div className="p-2 bg-slate-950 rounded text-amber-300">
                [Authorize(Roles = "TenantAdmin, User")]<br />
                Multi-Tenancy: TenantId = @TenantId
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 text-slate-200 space-y-2 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-teal-400">Dapper SQL Query (Zero Allocation)</span>
              <pre className="p-2.5 bg-slate-950 rounded text-slate-300 overflow-x-auto text-[11px] leading-relaxed whitespace-pre-wrap">
{`SELECT 
    id,
    code,
    name,
    category,
    status,
    total_amount,
    created_at,
    updated_at
FROM ${currentScreen.category.toLowerCase().replace(/[^a-z]/g, '_')}_records
WHERE tenant_id = @TenantId
  AND is_deleted = FALSE
ORDER BY created_at DESC
OFFSET @Offset LIMIT @PageSize;`}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default IndividualScreenView;