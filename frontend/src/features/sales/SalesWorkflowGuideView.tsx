import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitCommit,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  Info,
  Building2,
  ArrowRight,
  Layers,
  ShieldCheck,
} from 'lucide-react';

interface SalesWorkflowNode {
  id: string;
  stepNumber: number;
  title: string;
  bengaliTitle: string;
  category: 'presales' | 'fulfillment' | 'finance' | 'aftersales';
  route: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shortDesc: string;
  bengaliDesc: string;
  roles: string;
  inputs: string[];
  outputs: string[];
  metricKey: string;
}

interface SalesWorkflowEdge {
  from: string;
  to: string;
  label?: string;
  isOptional?: boolean;
}

const NODES: SalesWorkflowNode[] = [
  {
    id: 'customers',
    stepNumber: 1,
    title: 'Customer Master',
    bengaliTitle: 'কাস্টমার তালিকা',
    category: 'presales',
    route: '/customers',
    x: 60,
    y: 70,
    width: 210,
    height: 85,
    shortDesc: 'Manage B2B/B2C customer profiles, credit limits & contacts.',
    bengaliDesc: 'কাস্টমারের নাম, ফোন, ঠিকানা, ক্রেডিট লিমিট এবং ওপেনিং ব্যালেন্স সংরক্ষণ করা হয়।',
    roles: 'Sales Executive, CRM Admin',
    inputs: ['Customer Info', 'Credit Limit', 'Tax / BIN'],
    outputs: ['Customer ID', 'Credit Terms'],
    metricKey: 'customers',
  },
  {
    id: 'quotations',
    stepNumber: 2,
    title: 'Sales Quotation',
    bengaliTitle: 'বিক্রয় দরপত্র (Quotation)',
    category: 'presales',
    route: '/sales/quotations',
    x: 330,
    y: 70,
    width: 210,
    height: 85,
    shortDesc: 'Prepare price quotes with validity dates and convert to SO.',
    bengaliDesc: 'কাস্টমারের জন্য পণ্যের মূল্য, ডিসকাউন্ট ও মেয়াদ উল্লেখ করে কোটেশন তৈরি ও অনুমোদন করা হয়।',
    roles: 'Sales Officer, Sales Manager',
    inputs: ['Customer', 'Product Catalog', 'Price List'],
    outputs: ['Approved Quotation', 'SO Conversion'],
    metricKey: 'quotations',
  },
  {
    id: 'orders',
    stepNumber: 3,
    title: 'Sales Order (SO)',
    bengaliTitle: 'সেলস অর্ডার (SO)',
    category: 'presales',
    route: '/sales/orders',
    x: 600,
    y: 70,
    width: 210,
    height: 85,
    shortDesc: 'Confirmed customer order for Sales or Rental fulfillment.',
    bengaliDesc: 'কোটেশন বা সরাসরি অর্ডার থেকে নিশ্চিতকৃত সেলস অর্ডার তৈরি ও অনুমোদন করা হয়।',
    roles: 'Sales Team, Order Manager',
    inputs: ['Quotation / Direct Order', 'Payment Method'],
    outputs: ['Approved SO', 'Delivery Trigger'],
    metricKey: 'orders',
  },
  {
    id: 'carts',
    stepNumber: 4,
    title: 'E-Com Sales Carts',
    bengaliTitle: 'ই-কমার্স সেলস কার্ট',
    category: 'presales',
    route: '/ecommerce/sales-carts',
    x: 870,
    y: 70,
    width: 210,
    height: 85,
    shortDesc: 'Draft/active omnichannel carts ready for instant checkout.',
    bengaliDesc: 'অনলাইন বা ওয়াক-ইন কাস্টমারের জন্য সাময়িক কার্ট তৈরি করে সরাসরি ইনভয়েসে রূপান্তর করা হয়।',
    roles: 'Cashier, E-Com Operator',
    inputs: ['Customer', 'Cart Items'],
    outputs: ['Checkout Sale'],
    metricKey: 'salesCarts',
  },
  {
    id: 'schedule',
    stepNumber: 5,
    title: 'Delivery Schedule',
    bengaliTitle: 'ডেলিভারি শিডিউল',
    category: 'fulfillment',
    route: '/sales/delivery-schedule',
    x: 600,
    y: 230,
    width: 210,
    height: 85,
    shortDesc: 'Plan Zone, Route, and Expected Delivery Date for Approved SOs.',
    bengaliDesc: 'অনুমোদিত সেলস অর্ডারগুলো জোন, রুট এবং নির্ধারিত ডেলিভারি তারিখ অনুযায়ী পরিকল্পনা করা হয়।',
    roles: 'Dispatch Planner, Logistics',
    inputs: ['Approved SO', 'Zone & Route'],
    outputs: ['Scheduled Dispatch'],
    metricKey: 'deliverySchedules',
  },
  {
    id: 'delivery',
    stepNumber: 6,
    title: 'Sales Delivery & Challan',
    bengaliTitle: 'পণ্য ডেলিভারি ও চালান',
    category: 'fulfillment',
    route: '/sales/challans',
    x: 330,
    y: 230,
    width: 210,
    height: 85,
    shortDesc: 'Dispatch goods from warehouse with Vehicle & VAT Challan.',
    bengaliDesc: 'ওয়্যারহাউস থেকে গাড়ি ও ভ্যাট চালান নম্বরসহ পণ্য কাস্টমারের উদ্দেশ্যে ডিসপ্যাচ করা হয়।',
    roles: 'Warehouse Manager, Delivery Team',
    inputs: ['Delivery Schedule / SO', 'Vehicle No'],
    outputs: ['Challan No', 'Stock Out'],
    metricKey: 'challans',
  },
  {
    id: 'ecom-sales',
    stepNumber: 7,
    title: 'Sales Invoice & POS',
    bengaliTitle: 'সেলস ইনভয়েস ও POS',
    category: 'fulfillment',
    route: '/ecommerce/sales',
    x: 60,
    y: 230,
    width: 210,
    height: 85,
    shortDesc: 'Generate final Sales Invoice / POS bill with Serial assignment.',
    bengaliDesc: 'চূড়ান্ত বিক্রয় ইনভয়েস বা POS বিল তৈরি হয়, স্টক কমে যায় এবং সিরিয়াল নম্বর Sold হিসেবে মার্ক হয়।',
    roles: 'Billing Officer, POS Cashier',
    inputs: ['Delivery / Cart', 'Serial Numbers', 'Tax & Discount'],
    outputs: ['Invoice No', 'Receivable Balance'],
    metricKey: 'ecomSales',
  },
  {
    id: 'collections',
    stepNumber: 8,
    title: 'Sales Collection',
    bengaliTitle: 'বিক্রয় টাকা আদায়',
    category: 'finance',
    route: '/sales/collections',
    x: 60,
    y: 390,
    width: 210,
    height: 85,
    shortDesc: 'Manage Due List, Collected Invoices, VAT/AIT, and Advances.',
    bengaliDesc: 'কাস্টমারের বকেয়া বিল, অগ্রিম আদায়, VAT/AIT এবং ডিসকাউন্ট সমন্বয় করা হয়।',
    roles: 'Accounts Receivable, Cashier',
    inputs: ['Due Invoices', 'Cash / Bank / MFS'],
    outputs: ['Money Receipt', 'Settled Ledger'],
    metricKey: 'collections',
  },
  {
    id: 'field-collections',
    stepNumber: 9,
    title: 'Field Collection',
    bengaliTitle: 'ফিল্ড কালেকশন ও ডিপোজিট',
    category: 'finance',
    route: '/sales/field-collections',
    x: 330,
    y: 390,
    width: 210,
    height: 85,
    shortDesc: 'Track field officer Money Receipts and Bank Deposits.',
    bengaliDesc: 'ফিল্ড অফিসারের সংগৃহীত মানি রিসিট এবং ব্যাংকে জমার (Deposit) হিসাব রাখা হয়।',
    roles: 'Field Sales Officer, Accounts',
    inputs: ['Money Receipt No', 'Instrument / Cheque'],
    outputs: ['Bank Deposit'],
    metricKey: 'fieldCollections',
  },
  {
    id: 'returns',
    stepNumber: 10,
    title: 'Sales Return',
    bengaliTitle: 'বিক্রয় ফেরত (Return)',
    category: 'aftersales',
    route: '/sales/returns',
    x: 600,
    y: 390,
    width: 210,
    height: 85,
    shortDesc: 'Process Full/Partial returns, Market returns & Credit Notes.',
    bengaliDesc: 'ক্ষতিগ্রস্ত বা ফেরতযোগ্য পণ্যের ফুল/আংশিক রিটার্ন, রিফান্ড বা ক্রেডিট নোট ইস্যু করা হয়।',
    roles: 'Sales Manager, Warehouse',
    inputs: ['Delivery / Invoice', 'Return Reason'],
    outputs: ['Credit Note / Refund', 'Stock Restock'],
    metricKey: 'returns',
  },
  {
    id: 'warranties',
    stepNumber: 11,
    title: 'Warranty & RMA Claims',
    bengaliTitle: 'ওয়ারেন্টি ও ক্লেইম',
    category: 'aftersales',
    route: '/ecommerce/warranty-claims',
    x: 870,
    y: 390,
    width: 210,
    height: 85,
    shortDesc: 'Track serial warranty validity and customer RMA claims.',
    bengaliDesc: 'বিক্রিত সিরিয়াল পণ্যের ওয়ারেন্টি মেয়াদ ও কাস্টমারের সার্ভিস/রিপ্লেসমেন্ট ক্লেইম পরিচালনা করা হয়।',
    roles: 'After-Sales Support, QA',
    inputs: ['Serial Number', 'Issue Description'],
    outputs: ['Resolution / Replacement'],
    metricKey: 'warranties',
  },
  {
    id: 'targets',
    stepNumber: 12,
    title: 'Sales Target & Commission',
    bengaliTitle: 'টার্গেট ও কমিশন',
    category: 'finance',
    route: '/sales/targets',
    x: 870,
    y: 230,
    width: 210,
    height: 85,
    shortDesc: 'Monitor Employee/Territory budgets and commission payouts.',
    bengaliDesc: 'কর্মচারী বা এরিয়া ভিত্তিক বিক্রয় লক্ষ্যমাত্রা (Target) এবং কমিশনের হিসাব পরিচালনা করা হয়।',
    roles: 'Sales Director, HR / Payroll',
    inputs: ['Completed Sales', 'Collection Volume'],
    outputs: ['Target Achievement %', 'Commission Report'],
    metricKey: 'targets',
  },
];

const EDGES: SalesWorkflowEdge[] = [
  { from: 'customers', to: 'quotations', label: 'Quote' },
  { from: 'quotations', to: 'orders', label: 'Convert SO' },
  { from: 'orders', to: 'schedule', label: 'Approved SO' },
  { from: 'schedule', to: 'delivery', label: 'Plan Dispatch' },
  { from: 'delivery', to: 'ecom-sales', label: 'Bill / Invoice' },
  { from: 'carts', to: 'ecom-sales', label: 'Checkout', isOptional: true },
  { from: 'ecom-sales', to: 'collections', label: 'Receivable' },
  { from: 'field-collections', to: 'collections', label: 'Deposit', isOptional: true },
  { from: 'delivery', to: 'returns', label: 'Full/Partial', isOptional: true },
  { from: 'ecom-sales', to: 'warranties', label: 'Serial Warranty', isOptional: true },
  { from: 'orders', to: 'targets', label: 'Track Target', isOptional: true },
];

const CATEGORY_COLORS: Record<string, { border: string; badge: string; line: string }> = {
  presales: { border: '#3b82f6', badge: 'bg-blue-100 text-blue-700', line: '#3b82f6' },
  fulfillment: { border: '#10b981', badge: 'bg-emerald-100 text-emerald-700', line: '#10b981' },
  finance: { border: '#8b5cf6', badge: 'bg-purple-100 text-purple-700', line: '#8b5cf6' },
  aftersales: { border: '#f43f5e', badge: 'bg-rose-100 text-rose-700', line: '#f43f5e' },
};

export function SalesWorkflowGuideView() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('customers');
  const [isAnimating, setIsAnimating] = useState(true);
  const animTimeRef = useRef(0);
  const [metrics, setMetrics] = useState<Record<string, number>>({});

  useEffect(() => {
    const token = localStorage.getItem('erp_access_token') || '';
    fetch('/api/v1/sales-mgmt/workflow/metrics', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.data) setMetrics(res.data);
      })
      .catch(() => {});
  }, []);

  const selectedNode = NODES.find((n) => n.id === selectedNodeId) || NODES[0];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const isDark = document.documentElement.classList.contains('dark');

    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // Draw Edges
    EDGES.forEach((edge) => {
      const from = NODES.find((n) => n.id === edge.from);
      const to = NODES.find((n) => n.id === edge.to);
      if (!from || !to) return;

      const x1 = from.x + from.width / 2;
      const y1 = from.y + from.height / 2;
      const x2 = to.x + to.width / 2;
      const y2 = to.y + to.height / 2;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = edge.isOptional
        ? isDark ? '#475569' : '#94a3b8'
        : CATEGORY_COLORS[from.category].line;
      ctx.lineWidth = edge.isOptional ? 1.5 : 2.5;
      if (edge.isOptional) ctx.setLineDash([5, 5]);
      else ctx.setLineDash([]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (isAnimating) {
        const t = ((animTimeRef.current * 0.0005) % 1 + 1) % 1;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = CATEGORY_COLORS[from.category].line;
        ctx.fill();
      }
    });

    // Draw Nodes
    NODES.forEach((node) => {
      const isSelected = node.id === selectedNodeId;
      const isHovered = node.id === hoveredNodeId;
      const col = CATEGORY_COLORS[node.category];

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(node.x, node.y, node.width, node.height, 12);
      ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
      ctx.fill();

      ctx.lineWidth = isSelected ? 3 : isHovered ? 2 : 1.5;
      ctx.strokeStyle = isSelected || isHovered ? col.border : isDark ? '#334155' : '#cbd5e1';
      ctx.stroke();

      // Step badge
      ctx.fillStyle = col.border;
      ctx.beginPath();
      ctx.roundRect(node.x + 10, node.y + 10, 22, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(node.stepNumber), node.x + 21, node.y + 24);

      // Live Count pill
      const count = metrics[node.metricKey];
      if (count !== undefined) {
        ctx.fillStyle = isDark ? '#1e293b' : '#f1f5f9';
        ctx.beginPath();
        ctx.roundRect(node.x + node.width - 106, node.y + 10, 42, 18, 9);
        ctx.fill();
        ctx.fillStyle = isDark ? '#93c5fd' : '#2563eb';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${count}`, node.x + node.width - 85, node.y + 22);
      }

      // Clickable "Open ↗" pill
      ctx.fillStyle = isHovered || isSelected ? '#2563eb' : isDark ? '#1e3a8a' : '#dbeafe';
      ctx.beginPath();
      ctx.roundRect(node.x + node.width - 60, node.y + 10, 50, 18, 9);
      ctx.fill();
      ctx.fillStyle = isHovered || isSelected ? '#ffffff' : isDark ? '#bfdbfe' : '#1d4ed8';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Open ↗', node.x + node.width - 35, node.y + 22);

      // Title
      ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(node.title, node.x + 12, node.y + 50, node.width - 24);

      // Bengali subtitle
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.font = '11px sans-serif';
      ctx.fillText(node.bengaliTitle, node.x + 12, node.y + 68, node.width - 24);

      ctx.restore();
    });

    ctx.restore();
  }, [offset, scale, selectedNodeId, hoveredNodeId, isAnimating, metrics]);

  useEffect(() => {
    let rafId: number;
    const loop = (time: number) => {
      animTimeRef.current = time;
      draw();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [draw]);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - offset.x) / scale,
      y: (clientY - rect.top - offset.y) / scale,
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const pt = toWorld(e.clientX, e.clientY);
    const hit = NODES.find((n) => pt.x >= n.x && pt.x <= n.x + n.width && pt.y >= n.y && pt.y <= n.y + n.height);
    if (hit) {
      const clickedOpenPill =
        pt.x >= hit.x + hit.width - 62 &&
        pt.x <= hit.x + hit.width - 8 &&
        pt.y >= hit.y + 8 &&
        pt.y <= hit.y + 30;
      if (clickedOpenPill || selectedNodeId === hit.id) {
        navigate(hit.route);
        return;
      }
      setSelectedNodeId(hit.id);
      return;
    }
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    const pt = toWorld(e.clientX, e.clientY);
    const hit = NODES.find((n) => pt.x >= n.x && pt.x <= n.x + n.width && pt.y >= n.y && pt.y <= n.y + n.height);
    if (hit) {
      navigate(hit.route);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      return;
    }
    const pt = toWorld(e.clientX, e.clientY);
    const hit = NODES.find((n) => pt.x >= n.x && pt.x <= n.x + n.width && pt.y >= n.y && pt.y <= n.y + n.height);
    setHoveredNodeId(hit ? hit.id : null);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GitCommit className="w-5 h-5 text-blue-600" />
            Sales & E-Commerce Order-to-Cash Workflow Guide
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Interactive live workflow map connecting Quotations, Orders, Delivery Schedule, Challans, POS/Invoices, Collections, Returns & Targets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button onClick={() => navigate('/sales/orders')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-semibold">
            Sales Orders
          </button>
          <button onClick={() => navigate('/ecommerce/sales')} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
            E-Com Sales & POS
          </button>
        </div>
      </div>

      {/* Interactive Canvas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Layers className="w-4 h-4 text-blue-600" />
            Click any node to inspect • Click &quot;Open ↗&quot;, double-click, or click again to open module
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setIsAnimating(!isAnimating)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-1">
              {isAnimating ? <Pause className="w-3.5 h-3.5 text-amber-500" /> : <Play className="w-3.5 h-3.5 text-emerald-500" />}
              {isAnimating ? 'Pause' : 'Play'}
            </button>
            <button onClick={() => setScale((s) => Math.min(2, s * 1.15))} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><ZoomIn className="w-3.5 h-3.5" /></button>
            <button onClick={() => setScale((s) => Math.max(0.5, s * 0.85))} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><ZoomOut className="w-3.5 h-3.5" /></button>
            <button onClick={() => { setScale(1); setOffset({ x: 20, y: 20 }); }} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><RotateCcw className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        <div className="relative w-full h-[520px] bg-slate-50/50 dark:bg-slate-950/40 select-none overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onDoubleClick={handleDoubleClick}
            onMouseMove={handleMouseMove}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
            className={`w-full h-full block ${hoveredNodeId ? 'cursor-pointer' : isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          />
        </div>
      </div>

      {/* Selected Node Inspector */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              {selectedNode.stepNumber}. {selectedNode.title}
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {selectedNode.bengaliTitle}
              </span>
              {metrics[selectedNode.metricKey] !== undefined && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                  {metrics[selectedNode.metricKey]} Live Records
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{selectedNode.shortDesc}</p>
          </div>
          <button
            onClick={() => navigate(selectedNode.route)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
          >
            Open {selectedNode.title}
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 text-xs">
          <div className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5 mb-1">
            <Info className="w-4 h-4" /> ধাপটির বিস্তারিত বিবরণ:
          </div>
          <p className="text-slate-700 dark:text-slate-300">{selectedNode.bengaliDesc}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1 mb-1">
              <Building2 className="w-3.5 h-3.5 text-blue-500" /> Roles
            </div>
            <div className="font-semibold">{selectedNode.roles}</div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div className="text-[11px] font-bold uppercase text-slate-500 mb-1">Inputs</div>
            <div className="font-semibold">{selectedNode.inputs.join(' • ')}</div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Outputs
            </div>
            <div className="font-semibold">{selectedNode.outputs.join(' • ')}</div>
          </div>
        </div>
      </div>

      {/* Step-by-Step Quick Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {NODES.map((node) => (
          <div
            key={node.id}
            onClick={() => {
              if (selectedNodeId === node.id) {
                navigate(node.route);
              } else {
                setSelectedNodeId(node.id);
              }
            }}
            onDoubleClick={() => navigate(node.route)}
            className={`p-3.5 rounded-xl border cursor-pointer transition hover:border-blue-400 hover:shadow-sm ${
              selectedNodeId === node.id
                ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CATEGORY_COLORS[node.category].badge}`}>
                Step {node.stepNumber}
              </span>
              {metrics[node.metricKey] !== undefined && (
                <span className="text-[11px] font-mono font-bold text-blue-600">{metrics[node.metricKey]} records</span>
              )}
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">{node.title}</h4>
            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{node.bengaliDesc}</p>
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(node.route);
                }}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white transition flex items-center gap-1"
              >
                Open <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
