import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  DollarSign,
  Package,
  RotateCcw,
  Truck,
  Plus,
  ArrowRight,
  ShieldCheck,
  Building2,
  FileSpreadsheet
} from 'lucide-react';
import { useGetProcurementDashboardSummaryQuery } from './purchasingApi';

export function ProcurementDashboardView() {
  const navigate = useNavigate();
  const { data: summary, isLoading, refetch } = useGetProcurementDashboardSummaryQuery();
  const [extraCharts, setExtraCharts] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('erp_access_token') || '';
    fetch('/api/v1/purchasing/reports/dashboard', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.data?.charts) {
          setExtraCharts(res.data.charts);
        }
      })
      .catch(() => {});
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const kpis = [
    {
      label: 'Purchase This Month',
      value: `৳${(summary?.totalPurchaseThisMonth || 0).toLocaleString('en-IN')}`,
      change: `${new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}`,
      isPositive: true,
      icon: DollarSign,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
    },
    {
      label: 'Annual Purchase Spend',
      value: `৳${(summary?.totalPurchaseThisYear || 0).toLocaleString('en-IN')}`,
      change: `Year ${new Date().getFullYear()}`,
      isPositive: true,
      icon: TrendingUp,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800'
    },
    {
      label: 'Pending Requisitions',
      value: summary?.pendingRequisitions || 0,
      change: 'Awaiting Department Approval',
      isPositive: false,
      icon: Clock,
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      action: () => navigate('/purchase-requisitions')
    },
    {
      label: 'Active Purchase Orders',
      value: summary?.pendingPurchaseOrders || 0,
      change: 'In Supplier Fulfillment',
      isPositive: true,
      icon: Package,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
      action: () => navigate('/purchasing/orders')
    },
    {
      label: 'Pending Approvals',
      value: summary?.pendingApprovals || 0,
      change: 'In Approval Inbox',
      isPositive: false,
      icon: ShieldCheck,
      color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
      action: () => navigate('/purchasing/approvals')
    },
    {
      label: 'Supplier Outstanding',
      value: `৳${(summary?.totalSupplierOutstanding || 0).toLocaleString('en-IN')}`,
      change: 'Accounts Payable Due',
      isPositive: false,
      icon: Building2,
      color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800',
      action: () => navigate('/purchasing/purchases')
    },
    {
      label: 'Total Goods Received',
      value: `${summary?.totalGoodsReceivedQty || 0} Units`,
      change: 'Verified via GRN',
      isPositive: true,
      icon: Truck,
      color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800',
      action: () => navigate('/purchasing/grn')
    },
    {
      label: 'Purchase Return Value',
      value: `৳${(summary?.purchaseReturnValue || 0).toLocaleString('en-IN')}`,
      change: 'Debit Notes Issued',
      isPositive: true,
      icon: RotateCcw,
      color: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800',
      action: () => navigate('/purchasing/returns')
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Procurement & Purchase Control Hub
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Enterprise end-to-end P2P lifecycle overview, real-time expenditure metrics, and supplier performance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/purchase-requisitions')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            New Requisition
          </button>
          <button
            onClick={() => navigate('/rfqs')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Float RFQ
          </button>
          <button
            onClick={() => navigate('/purchasing/grn')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-all"
          >
            <Truck className="w-3.5 h-3.5" />
            Receive GRN
          </button>
        </div>
      </div>

      {/* 8 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              onClick={kpi.action}
              className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs transition-all ${
                kpi.action ? 'cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-md' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <div className={`p-2.5 rounded-xl border ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {kpi.value}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">{kpi.change}</span>
                {kpi.action && (
                  <span className="text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-0.5">
                    View <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics & Breakdown Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Spend Trend */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Procurement Expenditure (BDT)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Spend progression across the last 6 fiscal months
              </p>
            </div>
            <button
              onClick={() => navigate('/purchasing/reports')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Full Report
            </button>
          </div>

          <div className="h-64 flex items-end gap-4 pt-6 px-2">
            {(summary?.monthlySpendTrend || []).length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                No monthly purchase data available yet.
              </div>
            ) : (
              (summary?.monthlySpendTrend || []).map((item, idx) => {
                const maxSpend = Math.max(1, ...(summary?.monthlySpendTrend || []).map((m) => Number(m.amount) || 0));
                const heightPct = Math.min(100, Math.max(10, (item.amount / maxSpend) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">
                    ৳{(item.amount / 1000).toFixed(0)}k
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-lg h-48 flex items-end p-1">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 rounded-t-md transition-all duration-500 shadow-sm"
                    ></div>
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {item.month}
                  </span>
                </div>
              );
              })
            )}
          </div>
        </div>

        {/* Spend by Category Breakdown */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="mb-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Procurement by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Budget allocation & volume distribution
            </p>
          </div>

          <div className="space-y-4">
            {(summary?.categoryDistribution || []).map((cat, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-700 dark:text-slate-200">{cat.category}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-semibold">
                    {cat.percentage}% (৳{(cat.total / 1000).toFixed(0)}k)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    style={{ width: `${cat.percentage}%` }}
                    className={`h-full rounded-full ${
                      idx === 0
                        ? 'bg-indigo-600'
                        : idx === 1
                        ? 'bg-blue-500'
                        : idx === 2
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                    }`}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Live P2P Controls Active</span>
              </div>
              <button
                onClick={() => navigate('/purchasing/reports/ctrl-three-way-match')}
                className="text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                3-Way Match Report →
              </button>
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Pending Approvals: {summary?.pendingApprovals || 0} | Pending POs: {summary?.pendingPurchaseOrders || 0} | Total GRN Qty: {summary?.totalGoodsReceivedQty || 0}
            </p>
          </div>
        </div>
      </div>

      {/* Live Supplier & Branch Analytics */}
      {extraCharts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Top Suppliers by Spend</h2>
              <button onClick={() => navigate('/purchasing/reports/sup-purchase-summary')} className="text-xs font-semibold text-indigo-600 hover:underline">
                View All →
              </button>
            </div>
            <div className="space-y-2.5">
              {(extraCharts.supplierWise || []).slice(0, 5).map((s: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{s.label}</span>
                  <span className="font-mono font-bold text-indigo-600">৳{Number(s.value || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Branch-wise Purchase Spend</h2>
              <button onClick={() => navigate('/purchasing/reports/overview-branch')} className="text-xs font-semibold text-indigo-600 hover:underline">
                View Report →
              </button>
            </div>
            <div className="space-y-2.5">
              {(extraCharts.branchWise || []).map((b: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{b.label}</span>
                  <span className="font-mono font-bold text-emerald-600">৳{Number(b.value || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

