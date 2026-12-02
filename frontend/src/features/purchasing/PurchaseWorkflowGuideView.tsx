import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitCommit,
  FileText,
  Send,
  Scale,
  CheckCircle2,
  ShoppingCart,
  PackageCheck,
  ShieldCheck,
  Receipt,
  CreditCard,
  RotateCcw,
  Globe,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCcw as ResetIcon,
  Play,
  Pause,
  ExternalLink,
  Layers,
  Sparkles,
  HelpCircle,
  Eye,
  Info,
  Building2,
  Clock,
  ArrowDownRight,
} from 'lucide-react';

interface WorkflowNode {
  id: string;
  stepNumber: number;
  title: string;
  bengaliTitle: string;
  category: 'sourcing' | 'approval' | 'warehouse' | 'finance' | 'exception';
  route: string;
  icon: string;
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
}

interface WorkflowEdge {
  from: string;
  to: string;
  label?: string;
  isOptional?: boolean;
}

const NODES: WorkflowNode[] = [
  // ── Tier 1: Requisition & Sourcing ──
  {
    id: 'pr',
    stepNumber: 1,
    title: 'Purchase Requisition (PR)',
    bengaliTitle: 'চাহিদা পত্র (রিকুইজিশন)',
    category: 'sourcing',
    route: '/purchase-requisitions',
    icon: 'FileText',
    x: 80,
    y: 80,
    width: 220,
    height: 90,
    shortDesc: 'Departmental demand generation for stock items or services.',
    bengaliDesc: 'বিভিন্ন বিভাগ বা স্টোর থেকে প্রয়োজনীয় পণ্য বা সেবার প্রাথমিক চাহিদা তৈরি করা হয়। এটি অনুমোদনের জন্য প্রেরণ করা হয়।',
    roles: 'Store Keeper, Department Head, Operations Staff',
    inputs: ['Item Master / Catalog', 'Required Quantity', 'Required Date', 'Cost Center'],
    outputs: ['Approved PR Number', 'Sourcing Notification', 'RFQ Trigger'],
    table: 'purchaserequisitions, purchaserequisitionitems',
  },
  {
    id: 'rfq',
    stepNumber: 2,
    title: 'RFQ & Tenders',
    bengaliTitle: 'দরপত্র আহ্বান (RFQ & Tender)',
    category: 'sourcing',
    route: '/rfqs',
    icon: 'Send',
    x: 370,
    y: 80,
    width: 220,
    height: 90,
    shortDesc: 'Request for Quotation published to multiple suppliers.',
    bengaliDesc: 'অনুমোদিত চাহিদার ভিত্তিতে তালিকাভুক্ত এক বা একাধিক সাপ্লায়ারকে দরপত্র (RFQ) পাঠানো হয় এবং বিড সংগ্রহ করা হয়।',
    roles: 'Procurement Officer, Purchase Committee',
    inputs: ['Approved PR Details', 'Vendor Contact List', 'Terms & Deadlines'],
    outputs: ['RFQ Notice', 'Bidding Invitation', 'Tender Reference'],
    table: 'rfqs, rfqitems, rfqsuppliers',
  },
  {
    id: 'quotation',
    stepNumber: 3,
    title: 'Supplier Quotations',
    bengaliTitle: 'ভেন্ডর কোটেশন ও বিড',
    category: 'sourcing',
    route: '/purchasing/quotations',
    icon: 'Receipt',
    x: 660,
    y: 80,
    width: 220,
    height: 90,
    shortDesc: 'Bids received from competing vendors with pricing.',
    bengaliDesc: 'সাপ্লায়াররা তাদের ইউনিট প্রাইস, ভ্যাট, ডেলিভারি লিড টাইম ও ওয়ারেন্টি শর্তাবলী উল্লেখ করে দরপত্র জমা দেয়।',
    roles: 'Suppliers, Commercial Team',
    inputs: ['Vendor Offer Prices', 'Delivery Schedules', 'Payment Terms', 'Catalog Codes'],
    outputs: ['Vendor Quotation Records', 'Cost Comparison Matrix'],
    table: 'supplierquotations, supplierquotationitems',
  },
  {
    id: 'cs',
    stepNumber: 4,
    title: 'Comparative Statement (CS)',
    bengaliTitle: 'তুলনামূলক বিবরণী (CS / ACS)',
    category: 'sourcing',
    route: '/purchasing/comparative-statements',
    icon: 'Scale',
    x: 950,
    y: 80,
    width: 220,
    height: 90,
    shortDesc: 'Multi-vendor evaluation matrix to select optimal supplier.',
    bengaliDesc: 'বিভিন্ন ভেন্ডরের রেট, ডিসকাউন্ট ও কোয়ালিটি পাশাপাশি রেখে তুলনামূলক বিবরণী তৈরি করে সেরা ভেন্ডর সিলেক্ট করা হয়।',
    roles: 'Procurement Manager, Tender Committee',
    inputs: ['Vendor Quotations', 'Budget Benchmark', 'Evaluation Criteria'],
    outputs: ['Selected L1/Best Vendor Recommendation', 'CS Approval Request'],
    table: 'comparativestatements, advancecomparativestatements',
  },

  // ── Tier 2: Approval & Legal Commitment ──
  {
    id: 'approvals',
    stepNumber: 5,
    title: 'Central Approval Hub',
    bengaliTitle: 'কেন্দ্রীয় অনুমোদন ব্যবস্থা',
    category: 'approval',
    route: '/approvals',
    icon: 'CheckCircle2',
    x: 950,
    y: 260,
    width: 220,
    height: 90,
    shortDesc: 'Multi-level workflow approval (Head, Finance, GM/MD).',
    bengaliDesc: 'কোম্পানির অথরিটি লিমিট অনুযায়ী বিভাগীয় প্রধান, অর্থ বিভাগ এবং ম্যানেজিং ডিরেক্টর কর্তৃক ডিজিটাল অনুমোদন।',
    roles: 'Department Head, Finance Manager, GM, Managing Director',
    inputs: ['Comparative Statement', 'Budget Allocation', 'Justification'],
    outputs: ['Digital Signature / Approval Seal', 'Authorization for PO'],
    table: 'documentapprovals, approvaltiers',
  },
  {
    id: 'po',
    stepNumber: 6,
    title: 'Purchase Order (PO)',
    bengaliTitle: 'ক্রয় আদেশ (Purchase Order)',
    category: 'approval',
    route: '/purchasing/orders',
    icon: 'ShoppingCart',
    x: 660,
    y: 260,
    width: 220,
    height: 90,
    shortDesc: 'Legally binding procurement contract sent to vendor.',
    bengaliDesc: 'নির্বাচিত সাপ্লায়ারের নামে আইনত কার্যকর ক্রয় আদেশ জারি করা হয়। এতে মূল্য, ডেলিভারি স্থান ও শর্তাবলী লিপিবদ্ধ থাকে।',
    roles: 'Procurement Manager, Commercial Executive',
    inputs: ['Approved CS', 'Supplier Details', 'Delivery Terms', 'Payment Schedule'],
    outputs: ['Official PO PDF/Voucher', 'Vendor Confirmation', 'Receiving Expected List'],
    table: 'purchaseorders, purchaseorderitems',
  },
  {
    id: 'lc',
    stepNumber: 7,
    title: 'Import Procurement (LC)',
    bengaliTitle: 'আমদানি ঋণপত্র ও কাস্টমস (LC)',
    category: 'sourcing',
    route: '/purchasing/imports',
    icon: 'Globe',
    x: 370,
    y: 260,
    width: 220,
    height: 90,
    shortDesc: 'Optional: International Letter of Credit & customs clearance.',
    bengaliDesc: 'বিদেশ থেকে পণ্য আমদানির ক্ষেত্রে ব্যাংক এলসি খোলা, শিপমেন্ট ট্র্যাকিং, কাস্টমস শুল্ক ও সিএন্ডএফ খরচ ব্যবস্থাপনা।',
    roles: 'Commercial & Import Manager, Bank Liaison',
    inputs: ['Proforma Invoice', 'LC Margin', 'Customs Bill of Entry', 'Shipping Documents'],
    outputs: ['LC Status Tracking', 'Landed Cost Assessment'],
    table: 'importprocurements, letterscredit',
  },

  // ── Tier 3: Warehouse Receiving & QA ──
  {
    id: 'grn',
    stepNumber: 8,
    title: 'Goods Received (GRN)',
    bengaliTitle: 'পণ্য গ্রহণ ও ওয়্যারহাউজ (GRN)',
    category: 'warehouse',
    route: '/purchasing/grn',
    icon: 'PackageCheck',
    x: 370,
    y: 440,
    width: 220,
    height: 90,
    shortDesc: 'Physical inward receiving, barcode scan & QA check.',
    bengaliDesc: 'পণ্য ওয়্যারহাউজে পৌঁছালে চালান মিলিয়ে ফিজিক্যাল কাউন্ট, বারকোড/সিরিয়াল স্ক্যান ও কোয়ালিটি ইন্সপেকশন করা হয়।',
    roles: 'Warehouse Manager, QA Inspector, Inventory Officer',
    inputs: ['Purchase Order Ref', 'Supplier Delivery Challan', 'Physical Goods'],
    outputs: ['GRN Number', 'Inspection Report', 'Stock Ledger Inward'],
    table: 'goodsreceiptnotes, goodsreceiptitems, stockitems',
  },
  {
    id: 'matching',
    stepNumber: 9,
    title: '3-Way Matching Engine',
    bengaliTitle: 'থ্রি-ওয়ে ম্যাচিং যাচাই',
    category: 'finance',
    route: '/purchasing/reports/ctrl-three-way-match',
    icon: 'ShieldCheck',
    x: 660,
    y: 440,
    width: 220,
    height: 90,
    shortDesc: 'Automated validation: PR vs PO vs GRN vs Vendor Bill.',
    bengaliDesc: 'PO এর অর্ডার পরিমাণ, GRN এর গ্রহণকৃত পরিমাণ এবং বিলের মূল্য স্বয়ংক্রিয়ভাবে ৩-ওয়ে ম্যাচিং করে নিশ্চিত করা হয়।',
    roles: 'Internal Auditor, Accounts Payable Officer',
    inputs: ['Purchase Order', 'Goods Received Note', 'Vendor Invoice / Bill'],
    outputs: ['Match Discrepancy Report', 'AP Invoice Clearance'],
    table: 'threewaymatching, purchaseorders, goodsreceiptnotes',
  },

  // ── Tier 4: Accounting, Billing & Settlement ──
  {
    id: 'bill',
    stepNumber: 10,
    title: 'Purchase Bill / AP',
    bengaliTitle: 'ক্রয় ইনভয়েস ও হিসাবভুক্তিকরণ',
    category: 'finance',
    route: '/purchasing/purchases',
    icon: 'Receipt',
    x: 950,
    y: 440,
    width: 220,
    height: 90,
    shortDesc: 'Supplier invoice posted to Accounts Payable ledger.',
    bengaliDesc: 'সাপ্লায়ারের বিল সিস্টেমের ক্রয় খতিয়ানে এন্ট্রি হয়, ভ্যাট/ট্যাক্স (TDS/VDS) কর্তন হয় এবং বকেয়া তৈরি হয়।',
    roles: 'Accounts Payable Accountant, Tax Officer',
    inputs: ['Cleared 3-Way Match', 'Vendor Original Invoice', 'Tax/VAT Deduction Rules'],
    outputs: ['Purchase Invoice Entry', 'General Ledger Voucher', 'Vendor Payable Due'],
    table: 'purchases, purchaseitems, generalledger',
  },
  {
    id: 'payment',
    stepNumber: 11,
    title: 'Payment & Settlement',
    bengaliTitle: 'পেমেন্ট ও ডিসবার্সমেন্ট',
    category: 'finance',
    route: '/purchasing/payments',
    icon: 'CreditCard',
    x: 950,
    y: 620,
    width: 220,
    height: 90,
    shortDesc: 'Treasury disbursement via Bank / Cheque / Cash.',
    bengaliDesc: 'ভেন্ডরকে ব্যাংকিং চ্যানেল, চেক বা অনলাইন ট্রান্সফারের মাধ্যমে পেমেন্ট প্রদান এবং লেজার সেটেলমেন্ট।',
    roles: 'Treasury Officer, Finance Controller',
    inputs: ['Payable Invoice Balance', 'Payment Approval Voucher', 'Bank Account Info'],
    outputs: ['Money Receipt', 'Bank Debit Voucher', 'Vendor Account Clearance'],
    table: 'purchasepayments, bankaccounts, cashledger',
  },

  // ── Tier 5: Exceptions ──
  {
    id: 'returns',
    stepNumber: 12,
    title: 'Purchase Return (Debit Note)',
    bengaliTitle: 'ক্রয় ফেরত ও ডেবিট নোট',
    category: 'exception',
    route: '/purchasing/returns',
    icon: 'RotateCcw',
    x: 370,
    y: 620,
    width: 220,
    height: 90,
    shortDesc: 'Damaged or rejected stock returned with debit adjustment.',
    bengaliDesc: 'ত্রুটিপূর্ণ, স্পেসিফিকেশন বহির্ভূত বা অতিরিক্ত পণ্য সাপ্লায়ারকে ফেরত পাঠানো হয় এবং ডেবিট নোট সমন্বয় হয়।',
    roles: 'Warehouse Officer, Accounts Payable',
    inputs: ['GRN Rejection Log', 'Stock Return Challan', 'Original Invoice Ref'],
    outputs: ['Debit Note Voucher', 'Vendor Credit Adjustment', 'Stock Outward Record'],
    table: 'purchasereturns, purchasereturnitems',
  },
];

const EDGES: WorkflowEdge[] = [
  { from: 'pr', to: 'rfq', label: 'PR Approved' },
  { from: 'rfq', to: 'quotation', label: 'Bids Received' },
  { from: 'quotation', to: 'cs', label: 'Compile CS' },
  { from: 'cs', to: 'approvals', label: 'Submit for Sign-off' },
  { from: 'approvals', to: 'po', label: 'Authorized' },
  { from: 'po', to: 'lc', label: 'Import Option', isOptional: true },
  { from: 'po', to: 'grn', label: 'Delivery Dispatched' },
  { from: 'lc', to: 'grn', label: 'Customs Cleared', isOptional: true },
  { from: 'grn', to: 'matching', label: 'Stock Inspected' },
  { from: 'grn', to: 'returns', label: 'Defects / Rejection', isOptional: true },
  { from: 'matching', to: 'bill', label: 'Verified & Matched' },
  { from: 'bill', to: 'payment', label: 'Payment Scheduled' },
  { from: 'returns', to: 'bill', label: 'Debit Adjustment', isOptional: true },
];

const CATEGORY_COLORS: Record<string, { bg: string; border: string; text: string; headerBg: string; line: string }> = {
  sourcing: {
    bg: '#eff6ff',
    border: '#3b82f6',
    text: '#1e40af',
    headerBg: '#2563eb',
    line: '#3b82f6',
  },
  approval: {
    bg: '#faf5ff',
    border: '#a855f7',
    text: '#6b21a8',
    headerBg: '#9333ea',
    line: '#a855f7',
  },
  warehouse: {
    bg: '#fffbeb',
    border: '#f59e0b',
    text: '#92400e',
    headerBg: '#d97706',
    line: '#f59e0b',
  },
  finance: {
    bg: '#ecfdf5',
    border: '#10b981',
    text: '#065f46',
    headerBg: '#059669',
    line: '#10b981',
  },
  exception: {
    bg: '#fff1f2',
    border: '#f43f5e',
    text: '#9f1239',
    headerBg: '#e11d48',
    line: '#f43f5e',
  },
};

export function PurchaseWorkflowGuideView() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Canvas Viewport Transformation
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

  const getNodeCount = (id: string): number | undefined => {
    const map: Record<string, string> = {
      pr: 'pr',
      rfq: 'rfq',
      quotation: 'quotation',
      cs: 'cs',
      approvals: 'approvals',
      po: 'po',
      imports: 'imports',
      grn: 'grn',
      '3-way-match': 'threeWayMatch',
      invoice: 'invoice',
      payment: 'payment',
      return: 'return',
    };
    const k = map[id] || id;
    return liveMetrics[k];
  };

  const selectedNode = NODES.find((n) => n.id === selectedNodeId) || NODES[0];

  // Draw Workflow on Canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Support High-DPI screens
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // Apply User Pan & Zoom
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // ── 1. Draw Background Grid ──
    const gridSize = 40;
    ctx.beginPath();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.5;
    const startX = -offset.x / scale - gridSize;
    const endX = (width - offset.x) / scale + gridSize;
    const startY = -offset.y / scale - gridSize;
    const endY = (height - offset.y) / scale + gridSize;

    for (let x = Math.floor(startX / gridSize) * gridSize; x < endX; x += gridSize) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = Math.floor(startY / gridSize) * gridSize; y < endY; y += gridSize) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // ── 2. Draw Edges / Arrows with Animation ──
    const time = animTimeRef.current;
    EDGES.forEach((edge) => {
      const fromNode = NODES.find((n) => n.id === edge.from);
      const toNode = NODES.find((n) => n.id === edge.to);
      if (!fromNode || !toNode) return;

      const fromCenter = { x: fromNode.x + fromNode.width / 2, y: fromNode.y + fromNode.height / 2 };
      const toCenter = { x: toNode.x + toNode.width / 2, y: toNode.y + toNode.height / 2 };

      // Calculate anchor connection points
      let startX = fromCenter.x;
      let startY = fromCenter.y;
      let endX = toCenter.x;
      let endY = toCenter.y;

      if (Math.abs(fromCenter.x - toCenter.x) > Math.abs(fromCenter.y - toCenter.y)) {
        if (fromCenter.x < toCenter.x) {
          startX = fromNode.x + fromNode.width;
          endX = toNode.x;
        } else {
          startX = fromNode.x;
          endX = toNode.x + toNode.width;
        }
      } else {
        if (fromCenter.y < toCenter.y) {
          startY = fromNode.y + fromNode.height;
          endY = toNode.y;
        } else {
          startY = fromNode.y;
          endY = toNode.y + toNode.height;
        }
      }

      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = edge.isOptional ? '#94a3b8' : '#64748b';
      ctx.lineWidth = edge.isOptional ? 1.5 : 2.2;
      if (edge.isOptional) {
        ctx.setLineDash([5, 5]);
      } else {
        ctx.setLineDash([]);
      }

      // Bezier curve connection
      const cpOffset = Math.abs(endX - startX) * 0.4;
      let cp1X = startX;
      let cp1Y = startY;
      let cp2X = endX;
      let cp2Y = endY;

      if (Math.abs(endX - startX) > Math.abs(endY - startY)) {
        cp1X = startX + (endX > startX ? cpOffset : -cpOffset);
        cp2X = endX - (endX > startX ? cpOffset : -cpOffset);
      } else {
        const cpYOffset = Math.abs(endY - startY) * 0.4;
        cp1Y = startY + (endY > startY ? cpYOffset : -cpYOffset);
        cp2Y = endY - (endY > startY ? cpYOffset : -cpYOffset);
      }

      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, endX, endY);
      ctx.stroke();

      // Arrow head
      const arrowLen = 9;
      const angle = Math.atan2(endY - cp2Y, endX - cp2X);
      ctx.beginPath();
      ctx.fillStyle = edge.isOptional ? '#94a3b8' : '#475569';
      ctx.moveTo(endX, endY);
      ctx.lineTo(
        endX - arrowLen * Math.cos(angle - Math.PI / 7),
        endY - arrowLen * Math.sin(angle - Math.PI / 7)
      );
      ctx.lineTo(
        endX - arrowLen * Math.cos(angle + Math.PI / 7),
        endY - arrowLen * Math.sin(angle + Math.PI / 7)
      );
      ctx.closePath();
      ctx.fill();

      // Animated Pulse Particle along the curve
      if (isAnimating) {
        const t = (time * 0.4 + (fromNode.stepNumber * 0.15)) % 1;
        const u = 1 - t;
        const px = u * u * u * startX + 3 * u * u * t * cp1X + 3 * u * t * t * cp2X + t * t * t * endX;
        const py = u * u * u * startY + 3 * u * u * t * cp1Y + 3 * u * t * t * cp2Y + t * t * t * endY;

        ctx.beginPath();
        ctx.fillStyle = edge.isOptional ? '#f59e0b' : '#3b82f6';
        ctx.shadowColor = '#60a5fa';
        ctx.shadowBlur = 6;
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Edge Label
      if (edge.label) {
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;
        ctx.font = '10px sans-serif';
        const txtWidth = ctx.measureText(edge.label).width;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(midX - txtWidth / 2 - 4, midY - 8, txtWidth + 8, 16);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(midX - txtWidth / 2 - 4, midY - 8, txtWidth + 8, 16);
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edge.label, midX, midY);
      }

      ctx.restore();
    });

    // ── 3. Draw Nodes (Stages) ──
    NODES.forEach((node) => {
      const isHovered = hoveredNodeId === node.id;
      const isSelected = selectedNodeId === node.id;
      const col = CATEGORY_COLORS[node.category] || CATEGORY_COLORS.sourcing;

      ctx.save();

      // Shadow
      if (isSelected) {
        ctx.shadowColor = col.border;
        ctx.shadowBlur = 14;
      } else if (isHovered) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.04)';
        ctx.shadowBlur = 4;
      }
      ctx.shadowOffsetY = 2;

      // Card Background (Rounded Rectangle)
      const r = 12;
      ctx.beginPath();
      ctx.moveTo(node.x + r, node.y);
      ctx.lineTo(node.x + node.width - r, node.y);
      ctx.quadraticCurveTo(node.x + node.width, node.y, node.x + node.width, node.y + r);
      ctx.lineTo(node.x + node.width, node.y + node.height - r);
      ctx.quadraticCurveTo(node.x + node.width, node.y + node.height, node.x + node.width - r, node.y + node.height);
      ctx.lineTo(node.x + r, node.y + node.height);
      ctx.quadraticCurveTo(node.x, node.y + node.height, node.x, node.y + node.height - r);
      ctx.lineTo(node.x, node.y + r);
      ctx.quadraticCurveTo(node.x, node.y, node.x + r, node.y);
      ctx.closePath();

      ctx.fillStyle = isSelected ? '#ffffff' : col.bg;
      ctx.fill();

      ctx.lineWidth = isSelected ? 2.5 : isHovered ? 2 : 1;
      ctx.strokeStyle = isSelected ? col.border : isHovered ? col.border : '#cbd5e1';
      ctx.stroke();

      ctx.shadowBlur = 0; // reset shadow

      // Header Banner / Step Indicator
      ctx.fillStyle = col.headerBg;
      ctx.beginPath();
      ctx.arc(node.x + 22, node.y + 24, 12, 0, Math.PI * 2);
      ctx.fill();

      // Step Number
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.stepNumber.toString(), node.x + 22, node.y + 24);

      // Node Title
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(node.title, node.x + 42, node.y + 16);

      // Bengali Subtitle
      ctx.fillStyle = col.text;
      ctx.font = '500 11px sans-serif';
      ctx.fillText(node.bengaliTitle, node.x + 42, node.y + 32);

      // Description Excerpt
      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      const maxTextWidth = node.width - 24;
      const text = node.shortDesc;
      ctx.fillText(text.length > 36 ? text.substring(0, 34) + '...' : text, node.x + 14, node.y + 56);

      // Clickable "Open ↗" pill
      ctx.fillStyle = isHovered || isSelected ? col.headerBg : '#e0e7ff';
      ctx.beginPath();
      ctx.roundRect(node.x + node.width - 56, node.y + node.height - 24, 46, 17, 8);
      ctx.fill();
      ctx.fillStyle = isHovered || isSelected ? '#ffffff' : '#4338ca';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Open ↗', node.x + node.width - 33, node.y + node.height - 15.5);

      // Active / Interactive Pill
      if (isSelected) {
        ctx.fillStyle = col.border;
        ctx.fillRect(node.x + node.width - 6, node.y + 12, 3, node.height - 24);
      }

      ctx.restore();
    });

    ctx.restore();
    ctx.restore();
  }, [offset, scale, hoveredNodeId, selectedNodeId, isAnimating]);

  // Animation Loop
  useEffect(() => {
    let animId: number;
    const render = () => {
      animTimeRef.current += 0.02;
      draw();
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [draw]);

  // Mouse Handlers for Canvas Drag & Node Interaction
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left - offset.x) / scale;
    const mouseY = (e.clientY - rect.top - offset.y) / scale;

    if (isDragging) {
      setOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
      return;
    }

    // Hit test for nodes
    const found = NODES.find(
      (n) => mouseX >= n.x && mouseX <= n.x + n.width && mouseY >= n.y && mouseY <= n.y + n.height
    );
    setHoveredNodeId(found ? found.id : null);
    canvas.style.cursor = found ? 'pointer' : isDragging ? 'grabbing' : 'grab';
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setIsDragging(false);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left - offset.x) / scale;
    const mouseY = (e.clientY - rect.top - offset.y) / scale;

    const clickedNode = NODES.find(
      (n) => mouseX >= n.x && mouseX <= n.x + n.width && mouseY >= n.y && mouseY <= n.y + n.height
    );
    if (clickedNode) {
      const clickedOpenPill =
        mouseX >= clickedNode.x + clickedNode.width - 58 &&
        mouseX <= clickedNode.x + clickedNode.width - 8 &&
        mouseY >= clickedNode.y + clickedNode.height - 26 &&
        mouseY <= clickedNode.y + clickedNode.height - 5;
      if (clickedOpenPill || selectedNodeId === clickedNode.id) {
        navigate(clickedNode.route);
        return;
      }
      setSelectedNodeId(clickedNode.id);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left - offset.x) / scale;
    const mouseY = (e.clientY - rect.top - offset.y) / scale;

    const clickedNode = NODES.find(
      (n) => mouseX >= n.x && mouseX <= n.x + n.width && mouseY >= n.y && mouseY <= n.y + n.height
    );
    if (clickedNode) {
      navigate(clickedNode.route);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setScale((prev) => Math.min(Math.max(prev * zoomFactor, 0.4), 2.2));
  };

  const handleResetView = () => {
    setScale(0.85);
    setOffset({ x: 40, y: 30 });
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* ── TOP HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl text-white shadow-lg border border-indigo-900/40">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <Sparkles className="w-3.5 h-3.5" /> Procure-to-Pay (P2P) Architecture
          </div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-indigo-400" />
            Purchase & Procurement Workflow Guide
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            পারচেজ ও প্রকিউরমেন্ট মডিউল কীভাবে কাজ করে তার পূর্ণাঙ্গ ইন্টারঅ্যাক্টিভ ওয়ার্কফ্লো ডায়াগ্রাম এবং প্রসিডিউর গাইড।
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => navigate('/purchase-requisitions')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition border border-white/20 flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" /> Requisitions
          </button>
          <button
            onClick={() => navigate('/purchasing/orders')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-md flex items-center gap-1.5"
          >
            <ShoppingCart className="w-3.5 h-3.5" /> Purchase Orders
          </button>
          <button
            onClick={() => navigate('/purchasing/dashboard')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-md flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> Dashboard
          </button>
        </div>
      </div>

      {/* ── CANVAS WORKFLOW DIAGRAM CONTAINER ── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
        {/* Canvas Toolbar */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <GitCommit className="w-4 h-4 text-indigo-600" /> Interactive Flowchart (Canvas)
            </span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              • Click any node to inspect • Click &quot;Open ↗&quot;, double-click, or click again to jump to module
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAnimating(!isAnimating)}
              title={isAnimating ? 'Pause Flow Animation' : 'Play Flow Animation'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs flex items-center gap-1 cursor-pointer"
            >
              {isAnimating ? <Pause className="w-3.5 h-3.5 text-amber-500" /> : <Play className="w-3.5 h-3.5 text-emerald-500" />}
              <span className="text-[11px] font-medium">{isAnimating ? 'Pause' : 'Play'}</span>
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <button
              type="button"
              onClick={() => setScale((prev) => Math.min(prev * 1.15, 2.2))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setScale((prev) => Math.max(prev * 0.85, 0.4))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs flex items-center gap-1 cursor-pointer"
              title="Reset View"
            >
              <ResetIcon className="w-3.5 h-3.5" />
              <span className="text-[11px] font-medium">Reset</span>
            </button>
          </div>
        </div>

        {/* HTML5 Canvas Rendering Area */}
        <div className="relative w-full h-[520px] bg-slate-50/50 dark:bg-slate-950/40 select-none overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onDoubleClick={handleDoubleClick}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
            className="w-full h-full block"
          />

          {/* Canvas Floating Legend */}
          <div className="absolute bottom-3 left-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-[11px] space-y-1.5 hidden md:block">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">Stage Categories:</span>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1 text-blue-600">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Sourcing &amp; Bidding
              </span>
              <span className="flex items-center gap-1 text-purple-600">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Approval &amp; PO
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Warehouse &amp; GRN
              </span>
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Finance &amp; Matching
              </span>
              <span className="flex items-center gap-1 text-rose-600">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Returns &amp; RMA
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── SELECTED STAGE DEEP DIVE PANEL ── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-black text-lg flex items-center justify-center border border-indigo-200 dark:border-indigo-800">
              #{selectedNode.stepNumber}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                {selectedNode.title}
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {selectedNode.bengaliTitle}
                </span>
                {getNodeCount(selectedNode.id) !== undefined && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                    {getNodeCount(selectedNode.id)} Live Records
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedNode.shortDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(selectedNode.route)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--color-primary,#4a37b3)] text-white hover:opacity-90 transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-sm"
          >
            <span>Open {selectedNode.title}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Bengali Detailed Explanation */}
        <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-slate-800 dark:text-slate-200 space-y-1">
          <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-indigo-600" /> ধাপটির বিস্তারিত বিবরণ (Process Details):
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {selectedNode.bengaliDesc}
          </p>
        </div>

        {/* 3-Column Specifications Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Roles & Actors */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-indigo-500" /> দায়িত্বপ্রাপ্ত কর্মকর্তা (Roles)
            </span>
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {selectedNode.roles}
            </div>
          </div>

          {/* Key Inputs */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <ArrowDownRight className="w-3.5 h-3.5 text-emerald-500" /> প্রয়োজনীয় ইনপুট (Inputs)
            </span>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              {selectedNode.inputs.map((inp, idx) => (
                <li key={idx} className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {inp}
                </li>
              ))}
            </ul>
          </div>

          {/* Key Outputs */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <ArrowRight className="w-3.5 h-3.5 text-purple-500" /> পরবর্তী ফলাফল (Outputs)
            </span>
            <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              {selectedNode.outputs.map((out, idx) => (
                <li key={idx} className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500" /> {out}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Database Tables Mapping */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-3">
          <span className="font-mono">
            Database Tables: <strong className="text-indigo-600 dark:text-indigo-400">{selectedNode.table}</strong>
          </span>
          <span className="text-[11px] font-medium text-slate-400">
            Dapper ORM • PostgreSQL 17 Persistence
          </span>
        </div>
      </div>

      {/* ── COMPLETE STEP-BY-STEP WORKFLOW TIMELINE GUIDE ── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
        <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            Complete Step-by-Step Purchase Lifecycle (ধাপে ধাপে ক্রয় ব্যবস্থাপনা)
          </h2>
          <p className="text-xs text-slate-500">
            প্রতিটি ধাপের কার্যাবলী, অনুমোদন নীতিমালা এবং আর্থিক অডিট কন্ট্রোল।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {NODES.map((node) => {
            const isCurrent = selectedNodeId === node.id;
            const col = CATEGORY_COLORS[node.category];

            return (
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
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-3 hover:border-indigo-400 hover:shadow-sm ${
                  isCurrent
                    ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="w-7 h-7 rounded-lg text-xs font-bold text-white flex items-center justify-center"
                      style={{ backgroundColor: col.headerBg }}
                    >
                      {node.stepNumber}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ backgroundColor: col.bg, color: col.text }}>
                      {node.category}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                      {node.title}
                    </h3>
                    <h4 className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      {node.bengaliTitle}
                    </h4>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                    {node.bengaliDesc}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-semibold">
                    {getNodeCount(node.id) !== undefined ? `${getNodeCount(node.id)} records` : node.roles}
                  </span>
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
            );
          })}
        </div>
      </div>

      {/* ── 3-WAY MATCHING AUDIT & FRAUD PREVENTION SECURITY CARD ── */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-md border border-emerald-900/40 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Enterprise 3-Way Matching Engine (ত্রিমুখী নিরীক্ষা ও বিল যাচাইকরণ)
            </h3>
            <p className="text-xs text-slate-300">
              অননুমোদিত বা অতিরিক্ত অর্থ প্রদান রোধে স্বয়ংক্রিয় অডিট ব্যবস্থা।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5" /> 1. Purchase Order (PO)
            </div>
            <p className="text-[11px] text-slate-300">
              অর্ডারকৃত পণ্যের সঠিক স্পেসিফিকেশন এবং অনুমোদিত ইউনিট মূল্য নিশ্চিত করে।
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <PackageCheck className="w-3.5 h-3.5" /> 2. Goods Received (GRN)
            </div>
            <p className="text-[11px] text-slate-300">
              ওয়্যারহাউজে ফিজিক্যালি কত পরিমাণ পণ্য গৃহীত হয়েছে তা নিশ্চিত করে।
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> 3. Vendor Invoice (Bill)
            </div>
            <p className="text-[11px] text-slate-300">
              গৃহীত পরিমাণের অতিরিক্ত বিলিং করা হয়েছে কি না তা রোধ করে সঠিক অর্থ প্রদান নিশ্চিত করে।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
