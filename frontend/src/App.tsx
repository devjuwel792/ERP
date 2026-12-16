import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, Outlet } from 'react-router-dom';
import { initPowerSync } from './powersync/PowerSyncClient';
import { VelzonAppLayout } from './layouts/VelzonAppLayout';
import { ModuleRouteGuard } from './components/common/ModuleRouteGuard';
import { LoginView, ForgotPasswordView, TwoFactorAuthView, ActiveSessionsView, ProtectedRoute } from './features/auth';

// Module views
import { ExecutiveDashboard } from './features/dashboard/ExecutiveDashboard';
import { ModulesMarketplace } from './features/modules/ModulesMarketplace';
import { ProductsList } from './features/masters/ProductsList';
import { SalesOrdersList } from './features/sales/SalesOrdersList';
import { HrmView } from './features/hrm/HrmView';
import { ManufacturingView } from './features/manufacturing/ManufacturingView';
import { ProjectsView } from './features/projects/ProjectsView';
import { LogisticsAndDmsView } from './features/operations/LogisticsAndDmsView';
import { AnalyticsAndBiView } from './features/analytics/AnalyticsAndBiView';
import { WorkflowAndBpmView, ApprovalsCenterView } from './features/workflows';
import { SaasAndComplianceView } from './features/saas/SaasAndComplianceView';
import { CollaborationAndCalendarView } from './features/collaboration/CollaborationAndCalendarView';
import { CrmPipelineView } from './features/crm/CrmPipelineView';
import { FixedAssetsView, ChartOfAccountsView, JournalVoucherListView, FinancialReportsView, AccountsPayableBillView } from './features/finance';
import { BudgetCostManagementView } from './features/finance/BudgetCostManagementView';
import { UserListView } from './features/security/UserListView';
import { RolePermissionMatrixView } from './features/security/RolePermissionMatrixView';
import {
  CourierDashboard,
  ShipmentsListView,
  CreateShipmentView,
  CourierAccountsView,
  CodSettlementsView,
  CourierReturnsView,
} from './features/courier';
import { TransferRequestListView, TransferManagementView } from './features/inventory-transfer';
import {
  EcommerceStorefrontView,
  EcomSalesListView,
  EcomAddEditSaleView,
  EcomSaleDetailView,
  EcomSalesCartsListView,
  EcomSalesCartFormView,
  EcomSalesCartDetailView,
  EcomOrdersListView,
  EcomSaleReturnsView,
  EcomCustomersView,
  EcomWarrantyClaimsView,
} from './features/ecommerce';
import { ContractManagementView } from './features/contracts/ContractManagementView';
import { RiskComplianceView } from './features/governance/RiskComplianceView';
import { CategoriesView, CustomerMasterView, SupplierMasterView, CatalogManagementView } from './features/masters';
import {
  OrganizationHubView,
  CompanyManagementView,
  BranchManagementView,
  WarehouseManagementView,
  UserManagementView,
  RoleManagementView,
  CounterManagementView,
  CompanyForm,
  CompanyListView,
  BranchListView,
  DepartmentListView,
} from './features/organization';
import {
  PurchaseOrdersAllView,
  PurchaseOrderCreateEditView,
  PurchaseOrderDetailView,
  GoodsReceiptInwardView,
  GoodsReceivedNoteDetailView,
  PurchasePaymentsListView,
  PurchasePaymentDetailView,
  PurchaseRequisitionsListView,
  PurchaseRequisitionCreateEditView,
  PurchaseRequisitionDetailView,
  SupplierQuotationsListView,
  SupplierQuotationCreateEditView,
  SupplierQuotationDetailView,
  AdvanceComparativeStatementView,
  RfqTenderView,
  RfqCreateEditView,
  RfqDetailView,
  PurchasesListView,
  PurchaseCreateEditView,
  PurchaseDetailsView,
  SuppliersView,
  ProcurementDashboardView,
  GoodsReceivedNoteListView,
  ImportProcurementView,
  ApprovalWorkflowBuilderView,
  PurchaseWorkflowGuideView
} from './features/purchasing';
import {
  SalesOrderCreateEditView,
  SalesOrderDetailView,
  QuotationsListView,
  SalesQuotationCreateEditView,
  SalesQuotationDetailView,
  DeliveryChallansView,
  DeliveryScheduleView,
  SalesCollectionsView,
  FieldCollectionsView,
  SalesTargetsView,
  SalesWorkflowGuideView,
  ReturnsManagementView,
  WarrantyManagementView,
} from './features/sales';
import { PurchaseReturnView } from './features/purchasing/PurchaseReturnView';
import { PurchaseReportsHubView } from './features/purchasing/PurchaseReportsHubView';
import { WarehousesListView, StockBalancesView } from './features/operations';
import { PosTerminalView, PosShiftsView, PosCountersView } from './features/pos';
import { WasteManagementView } from './features/inventory';
import { BillOfMaterialsListView, QualityInspectionQmsView } from './features/manufacturing';
import { ProjectMilestonesView, TimesheetsApprovalView } from './features/projects';
import { AttendanceRosterView, LeaveApplicationsView } from './features/hrm';
import { SupportTicketsListView } from './features/crm';
import { TutorialsHub } from './features/tutorials/TutorialsHub';
import { MasterScreenInventoryView } from './features/screens/MasterScreenInventoryView';
import { IndividualScreenView } from './features/screens/IndividualScreenView';
import { BrandsView } from './features/product-management/BrandsView';
import { CategoriesManagementView } from './features/product-management/CategoriesManagementView';
import { AttributesView } from './features/product-management/AttributesView';
import { UnitsView } from './features/product-management/UnitsView';
import { ProductsView } from './features/product-management/ProductsView';
import { ProductCreateEditPage } from './features/product-management/ProductCreateEditPage';
import { BranchPricingOverridesView } from './features/product-management/BranchPricingOverridesView';
import { ProductCatalogView } from './features/product-management/ProductCatalogView';
import { ProductBundlesView } from './features/product-management/ProductBundlesView';
import { ProductBundleCreateEditPage } from './features/product-management/ProductBundleCreateEditPage';
import { ProductWorkflowGuideView } from './features/product-management/ProductWorkflowGuideView';
import { ExecutionRoadmapView } from './features/roadmap/ExecutionRoadmapView';
import { CommonSystemFeaturesView } from './features/common-system/CommonSystemFeaturesView';
import { AccountSettingsView } from './features/account/AccountSettingsView';
import { CentralApprovalHubView } from './features/approvals/CentralApprovalHubView';
import { PurchaseRequisitionApprovalView } from './features/approvals/PurchaseRequisitionApprovalView';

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
      {/* --- PUBLIC AUTHENTICATION & ACCESS ROUTES --- */}
      <Route path="/login" element={<LoginView />} />
      <Route path="/auth/login" element={<LoginView />} />
      <Route path="/auth/login/email" element={<LoginView />} />
      <Route path="/auth/login/phone" element={<LoginView />} />

      <Route path="/forgot-password" element={<ForgotPasswordView />} />
      <Route path="/auth/forgot-password" element={<ForgotPasswordView />} />
      <Route path="/reset-password" element={<ForgotPasswordView />} />
      <Route path="/auth/reset-password" element={<ForgotPasswordView />} />

      <Route path="/2fa" element={<TwoFactorAuthView />} />
      <Route path="/auth/2fa" element={<TwoFactorAuthView />} />
      <Route path="/auth/verify-otp" element={<TwoFactorAuthView />} />
      <Route path="/verify-otp" element={<TwoFactorAuthView />} />

      {/* --- PROTECTED ENTERPRISE SYSTEM ROUTES --- */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<VelzonAppLayout />}>
          {/* Default redirect to Executive Dashboard */}
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* Dashboards & Overview */}
          <Route path="dashboard" element={<ExecutiveDashboard />} />
          <Route path="dashboard/executive" element={<ExecutiveDashboard />} />
          <Route path="dashboard/company" element={<ExecutiveDashboard />} />
          <Route path="dashboard/branch" element={<ExecutiveDashboard />} />
          <Route path="dashboard/department" element={<ExecutiveDashboard />} />
          <Route path="dashboard/finance" element={<ExecutiveDashboard />} />
          <Route path="dashboard/sales" element={<ExecutiveDashboard />} />

          {/* Screen Inventory, Roadmap & Tutorials */}
          <Route
            path="screens"
            element={<MasterScreenInventoryView onSelectTutorial={() => navigate('/tutorials')} />}
          />
          <Route path="screens/:screenId" element={<IndividualScreenView />} />
          <Route path="roadmap" element={<ExecutionRoadmapView />} />
          <Route path="common-system" element={<CommonSystemFeaturesView />} />
          <Route path="tutorials" element={<TutorialsHub />} />

          {/* User Account & Security Settings */}
          <Route path="profile" element={<AccountSettingsView />} />
          <Route path="account/settings" element={<AccountSettingsView />} />
          <Route path="settings/account" element={<AccountSettingsView />} />

          {/* Product Management Module (Product / Brand / Category / Attribute / Unit CRUD, Catalog & Create/Edit Pages) */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.ProductManagement"><Outlet /></ModuleRouteGuard>}>
            <Route path="product-management" element={<ProductCatalogView />} />
            <Route path="product-management/catalog" element={<ProductCatalogView />} />
            <Route path="product-management/products" element={<ProductCatalogView />} />
            <Route path="product-management/list" element={<ProductsView />} />
            <Route path="product-management/products/list" element={<ProductsView />} />
            <Route path="product-management/products/create" element={<ProductCreateEditPage />} />
            <Route path="product-management/products/:id/edit" element={<ProductCreateEditPage />} />
            <Route path="products" element={<ProductCatalogView />} />
            <Route path="products/catalog" element={<ProductCatalogView />} />
            <Route path="catalog" element={<ProductCatalogView />} />
            <Route path="products/create" element={<ProductCreateEditPage />} />
            <Route path="products/:id/edit" element={<ProductCreateEditPage />} />
            <Route path="products/:id" element={<ProductCreateEditPage />} />
            <Route path="product-management/brands" element={<BrandsView />} />
            <Route path="product-management/categories" element={<CategoriesManagementView />} />
            <Route path="product-management/attributes" element={<AttributesView />} />
            <Route path="product-management/units" element={<UnitsView />} />
            <Route path="product-management/branch-pricing" element={<BranchPricingOverridesView />} />
            <Route path="product-management/bundles" element={<ProductBundlesView />} />
            <Route path="product-management/bundles/create" element={<ProductBundleCreateEditPage />} />
            <Route path="product-management/bundles/:id/edit" element={<ProductBundleCreateEditPage />} />
            <Route path="bundles" element={<ProductBundlesView />} />
            <Route path="bundles/create" element={<ProductBundleCreateEditPage />} />
            <Route path="bundles/:id/edit" element={<ProductBundleCreateEditPage />} />
            <Route path="product-management/workflow-guide" element={<ProductWorkflowGuideView />} />
            <Route path="products/branch-pricing" element={<BranchPricingOverridesView />} />
            <Route path="branch-pricing" element={<BranchPricingOverridesView />} />
            <Route path="brands" element={<BrandsView />} />
            <Route path="attributes" element={<AttributesView />} />
            <Route path="units" element={<UnitsView />} />
            <Route path="products-management" element={<ProductCatalogView />} />
            <Route path="products-management/catalog" element={<ProductCatalogView />} />
            <Route path="products-management/products" element={<ProductCatalogView />} />
            <Route path="products-management/brands" element={<BrandsView />} />
            <Route path="products-management/categories" element={<CategoriesManagementView />} />
            <Route path="products-management/attributes" element={<AttributesView />} />
            <Route path="products-management/units" element={<UnitsView />} />
          </Route>

          {/* Finance & General Ledger Routes */}
          <Route element={<ModuleRouteGuard moduleKey="Core.Finance"><Outlet /></ModuleRouteGuard>}>
            <Route path="finance" element={<FinancialReportsView />} />
            <Route path="finance/reports" element={<FinancialReportsView />} />
            <Route path="finance/financial-reports" element={<FinancialReportsView />} />
            <Route path="finance/coa" element={<ChartOfAccountsView />} />
            <Route path="finance/chart-of-accounts" element={<ChartOfAccountsView />} />
            <Route path="finance/journals" element={<JournalVoucherListView />} />
            <Route path="finance/journal-vouchers" element={<JournalVoucherListView />} />
            <Route path="finance/journal-entries" element={<JournalVoucherListView />} />
            <Route path="finance/ap/bills" element={<AccountsPayableBillView />} />
            <Route path="finance/ap" element={<AccountsPayableBillView />} />
            <Route path="finance/bills" element={<AccountsPayableBillView />} />
            <Route path="finance/fixed-assets" element={<FixedAssetsView />} />
            <Route path="fixedassets" element={<FixedAssetsView />} />
            <Route path="assets" element={<FixedAssetsView />} />
            <Route path="budget" element={<BudgetCostManagementView />} />
            <Route path="finance/budget" element={<BudgetCostManagementView />} />
            <Route path="finance/cost-centers" element={<BudgetCostManagementView />} />
          </Route>

          {/* Master Catalogs & Inventory WMS */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.Inventory"><Outlet /></ModuleRouteGuard>}>
            <Route path="inventory/products" element={<ProductsList />} />
            <Route path="masters/products" element={<ProductsList />} />
            <Route path="masters/catalog" element={<CatalogManagementView />} />
            <Route path="master-data/brands" element={<CatalogManagementView />} />
            <Route path="master-data/attributes" element={<CatalogManagementView />} />
            <Route path="master-data/taxes" element={<CatalogManagementView />} />
            <Route path="categories" element={<CategoriesView />} />
            <Route path="masters/categories" element={<CategoriesView />} />
            <Route path="master-data/categories" element={<CategoriesView />} />
            <Route path="inventory/warehouses" element={<Navigate to="/organization/warehouses" replace />} />
            <Route path="warehouses" element={<Navigate to="/organization/warehouses" replace />} />
            <Route path="inventory/stock" element={<StockBalancesView />} />
            <Route path="stock" element={<StockBalancesView />} />
            <Route path="inventory/balances" element={<StockBalancesView />} />
            <Route path="stock/transfers" element={<TransferManagementView />} />
            <Route path="inventory/adjustments" element={<StockBalancesView />} />
            <Route path="inventory/wastes" element={<WasteManagementView />} />
            <Route path="inventory/scrap" element={<WasteManagementView />} />
            <Route path="wastes" element={<WasteManagementView />} />
            <Route path="inventory/transfer-request" element={<TransferRequestListView />} />
            <Route path="inventory/transfer-requests" element={<TransferRequestListView />} />
            <Route path="transfer-request" element={<TransferRequestListView />} />
            <Route path="inventory/transfers" element={<TransferManagementView />} />
            <Route path="transfers" element={<TransferManagementView />} />
          </Route>

          {/* Sales & Distribution */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.Sales"><Outlet /></ModuleRouteGuard>}>
            <Route path="sales" element={<SalesOrdersList />} />
            <Route path="sales/orders" element={<SalesOrdersList />} />
            <Route path="sales/orders/create" element={<SalesOrderCreateEditView />} />
            <Route path="sales/orders/:id" element={<SalesOrderDetailView />} />
            <Route path="sales/orders/:id/edit" element={<SalesOrderCreateEditView />} />
            <Route path="sales/sales-orders" element={<SalesOrdersList />} />
            <Route path="quotations" element={<QuotationsListView />} />
            <Route path="quotations/create" element={<SalesQuotationCreateEditView />} />
            <Route path="quotations/:id" element={<SalesQuotationDetailView />} />
            <Route path="quotations/:id/edit" element={<SalesQuotationCreateEditView />} />
            <Route path="sales/quotations" element={<QuotationsListView />} />
            <Route path="sales/quotations/create" element={<SalesQuotationCreateEditView />} />
            <Route path="sales/quotations/:id" element={<SalesQuotationDetailView />} />
            <Route path="sales/quotations/:id/edit" element={<SalesQuotationCreateEditView />} />
            <Route path="sales/challans" element={<DeliveryChallansView />} />
            <Route path="sales/delivery-challans" element={<DeliveryChallansView />} />
            <Route path="delivery-challans" element={<DeliveryChallansView />} />
            <Route path="sales/delivery-schedule" element={<DeliveryScheduleView />} />
            <Route path="sales/collections" element={<SalesCollectionsView />} />
            <Route path="sales/field-collections" element={<FieldCollectionsView />} />
            <Route path="sales/targets" element={<SalesTargetsView />} />
            <Route path="sales/workflow-guide" element={<SalesWorkflowGuideView />} />
            <Route path="sales/returns" element={<ReturnsManagementView />} />
            <Route path="sales/rma" element={<WarrantyManagementView />} />
            <Route path="sales/warranties" element={<WarrantyManagementView />} />
            <Route path="sales/warranty" element={<WarrantyManagementView />} />
            <Route path="warranties" element={<WarrantyManagementView />} />
            <Route path="warranty-claims" element={<WarrantyManagementView />} />
            <Route path="customers" element={<CustomerMasterView />} />
            <Route path="masters/customers" element={<CustomerMasterView />} />
          </Route>

          {/* Procurement & Purchasing */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.Procurement"><Outlet /></ModuleRouteGuard>}>
            <Route path="purchasing/workflow-guide" element={<PurchaseWorkflowGuideView />} />
            <Route path="purchasing/how-it-works" element={<PurchaseWorkflowGuideView />} />
            <Route path="procurement/workflow-guide" element={<PurchaseWorkflowGuideView />} />
            <Route path="purchasing" element={<PurchasesListView />} />
            <Route path="purchasing/purchases" element={<PurchasesListView />} />
            <Route path="purchasing/purchases/all" element={<PurchasesListView />} />
            <Route path="purchases" element={<PurchasesListView />} />
            <Route path="purchasing/purchases/create" element={<PurchaseCreateEditView />} />
            <Route path="purchasing/create" element={<PurchaseCreateEditView />} />
            <Route path="purchasing/purchases/:id/edit" element={<PurchaseCreateEditView />} />
            <Route path="purchasing/purchases/:id" element={<PurchaseDetailsView />} />
            <Route path="purchases/:id" element={<PurchaseDetailsView />} />
            {/* Purchase Orders (100% Replicated from e-commerce & inventory system) */}
            <Route path="purchasing/orders" element={<PurchaseOrdersAllView />} />
            <Route path="purchasing/orders/all" element={<PurchaseOrdersAllView />} />
            <Route path="purchase-orders" element={<PurchaseOrdersAllView />} />
            <Route path="purchase-orders/all" element={<PurchaseOrdersAllView />} />
            <Route path="purchasing/orders/create" element={<PurchaseOrderCreateEditView />} />
            <Route path="purchase-orders/create" element={<PurchaseOrderCreateEditView />} />
            <Route path="purchasing/orders/:id/edit" element={<PurchaseOrderCreateEditView />} />
            <Route path="purchase-orders/:id/edit" element={<PurchaseOrderCreateEditView />} />
            <Route path="purchasing/orders/:id" element={<PurchaseOrderDetailView />} />
            <Route path="purchase-orders/:id" element={<PurchaseOrderDetailView />} />
            <Route path="purchasing/orders/:id/receive" element={<GoodsReceiptInwardView />} />
            <Route path="purchasing/grn/new" element={<GoodsReceiptInwardView />} />
            <Route path="purchasing/grn/:id/edit" element={<GoodsReceiptInwardView />} />
            <Route path="purchasing/grn/:poId" element={<GoodsReceiptInwardView />} />

            {/* Purchase Payments (100% Replicated from e-commerce & inventory system) */}
            <Route path="purchasing/payments" element={<PurchasePaymentsListView />} />
            <Route path="purchasing/payments/all" element={<PurchasePaymentsListView />} />
            <Route path="purchase-payments" element={<PurchasePaymentsListView />} />
            <Route path="purchasing/payments/:id" element={<PurchasePaymentDetailView />} />
            <Route path="purchase-payments/:id" element={<PurchasePaymentDetailView />} />
            {/* Purchase Requisitions */}
            <Route path="purchasing/requisitions" element={<PurchaseRequisitionsListView />} />
            <Route path="purchasing/requisitions/all" element={<PurchaseRequisitionsListView />} />
            <Route path="purchase-requisitions" element={<PurchaseRequisitionsListView />} />
            <Route path="purchasing/requisitions/create" element={<PurchaseRequisitionCreateEditView />} />
            <Route path="purchase-requisitions/create" element={<PurchaseRequisitionCreateEditView />} />
            <Route path="purchasing/requisitions/:id/edit" element={<PurchaseRequisitionCreateEditView />} />
            <Route path="purchase-requisitions/:id/edit" element={<PurchaseRequisitionCreateEditView />} />
            <Route path="purchasing/requisitions/:id" element={<PurchaseRequisitionDetailView />} />
            <Route path="purchase-requisitions/:id" element={<PurchaseRequisitionDetailView />} />

            {/* Supplier Quotations & Comparisons */}
            <Route path="purchasing/quotations" element={<SupplierQuotationsListView />} />
            <Route path="purchasing/quotations/all" element={<SupplierQuotationsListView />} />
            <Route path="purchasing/supplier-quotations" element={<SupplierQuotationsListView />} />
            <Route path="procurement/quotations" element={<SupplierQuotationsListView />} />
            <Route path="quotations/supplier" element={<SupplierQuotationsListView />} />
            <Route path="purchasing/quotations/create" element={<SupplierQuotationCreateEditView />} />
            <Route path="purchasing/quotations/:id/edit" element={<SupplierQuotationCreateEditView />} />
            <Route path="purchasing/quotations/:id" element={<SupplierQuotationDetailView />} />
            <Route path="purchasing/quotations/compare" element={<Navigate to="/purchasing/advance-comparative-statement" replace />} />
            <Route path="quotation-comparison" element={<Navigate to="/purchasing/advance-comparative-statement" replace />} />
            <Route path="purchasing/advance-comparative-statement" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/advance-comparative-statement/:rfqId" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/acs" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/acs/:rfqId" element={<AdvanceComparativeStatementView />} />
            <Route path="advance-comparative-statement" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/comparative-statements" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/comparative-statements/:rfqId" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/cs" element={<AdvanceComparativeStatementView />} />
            <Route path="comparative-statements" element={<AdvanceComparativeStatementView />} />
            <Route path="purchasing/returns" element={<PurchaseReturnView />} />
            <Route path="purchase-returns" element={<PurchaseReturnView />} />
            <Route path="purchasing/rfqs" element={<RfqTenderView />} />
            <Route path="purchasing/tenders" element={<RfqTenderView />} />
            <Route path="rfqs" element={<RfqTenderView />} />
            <Route path="purchasing/rfqs/create" element={<RfqCreateEditView />} />
            <Route path="rfqs/create" element={<RfqCreateEditView />} />
            <Route path="purchasing/rfqs/:id/edit" element={<RfqCreateEditView />} />
            <Route path="rfqs/:id/edit" element={<RfqCreateEditView />} />
            <Route path="purchasing/rfqs/:id" element={<RfqDetailView />} />
            <Route path="purchasing/tenders/:id" element={<RfqDetailView />} />
            <Route path="rfqs/:id" element={<RfqDetailView />} />
            <Route path="purchasing/suppliers" element={<SuppliersView />} />
            <Route path="suppliers" element={<SuppliersView />} />
            <Route path="masters/suppliers" element={<SuppliersView />} />
            <Route path="vendors" element={<SuppliersView />} />

            {/* Extended Enterprise Procurement Modules (Phases 2-14) */}
            <Route path="purchasing/dashboard" element={<ProcurementDashboardView />} />
            <Route path="procurement/dashboard" element={<ProcurementDashboardView />} />
            <Route path="purchasing/grn" element={<GoodsReceivedNoteListView />} />
            <Route path="purchasing/grn/detail/:id" element={<GoodsReceivedNoteDetailView />} />
            <Route path="purchasing/3-way-match" element={<Navigate to="/purchasing/reports/ctrl-three-way-match" replace />} />
            <Route path="procurement/3-way-match" element={<Navigate to="/purchasing/reports/ctrl-three-way-match" replace />} />
            <Route path="purchasing/matching" element={<Navigate to="/purchasing/reports/ctrl-three-way-match" replace />} />
            <Route path="purchasing/evaluations" element={<Navigate to="/purchasing/reports/sup-performance" replace />} />
            <Route path="procurement/evaluations" element={<Navigate to="/purchasing/reports/sup-performance" replace />} />
            <Route path="purchasing/supplier-performance" element={<Navigate to="/purchasing/reports/sup-performance" replace />} />
            <Route path="purchasing/imports" element={<ImportProcurementView />} />
            <Route path="procurement/imports" element={<ImportProcurementView />} />
            <Route path="purchasing/lc" element={<ImportProcurementView />} />
            <Route path="purchasing/approvals" element={<ApprovalWorkflowBuilderView />} />
            <Route path="procurement/approvals" element={<ApprovalWorkflowBuilderView />} />
            <Route path="purchasing/approval-workflows" element={<ApprovalWorkflowBuilderView />} />
            <Route path="purchasing/reports" element={<PurchaseReportsHubView />} />
            <Route path="purchasing/reports/:reportKey" element={<PurchaseReportsHubView />} />
            <Route path="procurement/reports" element={<PurchaseReportsHubView />} />
            <Route path="procurement/reports/:reportKey" element={<PurchaseReportsHubView />} />
          </Route>

          {/* Operations & Logistics TMS */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.Logistics"><Outlet /></ModuleRouteGuard>}>
            <Route path="operations" element={<LogisticsAndDmsView />} />
            <Route path="logistics" element={<LogisticsAndDmsView />} />
            <Route path="fleet" element={<LogisticsAndDmsView />} />
          </Route>

          {/* POS & E-Commerce */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.POS"><Outlet /></ModuleRouteGuard>}>
            <Route path="pos" element={<PosTerminalView />} />
            <Route path="pos/terminal" element={<PosTerminalView />} />
            <Route path="pos/counters" element={<Navigate to="/organization/counters" replace />} />
            <Route path="pos/cash-movements" element={<Navigate to="/organization/counters" replace />} />
            <Route path="pos/counter-management" element={<Navigate to="/organization/counters" replace />} />
            <Route path="counters" element={<Navigate to="/organization/counters" replace />} />
            <Route path="pos/shifts" element={<PosShiftsView />} />
            <Route path="pos/z-reports" element={<PosShiftsView />} />
            <Route path="ecommerce" element={<EcommerceStorefrontView />} />
            <Route path="ecommerce/storefront" element={<EcommerceStorefrontView />} />
            <Route path="ecommerce/sales" element={<EcomSalesListView />} />
            <Route path="ecommerce/sales/add" element={<EcomAddEditSaleView />} />
            <Route path="ecommerce/sales/:id" element={<EcomSaleDetailView />} />
            <Route path="ecommerce/sales/:id/edit" element={<EcomAddEditSaleView />} />
            <Route path="ecommerce/sales-carts" element={<EcomSalesCartsListView />} />
            <Route path="ecommerce/sales-carts/create" element={<EcomSalesCartFormView />} />
            <Route path="ecommerce/sales-carts/:id" element={<EcomSalesCartDetailView />} />
            <Route path="ecommerce/sales-carts/:id/edit" element={<EcomSalesCartFormView />} />
            <Route path="ecommerce/orders" element={<EcomOrdersListView />} />
            <Route path="ecommerce/sale-returns" element={<EcomSaleReturnsView />} />
            <Route path="ecommerce/customers" element={<EcomCustomersView />} />
            <Route path="ecommerce/warranty-claims" element={<EcomWarrantyClaimsView />} />
          </Route>

          {/* Manufacturing & QMS */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.Manufacturing"><Outlet /></ModuleRouteGuard>}>
            <Route path="manufacturing" element={<ManufacturingView />} />
            <Route path="manufacturing/orders" element={<ManufacturingView />} />
            <Route path="manufacturing/bom" element={<BillOfMaterialsListView />} />
            <Route path="bom" element={<BillOfMaterialsListView />} />
            <Route path="manufacturing/qms" element={<QualityInspectionQmsView />} />
            <Route path="manufacturing/quality" element={<QualityInspectionQmsView />} />
            <Route path="quality" element={<QualityInspectionQmsView />} />
          </Route>

          {/* Projects & Timesheets */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.Projects"><Outlet /></ModuleRouteGuard>}>
            <Route path="projects" element={<ProjectsView />} />
            <Route path="projects/milestones" element={<ProjectMilestonesView />} />
            <Route path="projects/timesheets" element={<TimesheetsApprovalView />} />
            <Route path="timesheets" element={<TimesheetsApprovalView />} />
          </Route>

          {/* Human Resources Management (HRM) */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.HRM"><Outlet /></ModuleRouteGuard>}>
            <Route path="hrm" element={<HrmView />} />
            <Route path="hrm/employees" element={<HrmView />} />
            <Route path="employees" element={<HrmView />} />
            <Route path="hrm/attendance" element={<AttendanceRosterView />} />
            <Route path="attendance" element={<AttendanceRosterView />} />
            <Route path="hrm/leaves" element={<LeaveApplicationsView />} />
            <Route path="leaves" element={<LeaveApplicationsView />} />
          </Route>

          {/* CRM & Customer Support */}
          <Route element={<ModuleRouteGuard moduleKey="Feature.CRM"><Outlet /></ModuleRouteGuard>}>
            <Route path="crm" element={<CrmPipelineView />} />
            <Route path="crm/pipeline" element={<CrmPipelineView />} />
            <Route path="crm/leads" element={<CrmPipelineView />} />
            <Route path="crm/tickets" element={<SupportTicketsListView />} />
            <Route path="support" element={<SupportTicketsListView />} />
            <Route path="tickets" element={<SupportTicketsListView />} />
            <Route path="contracts" element={<ContractManagementView />} />
            <Route path="legal" element={<ContractManagementView />} />
          </Route>

          {/* Courier Management Module (Pathao & Steadfast Integration) */}
          <Route path="courier" element={<CourierDashboard />} />
          <Route path="courier/dashboard" element={<CourierDashboard />} />
          <Route path="courier/shipments" element={<ShipmentsListView />} />
          <Route path="courier/shipments/create" element={<CreateShipmentView />} />
          <Route path="courier/accounts" element={<CourierAccountsView />} />
          <Route path="courier/cod" element={<CodSettlementsView />} />
          <Route path="courier/returns" element={<CourierReturnsView />} />
          <Route path="courier/reports" element={<CourierDashboard />} />

          {/* Workflows, Approvals, Analytics, Collaboration & Legal */}
          <Route path="approvals" element={<CentralApprovalHubView />} />
          <Route path="approvals/hub" element={<CentralApprovalHubView />} />
          <Route path="approvals/purchase-requisitions" element={<PurchaseRequisitionApprovalView />} />
          <Route path="approvals/center" element={<ApprovalsCenterView />} />
          <Route path="approvals/pending" element={<ApprovalsCenterView />} />
          <Route path="approvals/history" element={<ApprovalsCenterView />} />
          <Route path="workflows" element={<WorkflowAndBpmView />} />
          <Route path="bpm" element={<WorkflowAndBpmView />} />
          <Route path="analytics" element={<AnalyticsAndBiView />} />
          <Route path="bi" element={<AnalyticsAndBiView />} />
          <Route path="reports" element={<AnalyticsAndBiView />} />
          <Route path="collaboration" element={<CollaborationAndCalendarView />} />
          <Route path="calendar" element={<CollaborationAndCalendarView />} />
          <Route path="contracts" element={<ContractManagementView />} />
          <Route path="legal" element={<ContractManagementView />} />
          <Route path="governance" element={<RiskComplianceView />} />
          <Route path="compliance" element={<RiskComplianceView />} />
          <Route path="risk" element={<RiskComplianceView />} />
          <Route path="audit" element={<RiskComplianceView />} />

          {/* Security, Users, Roles & Active Sessions */}
          <Route path="organization/users" element={<OrganizationHubView initialTab="users" />} />
          <Route path="security/users" element={<Navigate to="/organization/users" replace />} />
          <Route path="admin/users" element={<Navigate to="/organization/users" replace />} />
          <Route path="users" element={<Navigate to="/organization/users" replace />} />
          <Route path="organization/roles" element={<OrganizationHubView initialTab="roles" />} />
          <Route path="security/roles" element={<Navigate to="/organization/roles" replace />} />
          <Route path="admin/roles" element={<Navigate to="/organization/roles" replace />} />
          <Route path="roles" element={<Navigate to="/organization/roles" replace />} />
          {/* Security Permissions Matrix Dedicated Page */}
          <Route path="security/permissions-matrix" element={<RolePermissionMatrixView />} />
          <Route path="security/permissions" element={<RolePermissionMatrixView />} />
          <Route path="organization/roles/permissions-matrix" element={<RolePermissionMatrixView />} />
          <Route path="admin/permissions/matrix" element={<RolePermissionMatrixView />} />
          <Route path="permissions-matrix" element={<RolePermissionMatrixView />} />
          <Route path="profile/sessions" element={<ActiveSessionsView />} />
          <Route path="sessions" element={<ActiveSessionsView />} />
          <Route path="profile/login-history" element={<ActiveSessionsView />} />

          {/* Platform, SaaS & Organization Management */}
          <Route path="modules" element={<ModulesMarketplace />} />
          <Route path="marketplace" element={<ModulesMarketplace />} />
          <Route path="saas" element={<SaasAndComplianceView />} />
          <Route path="subscription" element={<SaasAndComplianceView />} />

          {/* Organization Management Hub & Sub-modules */}
          <Route path="organization" element={<OrganizationHubView initialTab="company" />} />
          <Route path="organization/company" element={<OrganizationHubView initialTab="company" />} />
          <Route path="organization/companies" element={<Navigate to="/organization/company" replace />} />
          <Route path="company" element={<Navigate to="/organization/company" replace />} />
          <Route path="companies" element={<Navigate to="/organization/company" replace />} />

          <Route path="organization/branches" element={<OrganizationHubView initialTab="branches" />} />
          <Route path="branches" element={<Navigate to="/organization/branches" replace />} />
          <Route path="org/branches" element={<Navigate to="/organization/branches" replace />} />

          <Route path="organization/warehouses" element={<OrganizationHubView initialTab="warehouses" />} />
          <Route path="organization/bins" element={<OrganizationHubView initialTab="bins" />} />
          <Route path="inventory/bins" element={<Navigate to="/organization/bins" replace />} />

          <Route path="organization/counters" element={<OrganizationHubView initialTab="counters" />} />

          <Route path="org/departments" element={<DepartmentListView />} />
          <Route path="departments" element={<DepartmentListView />} />

          {/* Universal Screen Route Resolver: Matches any path from the 1,250+ screen inventory */}
          <Route path="*" element={<IndividualScreenView />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
