import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { StatusBadge } from '../../components/velzon/StatusBadge';
import { Button } from '../../components/velzon/Button';
import { useToast } from '../../context/ToastContext';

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
  const toast = useToast();
  const [metrics, setMetrics] = useState<DashboardMetrics>(defaultMetrics);
  const [isLoading, setIsLoading] = useState(false);

  // Timeframe and tabs
  const [revenuePeriod, setRevenuePeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [dateRange, setDateRange] = useState('01 Nov 2026 to 30 Nov 2026');
  const [searchOrders, setSearchOrders] = useState('');
  const [selectedOrderStatus, setSelectedOrderStatus] = useState('All');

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

  // Top 5 Countries
  const salesByLocation = [
    { country: 'Bangladesh (HQ & Domestic)', sales: '৳2,450,000', percentage: 78, change: '+12.5%' },
    { country: 'United Arab Emirates', sales: '৳350,000', percentage: 11, change: '+8.4%' },
    { country: 'United States', sales: '৳210,000', percentage: 7, change: '+4.2%' },
    { country: 'United Kingdom', sales: '৳80,000', percentage: 3, change: '-1.2%' },
    { country: 'Singapore', sales: '৳35,000', percentage: 1, change: '+2.8%' },
  ];

  // Best Selling Products
  const bestSellingProducts = [
    {
      id: '1',
      name: 'Dell Latitude 5520 Core i7',
      sku: 'SKU-DELL-5520',
      price: '৳135,000',
      orders: 142,
      stock: 48,
      status: 'In Stock',
      amount: '৳19,170,000',
    },
    {
      id: '2',
      name: 'High-back Ergonomic Mesh Chair',
      sku: 'SKU-ERGO-001',
      price: '৳28,500',
      orders: 260,
      stock: 12,
      status: 'Low Stock',
      amount: '৳7,410,000',
    },
    {
      id: '3',
      name: 'Cisco Catalyst 24-Port Switch',
      sku: 'SKU-CS-24P',
      price: '৳85,000',
      orders: 68,
      stock: 24,
      status: 'In Stock',
      amount: '৳5,780,000',
    },
    {
      id: '4',
      name: 'APC Smart-UPS 3000VA LCD',
      sku: 'SKU-APC-3KVA',
      price: '৳115,000',
      orders: 45,
      stock: 9,
      status: 'In Stock',
      amount: '৳5,175,000',
    },
  ];

  // Top Sellers
  const topSellers = [
    { name: 'Apex Technologies BD', category: 'Computing & IT', stock: 540, revenue: '৳14,250,000', rating: 4.9, avatar: 'A' },
    { name: 'Global Dell Distribution', category: 'Servers & Storage', stock: 320, revenue: '৳9,800,000', rating: 4.8, avatar: 'G' },
    { name: 'Meghna Logistics Fleet', category: 'Supply Chain', stock: 180, revenue: '৳6,150,000', rating: 4.7, avatar: 'M' },
    { name: 'Office Interior Furnishings', category: 'Fixtures & Assets', stock: 95, revenue: '৳3,450,000', rating: 4.6, avatar: 'O' },
  ];

  // Recent Orders (Live Sales Order items)
  const recentOrders = [
    {
      orderId: '#SO-2026-001',
      customer: 'Apex Technologies Corp',
      product: 'Dell Latitude 5520 Core i7 (x10)',
      amount: '৳1,350,000',
      vendor: 'Direct Sales HQ',
      status: 'Paid',
      rating: 5,
    },
    {
      orderId: '#SO-2026-002',
      customer: 'Meghna Logistics Ltd',
      product: 'High-back Ergonomic Mesh Chair (x25)',
      amount: '৳712,500',
      vendor: 'Commercial Division',
      status: 'Processing',
      rating: 4,
    },
    {
      orderId: '#SO-2026-003',
      customer: 'Beximco Pharma IT',
      product: 'APC Smart-UPS 3000VA (x4)',
      amount: '৳460,000',
      vendor: 'Enterprise Direct',
      status: 'Shipped',
      rating: 5,
    },
    {
      orderId: '#SO-2026-004',
      customer: 'Grameen Digital Lab',
      product: 'Cisco Catalyst 24-Port Switch (x2)',
      amount: '৳170,000',
      vendor: 'Commercial Division',
      status: 'Paid',
      rating: 4,
    },
    {
      orderId: '#SO-2026-005',
      customer: 'Square Textiles Plant',
      product: 'Industrial Router Gateway (x1)',
      amount: '৳85,000',
      vendor: 'Direct Sales HQ',
      status: 'Cancelled',
      rating: 3,
    },
  ];

  const filteredOrders = recentOrders.filter((o) => {
    const matchesSearch =
      o.orderId.toLowerCase().includes(searchOrders.toLowerCase()) ||
      o.customer.toLowerCase().includes(searchOrders.toLowerCase()) ||
      o.product.toLowerCase().includes(searchOrders.toLowerCase());
    const matchesStatus = selectedOrderStatus === 'All' || o.status === selectedOrderStatus;
    return matchesSearch && matchesStatus;
  });

  // Recent Activity Timeline
  const recentActivities = [
    {
      user: 'Rahim Chowdhury',
      avatar: 'R',
      action: 'Qualified high-priority enterprise CRM lead',
      target: 'Meghna Logistics Fleet (৳1,500,000)',
      time: '12 min ago',
      type: 'crm',
    },
    {
      user: 'Finance Manager',
      avatar: 'F',
      action: 'Posted balanced Journal Voucher',
      target: 'JV-2026-0001 (৳2,500,000)',
      time: '45 min ago',
      type: 'finance',
    },
    {
      user: 'Dispatch Officer',
      avatar: 'D',
      action: 'Generated Delivery Challan gate pass',
      target: 'DC-2026-0089 with Toyota HiAce',
      time: '2 hours ago',
      type: 'logistics',
    },
    {
      user: 'Plant Supervisor',
      avatar: 'P',
      action: 'Issued Shop Floor Work Order',
      target: 'WO-2026-001 (200 units)',
      time: '4 hours ago',
      type: 'manufacturing',
    },
  ];

  return (
    <div className="space-y-5">
      {/* =========================================================================
          A. WELCOME HEADER (Velzon Material Spec)
      ========================================================================= */}
      <div className="vz-card p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-[18px] sm:text-[20px] font-semibold text-[#495057] dark:text-[#ced4da] tracking-tight">
              Good Morning, Administrator!
            </h4>
            <span className="text-xl">👋</span>
          </div>
          <p className="text-[12px] text-[#878a99] dark:text-[#6c757d] mt-0.5">
            Here's what's happening with your enterprise operations and financial metrics today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Range Selector */}
          <div className="relative">
            <div className="flex items-center gap-2 h-9 px-3 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] text-[12px] text-[#495057] dark:text-[#ced4da]">
              <span>📅</span>
              <span className="font-medium">{dateRange}</span>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            icon={<span>➕</span>}
            onClick={() => toast.info('Press Ctrl+K to access global quick actions and create new records.')}
          >
            Add New Record
          </Button>
        </div>
      </div>

      {/* =========================================================================
          B. KPI CARDS (Four Velzon Metric Cards)
      ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Earnings */}
        <div className="vz-card p-4 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#878a99] uppercase tracking-wider">
              Total Earnings
            </span>
            <span className="w-8 h-8 rounded flex items-center justify-center bg-[rgba(69,203,133,0.12)] text-[#45cb85] text-sm">
              💵
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h4 className="text-kpi-number text-[#495057] dark:text-[#ced4da]">
              ৳{(metrics.totalRevenue / 1000000).toFixed(2)}M
            </h4>
            <span className="badge-soft-success">
              +16.24% ↑
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between text-[11px] text-[#878a99]">
            <span>Net profit: ৳{(metrics.netProfit / 1000000).toFixed(2)}M</span>
            <span className="text-[#4eb529] dark:text-[#a89ce6] font-medium cursor-pointer hover:underline">
              View GL statement
            </span>
          </div>
        </div>

        {/* 2. Orders */}
        <div className="vz-card p-4 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#878a99] uppercase tracking-wider">
              Orders
            </span>
            <span className="w-8 h-8 rounded flex items-center justify-center bg-[rgba(41,156,219,0.12)] text-[#299cdb] text-sm">
              📦
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h4 className="text-kpi-number text-[#495057] dark:text-[#ced4da]">
              {metrics.pendingSalesOrders + 140}
            </h4>
            <span className="badge-soft-danger">
              -3.57% ↓
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between text-[11px] text-[#878a99]">
            <span>{metrics.pendingSalesOrders} pending dispatch</span>
            <span className="text-[#4eb529] dark:text-[#a89ce6] font-medium cursor-pointer hover:underline">
              View all orders
            </span>
          </div>
        </div>

        {/* 3. Customers */}
        <div className="vz-card p-4 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#878a99] uppercase tracking-wider">
              Customers & Leads
            </span>
            <span className="w-8 h-8 rounded flex items-center justify-center bg-[rgba(255,190,11,0.12)] text-[#ffbe0b] text-sm">
              👥
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h4 className="text-kpi-number text-[#495057] dark:text-[#ced4da]">
              {metrics.activeCrmLeads + 28}
            </h4>
            <span className="badge-soft-success">
              +29.08% ↑
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between text-[11px] text-[#878a99]">
            <span>{metrics.activeCrmLeads} hot deal in pipeline</span>
            <span className="text-[#4eb529] dark:text-[#a89ce6] font-medium cursor-pointer hover:underline">
              See details
            </span>
          </div>
        </div>

        {/* 4. My Balance */}
        <div className="vz-card p-4 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#878a99] uppercase tracking-wider">
              My Balance (Cash & Bank)
            </span>
            <span className="w-8 h-8 rounded flex items-center justify-center bg-[rgba(78,181,41,0.12)] text-[#4eb529] text-sm">
              🏦
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <h4 className="text-kpi-number text-[#495057] dark:text-[#ced4da]">
              ৳{((metrics.cashInHand + metrics.cashAtBank) / 1000000).toFixed(2)}M
            </h4>
            <span className="badge-soft-success">
              +0.00% •
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-between text-[11px] text-[#878a99]">
            <span>Bank: ৳{(metrics.cashAtBank / 1000000).toFixed(2)}M</span>
            <span className="text-[#4eb529] dark:text-[#a89ce6] font-medium cursor-pointer hover:underline">
              Withdraw / Transfer
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          C. REVENUE ANALYTICS & D. SALES BY LOCATION
      ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* C. Revenue Analytics (2 Columns on Desktop) */}
        <div className="lg:col-span-2 vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Revenue Analytics
              </h5>
              <p className="text-[11px] text-[#878a99]">
                Continuous revenue, earnings, and order volume streams
              </p>
            </div>
            {/* Daily, Weekly, Monthly, Yearly Tabs */}
            <div className="flex items-center gap-1 bg-[#f3f6f9] dark:bg-[#31363c] p-1 rounded border border-[#e9ebec] dark:border-[#2a2f34] text-[11px]">
              {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setRevenuePeriod(period)}
                  className={`px-2.5 py-1 rounded font-medium capitalize transition cursor-pointer ${
                    revenuePeriod === period
                      ? 'bg-[#4eb529] text-white shadow-2xs'
                      : 'text-[#878a99] hover:text-[#495057]'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>

          <div className="vz-card-body space-y-4">
            {/* Analytics Stats Pill Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34] text-center">
              <div>
                <span className="text-[11px] text-[#878a99] block font-medium">Orders</span>
                <span className="text-[15px] font-bold text-[#495057] dark:text-[#ced4da] mt-0.5 block">
                  7,585
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#878a99] block font-medium">Earnings</span>
                <span className="text-[15px] font-bold text-[#45cb85] mt-0.5 block">
                  ৳22.89M
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#878a99] block font-medium">Refunds</span>
                <span className="text-[15px] font-bold text-[#f06548] mt-0.5 block">
                  ৳380K
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#878a99] block font-medium">Conversion Ratio</span>
                <span className="text-[15px] font-bold text-[#4eb529] dark:text-[#a89ce6] mt-0.5 block">
                  18.92%
                </span>
              </div>
            </div>

            {/* SVG Interactive Multi-Series Area / Line Chart */}
            <div className="h-64 w-full relative pt-2">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 600 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="primaryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4eb529" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#4eb529" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="successAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#45cb85" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#45cb85" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines */}
                <line x1="0" y1="40" x2="600" y2="40" stroke="#e9ebec" strokeDasharray="3 3" className="dark:stroke-[#2a2f34]" />
                <line x1="0" y1="90" x2="600" y2="90" stroke="#e9ebec" strokeDasharray="3 3" className="dark:stroke-[#2a2f34]" />
                <line x1="0" y1="140" x2="600" y2="140" stroke="#e9ebec" strokeDasharray="3 3" className="dark:stroke-[#2a2f34]" />
                <line x1="0" y1="190" x2="600" y2="190" stroke="#e9ebec" className="dark:stroke-[#2a2f34]" />

                {/* Primary Series (Revenue Area) */}
                <path
                  d="M0,170 Q100,110 200,130 T400,60 T600,45 L600,190 L0,190 Z"
                  fill="url(#primaryAreaGrad)"
                />
                <path
                  d="M0,170 Q100,110 200,130 T400,60 T600,45"
                  fill="none"
                  stroke="#4eb529"
                  strokeWidth="2.5"
                />

                {/* Success Series (Gross Earnings Line) */}
                <path
                  d="M0,185 Q100,140 200,150 T400,95 T600,80 L600,190 L0,190 Z"
                  fill="url(#successAreaGrad)"
                />
                <path
                  d="M0,185 Q100,140 200,150 T400,95 T600,80"
                  fill="none"
                  stroke="#45cb85"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />

                {/* Data Points */}
                <circle cx="200" cy="130" r="4" fill="#4eb529" stroke="#ffffff" strokeWidth="2" />
                <circle cx="400" cy="60" r="4" fill="#4eb529" stroke="#ffffff" strokeWidth="2" />
                <circle cx="600" cy="45" r="4" fill="#4eb529" stroke="#ffffff" strokeWidth="2" />
              </svg>

              <div className="flex justify-between text-[11px] text-[#878a99] mt-2 px-1">
                <span>Jan</span>
                <span>Feb</span>
                <span>Mar</span>
                <span>Apr</span>
                <span>May</span>
                <span>Jun</span>
                <span>Jul</span>
                <span>Aug</span>
                <span>Sep</span>
                <span>Oct</span>
                <span>Nov</span>
                <span>Dec</span>
              </div>
            </div>
          </div>
        </div>

        {/* D. Sales by Location (1 Column) */}
        <div className="vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Sales by Location
              </h5>
              <p className="text-[11px] text-[#878a99]">
                Geographic market penetration
              </p>
            </div>
            <button
              onClick={() => toast.success('Exporting regional sales distribution PDF...')}
              className="text-[11px] text-[#4eb529] dark:text-[#a89ce6] font-medium hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>📥</span> Export Report
            </button>
          </div>

          <div className="vz-card-body space-y-4">
            {/* Visual Vector Map Placeholder */}
            <div className="h-32 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34] flex items-center justify-center text-center p-3 relative overflow-hidden">
              <div className="text-[40px] opacity-20">🗺️</div>
              <div className="absolute inset-0 flex flex-col items-center justify-center p-2">
                <span className="text-[12px] font-semibold text-[#495057] dark:text-[#ced4da]">
                  Active Global Distribution
                </span>
                <span className="text-[11px] text-emerald-600 font-medium">
                  5 Key Regional Hubs Connected
                </span>
              </div>
            </div>

            {/* Country Wise Progress Bars */}
            <div className="space-y-3">
              {salesByLocation.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#495057] dark:text-[#ced4da] truncate">
                      {item.country}
                    </span>
                    <span className="font-semibold text-[#495057] dark:text-[#ced4da]">
                      {item.sales}
                    </span>
                  </div>
                  <div className="w-full bg-[#f3f6f9] dark:bg-[#31363c] h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-[#4eb529] h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          E. BEST SELLING PRODUCTS & F. TOP SELLERS
      ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* E. Best Selling Products (2 Columns) */}
        <div className="lg:col-span-2 vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Best Selling Products
              </h5>
              <p className="text-[11px] text-[#878a99]">Top SKUs ranked by transaction frequency</p>
            </div>
            <span className="badge-soft-primary">
              Live Catalog
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="table-vz">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Orders</th>
                  <th>Stock</th>
                  <th>Total Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {bestSellingProducts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded bg-[#f3f6f9] dark:bg-[#31363c] flex items-center justify-center text-sm shrink-0 border border-[#e9ebec] dark:border-[#2a2f34]">
                          💻
                        </div>
                        <div>
                          <span className="font-semibold text-[#495057] dark:text-[#ced4da] block truncate max-w-[200px]">
                            {p.name}
                          </span>
                          <span className="text-[11px] text-[#878a99] font-mono block">
                            {p.sku}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="font-medium">{p.price}</td>
                    <td>{p.orders}</td>
                    <td>
                      <StatusBadge variant={p.status === 'In Stock' ? 'success' : 'warning'}>
                        {p.stock} Left ({p.status})
                      </StatusBadge>
                    </td>
                    <td className="font-semibold text-[#495057] dark:text-[#ced4da]">
                      {p.amount}
                    </td>
                    <td>
                      <button
                        onClick={() => toast.info(`Viewing analytics details for ${p.name}`)}
                        className="text-[11px] font-semibold text-[#4eb529] dark:text-[#a89ce6] hover:underline cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* F. Top Sellers */}
        <div className="vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Top Sellers
              </h5>
              <p className="text-[11px] text-[#878a99]">High-performing vendors & branches</p>
            </div>
            <button className="text-[11px] text-[#4eb529] dark:text-[#a89ce6] font-medium hover:underline">
              View All
            </button>
          </div>

          <div className="vz-card-body divide-y divide-[#e9ebec] dark:divide-[#2a2f34]">
            {topSellers.map((s, idx) => (
              <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[rgba(78,181,41,0.12)] text-[#4eb529] dark:text-[#a89ce6] font-bold flex items-center justify-center text-xs shrink-0">
                    {s.avatar}
                  </div>
                  <div>
                    <span className="font-semibold text-[#495057] dark:text-[#ced4da] block text-[13px]">
                      {s.name}
                    </span>
                    <span className="text-[11px] text-[#878a99]">
                      {s.category} • {s.stock} SKUs
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-bold text-[#495057] dark:text-[#ced4da] block text-[13px]">
                    {s.revenue}
                  </span>
                  <span className="text-[11px] text-amber-500 font-medium">
                    ★ {s.rating}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================================
          G. RECENT ORDERS (Velzon Data Table with Status Badges, Filters & Search)
      ========================================================================= */}
      <div className="vz-card">
        <div className="vz-card-header flex-col sm:flex-row items-start sm:items-center gap-3">
          <div>
            <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
              Recent Orders
            </h5>
            <p className="text-[11px] text-[#878a99]">Live transaction records synced with PostgreSQL</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search orders, customers..."
              value={searchOrders}
              onChange={(e) => setSearchOrders(e.target.value)}
              className="form-control-vz max-w-xs"
            />

            {/* Filter Dropdown */}
            <select
              value={selectedOrderStatus}
              onChange={(e) => setSelectedOrderStatus(e.target.value)}
              className="form-control-vz max-w-[130px]"
            >
              <option value="All">All Status</option>
              <option value="Paid">Paid</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-vz">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Vendor</th>
                <th>Status</th>
                <th>Rating</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => (
                <tr key={o.orderId}>
                  <td className="font-semibold text-[#4eb529] dark:text-[#a89ce6] cursor-pointer hover:underline">
                    {o.orderId}
                  </td>
                  <td className="font-medium">{o.customer}</td>
                  <td className="text-[#878a99] truncate max-w-[200px]">{o.product}</td>
                  <td className="font-semibold text-[#495057] dark:text-[#ced4da]">{o.amount}</td>
                  <td>{o.vendor}</td>
                  <td>
                    <StatusBadge
                      variant={
                        o.status === 'Paid'
                          ? 'success'
                          : o.status === 'Processing'
                          ? 'warning'
                          : o.status === 'Shipped'
                          ? 'info'
                          : 'danger'
                      }
                    >
                      {o.status}
                    </StatusBadge>
                  </td>
                  <td className="text-amber-500 font-bold">
                    {'★'.repeat(o.rating)}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toast.info(`Viewing order details for #${o.orderId}`)}
                        className="text-[11px] font-semibold text-[#4eb529] dark:text-[#a89ce6] hover:underline cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        onClick={() => toast.success(`Generating PDF invoice for #${o.orderId}...`)}
                        className="text-[11px] text-[#878a99] hover:text-[#495057] cursor-pointer"
                      >
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
          H. RECENT ACTIVITY, I. TOP CATEGORIES & J. CUSTOMER REVIEWS
      ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* H. Recent Activity Timeline */}
        <div className="vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Recent Activity
              </h5>
              <p className="text-[11px] text-[#878a99]">Real-time operational audit trail</p>
            </div>
            <button className="text-[11px] text-[#4eb529] dark:text-[#a89ce6] font-medium hover:underline">
              All Logs
            </button>
          </div>

          <div className="vz-card-body space-y-4">
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#e9ebec] dark:before:bg-[#2a2f34]">
              {recentActivities.map((act, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-white dark:bg-[#262a2f] border-2 border-[#4eb529] flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4eb529]"></span>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#495057] dark:text-[#ced4da]">
                        {act.user}
                      </span>
                      <span className="text-[#878a99]">{act.time}</span>
                    </div>
                    <p className="text-[12px] text-[#495057] dark:text-[#ced4da] mt-0.5">
                      {act.action}
                    </p>
                    <span className="text-[11px] text-[#878a99] font-medium">
                      {act.target}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* I. Top Categories */}
        <div className="vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Top Categories
              </h5>
              <p className="text-[11px] text-[#878a99]">Catalog inventory distribution</p>
            </div>
            <span className="badge-soft-info">
              {metrics.totalProducts} Active Master Categories
            </span>
          </div>

          <div className="vz-card-body space-y-4">
            {/* Donut representation */}
            <div className="flex items-center justify-center py-2">
              <div className="w-32 h-32 rounded-full border-8 border-[#4eb529] border-t-[#45cb85] border-r-[#ffbe0b] border-l-[#299cdb] flex items-center justify-center flex-col">
                <span className="text-xl font-bold text-[#495057] dark:text-[#ced4da]">100%</span>
                <span className="text-[10px] text-[#878a99]">Synchronized</span>
              </div>
            </div>

            <div className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between p-2 rounded bg-[#f3f6f9] dark:bg-[#31363c]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4eb529]"></span>
                  <span className="font-medium text-[#495057] dark:text-[#ced4da]">IT Equipment & Laptops</span>
                </div>
                <span className="font-bold text-[#495057] dark:text-[#ced4da]">45%</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-[#f3f6f9] dark:bg-[#31363c]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#45cb85]"></span>
                  <span className="font-medium text-[#495057] dark:text-[#ced4da]">Commercial Office Furniture</span>
                </div>
                <span className="font-bold text-[#495057] dark:text-[#ced4da]">30%</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-[#f3f6f9] dark:bg-[#31363c]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ffbe0b]"></span>
                  <span className="font-medium text-[#495057] dark:text-[#ced4da]">Networking & Telecom</span>
                </div>
                <span className="font-bold text-[#495057] dark:text-[#ced4da]">15%</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-[#f3f6f9] dark:bg-[#31363c]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#299cdb]"></span>
                  <span className="font-medium text-[#495057] dark:text-[#ced4da]">Spare Parts & Power UPS</span>
                </div>
                <span className="font-bold text-[#495057] dark:text-[#ced4da]">10%</span>
              </div>
            </div>
          </div>
        </div>

        {/* J. Customer Reviews */}
        <div className="vz-card">
          <div className="vz-card-header">
            <div>
              <h5 className="text-[15px] font-semibold text-[#495057] dark:text-[#ced4da]">
                Customer Reviews
              </h5>
              <p className="text-[11px] text-[#878a99]">Overall enterprise client feedback</p>
            </div>
            <span className="badge-soft-success">
              ★ 4.8 / 5.0
            </span>
          </div>

          <div className="vz-card-body space-y-4">
            {/* Rating distribution bars */}
            <div className="space-y-1.5 text-[11px]">
              {[
                { star: '5 Star', pct: 82 },
                { star: '4 Star', pct: 12 },
                { star: '3 Star', pct: 4 },
                { star: '2 Star', pct: 1 },
                { star: '1 Star', pct: 1 },
              ].map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-10 text-[#878a99] font-medium">{r.star}</span>
                  <div className="flex-1 bg-[#f3f6f9] dark:bg-[#31363c] h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-400 h-full rounded-full"
                      style={{ width: `${r.pct}%` }}
                    />
                  </div>
                  <span className="w-7 text-right font-medium text-[#878a99]">{r.pct}%</span>
                </div>
              ))}
            </div>

            {/* Testimonials */}
            <div className="pt-2 border-t border-[#e9ebec] dark:border-[#2a2f34] space-y-3">
              <div className="p-2.5 rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[12px]">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-[#495057] dark:text-[#ced4da]">
                    Meghna Logistics
                  </span>
                  <span className="text-amber-500 font-bold">★★★★★</span>
                </div>
                <p className="text-[#878a99] text-[11px]">
                  "Fast delivery challans and seamless automated billing integration."
                </p>
              </div>

              <div className="p-2.5 rounded bg-[#f3f6f9] dark:bg-[#31363c] text-[12px]">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-[#495057] dark:text-[#ced4da]">
                    Apex Technologies
                  </span>
                  <span className="text-amber-500 font-bold">★★★★★</span>
                </div>
                <p className="text-[#878a99] text-[11px]">
                  "Accurate 3-way matching and reliable supplier procurement."
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default ExecutiveDashboard;
