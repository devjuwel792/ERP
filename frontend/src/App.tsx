import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { initPowerSync, powerSyncDb } from './powersync/PowerSyncClient';
import { CompanyForm } from './features/organization/CompanyForm';
import { SearchPalette } from './components/common/SearchPalette';
import { LanguageToggle } from './components/common/LanguageToggle';
import { ExecutiveDashboard } from './features/dashboard/ExecutiveDashboard';
import { ProductsList } from './features/masters/ProductsList';
import { SalesOrdersList } from './features/sales/SalesOrdersList';
import { PosTerminalView } from './features/pos/PosTerminalView';
import { ModulesMarketplace } from './features/modules/ModulesMarketplace';
import { CrmPipelineView } from './features/crm/CrmPipelineView';
import { PurchasingView } from './features/purchasing/PurchasingView';
import { FixedAssetsView } from './features/finance/FixedAssetsView';
import { HrmView } from './features/hrm/HrmView';
import { ManufacturingView } from './features/manufacturing/ManufacturingView';
import { ProjectsView } from './features/projects/ProjectsView';
import { LogisticsAndDmsView } from './features/operations/LogisticsAndDmsView';
import { AnalyticsAndBiView } from './features/analytics/AnalyticsAndBiView';
import { WorkflowAndBpmView } from './features/workflows/WorkflowAndBpmView';
import { SaasAndComplianceView } from './features/saas/SaasAndComplianceView';
import { CollaborationAndCalendarView } from './features/collaboration/CollaborationAndCalendarView';
import { TutorialsHub } from './features/tutorials/TutorialsHub';
import { MasterScreenInventoryView } from './features/screens/MasterScreenInventoryView';
import { ExecutionRoadmapView } from './features/roadmap/ExecutionRoadmapView';
import { CommonSystemFeaturesView } from './features/common-system/CommonSystemFeaturesView';

type TabType = 
  | 'dashboard' 
  | 'common-system'
  | 'roadmap'
  | 'screens'
  | 'modules' 
  | 'products' 
  | 'sales' 
  | 'purchasing' 
  | 'crm' 
  | 'fixedassets' 
  | 'pos' 
  | 'hrm' 
  | 'manufacturing' 
  | 'projects' 
  | 'operations' 
  | 'analytics' 
  | 'workflows' 
  | 'saas' 
  | 'collaboration' 
  | 'organization' 
  | 'tutorials';

export function App() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isDbReady, setIsDbReady] = useState(false);
  const [productCount, setProductCount] = useState<number>(0);

  useEffect(() => {
    async function setupDb() {
      await initPowerSync();
      setIsDbReady(true);
      try {
        const res = await powerSyncDb.getOptional<{ count: number }>('SELECT count(*) as count FROM products');
        setProductCount(res?.count ?? 0);
      } catch {
        // Operational
      }
    }
    setupDb();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      <SearchPalette />
      
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <header className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-600"></span>
              <h1 className="text-xl font-bold text-slate-900">{t('appName')}</h1>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold border border-slate-200">
                v1.0.0
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Clean Architecture + Dapper + PostgreSQL 17 + Redis + PowerSync Local SQLite + RTK Query
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('common-system')}
              className="text-xs px-3 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 font-bold border border-cyan-300 shadow-2xs flex items-center gap-1.5 transition"
            >
              <span>⚡</span> Core System A-Z (710+)
            </button>
            <button
              onClick={() => setActiveTab('roadmap')}
              className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 shadow-2xs flex items-center gap-1.5 transition"
            >
              <span>🗺️</span> Roadmap (Phases 0-7)
            </button>
            <button
              onClick={() => setActiveTab('screens')}
              className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 shadow-2xs flex items-center gap-1.5 transition"
            >
              <span>🖥️</span> Screen Catalog (1,250+)
            </button>
            <button
              onClick={() => setActiveTab('tutorials')}
              className="text-xs px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 shadow-2xs flex items-center gap-1.5 transition"
            >
              <span>📚</span> Tutorials & SOP Hub
            </button>
            <LanguageToggle />
            <div className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full border border-slate-200 flex items-center gap-1.5">
              <span>Command Palette:</span>
              <kbd className="font-semibold text-slate-800 bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-2xs">Ctrl + K</kbd>
            </div>
          </div>
        </header>

        {/* Engine Status Banner */}
        <div className="bg-white px-4 py-2.5 rounded-lg border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">{t('sqliteStatus')}</span>
            <span className={`font-semibold inline-flex items-center gap-1 ${isDbReady ? 'text-emerald-600' : 'text-amber-500'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isDbReady ? 'bg-emerald-500' : 'bg-amber-400'}`}></span>
              {isDbReady ? 'Operational (Web WASM / OPFS)' : 'Initializing...'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">{t('cachedProducts')}</span>
            <span className="font-semibold text-slate-800">{productCount} items cached</span>
          </div>
          <div className="text-slate-400">
            PostgreSQL 17 + Redis 7 + Dapper ORM
          </div>
        </div>

        {/* Module Navigation Tabs (Sections 1 to 28 + Tutorials) */}
        <nav className="flex space-x-1 border-b border-slate-200 bg-white p-1 rounded-lg shadow-2xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('common-system')}
            className={`px-3 py-2 text-xs font-bold rounded-md transition whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'common-system'
                ? 'bg-cyan-700 text-white shadow-xs'
                : 'bg-cyan-50/70 text-cyan-800 hover:bg-cyan-100 hover:text-cyan-950'
            }`}
          >
            <span>⚡</span> Core System A-Z
          </button>
          <button
            onClick={() => setActiveTab('roadmap')}
            className={`px-3 py-2 text-xs font-bold rounded-md transition whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'roadmap'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-950'
            }`}
          >
            <span>🗺️</span> Phases 0-7 Roadmap
          </button>
          <button
            onClick={() => setActiveTab('screens')}
            className={`px-3 py-2 text-xs font-bold rounded-md transition whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'screens'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-blue-50/70 text-blue-700 hover:bg-blue-100 hover:text-blue-900'
            }`}
          >
            <span>🖥️</span> Screen Catalog (300+)
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            📊 {t('navDashboard')}
          </button>
          <button
            onClick={() => setActiveTab('modules')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'modules'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🧩 Modules
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'products'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            📦 Masters
          </button>
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'sales'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            📈 Sales
          </button>
          <button
            onClick={() => setActiveTab('purchasing')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'purchasing'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🚚 3-Way Match
          </button>
          <button
            onClick={() => setActiveTab('hrm')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'hrm'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            👥 HRM & Payroll
          </button>
          <button
            onClick={() => setActiveTab('manufacturing')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'manufacturing'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            ⚙️ Manufacturing
          </button>
          <button
            onClick={() => setActiveTab('projects')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'projects'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            📊 Projects
          </button>
          <button
            onClick={() => setActiveTab('operations')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'operations'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🚛 Logistics & DMS
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🧠 BI & AI
          </button>
          <button
            onClick={() => setActiveTab('workflows')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'workflows'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            ⚡ Workflows
          </button>
          <button
            onClick={() => setActiveTab('saas')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'saas'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🌐 SaaS & Audit
          </button>
          <button
            onClick={() => setActiveTab('collaboration')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'collaboration'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            📢 Notice & Calendar
          </button>
          <button
            onClick={() => setActiveTab('crm')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'crm'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🎯 CRM
          </button>
          <button
            onClick={() => setActiveTab('fixedassets')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'fixedassets'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🏛️ Assets & Dep.
          </button>
          <button
            onClick={() => setActiveTab('pos')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'pos'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🛒 POS
          </button>
          <button
            onClick={() => setActiveTab('organization')}
            className={`px-3 py-2 text-xs font-semibold rounded-md transition whitespace-nowrap ${
              activeTab === 'organization'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            🏢 {t('navOrganization')}
          </button>
          <button
            onClick={() => setActiveTab('tutorials')}
            className={`px-3 py-2 text-xs font-bold rounded-md transition whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'tutorials'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-900'
            }`}
          >
            <span>📚</span> Tutorial
          </button>
        </nav>

        {/* Active Module Content */}
        <main>
          {activeTab === 'common-system' && <CommonSystemFeaturesView />}
          {activeTab === 'roadmap' && <ExecutionRoadmapView />}
          {activeTab === 'screens' && (
            <MasterScreenInventoryView onSelectTutorial={() => setActiveTab('tutorials')} />
          )}
          {activeTab === 'dashboard' && <ExecutiveDashboard />}
          {activeTab === 'modules' && <ModulesMarketplace />}
          {activeTab === 'products' && <ProductsList />}
          {activeTab === 'sales' && <SalesOrdersList />}
          {activeTab === 'purchasing' && <PurchasingView />}
          {activeTab === 'hrm' && <HrmView />}
          {activeTab === 'manufacturing' && <ManufacturingView />}
          {activeTab === 'projects' && <ProjectsView />}
          {activeTab === 'operations' && <LogisticsAndDmsView />}
          {activeTab === 'analytics' && <AnalyticsAndBiView />}
          {activeTab === 'workflows' && <WorkflowAndBpmView />}
          {activeTab === 'saas' && <SaasAndComplianceView />}
          {activeTab === 'collaboration' && <CollaborationAndCalendarView />}
          {activeTab === 'crm' && <CrmPipelineView />}
          {activeTab === 'fixedassets' && <FixedAssetsView />}
          {activeTab === 'pos' && <PosTerminalView />}
          {activeTab === 'tutorials' && <TutorialsHub />}
          {activeTab === 'organization' && (
            <div className="space-y-6">
              <CompanyForm />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
