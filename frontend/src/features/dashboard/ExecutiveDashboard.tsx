import { useTranslation } from 'react-i18next';

export interface DashboardMetrics {
  totalRevenue: number;
  totalExpense: number;
  netProfit: number;
  cashInHand: number;
  cashAtBank: number;
  accountsReceivable: number;
  accountsPayable: number;
  totalProducts: number;
  inventoryValuation: number;
  lowStockItems: number;
  pendingPurchaseOrders: number;
  pendingSalesOrders: number;
  activeCrmLeads: number;
}

const defaultMetrics: DashboardMetrics = {
  totalRevenue: 3000000,
  totalExpense: 150000,
  netProfit: 2850000,
  cashInHand: 500000,
  cashAtBank: 2500000,
  accountsReceivable: 425000,
  accountsPayable: 150000,
  totalProducts: 45,
  inventoryValuation: 4850000,
  lowStockItems: 2,
  pendingPurchaseOrders: 3,
  pendingSalesOrders: 8,
  activeCrmLeads: 12
};

export function ExecutiveDashboard() {
  const { t } = useTranslation();
  const m = defaultMetrics;

  const formatCurrency = (val: number) => {
    return '৳ ' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-lg border border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t('navDashboard')}</h2>
          <p className="text-xs text-slate-500">Live operational overview across Financials, Supply Chain, and Sales</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Real-Time Sync Active
          </span>
        </div>
      </div>

      {/* Section 1.1: Financial Performance KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricRevenue')}</span>
          <span className="text-2xl font-bold text-emerald-600 block mt-1">{formatCurrency(m.totalRevenue)}</span>
          <span className="text-xs text-emerald-500 font-medium">↑ +14.2% vs last month</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricExpense')}</span>
          <span className="text-2xl font-bold text-rose-600 block mt-1">{formatCurrency(m.totalExpense)}</span>
          <span className="text-xs text-rose-500 font-medium">↓ -4.1% operating cost</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricNetProfit')}</span>
          <span className="text-2xl font-bold text-indigo-600 block mt-1">{formatCurrency(m.netProfit)}</span>
          <span className="text-xs text-indigo-500 font-medium">95.0% Net Margin</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricCashAtBank')}</span>
          <span className="text-2xl font-bold text-blue-600 block mt-1">{formatCurrency(m.cashAtBank)}</span>
          <span className="text-xs text-slate-500 font-medium">Cash in Hand: {formatCurrency(m.cashInHand)}</span>
        </div>
      </div>

      {/* Operations & Supply Chain KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricStockValuation')}</span>
          <span className="text-xl font-bold text-slate-800 block mt-1">{formatCurrency(m.inventoryValuation)}</span>
          <span className="text-xs text-slate-500">{m.totalProducts} catalog products</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricLowStock')}</span>
          <span className="text-xl font-bold text-amber-600 block mt-1">{m.lowStockItems} items</span>
          <span className="text-xs text-amber-500">Requires reorder action</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricPendingSos')}</span>
          <span className="text-xl font-bold text-sky-600 block mt-1">{m.pendingSalesOrders} orders</span>
          <span className="text-xs text-sky-500">In fulfillment pipeline</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block uppercase tracking-wide">{t('metricActiveLeads')}</span>
          <span className="text-xl font-bold text-purple-600 block mt-1">{m.activeCrmLeads} leads</span>
          <span className="text-xs text-purple-500">High win probability</span>
        </div>
      </div>
    </div>
  );
}

