import { useState, useMemo } from 'react';
import commonSystemData from './commonSystemFeaturesData.json';

interface FeatureCategory {
  id: number;
  name: string;
  items: string[];
}

const CATEGORY_ICONS: Record<number, string> = {
  1: 'ðŸ”',
  2: 'ðŸ‘¥',
  3: 'ðŸ›¡ï¸',
  4: 'ðŸ¢',
  5: 'ðŸ“Š',
  6: 'ðŸ§­',
  7: 'ðŸ”',
  8: 'ðŸ’¾',
  9: 'ðŸ“‘',
  10: 'ðŸ“',
  11: 'âš ï¸',
  12: 'ðŸ””',
  13: 'ðŸ“œ',
  14: 'ðŸ“',
  15: 'ðŸ“¤',
  16: 'âš¡',
  17: 'ðŸ’¬',
  18: 'ðŸ“…',
  19: 'ðŸ“ˆ',
  20: 'ðŸ–¨ï¸',
  21: 'ðŸŒ',
  22: 'ðŸŽ¨',
  23: 'âš™ï¸',
  24: 'ðŸ”Œ',
  25: 'ðŸ”’',
  26: 'ðŸ’¾',
  27: 'ðŸš€',
  28: 'ðŸ‘‘',
  29: 'ðŸ¤–',
  30: 'ðŸ“±',
  31: 'ðŸ’»',
  32: 'â“',
  33: 'ðŸ§©',
  34: 'ðŸ–¥ï¸',
  35: 'ðŸ—ºï¸',
  36: 'âœ…',
};

const categories = commonSystemData as FeatureCategory[];

export function CommonSystemFeaturesView() {
  const [selectedCatId, setSelectedCatId] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const totalFeatures = useMemo(() => {
    return categories.reduce((sum, c) => sum + c.items.length, 0);
  }, []);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return categories
      .filter((cat) => selectedCatId === 'ALL' || cat.id === selectedCatId)
      .map((cat) => {
        if (!q) return cat;
        const matchingItems = cat.items.filter(
          (item) => item.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)
        );
        return {
          ...cat,
          items: matchingItems,
        };
      })
      .filter((cat) => cat.items.length > 0);
  }, [selectedCatId, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Hero Banner - Velzon Material Standard */}
      <div className="bg-[#4b38b3] text-white p-5 rounded border border-[#3a2c9e] shadow-xs">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-white/15 text-white border border-white/20">
                PROMPT 02 MASTER REGISTRY
              </span>
              <span className="text-[12px] text-white/80">
                A to Z Universal Core Platform Features
              </span>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-white flex items-center gap-2">
              <span>âš¡</span> A to Z Universal Core System Features (All 36 Domains)
            </h2>
            <p className="text-[12px] text-white/80 mt-1 max-w-2xl leading-relaxed">
              Exhaustive technical registry of universal platform capabilities powering every business module:
              Authentication, RBAC, WMS, Dapper ORM data persistence, PowerSync Local-First SQLite, audit logs,
              reusable component design systems, and production reliability.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white/10 px-3 py-1.5 rounded border border-white/15 text-center">
              <div className="text-[18px] font-bold text-white">36 / 36</div>
              <div className="text-[10px] text-white/70 uppercase tracking-wider">Domains Active</div>
            </div>
            <div className="bg-white/10 px-3 py-1.5 rounded border border-white/15 text-center">
              <div className="text-[18px] font-bold text-emerald-300">{totalFeatures}</div>
              <div className="text-[10px] text-white/70 uppercase tracking-wider">Features Registered</div>
            </div>
          </div>
        </div>

        {/* Search input */}
        <div className="mt-4 relative">
          <input
            type="text"
            placeholder="Search across all 710+ core system features (e.g. 2FA, Dapper, TanStack, Audit, PowerSync, JWT)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 text-white placeholder-white/60 text-[13px] px-4 py-2 pl-9 rounded border border-white/20 focus:outline-none focus:bg-white/20 transition"
          />
          <span className="absolute left-3 top-2.5 text-white/60 text-xs">ðŸ”</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2 text-[11px] bg-white/20 text-white hover:bg-white/30 px-2 py-0.5 rounded"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <span>ðŸ·ï¸</span> Select System Domain (36 Core Categories)
          </h3>
          <span className="text-xs text-slate-400">
            {categories.length} Total Domains â€¢ {totalFeatures} Features
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedCatId('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
              selectedCatId === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>ðŸŒŸ</span> All Domains ({totalFeatures})
          </button>
          {categories.map((cat) => {
            const icon = CATEGORY_ICONS[cat.id] || 'ðŸ“„';
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition flex items-center gap-1 whitespace-nowrap ${
                  selectedCatId === cat.id
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{icon}</span>
                <span>
                  {cat.id}. {cat.name}
                </span>
                <span
                  className={`text-[10px] px-1 py-0.2 rounded-full ${
                    selectedCatId === cat.id ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat.items.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="space-y-4">
        {filteredCategories.map((cat) => {
          const icon = CATEGORY_ICONS[cat.id] || 'ðŸ“„';
          return (
            <div
              key={cat.id}
              className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
            >
              <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{icon}</span>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {cat.id}. {cat.name}
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold border border-blue-200">
                    {cat.items.length} Features
                  </span>
                </div>
                <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Operational
                </span>
              </div>

              <div className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {cat.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-200 transition text-xs flex items-start gap-2"
                    >
                      <span className="text-emerald-500 font-bold mt-0.5">âœ“</span>
                      <span className="text-slate-700 font-medium leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {filteredCategories.length === 0 && (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200 text-slate-400">
            No system features found matching your search query.
          </div>
        )}
      </div>
    </div>
  );
}

