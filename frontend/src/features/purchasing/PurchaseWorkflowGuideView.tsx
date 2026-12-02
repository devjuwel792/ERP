import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitCommit,
  FileText,
  ShoppingCart,
  PackageCheck,
  ShieldCheck,
  Receipt,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCcw as ResetIcon,
  Play,
  Pause,
  ExternalLink,
  Layers,
  Eye,
  Info,
  Building2,
} from 'lucide-react';

interface WorkflowNode {
  id: string;
  stepNumber: number;
  title: string;
  bengaliTitle: string;
  category: 'sourcing' | 'approval' | 'warehouse' | 'finance' | 'exception';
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
  table: string;
  metricKey: string;
}

interface WorkflowEdge {
  from: string;
  to: string;
  isOptional?: boolean;
}

const NODES: WorkflowNode[] = [
  // ── Row 1: Requisition & Sourcing ──
  {
    id: 'pr',
    stepNumber: 1,
    title: 'Purchase Requisition (PR)',
    bengaliTitle: 'চাহিদা পত্র (রিকুইজিশন)',
    category: 'sourcing',
    route: '/purchase-requisitions',
    x: 60,
    y: 70,
    width: 220,
    height: 86,
    shortDesc: 'Departmental demand generation for stock items or services.',
    bengaliDesc: 'বিভিন্ন বিভাগ বা স্টোর থেকে প্রয়োজনীয় পণ্য বা সেবার প্রাথমিক চাহিদা তৈরি করা হয়। এটি অনুমোদনের জন্য প্রেরণ করা হয়।',
    roles: 'Store Keeper, Department Head, Operations Staff',
    inputs: ['Item Master / Catalog', 'Required Quantity', 'Required Date', 'Cost Center'],
    outputs: ['Approved PR Number', 'Sourcing Notification', 'RFQ Trigger'],
    table: 'purchaserequisitions, purchaserequisitionitems',
    metricKey: 'pr',
  },
  {
    id: 'rfq',
    stepNumber: 2,
    title: 'RFQ & Tenders',
    bengaliTitle: 'দরপত্র আহ্বান (RFQ & Tender)',
    category: 'sourcing',
    route: '/rfqs',
    x: 340,
    y: 70,
    width: 220,
    height: 86,
    shortDesc: 'Request for Quotation published to multiple suppliers.',
    bengaliDesc: 'অনুমোদিত চাহিদার ভিত্তিতে তালিকাভুক্ত এক বা একাধিক সাপ্লায়ারকে দরপত্র (RFQ) পাঠানো হয় এবং বিড সংগ্রহ করা হয়।',
    roles: 'Procurement Officer, Purchase Committee',
    inputs: ['Approved PR Details', 'Vendor Contact List', 'Terms & Deadlines'],
    outputs: ['RFQ Notice', 'Bidding Invitation', 'Tender Reference'],
    table: 'rfqs, rfqitems, rfqsuppliers',
    metricKey: 'rfq',
  },
  {
    id: 'quotation',
    stepNumber: 3,
    title: 'Supplier Quotations',
    bengaliTitle: 'ভেন্ডর কোটেশন ও বিড',
    category: 'sourcing',
    route: '/purchasing/quotations',
    x: 620,
    y: 70,
    width: 220,
    height: 86,
    shortDesc: 'Bids received from competing vendors with pricing.',
    bengaliDesc: 'সাপ্লায়াররা তাদের ইউনিট প্রাইস, ভ্যাট, ডেলিভারি লিড টাইম ও ওয়ারেন্টি শর্তাবলী উল্লেখ করে দরপত্র জমা দেয়।',
    roles: 'Suppliers, Commercial Team',
    inputs: ['Vendor Offer Prices', 'Delivery Schedules', 'Payment Terms', 'Catalog Codes'],
    outputs: ['Vendor Quotation Records', 'Cost Comparison Matrix'],
    table: 'supplierquotations, supplierquotationitems',
    metricKey: 'quotation',
  },
  {
    id: 'cs',
    stepNumber: 4,
    title: 'Comparative Statement (CS)',
    bengaliTitle: 'তুলনামূলক বিবরণী (CS / ACS)',
    category: 'sourcing',
    route: '/purchasing/comparative-statements',
    x: 900,
    y: 70,
    width: 220,
    height: 86,
    shortDesc: 'Multi-vendor evaluation matrix to select optimal supplier.',
    bengaliDesc: 'বিভিন্ন ভেন্ডরের রেট, ডিসকাউন্ট ও কোয়ালিটি পাশাপাশি রেখে তুলনামূলক বিবরণী তৈরি করে সেরা ভেন্ডর সিলেক্ট করা হয়।',
    roles: 'Procurement Manager, Tender Committee',
    inputs: ['Vendor Quotations', 'Budget Benchmark', 'Evaluation Criteria'],
    outputs: ['Selected L1/Best Vendor Recommendation', 'CS Approval Request'],
    table: 'comparativestatements, advancecomparativestatements',
    metricKey: 'cs',
  },

  // ── Row 2: Approval, PO, Import & GRN ──
  {
    id: 'approvals',
    stepNumber: 5,
    title: 'Central Approval Hub',
    bengaliTitle: 'কেন্দ্রীয় অনুমোদন ব্যবস্থা',
    category: 'approval',
    route: '/approvals',
    x: 900,
    y: 230,
    width: 220,
    height: 86,
    shortDesc: 'Multi-level workflow approval (Head, Finance, GM/MD).',
    bengaliDesc: 'কোম্পানির অথরিটি লিমিট অনুযায়ী বিভাগীয় প্রধান, অর্থ বিভাগ এবং ম্যানেজিং ডিরেক্টর কর্তৃক ডিজিটাল অনুমোদন।',
    roles: 'Department Head, Finance Manager, GM, Managing Director',
    inputs: ['Comparative Statement', 'Budget Allocation', 'Justification'],
    outputs: ['Digital Signature / Approval Seal', 'Authorization for PO'],
    table: 'documentapprovals, approvaltiers',
    metricKey: 'approvals',
  },
  {
    id: 'po',
    stepNumber: 6,
    title: 'Purchase Order (PO)',
    bengaliTitle: 'ক্রয় আদেশ (Purchase Order)',
    category: 'approval',
    route: '/purchasing/orders',
    x: 620,
    y: 230,
    width: 220,
    height: 86,
    shortDesc: 'Legally binding procurement contract sent to vendor.',
    bengaliDesc: 'নির্বাচিত সাপ্লায়ারের নামে আইনত কার্যকর ক্রয় আদেশ জারি করা হয়। এতে মূল্য, ডেলিভারি স্থান ও শর্তাবলী লিপিবদ্ধ থাকে।',
    roles: 'Procurement Manager, Commercial Executive',
    inputs: ['Approved CS', 'Supplier Details', 'Delivery Terms', 'Payment Schedule'],
    outputs: ['Official PO PDF/Voucher', 'Vendor Confirmation', 'Receiving Expected List'],
    table: 'purchaseorders, purchaseorderitems',
    metricKey: 'po',
  },
  {
    id: 'lc',
    stepNumber: 7,
    title: 'Import Procurement (LC)',
    bengaliTitle: 'আমদানি ঋণপত্র ও কাস্টমস (LC)',
    category: 'sourcing',
    route: '/purchasing/imports',
    x: 340,
    y: 230,
    width: 220,
    height: 86,
    shortDesc: 'Optional: International Letter of Credit & customs clearance.',
    bengaliDesc: 'বিদেশ থেকে পণ্য আমদানির ক্ষেত্রে ব্যাংক এলসি খোলা, শিপমেন্ট ট্র্যাকিং, কাস্টমস শুল্ক ও সিএন্ডএফ খরচ ব্যবস্থাপনা।',
    roles: 'Commercial & Import Manager, Bank Liaison',
    inputs: ['Proforma Invoice', 'LC Margin', 'Customs Bill of Entry', 'Shipping Documents'],
    outputs: ['LC Status Tracking', 'Landed Cost Assessment'],
    table: 'importprocurements, letterscredit',
    metricKey: 'imports',
  },
  {
    id: 'grn',
    stepNumber: 8,
    title: 'Goods Received (GRN)',
    bengaliTitle: 'পণ্য গ্রহণ ও QC (GRN)',
    category: 'warehouse',
    route: '/purchasing/grn',
    x: 60,
    y: 230,
    width: 220,
    height: 86,
    shortDesc: 'Physical inward receiving, barcode/serial scan & QA check.',
    bengaliDesc: 'পণ্য ওয়্যারহাউজে পৌঁছালে চালান মিলিয়ে ফিজিক্যাল কাউন্ট, বারকোড/সিরিয়াল স্ক্যান ও কোয়ালিটি ইন্সপেকশন করা হয়।',
    roles: 'Warehouse Manager, QA Inspector, Inventory Officer',
    inputs: ['Purchase Order Ref', 'Supplier Delivery Challan', 'Physical Goods'],
    outputs: ['GRN Number', 'Inspection Report', 'Stock Ledger Inward'],
    table: 'goodsreceiptnotes, goodsreceiptitems, stockitems',
    metricKey: 'grn',
  },

  // ── Row 3: 3-Way Match, Billing, Settlement & Returns ──
  {
    id: 'matching',
    stepNumber: 9,
    title: '3-Way Matching Engine',
    bengaliTitle: 'থ্রি-ওয়ে ম্যাচিং যাচাই',
    category: 'finance',
    route: '/purchasing/reports/ctrl-three-way-match',
    x: 60,
    y: 390,
    width: 220,
    height: 86,
    shortDesc: 'Automated validation: PO vs GRN vs Vendor Bill.',
    bengaliDesc: 'PO এর অর্ডার পরিমাণ, GRN এর গ্রহণকৃত পরিমাণ এবং বিলের মূল্য স্বয়ংক্রিয়ভাবে ৩-ওয়ে ম্যাচিং করে নিশ্চিত করা হয়।',
    roles: 'Internal Auditor, Accounts Payable Officer',
    inputs: ['Purchase Order', 'Goods Received Note', 'Vendor Invoice / Bill'],
    outputs: ['Match Discrepancy Report', 'AP Invoice Clearance'],
    table: 'threewaymatching, purchaseorders, goodsreceiptnotes',
    metricKey: 'threeWayMatch',
  },
  {
    id: 'bill',
    stepNumber: 10,
    title: 'Purchase Bill / AP',
    bengaliTitle: 'ক্রয় ইনভয়েস ও হিসাবভুক্তি',
    category: 'finance',
    route: '/purchasing/purchases',
    x: 340,
    y: 390,
    width: 220,
    height: 86,
    shortDesc: 'Supplier invoice posted to Accounts Payable ledger.',
    bengaliDesc: 'সাপ্লায়ারের বিল সিস্টেমের ক্রয় খতিয়ানে এন্ট্রি হয়, ভ্যাট/ট্যাক্স (TDS/VDS) কর্তন হয় এবং বকেয়া তৈরি হয়।',
    roles: 'Accounts Payable Accountant, Tax Officer',
    inputs: ['Cleared 3-Way Match', 'Vendor Original Invoice', 'Tax/VAT Deduction Rules'],
    outputs: ['Purchase Invoice Entry', 'General Ledger Voucher', 'Vendor Payable Due'],
    table: 'purchases, purchaseitems, generalledger',
    metricKey: 'invoice',
  },
  {
    id: 'payment',
    stepNumber: 11,
    title: 'Payment & Settlement',
    bengaliTitle: 'পেমেন্ট ও ডিসবার্সমেন্ট',
    category: 'finance',
    route: '/purchasing/payments',
    x: 620,
    y: 390,
    width: 220,
    height: 86,
    shortDesc: 'Treasury disbursement via Bank / Cheque / Cash.',
    bengaliDesc: 'ভেন্ডরকে ব্যাংকিং চ্যানেল, চেক বা অনলাইন ট্রান্সফারের মাধ্যমে পেমেন্ট প্রদান এবং লেজার সেটেলমেন্ট।',
    roles: 'Treasury Officer, Finance Controller',
    inputs: ['Payable Invoice Balance', 'Payment Approval Voucher', 'Bank Account Info'],
    outputs: ['Money Receipt', 'Bank Debit Voucher', 'Vendor Account Clearance'],
    table: 'purchasepayments, bankaccounts, cashledger',
    metricKey: 'payment',
  },
  {
    id: 'returns',
    stepNumber: 12,
    title: 'Purchase Return (Debit Note)',
    bengaliTitle: 'ক্রয় ফেরত ও ডেবিট নোট',
    category: 'exception',
    route: '/purchasing/returns',
    x: 900,
    y: 390,
    width: 220,
    height: 86,
    shortDesc: 'Damaged or rejected stock returned with debit adjustment.',
    bengaliDesc: 'ত্রুটিপূর্ণ, স্পেসিফিকেশন বহির্ভূত বা অতিরিক্ত পণ্য সাপ্লায়ারকে ফেরত পাঠানো হয় এবং ডেবিট নোট সমন্বয় হয়।',
    roles: 'Warehouse Officer, Accounts Payable',
    inputs: ['GRN Rejection Log', 'Stock Return Challan', 'Original Invoice Ref'],
    outputs: ['Debit Note Voucher', 'Vendor Credit Adjustment', 'Stock Outward Record'],
    table: 'purchasereturns, purchasereturnitems',
    metricKey: 'return',
  },
];

const EDGES: WorkflowEdge[] = [
  { from: 'pr', to: 'rfq' },
  { from: 'rfq', to: 'quotation' },
  { from: 'quotation', to: 'cs' },
  { from: 'cs', to: 'approvals' },
  { from: 'approvals', to: 'po' },
  { from: 'po', to: 'lc', isOptional: true },
  { from: 'lc', to: 'grn', isOptional: true },
  { from: 'po', to: 'grn' },
  { from: 'grn', to: 'matching' },
  { from: 'matching', to: 'bill' },
  { from: 'bill', to: 'payment' },
  { from: 'grn', to: 'returns', isOptional: true },
  { from: 'returns', to: 'bill', isOptional: true },
];

const CATEGORY_COLORS: Record<string, { border: string; badge: string; line: string }> = {
  sourcing: { border: '#3b82f6', badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300', line: '#3b82f6' },
  approval: { border: '#8b5cf6', badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300', line: '#8b5cf6' },
  warehouse: { border: '#f59e0b', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300', line: '#f59e0b' },
  finance: { border: '#10b981', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', line: '#10b981' },
  exception: { border: '#f43f5e', badge: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300', line: '#f43f5e' },
};

export function PurchaseWorkflowGuideView() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('pr');
  const [isAnimating, setIsAnimating] = useState(true);
  const animTimeRef = useRef(0);
  const [liveMetrics, setLiveMetrics] = useState<Record<string, number>>({});

  useEffect(() => {
    const token = localStorage.getItem('erp_access_token') || '';
    fetch('/api/v1/purchasing/workflow/metrics', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.data) {
          setLiveMetrics(res.data);
        }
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
      const col = CATEGORY_COLORS[node.category] || CATEGORY_COLORS.sourcing;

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
      const count = liveMetrics[node.metricKey];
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

      // Clickable "Open ↗" pill
      ctx.fillStyle = isHovered || isSelected ? '#4f46e5' : isDark ? '#312e81' : '#e0e7ff';
      ctx.beginPath();
      ctx.roundRect(node.x + node.width - 60, node.y + 10, 50, 18, 9);
      ctx.fill();
      ctx.fillStyle = isHovered || isSelected ? '#ffffff' : isDark ? '#c7d2fe' : '#4338ca';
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
  }, [offset, scale, selectedNodeId, hoveredNodeId, isAnimating, liveMetrics]);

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

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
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

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toWorld(e.clientX, e.clientY);
    const hit = NODES.find((n) => pt.x >= n.x && pt.x <= n.x + n.width && pt.y >= n.y && pt.y <= n.y + n.height);
    if (hit) {
      navigate(hit.route);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      return;
    }
    const pt = toWorld(e.clientX, e.clientY);
    const hit = NODES.find((n) => pt.x >= n.x && pt.x <= n.x + n.width && pt.y >= n.y && pt.y <= n.y + n.height);
    setHoveredNodeId(hit ? hit.id : null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setScale((prev) => Math.min(Math.max(prev * zoomFactor, 0.5), 2));
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GitCommit className="w-5 h-5 text-indigo-600" />
            Purchase &amp; Procurement Workflow Guide
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Interactive Procure-to-Pay (P2P) map connecting PR, RFQ, Quotations, CS, Approvals, PO, LC, GRN, 3-Way Match, Bills &amp; Returns.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button onClick={() => navigate('/purchase-requisitions')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Requisitions
          </button>
          <button onClick={() => navigate('/purchasing/orders')} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold flex items-center gap-1.5">
            <ShoppingCart className="w-3.5 h-3.5" /> Purchase Orders
          </button>
          <button onClick={() => navigate('/purchasing/dashboard')} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Dashboard
          </button>
        </div>
      </div>

      {/* Interactive Canvas */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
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
            <button onClick={() => { setScale(1); setOffset({ x: 20, y: 20 }); }} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"><ResetIcon className="w-3.5 h-3.5" /></button>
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
            onWheel={handleWheel}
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
              {liveMetrics[selectedNode.metricKey] !== undefined && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                  {liveMetrics[selectedNode.metricKey]} Live Records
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
              {liveMetrics[node.metricKey] !== undefined && (
                <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {liveMetrics[node.metricKey]} records
                </span>
              )}
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">{node.title}</h4>
            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{node.bengaliDesc}</p>
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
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

      {/* 3-Way Matching Audit Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Enterprise 3-Way Matching Engine (ত্রিমুখী নিরীক্ষা ও বিল যাচাইকরণ)
            </h3>
            <p className="text-xs text-slate-500">
              অননুমোদিত বা অতিরিক্ত অর্থ প্রদান রোধে স্বয়ংক্রিয় অডিট ব্যবস্থা।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5" /> 1. Purchase Order (PO)
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              অর্ডারকৃত পণ্যের সঠিক স্পেসিফিকেশন এবং অনুমোদিত ইউনিট মূল্য নিশ্চিত করে।
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <PackageCheck className="w-3.5 h-3.5" /> 2. Goods Received (GRN)
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              ওয়্যারহাউজে ফিজিক্যালি কত পরিমাণ পণ্য গৃহীত হয়েছে তা নিশ্চিত করে।
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> 3. Vendor Invoice (Bill)
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              গৃহীত পরিমাণের অতিরিক্ত বিলিং করা হয়েছে কি না তা রোধ করে সঠিক অর্থ প্রদান নিশ্চিত করে।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
