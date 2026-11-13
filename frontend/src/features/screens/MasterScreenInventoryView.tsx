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
  1: 'ðŸ”',
  2: 'ðŸš€',
  3: 'ðŸ“Š',
  4: 'ðŸ¢',
  5: 'ðŸ‘¥',
  6: 'ðŸ“¦',
  7: 'ðŸ’°',
  8: 'ðŸ“‰',
  9: 'ðŸšš',
  10: 'ðŸ“¦',
  11: 'ðŸ­',
  12: 'ðŸ“ˆ',
  13: 'ðŸŽ¯',
  14: 'ðŸ“£',
  15: 'ðŸ›’',
  16: 'ðŸŒ',
  17: 'ðŸ‘”',
  18: 'â±ï¸',
  19: 'ðŸ’µ',
  20: 'ðŸŽ“',
  21: 'ðŸ“‘',
  22: 'âš™ï¸',
  23: 'ðŸ›¡ï¸',
  24: 'ðŸ”§',
  25: 'ðŸ’»',
  26: 'ðŸš›',
  27: 'ðŸŽ§',
  28: 'âš–ï¸',
  29: 'ðŸ“',
  30: 'ðŸ“ˆ',
  31: 'âš¡',
  32: 'ðŸ’¬',
  33: 'ðŸ””',
  34: 'ðŸ“…',
  35: 'ðŸ“‹',
  36: 'ðŸ”Œ',
  37: 'ðŸ¤–',
  38: 'âš™ï¸',
  39: 'ðŸ‘‘',
  40: 'ðŸ“±',
  41: 'ðŸ§©',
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
      {/* Top Banner / Hero - Velzon Material Standard */}
      <div className="bg-[#4b38b3] text-white p-5 rounded border border-[#3a2c9e] shadow-xs">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-white/15 text-white border border-white/20">
                PROMPT 06 MASTER CATALOG
              </span>
              <span className="text-[12px] text-white/80">
                43 Categories â€¢ 1,250+ Screens (Web, Mobile & Desktop)
              </span>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-white flex items-center gap-2">
              <span>ðŸ–¥ï¸</span> Master Screen Inventory & Routing Architecture
            </h2>
            <p className="text-[12px] text-white/80 mt-1 max-w-2xl leading-relaxed">
              Exhaustive inventory of every single enterprise screen across all business domains,
              management layers, point of sales, mobile devices, SaaS control panels, and reusable dialogs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-white/10 px-3 py-1.5 rounded border border-white/15 text-center">
              <div className="text-[18px] font-bold text-white">{screens.length}</div>
              <div className="text-[10px] text-white/70 uppercase tracking-wider">Total Screens</div>
            </div>
            <div className="bg-white/10 px-3 py-1.5 rounded border border-white/15 text-center">
              <div className="text-[18px] font-bold text-emerald-300">{categories.length}</div>
              <div className="text-[10px] text-white/70 uppercase tracking-wider">Categories</div>
            </div>
            {onSelectTutorial && (
              <button
                onClick={() => onSelectTutorial('core')}
                className="px-3 py-2 bg-white text-[#4b38b3] hover:bg-white/90 rounded text-[12px] font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>ðŸ“š</span> View SOP Tutorials
              </button>
            )}
          </div>
        </div>

        {/* Search bar inside banner */}
        <div className="mt-4 relative">
          <input
            type="text"
            placeholder="Search by screen title, endpoint route (e.g. /finance/gl), category, or keyword..."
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

      {/* Category Filter Pills / Grid */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <span>ðŸ·ï¸</span> Filter By Category ({categories.length} Inventory Domains)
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
            <span>ðŸŒŸ</span> All Domains ({screens.length})
          </button>
          {categories.map((cat) => {
            const icon = CATEGORY_ICONS[cat.catId] || 'ðŸ“„';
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
              <span>ðŸ“‹</span> Registered Screen Catalog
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
                const icon = CATEGORY_ICONS[s.catId] || 'ðŸ“„';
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
                          Open â†’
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
                <span className="text-xl">{CATEGORY_ICONS[activePreviewScreen.catId] || 'ðŸ“„'}</span>
                <div>
                  <h4 className="font-bold text-sm text-white">{activePreviewScreen.name}</h4>
                  <p className="text-[11px] text-slate-400">{activePreviewScreen.category}</p>
                </div>
              </div>
              <button
                onClick={() => setActivePreviewScreen(null)}
                className="text-slate-400 hover:text-white text-lg font-bold"
              >
                âœ•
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
                <span>ðŸš€</span> Launch Dedicated Screen Page â†’
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

