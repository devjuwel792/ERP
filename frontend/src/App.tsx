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
import { FixedAssetsView, ChartOfAccountsView, JournalVoucherListView, FinancialReportsView, AccountsPayableBillView } from './features/finance';
import { BudgetCostManagementView } from './features/finance/BudgetCostManagementView';
import { UserListView } from './features/security/UserListView';
import { RolePermissionMatrixView } from './features/security/RolePermissionMatrixView';
import { EcommerceStorefrontView } from './features/ecommerce/EcommerceStorefrontView';
import { ContractManagementView } from './features/contracts/ContractManagementView';
import { RiskComplianceView } from './features/governance/RiskComplianceView';
import { CategoriesView, CustomerMasterView, SupplierMasterView } from './features/masters';
import { CompanyForm, CompanyListView, BranchListView, DepartmentListView } from './features/organization';
import { PurchaseRequisitionListView, RfqTenderView } from './features/purchasing';
import { QuotationsListView, DeliveryChallansView } from './features/sales';
import { WarehousesListView, StockBalancesView } from './features/operations';
import { PosTerminalView, PosShiftsView } from './features/pos';
import { BillOfMaterialsListView, QualityInspectionQmsView } from './features/manufacturing';
import { ProjectMilestonesView, TimesheetsApprovalView } from './features/projects';
import { AttendanceRosterView, LeaveApplicationsView } from './features/hrm';
import { SupportTicketsListView } from './features/crm';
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

          {/* Finance & Cost Center Routes */}
          <Route path="finance" element={<FinancialReportsView />} />
          <Route path="finance/coa" element={<ChartOfAccountsView />} />
          <Route path="finance/journals" element={<JournalVoucherListView />} />
          <Route path="finance/ap/bills" element={<AccountsPayableBillView />} />
          <Route path="finance/fixed-assets" element={<FixedAssetsView />} />
          <Route path="fixedassets" element={<FixedAssetsView />} />
          <Route path="budget" element={<BudgetCostManagementView />} />

          {/* Master Catalog Routes */}
          <Route path="products" element={<ProductsList />} />
          <Route path="masters/products" element={<ProductsList />} />
          <Route path="masters/categories" element={<CategoriesView />} />
          <Route path="masters/customers" element={<CustomerMasterView />} />
          <Route path="masters/suppliers" element={<SupplierMasterView />} />

          {/* Operations & Supply Chain Routes */}
          <Route path="sales" element={<SalesOrdersList />} />
          <Route path="sales/orders" element={<SalesOrdersList />} />
          <Route path="sales/quotations" element={<QuotationsListView />} />
          <Route path="sales/challans" element={<DeliveryChallansView />} />
          <Route path="purchasing" element={<PurchasingView />} />
          <Route path="purchasing/requisitions" element={<PurchaseRequisitionListView />} />
          <Route path="purchasing/rfqs" element={<RfqTenderView />} />
          <Route path="operations" element={<LogisticsAndDmsView />} />
          <Route path="inventory/warehouses" element={<WarehousesListView />} />
          <Route path="inventory/stock" element={<StockBalancesView />} />
          <Route path="pos" element={<PosTerminalView />} />
          <Route path="pos/terminal" element={<PosTerminalView />} />
          <Route path="pos/shifts" element={<PosShiftsView />} />
          <Route path="ecommerce" element={<EcommerceStorefrontView />} />

          {/* Manufacturing, Projects & Control */}
          <Route path="manufacturing" element={<ManufacturingView />} />
          <Route path="manufacturing/bom" element={<BillOfMaterialsListView />} />
          <Route path="manufacturing/qms" element={<QualityInspectionQmsView />} />
          <Route path="projects" element={<ProjectsView />} />
          <Route path="projects/milestones" element={<ProjectMilestonesView />} />
          <Route path="projects/timesheets" element={<TimesheetsApprovalView />} />

          {/* People & Management */}
          <Route path="hrm" element={<HrmView />} />
          <Route path="hrm/employees" element={<HrmView />} />
          <Route path="hrm/attendance" element={<AttendanceRosterView />} />
          <Route path="hrm/leaves" element={<LeaveApplicationsView />} />
          <Route path="crm" element={<CrmPipelineView />} />
          <Route path="crm/pipeline" element={<CrmPipelineView />} />
          <Route path="crm/tickets" element={<SupportTicketsListView />} />
          <Route path="workflows" element={<WorkflowAndBpmView />} />
          <Route path="analytics" element={<AnalyticsAndBiView />} />
          <Route path="collaboration" element={<CollaborationAndCalendarView />} />

          {/* Legal, Governance & Security */}
          <Route path="contracts" element={<ContractManagementView />} />
          <Route path="governance" element={<RiskComplianceView />} />
          <Route path="security/users" element={<UserListView />} />
          <Route path="security/roles" element={<RolePermissionMatrixView />} />
          <Route path="admin/users" element={<UserListView />} />
          <Route path="admin/roles" element={<RolePermissionMatrixView />} />

          {/* Platform, SaaS & Governance */}
          <Route path="modules" element={<ModulesMarketplace />} />
          <Route path="saas" element={<SaasAndComplianceView />} />
          <Route path="organization" element={<CompanyListView onNewCompany={() => navigate('/org/companies/create')} />} />
          <Route path="org" element={<CompanyListView onNewCompany={() => navigate('/org/companies/create')} />} />
          <Route path="org/companies" element={<CompanyListView onNewCompany={() => navigate('/org/companies/create')} />} />
          <Route path="org/companies/create" element={<CompanyForm />} />
          <Route path="org/branches" element={<BranchListView />} />
          <Route path="org/departments" element={<DepartmentListView />} />
          <Route path="tutorials" element={<TutorialsHub />} />

          {/* Fallback Catch-all -> Dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
