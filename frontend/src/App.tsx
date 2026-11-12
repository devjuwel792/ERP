import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { initPowerSync } from './powersync/PowerSyncClient';
import { HorizonAppLayout } from './layouts/HorizonAppLayout';
import { LoginView } from './features/auth/LoginView';
import { ProtectedRoute } from './features/auth/ProtectedRoute';

// Module views
import { ExecutiveDashboard } from './features/dashboard/ExecutiveDashboard';
import { ModulesMarketplace } from './features/modules/ModulesMarketplace';
import { ProductsList } from './features/masters/ProductsList';
import { SalesOrdersList } from './features/sales/SalesOrdersList';
import { PurchasingView } from './features/purchasing/PurchasingView';
import { HrmView } from './features/hrm/HrmView';
import { ManufacturingView } from './features/manufacturing/ManufacturingView';
import { ProjectsView } from './features/projects/ProjectsView';
import { LogisticsAndDmsView } from './features/operations/LogisticsAndDmsView';
import { AnalyticsAndBiView } from './features/analytics/AnalyticsAndBiView';
import { WorkflowAndBpmView } from './features/workflows/WorkflowAndBpmView';
import { SaasAndComplianceView } from './features/saas/SaasAndComplianceView';
import { CollaborationAndCalendarView } from './features/collaboration/CollaborationAndCalendarView';
import { CrmPipelineView } from './features/crm/CrmPipelineView';
import { FixedAssetsView } from './features/finance/FixedAssetsView';
import { PosTerminalView } from './features/pos/PosTerminalView';
import { CompanyForm } from './features/organization/CompanyForm';
import { TutorialsHub } from './features/tutorials/TutorialsHub';
import { MasterScreenInventoryView } from './features/screens/MasterScreenInventoryView';
import { IndividualScreenView } from './features/screens/IndividualScreenView';
import { ExecutionRoadmapView } from './features/roadmap/ExecutionRoadmapView';
import { CommonSystemFeaturesView } from './features/common-system/CommonSystemFeaturesView';

export function App() {
  const navigate = useNavigate();

  useEffect(() => {
    async function setupDb() {
      try {
        await initPowerSync();
      } catch {
        // Local database fallback
      }
    }
    setupDb();
  }, []);

  return (
    <Routes>
      {/* Public Login Route */}
      <Route path="/login" element={<LoginView />} />

      {/* Protected Routes Guard */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<HorizonAppLayout />}>
          {/* Default route redirect to dashboard */}
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* Main Menu Routes */}
          <Route path="dashboard" element={<ExecutiveDashboard />} />
          <Route
            path="screens"
            element={<MasterScreenInventoryView onSelectTutorial={() => navigate('/tutorials')} />}
          />
          <Route path="screens/:screenId" element={<IndividualScreenView />} />
          <Route path="roadmap" element={<ExecutionRoadmapView />} />
          <Route path="common-system" element={<CommonSystemFeaturesView />} />

          {/* Operations Routes */}
          <Route path="sales" element={<SalesOrdersList />} />
          <Route path="purchasing" element={<PurchasingView />} />
          <Route path="products" element={<ProductsList />} />
          <Route path="operations" element={<LogisticsAndDmsView />} />
          <Route path="pos" element={<PosTerminalView />} />
          <Route path="manufacturing" element={<ManufacturingView />} />
          <Route path="projects" element={<ProjectsView />} />

          {/* Management & People Routes */}
          <Route path="hrm" element={<HrmView />} />
          <Route path="crm" element={<CrmPipelineView />} />
          <Route path="fixedassets" element={<FixedAssetsView />} />
          <Route path="workflows" element={<WorkflowAndBpmView />} />
          <Route path="analytics" element={<AnalyticsAndBiView />} />
          <Route path="collaboration" element={<CollaborationAndCalendarView />} />

          {/* Platform & SaaS Routes */}
          <Route path="modules" element={<ModulesMarketplace />} />
          <Route path="saas" element={<SaasAndComplianceView />} />
          <Route
            path="organization"
            element={
              <div className="space-y-6">
                <CompanyForm />
              </div>
            }
          />
          <Route path="tutorials" element={<TutorialsHub />} />

          {/* Fallback Catch-all -> Dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
