import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import screensData from './screensCatalogData.json';

export interface ScreenItem {
  id: number;
  catId: number;
  category: string;
  subCategory: string;
  name: string;
  route: string;
  description: string;
}

const CATEGORY_ICONS: Record<number, string> = {
  1: '🔐',
  2: '🚀',
  3: '📊',
  4: '🏢',
  5: '👥',
  6: '📦',
  7: '💰',
  8: '📉',
  9: '🚚',
  10: '📦',
  11: '🏭',
  12: '📈',
  13: '🎯',
  14: '📣',
  15: '🛒',
  16: '🌐',
  17: '👔',
  18: '⏱️',
  19: '💵',
  20: '🎓',
  21: '📑',
  22: '⚙️',
  23: '🛡️',
  24: '🔧',
  25: '💻',
  26: '🚛',
  27: '🎧',
  28: '⚖️',
  29: '📁',
  30: '📈',
  31: '⚡',
  32: '💬',
  33: '🔔',
  34: '📅',
  35: '📋',
  36: '🔌',
  37: '🤖',
  38: '⚙️',
  39: '👑',
  40: '📱',
  41: '🧩',
};

const screens = screensData as ScreenItem[];

export function MasterScreenInventoryView({
  onSelectTutorial,
}: {
  onSelectTutorial?: (moduleId: string) => void;
}) {
  const navigate = useNavigate();
  const [selectedCatId, setSelectedCatId] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePreviewScreen, setActivePreviewScreen] = useState<ScreenItem | null>(null);

  // Group categories
  const categories = useMemo(() => {
    const map = new Map<number, { catId: number; name: string; count: number }>();
    for (const s of screens) {
      if (!map.has(s.catId)) {
        map.set(s.catId, { catId: s.catId, name: s.category, count: 0 });
      }
      map.get(s.catId)!.count++;
    }
    return Array.from(map.values()).sort((a, b) => a.catId - b.catId);
  }, []);

  // Filtered screens
  const filteredScreens = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return screens.filter((s) => {
      const matchCat = selectedCatId === 'ALL' || s.catId === selectedCatId;
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.route.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCatId, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 rounded-xl shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                PROMPT 06 MASTER CATALOG
              </span>
              <span className="text-xs text-slate-300">
                43 Categories • 1,250+ Screens (Web, Mobile & Desktop)
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>🖥️</span> Master Screen Inventory & Routing Architecture
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Exhaustive inventory of every single enterprise screen across all business domains,
              management layers, point of sales, mobile devices, SaaS control panels, and reusable dialogs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-slate-800/80 backdrop-blur-xs px-3 py-2 rounded-lg border border-slate-700 text-center">
              <div className="text-lg font-extrabold text-indigo-400">{screens.length}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Total Screens</div>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-xs px-3 py-2 rounded-lg border border-slate-700 text-center">
              <div className="text-lg font-extrabold text-blue-400">{categories.length}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Categories</div>
            </div>
            {onSelectTutorial && (
              <button
                onClick={() => onSelectTutorial('core')}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-xs transition flex items-center gap-1.5"
              >
                <span>📚</span> View SOP Tutorials
              </button>
            )}
          </div>
        </div>

        {/* Search bar inside banner */}
        <div className="mt-5 relative">
          <input
            type="text"
            placeholder="Search by screen title, endpoint route (e.g. /finance/gl), category, or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/90 text-white placeholder-slate-400 text-sm px-4 py-2.5 pl-10 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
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

      {/* Category Filter Pills / Grid */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <span>🏷️</span> Filter By Category ({categories.length} Inventory Domains)
          </h3>
          <span className="text-xs text-slate-400">
            Showing {filteredScreens.length} of {screens.length} screens
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedCatId('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
              selectedCatId === 'ALL'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>🌟</span> All Domains ({screens.length})
          </button>
          {categories.map((cat) => {
            const icon = CATEGORY_ICONS[cat.catId] || '📄';
            return (
              <button
                key={cat.catId}
                onClick={() => setSelectedCatId(cat.catId)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition flex items-center gap-1 whitespace-nowrap ${
                  selectedCatId === cat.catId
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{icon}</span>
                <span>{cat.name.replace(' Screens', '')}</span>
                <span
                  className={`text-[10px] px-1 py-0.2 rounded-full ${
                    selectedCatId === cat.catId ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screen Cards / Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <span>📋</span> Registered Screen Catalog
              <span className="text-xs font-normal text-slate-500">
                ({filteredScreens.length} screens matching criteria)
              </span>
            </h3>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Standardized 10-Screen Architecture (List/Create/Edit/Approval/Report)</span>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="p-3 w-12 text-center">#</th>
                <th className="p-3 w-48">Category & Subdomain</th>
                <th className="p-3 w-56">Screen Name</th>
                <th className="p-3 w-64">Suggested Route</th>
                <th className="p-3">Primary Purpose & Functional Responsibility</th>
                <th className="p-3 w-28 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredScreens.map((s, idx) => {
                const icon = CATEGORY_ICONS[s.catId] || '📄';
                return (
                  <tr key={s.id} className="hover:bg-indigo-50/40 transition">
                    <td className="p-3 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <span>{icon}</span>
                        <span className="line-clamp-1">{s.category}</span>
                      </div>
                      {s.subCategory && s.subCategory !== s.category && (
                        <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                          {s.subCategory}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{s.name}</div>
                    </td>
                    <td className="p-3">
                      <code className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-mono text-[11px] border border-indigo-100">
                        {s.route}
                      </code>
                    </td>
                    <td className="p-3 text-slate-600 leading-relaxed">
                      {s.description}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setActivePreviewScreen(s)}
                          className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded text-[11px] font-semibold shadow-2xs transition cursor-pointer"
                          title="Inspect Metadata"
                        >
                          Inspect
                        </button>
                        <button
                          onClick={() => navigate(`/screens/${s.id}`)}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold shadow-2xs transition cursor-pointer"
                          title="Open Dedicated Screen Page"
                        >
                          Open →
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredScreens.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No screens matched your search query or category filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Screen Detail Inspection Modal */}
      {activePreviewScreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xl">{CATEGORY_ICONS[activePreviewScreen.catId] || '📄'}</span>
                <div>
                  <h4 className="font-bold text-sm text-white">{activePreviewScreen.name}</h4>
                  <p className="text-[11px] text-slate-400">{activePreviewScreen.category}</p>
                </div>
              </div>
              <button
                onClick={() => setActivePreviewScreen(null)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400">Suggested Route URL</label>
                <div className="mt-1 p-2 bg-slate-50 border border-slate-200 rounded font-mono text-indigo-700 font-semibold select-all">
                  {activePreviewScreen.route}
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400">Primary Purpose & Workflow</label>
                <div className="mt-1 p-3 bg-slate-50 border border-slate-200 rounded text-slate-700 leading-relaxed">
                  {activePreviewScreen.description}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-2.5 rounded border border-slate-200 bg-slate-50">
                  <span className="font-bold text-slate-700 block">Layering Model:</span>
                  <span className="text-slate-500">
                    {activePreviewScreen.name.includes('Dashboard') || activePreviewScreen.name.includes('Overview')
                      ? 'Layer 1: Overview & Analytics'
                      : activePreviewScreen.name.includes('Approval') || activePreviewScreen.name.includes('Workflow')
                      ? 'Layer 3: Control & Sign-off'
                      : activePreviewScreen.name.includes('Report') || activePreviewScreen.name.includes('Audit')
                      ? 'Layer 4: Intelligence & Audit'
                      : 'Layer 2: Operations (CRUD)'}
                  </span>
                </div>
                <div className="p-2.5 rounded border border-slate-200 bg-slate-50">
                  <span className="font-bold text-slate-700 block">Security Guard:</span>
                  <span className="text-slate-500">
                    `[Authorize(Roles = "TenantAdmin, User")]`
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setActivePreviewScreen(null)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded text-xs transition cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const targetId = activePreviewScreen.id;
                  setActivePreviewScreen(null);
                  navigate(`/screens/${targetId}`);
                }}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <span>🚀</span> Launch Dedicated Screen Page →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

