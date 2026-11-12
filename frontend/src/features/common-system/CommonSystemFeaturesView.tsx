import { useState, useMemo } from 'react';
import commonSystemData from './commonSystemFeaturesData.json';

interface FeatureCategory {
  id: number;
  name: string;
  items: string[];
}

const CATEGORY_ICONS: Record<number, string> = {
  1: '🔐',
  2: '👥',
  3: '🛡️',
  4: '🏢',
  5: '📊',
  6: '🧭',
  7: '🔍',
  8: '💾',
  9: '📑',
  10: '📝',
  11: '⚠️',
  12: '🔔',
  13: '📜',
  14: '📁',
  15: '📤',
  16: '⚡',
  17: '💬',
  18: '📅',
  19: '📈',
  20: '🖨️',
  21: '🌐',
  22: '🎨',
  23: '⚙️',
  24: '🔌',
  25: '🔒',
  26: '💾',
  27: '🚀',
  28: '👑',
  29: '🤖',
  30: '📱',
  31: '💻',
  32: '❓',
  33: '🧩',
  34: '🖥️',
  35: '🗺️',
  36: '✅',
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
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 rounded-xl shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                PROMPT 02 MASTER REGISTRY
              </span>
              <span className="text-xs text-slate-300">
                A to Z Universal Core Platform Features
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>⚡</span> A to Z Universal Core System Features (All 36 Domains)
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Exhaustive technical registry of universal platform capabilities powering every business module:
              Authentication, RBAC, WMS, Dapper ORM data persistence, PowerSync Local-First SQLite, audit logs,
              reusable component design systems, and production reliability.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-800/80 backdrop-blur-xs px-3.5 py-2 rounded-lg border border-slate-700 text-center">
              <div className="text-xl font-extrabold text-blue-400">36 / 36</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Domains Active</div>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-xs px-3.5 py-2 rounded-lg border border-slate-700 text-center">
              <div className="text-xl font-extrabold text-emerald-400">{totalFeatures}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Features Registered</div>
            </div>
          </div>
        </div>

        {/* Search input */}
        <div className="mt-5 relative">
          <input
            type="text"
            placeholder="Search across all 710+ core system features (e.g. 2FA, Dapper, TanStack, Audit, PowerSync, JWT)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/90 text-white placeholder-slate-400 text-sm px-4 py-2.5 pl-10 rounded-lg border border-slate-700 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
          />
          <span className="absolute left-3.5 top-3 text-slate-400 text-sm">🔍</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-xs bg-slate-800 text-slate-400 hover:text-white px-2 py-0.5 rounded"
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
            <span>🏷️</span> Select System Domain (36 Core Categories)
          </h3>
          <span className="text-xs text-slate-400">
            {categories.length} Total Domains • {totalFeatures} Features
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
            <span>🌟</span> All Domains ({totalFeatures})
          </button>
          {categories.map((cat) => {
            const icon = CATEGORY_ICONS[cat.id] || '📄';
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
          const icon = CATEGORY_ICONS[cat.id] || '📄';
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
                      <span className="text-emerald-500 font-bold mt-0.5">✓</span>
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

