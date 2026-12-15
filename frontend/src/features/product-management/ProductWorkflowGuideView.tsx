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
  RefreshCw,
} from 'lucide-react';
import { useGetProductWorkflowMetricsQuery } from './productManagementApi';

interface ProductWorkflowNode {
  id: string;
  stepNumber: number;
  title: string;
  bengaliTitle: string;
  category: 'taxonomy' | 'master' | 'packaging' | 'inventory';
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

interface ProductWorkflowEdge {
  from: string;
  to: string;
  isOptional?: boolean;
}

const NODES: ProductWorkflowNode[] = [
  {
    id: 'categories',
    stepNumber: 1,
    title: 'Categories & Subcategories',
    bengaliTitle: 'ক্যাটাগরি ও সাব-ক্যাটাগরি',
    category: 'taxonomy',
    route: '/product-management/categories',
    x: 60,
    y: 70,
    width: 215,
    height: 85,
    shortDesc: 'Organize products into parent categories and nested subcategories.',
    bengaliDesc: 'পণ্যের মূল ক্যাটাগরি এবং তার অধীনে সাব-ক্যাটাগরি হায়ারার্কি তৈরি করা হয়।',
    roles: 'Catalog Manager, Inventory Admin',
    inputs: ['Category Code', 'Parent Category'],
    outputs: ['Category Tree'],
    metricKey: 'categories',
  },
  {
    id: 'brands',
    stepNumber: 2,
    title: 'Brand Management',
    bengaliTitle: 'ব্র্যান্ড ম্যানেজমেন্ট',
    category: 'taxonomy',
    route: '/product-management/brands',
    x: 340,
    y: 70,
    width: 215,
    height: 85,
    shortDesc: 'Register manufacturer brands, logos & active status.',
    bengaliDesc: 'পণ্যের ব্র্যান্ডের নাম, কোড এবং স্ট্যাটাস সংরক্ষণ করা হয়।',
    roles: 'Catalog Manager, Merchandiser',
    inputs: ['Brand Name', 'Code / Slug'],
    outputs: ['Brand Master'],
    metricKey: 'brands',
  },
  {
    id: 'units',
    stepNumber: 3,
    title: 'UOM & Unit Conversion',
    bengaliTitle: 'একক ও কনভার্সন (UOM)',
    category: 'taxonomy',
    route: '/product-management/units',
    x: 620,
    y: 70,
    width: 215,
    height: 85,
    shortDesc: 'Define base units (Pcs, Kg, Box) and conversion multipliers.',
    bengaliDesc: 'পণ্যের মাপার একক (Pcs, Box, Carton, Kg) এবং তাদের মধ্যে কনভার্সন ফ্যাক্টর নির্ধারণ করা হয়।',
    roles: 'Inventory Admin, Warehouse Head',
    inputs: ['Unit Symbol', 'Base Unit', 'Factor'],
    outputs: ['UOM Conversion Rules'],
    metricKey: 'units',
  },
  {
    id: 'attributes',
    stepNumber: 4,
    title: 'Attributes & Values',
    bengaliTitle: 'অ্যাট্রিবিউট ও ভ্যারিয়েশন',
    category: 'taxonomy',
    route: '/product-management/attributes',
    x: 900,
    y: 70,
    width: 215,
    height: 85,
    shortDesc: 'Configure Color, Size, Storage, Material attributes & values.',
    bengaliDesc: 'ভ্যারিয়েন্ট তৈরির জন্য Color, Size, RAM ইত্যাদি অ্যাট্রিবিউট ও ভ্যালু তৈরি করা হয়।',
    roles: 'Catalog Manager',
    inputs: ['Attribute Name', 'Allowed Values'],
    outputs: ['Variant Matrix Options'],
    metricKey: 'attributes',
  },
  {
    id: 'catalog',
    stepNumber: 5,
    title: 'Product Master & Catalog',
    bengaliTitle: 'প্রোডাক্ট মাস্টার ও ক্যাটালগ',
    category: 'master',
    route: '/product-management/catalog',
    x: 200,
    y: 230,
    width: 225,
    height: 85,
    shortDesc: 'Central product directory with Status, SKU, Barcode & Pricing.',
    bengaliDesc: 'সকল পণ্যের মাস্টার লিস্ট, SKU, বারকোড, স্ট্যাটাস (Active/Inactive) এবং সার্চ ফিল্টার।',
    roles: 'All Store, Sales & Purchase Staff',
    inputs: ['Category, Brand, UOM', 'SKU & Barcode'],
    outputs: ['Active Product Catalog'],
    metricKey: 'products',
  },
  {
    id: 'create-product',
    stepNumber: 6,
    title: 'Specs, QR, Variants & Docs',
    bengaliTitle: 'স্পেস, QR কোড, ডকুমেন্টস',
    category: 'master',
    route: '/product-management/products/create',
    x: 500,
    y: 230,
    width: 230,
    height: 85,
    shortDesc: 'Manage Variants, Key-Value Specs, QR Codes, Images & PDFs.',
    bengaliDesc: 'একই ফর্মে ভ্যারিয়েন্ট ম্যাট্রিক্স, Key-Value স্পেসিফিকেশন, QR কোড লেবেল, ইমেজ ও ডকুমেন্টস যুক্ত করা হয়।',
    roles: 'Product Specialist, Admin',
    inputs: ['Attributes', 'Specs', 'QR Payload', 'Datasheets'],
    outputs: ['Complete Product Profile'],
    metricKey: 'products',
  },
  {
    id: 'bundles',
    stepNumber: 7,
    title: 'Product Bundles & Kits',
    bengaliTitle: 'প্রোডাক্ট বান্ডেল ও কিট',
    category: 'packaging',
    route: '/product-management/bundles',
    x: 800,
    y: 230,
    width: 225,
    height: 85,
    shortDesc: 'Combine multiple products into combo kits with bundle discounts.',
    bengaliDesc: 'একাধিক পণ্য মিলিয়ে কম্বো কিট বা বান্ডেল এবং বিশেষ বান্ডেল ডিসকাউন্ট নির্ধারণ করা হয়।',
    roles: 'Sales & Merchandising Manager',
    inputs: ['Component Products', 'Quantities', 'Discount %'],
    outputs: ['Combo Kit SKU'],
    metricKey: 'bundles',
  },
  {
    id: 'branch-pricing',
    stepNumber: 8,
    title: 'Branch Pricing Overrides',
    bengaliTitle: 'ব্রাঞ্চ ভিত্তিক মূল্য নির্ধারণ',
    category: 'packaging',
    route: '/product-management/branch-pricing',
    x: 200,
    y: 390,
    width: 225,
    height: 85,
    shortDesc: 'Set branch-specific sale prices & availability rules.',
    bengaliDesc: 'প্রতিটি ব্রাঞ্চ বা শোরুমের জন্য আলাদা বিক্রয়মূল্য ও অ্যাভেইলেবিলিটি কনফিগার করা হয়।',
    roles: 'Branch Manager, Pricing Admin',
    inputs: ['Branch', 'Product', 'Override Price'],
    outputs: ['Branch Price List'],
    metricKey: 'products',
  },
  {
    id: 'stock',
    stepNumber: 9,
    title: 'Stock & Batch Valuation',
    bengaliTitle: 'স্টক ও ব্যাচ ভ্যালুয়েশন',
    category: 'inventory',
    route: '/stock',
    x: 500,
    y: 390,
    width: 230,
    height: 85,
    shortDesc: 'Real-time warehouse stock levels, reorder points & valuation.',
    bengaliDesc: 'ওয়্যারহাউস অনুযায়ী বর্তমান স্টক, রি-অর্ডার লেভেল এবং গড় ক্রয়মূল্যের হিসাব।',
    roles: 'Warehouse Manager, Auditor',
    inputs: ['GRN Stock In', 'Sales Stock Out'],
    outputs: ['Stock On Hand', 'Reorder Alerts'],
    metricKey: 'stockItems',
  },
  {
    id: 'serials',
    stepNumber: 10,
    title: 'Serial & Warranty Registry',
    bengaliTitle: 'সিরিয়াল ও ওয়ারেন্টি ট্র্যাকিং',
    category: 'inventory',
    route: '/purchasing/reports/war-serial-registry',
    x: 800,
    y: 390,
    width: 225,
    height: 85,
    shortDesc: 'Track unique serial numbers, stock status & warranty expiry.',
    bengaliDesc: 'সিরিয়াল নম্বর ভিত্তিক প্রতিটি পণ্যের অবস্থান, বিক্রয় অবস্থা ও ওয়ারেন্টি মেয়াদ ট্র্যাকিং।',
    roles: 'QA, Support & Inventory',
    inputs: ['GRN Serials', 'Sales Assignment'],
    outputs: ['Serial Traceability'],
    metricKey: 'serials',
  },
];

const EDGES: ProductWorkflowEdge[] = [
  { from: 'categories', to: 'catalog' },
  { from: 'brands', to: 'catalog' },
  { from: 'units', to: 'catalog' },
  { from: 'attributes', to: 'create-product' },
  { from: 'catalog', to: 'create-product' },
  { from: 'create-product', to: 'bundles', isOptional: true },
  { from: 'catalog', to: 'branch-pricing', isOptional: true },
  { from: 'create-product', to: 'stock' },
  { from: 'stock', to: 'serials', isOptional: true },
];

const CATEGORY_COLORS: Record<string, { border: string; badge: string; line: string }> = {
  taxonomy: { border: '#3b82f6', badge: 'bg-blue-100 text-blue-700', line: '#3b82f6' },
  master: { border: '#8b5cf6', badge: 'bg-purple-100 text-purple-700', line: '#8b5cf6' },
  packaging: { border: '#f59e0b', badge: 'bg-amber-100 text-amber-700', line: '#f59e0b' },
  inventory: { border: '#10b981', badge: 'bg-emerald-100 text-emerald-700', line: '#10b981' },
};

export function ProductWorkflowGuideView() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('categories');
  const [isAnimating, setIsAnimating] = useState(true);
  const animTimeRef = useRef(0);
  const { data: metrics = {}, isFetching: isMetricsFetching, refetch: refetchMetrics } =
    useGetProductWorkflowMetricsQuery();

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

      ctx.fillStyle = col.border;
      ctx.beginPath();
      ctx.roundRect(node.x + 10, node.y + 10, 22, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(node.stepNumber), node.x + 21, node.y + 24);

      const count = metrics[node.metricKey];
      if (count !== undefined) {
        ctx.fillStyle = isDark ? '#1e293b' : '#f1f5f9';
        ctx.beginPath();
        ctx.roundRect(node.x + node.width - 106, node.y + 10, 42, 18, 9);
        ctx.fill();
        ctx.fillStyle = isDark ? '#93c5fd' : '#4f46e5';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${count}`, node.x + node.width - 85, node.y + 22);
      }

      // Clickable "Open ↗" pill on node
      ctx.fillStyle = isHovered || isSelected ? '#4f46e5' : isDark ? '#312e81' : '#e0e7ff';
      ctx.beginPath();
      ctx.roundRect(node.x + node.width - 60, node.y + 10, 50, 18, 9);
      ctx.fill();
      ctx.fillStyle = isHovered || isSelected ? '#ffffff' : isDark ? '#c7d2fe' : '#4338ca';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Open ↗', node.x + node.width - 35, node.y + 22);

      ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(node.title, node.x + 12, node.y + 50, node.width - 24);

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
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GitCommit className="w-5 h-5 text-indigo-600" />
            Product &amp; Item Management Workflow Guide
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Interactive live catalog map connecting Taxonomies, UOM, Attributes, Product Master, QR/Specs/Docs, Bundles &amp; Inventory.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => refetchMetrics()}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isMetricsFetching ? 'animate-spin' : ''}`} />
            Refresh Live Metrics
          </button>
          <button onClick={() => navigate('/product-management/catalog')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-semibold cursor-pointer">
            Product Catalog
          </button>
          <button onClick={() => navigate('/product-management/products/create')} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold cursor-pointer">
            + Create Product
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'Categories', key: 'categories', route: '/product-management/categories' },
          { label: 'Brands', key: 'brands', route: '/product-management/brands' },
          { label: 'Units (UOM)', key: 'units', route: '/product-management/units' },
          { label: 'Attributes', key: 'attributes', route: '/product-management/attributes' },
          { label: 'Products', key: 'products', route: '/product-management/catalog' },
          { label: 'Bundles/Kits', key: 'bundles', route: '/product-management/bundles' },
          { label: 'Stock Rows', key: 'stockItems', route: '/stock' },
          { label: 'Serials', key: 'serials', route: '/purchasing/reports/war-serial-registry' },
        ].map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => navigate(m.route)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-left hover:border-indigo-400 transition cursor-pointer"
          >
            <div className="text-[10px] font-semibold uppercase text-slate-500">{m.label}</div>
            <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5 font-mono">
              {metrics[m.key] ?? 0}
            </div>
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Layers className="w-4 h-4 text-indigo-600" />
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
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                  {metrics[selectedNode.metricKey]} Live Records
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{selectedNode.shortDesc}</p>
          </div>
          <button
            onClick={() => navigate(selectedNode.route)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
          >
            Open {selectedNode.title}
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-xs">
          <div className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5 mb-1">
            <Info className="w-4 h-4" /> ধাপটির বিস্তারিত বিবরণ:
          </div>
          <p className="text-slate-700 dark:text-slate-300">{selectedNode.bengaliDesc}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1 mb-1">
              <Building2 className="w-3.5 h-3.5 text-indigo-500" /> Roles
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

      {/* Quick Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
            className={`p-3.5 rounded-xl border cursor-pointer transition hover:border-indigo-400 hover:shadow-sm ${
              selectedNodeId === node.id
                ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CATEGORY_COLORS[node.category].badge}`}>
                Step {node.stepNumber}
              </span>
              {metrics[node.metricKey] !== undefined && (
                <span className="text-[11px] font-mono font-bold text-indigo-600">{metrics[node.metricKey]}</span>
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
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition flex items-center gap-1"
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
