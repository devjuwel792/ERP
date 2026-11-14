import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../services/apiClient';
import {
  FileText,
  DollarSign,
  HelpCircle,
  RotateCcw,
  CheckSquare,
  FileSpreadsheet,
  Truck,
  CreditCard,
  FileCheck,
  TrendingUp,
  BarChart2,
  ShoppingBag,
  CornerDownLeft,
  Award,
  Calendar,
  ShieldAlert,
  CheckCircle,
  File,
  Globe,
  Clock,
  Anchor,
  Send,
  PieChart,
  BookOpen,
  Target,
  Percent,
  GitMerge,
  ArrowUpRight,
  Layers,
  UserCheck,
  CheckCheck,
  Watch,
  UserX,
  Gift,
  Briefcase,
  Sliders,
  Inbox,
  RefreshCw,
  Repeat,
  CornerUpLeft,
  Settings,
  Activity,
  Wrench,
  Cpu,
  Filter,
  Package,
} from 'lucide-react';

interface ApprovalCard {
  key: string;
  title: string;
  count: number;
  route: string;
  icon: string;
  color: string;
  isHighlighted?: boolean;
}

interface ApprovalCategory {
  category: string;
  cards: ApprovalCard[];
}

export function CentralApprovalHubView() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<ApprovalCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const getIcon = (iconName: string) => {
    const props = { className: "w-4 h-4 text-slate-600 flex-shrink-0" };
    switch (iconName) {
      case 'FileText': return <FileText {...props} />;
      case 'DollarSign': return <DollarSign {...props} />;
      case 'HelpCircle': return <HelpCircle {...props} />;
      case 'RotateCcw': return <RotateCcw {...props} />;
      case 'CheckSquare': return <CheckSquare className="w-4 h-4 text-blue-700 flex-shrink-0" />;
      case 'FileSpreadsheet': return <FileSpreadsheet {...props} />;
      case 'Truck': return <Truck {...props} />;
      case 'CreditCard': return <CreditCard {...props} />;
      case 'FileCheck': return <FileCheck {...props} />;
      case 'TrendingUp': return <TrendingUp {...props} />;
      case 'BarChart2': return <BarChart2 {...props} />;
      case 'ShoppingBag': return <ShoppingBag {...props} />;
      case 'CornerDownLeft': return <CornerDownLeft {...props} />;
      case 'Award': return <Award {...props} />;
      case 'Calendar': return <Calendar {...props} />;
      case 'ShieldAlert': return <ShieldAlert {...props} />;
      case 'CheckCircle': return <CheckCircle {...props} />;
      case 'File': return <File {...props} />;
      case 'Globe': return <Globe {...props} />;
      case 'Clock': return <Clock {...props} />;
      case 'Anchor': return <Anchor {...props} />;
      case 'Send': return <Send {...props} />;
      case 'PieChart': return <PieChart {...props} />;
      case 'BookOpen': return <BookOpen {...props} />;
      case 'Target': return <Target {...props} />;
      case 'Percent': return <Percent {...props} />;
      case 'GitMerge': return <GitMerge {...props} />;
      case 'ArrowUpRight': return <ArrowUpRight {...props} />;
      case 'Layers': return <Layers {...props} />;
      case 'UserCheck': return <UserCheck {...props} />;
      case 'CheckCheck': return <CheckCheck {...props} />;
      case 'Watch': return <Watch {...props} />;
      case 'UserX': return <UserX {...props} />;
      case 'Gift': return <Gift {...props} />;
      case 'Briefcase': return <Briefcase {...props} />;
      case 'Sliders': return <Sliders {...props} />;
      case 'Inbox': return <Inbox {...props} />;
      case 'RefreshCw': return <RefreshCw {...props} />;
      case 'Repeat': return <Repeat {...props} />;
      case 'CornerUpLeft': return <CornerUpLeft {...props} />;
      case 'Settings': return <Settings {...props} />;
      case 'Activity': return <Activity {...props} />;
      case 'Tool': return <Wrench {...props} />;
      case 'Cpu': return <Cpu {...props} />;
      case 'Filter': return <Filter {...props} />;
      case 'Package': return <Package {...props} />;
      default: return <CheckSquare {...props} />;
    }
  };

  useEffect(() => {
    loadHubData();
  }, []);

  const loadHubData = async () => {
    setLoading(true);
    try {
      const data = await apiClient.get<ApprovalCategory[]>('/approvals/summary');
      if (Array.isArray(data)) {
        setCategories(data);
      }
    } catch (err) {
      console.error('Failed to load approval hub summary', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCardClick = (card: ApprovalCard) => {
    if (card.route && card.route !== '#') {
      navigate(card.route);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f4f8] p-5">
      {/* Top Breadcrumb & Status */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">Central Approval Hub</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Enterprise Multi-Department Authorization Queue & Routing Matrix
          </p>
        </div>
        <button
          onClick={loadHubData}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-sm transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Counts
        </button>
      </div>

      {loading && categories.length === 0 ? (
        <div className="flex items-center justify-center p-20">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((cat, idx) => (
            <div key={idx} className="space-y-2">
              <h2 className="text-xs font-bold text-slate-600 tracking-wider uppercase pl-0.5">
                {cat.category}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {cat.cards.map((card, cIdx) => {
                  const isHighlighted = card.isHighlighted || card.key === 'purchase-requisitions';
                  const isZero = card.count === 0;

                  return (
                    <div
                      key={cIdx}
                      onClick={() => handleCardClick(card)}
                      className={`relative flex items-center justify-between bg-white px-3 py-2.5 rounded-md border transition-all cursor-pointer select-none ${
                        isHighlighted
                          ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/40 shadow-sm font-semibold'
                          : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        {getIcon(card.icon)}
                        <span
                          className={`text-xs truncate ${
                            isHighlighted ? 'text-blue-900 font-bold' : 'text-slate-700'
                          }`}
                          title={card.title}
                        >
                          {card.title}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                          isZero
                            ? 'bg-emerald-500 text-white'
                            : 'bg-rose-500 text-white'
                        }`}
                      >
                        {card.count.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Info Banner Matching Image 1 Callout */}
      <div className="mt-8 flex justify-center">
        <div className="inline-flex items-center gap-2 bg-[#1b2b4a] text-white text-xs font-semibold px-5 py-2 rounded-full shadow-md">
          <CheckSquare className="w-4 h-4 text-blue-300" />
          <span>Purchase Requisition Approval</span>
          <span className="text-[10px] text-blue-200 ml-1">Click to review pending requisitions with multi-row selection</span>
        </div>
      </div>
    </div>
  );
}
export default CentralApprovalHubView;
