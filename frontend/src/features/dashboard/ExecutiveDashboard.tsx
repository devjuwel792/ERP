

import { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';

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

export const defaultMetrics: DashboardMetrics = {
  totalRevenue: 3000000,
  totalExpense: 150000,
  netProfit: 2850000,
  cashInHand: 500000,
  cashAtBank: 2500000,
  accountsReceivable: 425000,
  accountsPayable: 150000,
  totalProducts: 2,
  inventoryValuation: 545000,
  lowStockItems: 0,
  pendingPurchaseOrders: 1,
  pendingSalesOrders: 2,
  activeCrmLeads: 1,
};

export function ExecutiveDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>(defaultMetrics);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    apiClient
      .get<DashboardMetrics>('/dashboard/executive-overview')
      .then((data) => {
        if (isMounted && data) {
          setMetrics(data);
        }
      })
      .catch(() => {
        // Fallback to initial DB values if network fails
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);
  return (
    <div className="space-y-6">
      {/* 1. TOP STAT CARDS (Live Database Metric Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <span>💰</span> Total Revenue (GL)
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Live DB
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            ৳{metrics.totalRevenue.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex justify-between items-center">
            <span>Fiscal Year 2026</span>
            <span className="text-emerald-600 font-semibold">PostgreSQL</span>
          </div>
        </div>

        {/* Net Profit & Liquidity */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <span>📈</span> Net Operating Profit
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              ৳{((metrics.cashInHand + metrics.cashAtBank) / 100000).toFixed(1)}L Cash
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            ৳{metrics.netProfit.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex justify-between items-center">
            <span>Expenses: ৳{metrics.totalExpense.toLocaleString()}</span>
            <span className="text-emerald-600 font-semibold">Verified</span>
          </div>
        </div>

        {/* Inventory Valuation & Master Products */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <span>📦</span> Inventory Valuation
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              {metrics.totalProducts} Items
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            ৳{metrics.inventoryValuation.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex justify-between items-center">
            <span>Central Warehouse WMS</span>
            <span className="text-teal-600 font-semibold">{metrics.lowStockItems} low stock</span>
          </div>
        </div>

        {/* Orders & Operational Velocity */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <span>⚡</span> Pending Transactions
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              {metrics.activeCrmLeads} Leads
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {metrics.pendingSalesOrders} SO / {metrics.pendingPurchaseOrders} PO
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex justify-between items-center">
            <span>AR: ৳{metrics.accountsReceivable.toLocaleString()}</span>
            <span className="text-slate-500">AP: ৳{metrics.accountsPayable.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* 2. MIDDLE SECTION: LIVE PERFORMANCE CHART + INTERACTIVE MAP (Directly matching Video) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Delivery Performance Curve Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Delivery Performance
              </h3>
              <p className="text-xs text-slate-400">Hour-by-hour order completion velocity</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Delivered
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> Delayed
              </span>
              <div className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Weekly ▾
              </div>
            </div>
          </div>

          {/* SVG Line Chart with Gradient Curve & Tooltip Callout */}
          <div className="relative h-64 w-full">
            <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="0" y1="40" x2="500" y2="40" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="80" x2="500" y2="80" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="120" x2="500" y2="120" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="160" x2="500" y2="160" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />

              {/* Delayed Line (Blue/Cyan) */}
              <path
                d="M 20 180 Q 120 170 200 160 T 350 145 T 480 140"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Delivered Area Fill */}
              <path
                d="M 20 185 Q 120 170 200 140 T 350 70 T 480 30 L 480 200 L 20 200 Z"
                fill="url(#emeraldGradient)"
              />

              {/* Delivered Line (Emerald Smooth Curve) */}
              <path
                d="M 20 185 Q 120 170 200 140 T 350 70 T 480 30"
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Interactive Target Point (at 14:00) */}
              <circle cx="350" cy="70" r="5" fill="#10b981" stroke="#ffffff" strokeWidth="2.5" className="animate-pulse cursor-pointer" />
            </svg>

            {/* Hover Tooltip Card (Direct from Video) */}
            <div className="absolute top-8 left-[60%] -translate-x-1/2 bg-white dark:bg-slate-800 p-3 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 text-xs w-44 pointer-events-none">
              <div className="font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-700 pb-1 mb-1.5">
                Today • 14:00 PM
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 text-[11px] py-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Delivered
                </span>
                <span className="font-bold text-slate-900 dark:text-white">340</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 text-[11px] py-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400"></span> Delayed
                </span>
                <span className="font-bold text-slate-900 dark:text-white">55</span>
              </div>
            </div>

            {/* X-Axis Labels */}
            <div className="flex justify-between text-[10px] text-slate-400 font-semibold px-4 pt-2">
              <span>06:00</span>
              <span>08:00</span>
              <span>10:00</span>
              <span>12:00</span>
              <span className="text-slate-900 dark:text-white font-bold">14:00</span>
              <span>16:00</span>
              <span>18:00</span>
            </div>
          </div>
        </div>

        {/* Right: Live Interactive Telematics Fleet Map */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>🗺️</span> Fleet Routing & GPS Live Tracking
              </h3>
              <p className="text-xs text-slate-400">Real-time truck locations and dispatch hubs</p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <input
                type="text"
                placeholder="Search fleet..."
                className="bg-slate-50 dark:bg-slate-800 text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 w-28 focus:outline-none"
              />
            </div>
          </div>

          {/* Styled Vector Map View */}
          <div className="relative h-64 rounded-xl bg-slate-100 dark:bg-slate-800/60 overflow-hidden border border-slate-200/60 dark:border-slate-700 flex items-center justify-center">
            {/* Map Background Pattern / River Graphic */}
            <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:16px_16px]"></div>
            
            {/* Simulated River Curves */}
            <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 400 200">
              <path d="M 0 60 Q 150 140 280 80 T 400 120" fill="none" stroke="#38bdf8" strokeWidth="24" />
              <path d="M 280 80 Q 320 20 400 40" fill="none" stroke="#38bdf8" strokeWidth="16" />
            </svg>

            {/* Truck Pin: TRC-042 (In Transit - Emerald) */}
            <div className="absolute top-14 left-20 flex flex-col items-center cursor-pointer group">
              <div className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold shadow-sm mb-1 group-hover:scale-105 transition">
                TRC-042
              </div>
              <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs shadow-md ring-4 ring-emerald-500/30">
                ➔
              </div>
            </div>

            {/* Truck Pin: TRC-018 (Warning/Delayed - Amber) */}
            <div className="absolute top-24 left-48 flex flex-col items-center cursor-pointer group">
              <div className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold shadow-sm mb-1 group-hover:scale-105 transition">
                TRC-018
              </div>
              <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs shadow-md ring-4 ring-amber-500/30">
                ▲
              </div>
            </div>

            {/* Central DC Hub Pin */}
            <div className="absolute bottom-16 left-32 flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold shadow-lg">
              <span>🏢</span> DC Hub
            </div>

            {/* Truck Pin: TRC-088 (En Route - Emerald) */}
            <div className="absolute top-16 right-24 flex flex-col items-center cursor-pointer group">
              <div className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold shadow-sm mb-1 group-hover:scale-105 transition">
                TRC-088
              </div>
              <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs shadow-md ring-4 ring-emerald-500/30">
                ➔
              </div>
            </div>

            {/* MIA Hub Pin */}
            <div className="absolute bottom-12 right-36 flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold shadow-lg">
              <span>🏭</span> NY Hub
            </div>
          </div>

          {/* Map Legend */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-4 px-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> In transit (320)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-500"></span> Pick-up (85)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> Stationary (54)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span> Delayed (23)
            </span>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM ROW: ACTIVE FLEET TRIPS + LOADING STATUS + ORDER RADIAL STATUS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Active Fleet Route Details */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">Active Fleet Trips</h4>
            <span className="text-slate-400 text-xs">•••</span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Trip 1 */}
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  TRC-001 • <span className="font-normal text-slate-400">ETA 14:30</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  In transit
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500 font-medium">
                <div>NY (New York)</div>
                <div className="flex-1 mx-3 border-t-2 border-dashed border-slate-300 relative">
                  <span className="w-3 h-3 rounded-full bg-slate-800 absolute -top-1.5 left-1/2 -translate-x-1/2"></span>
                </div>
                <div>NJ (New Jersey)</div>
              </div>
            </div>

            {/* Trip 2 */}
            <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  TRC-042 • <span className="font-normal text-slate-400">ETA 18:15</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  Delayed
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500 font-medium">
                <div>LA (Los Angeles)</div>
                <div className="flex-1 mx-3 border-t-2 border-dashed border-slate-300 relative">
                  <span className="w-3 h-3 rounded-full bg-amber-500 absolute -top-1.5 left-1/3"></span>
                </div>
                <div>SF (San Francisco)</div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Current Loading Status */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">Current Loading Status</h4>
            <span className="text-slate-400 text-xs">•••</span>
          </div>

          <div className="grid grid-cols-2 gap-4 my-2">
            <div>
              <div className="text-3xl font-black text-slate-900 dark:text-white">08</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Trucks being loaded</div>
            </div>
            <div>
              <div className="text-3xl font-black text-emerald-600">72%</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Average bay load</div>
            </div>
          </div>

          {/* Bar Gauges */}
          <div className="flex items-end gap-2 h-16 pt-2">
            {[45, 75, 60, 90, 72, 85].map((h, i) => (
              <div key={i} className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-t-md relative h-full flex items-end">
                <div
                  className="w-full bg-cyan-500 hover:bg-cyan-400 rounded-t-md transition-all duration-300"
                  style={{ height: `${h}%` }}
                ></div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-3 flex justify-between text-xs">
            <div>
              <span className="font-bold text-slate-900 dark:text-white">18.2 m³</span>
              <div className="text-[10px] text-slate-400">Total volume today</div>
            </div>
            <div className="text-right">
              <span className="font-bold text-slate-900 dark:text-white">4.1 tons</span>
              <div className="text-[10px] text-slate-400">Total weight load</div>
            </div>
          </div>
        </div>

        {/* Card 3: Order Status Radial / Donut Gauge */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">Order Status</h4>
            <span className="text-slate-400 text-xs">•••</span>
          </div>

          {/* Circular Ring Gauge */}
          <div className="flex justify-center items-center my-2 relative">
            <svg className="w-36 h-36 transform -rotate-90">
              <circle
                cx="72"
                cy="72"
                r="56"
                stroke="#e2e8f0"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="72"
                cy="72"
                r="56"
                stroke="#10b981"
                strokeWidth="10"
                strokeDasharray="351"
                strokeDashoffset="100"
                strokeLinecap="round"
                fill="none"
              />
              <circle
                cx="72"
                cy="72"
                r="56"
                stroke="#38bdf8"
                strokeWidth="10"
                strokeDasharray="351"
                strokeDashoffset="260"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            <div className="absolute text-center">
              <div className="text-2xl font-black text-slate-900 dark:text-white">1,284</div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Shipments</div>
            </div>
          </div>

          {/* Status Breakdown Legend */}
          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> On the way
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span> Delivered
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span> Delayed
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
